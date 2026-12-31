import { createSeededRng, shuffleWithRng } from "../../lib/questions";
import type { ExamLessonQuestion, ExamStageBundle, ExamVocabItem } from "./types";

/**
 * Unicode-aware normalization that preserves Arabic, Hanzi, Kanji/Kana, Hangul, Cyrillic, Latin accents, etc.
 */
export function normalizeExamAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/['’`]/g, "'")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[^\p{L}\p{N}\s'-]/gu, "")
    .replace(/\s+/g, " ");
}

export function isExamQuestionCorrect(q: ExamLessonQuestion, userVal: string): boolean {
  const norm = normalizeExamAnswer(userVal);
  if (!norm) return false;

  switch (q.kind) {
    case "match_pairs":
      return userVal === "matched";
    case "build_sentence":
      return normalizeExamAnswer(userVal) === normalizeExamAnswer(q.answer.join(" "));
    case "listening_block_item":
    case "reading_block_item": {
      if (norm === normalizeExamAnswer(q.answer)) return true;
      return Boolean(q.acceptedAnswers?.some((a) => normalizeExamAnswer(a) === norm));
    }
    default:
      return norm === normalizeExamAnswer(q.answer);
  }
}

export function getExamCorrectDisplay(q: ExamLessonQuestion): string {
  switch (q.kind) {
    case "match_pairs":
      return q.pairs.map((p) => `${p.term} = ${p.arabic}`).join(" · ");
    case "build_sentence":
      return q.answer.join(" ");
    default:
      return q.answer;
  }
}

function pickUniqueDistractors<T>(
  pool: T[],
  correctValue: string,
  extract: (item: T) => string,
  count: number,
  rng: () => number,
  fallbackPrefix: string,
): string[] {
  const seen = new Set<string>([correctValue.trim().toLowerCase()]);
  const out: string[] = [];
  for (const item of shuffleWithRng(pool, rng)) {
    const val = extract(item).trim();
    const norm = val.toLowerCase();
    if (!val || seen.has(norm)) continue;
    seen.add(norm);
    out.push(val);
    if (out.length >= count) break;
  }
  let fallbackIdx = 1;
  while (out.length < count) {
    const candidate = `${fallbackPrefix} (${fallbackIdx++})`;
    if (!seen.has(candidate.toLowerCase())) {
      seen.add(candidate.toLowerCase());
      out.push(candidate);
    }
  }
  return out;
}

function safeMakeOptions(
  provided: string[] | undefined,
  correct: string,
  fallbackPool: string[],
  rng: () => number,
): string[] {
  const base = provided && provided.length >= 2 ? [...provided] : [correct, ...fallbackPool];
  const seen = new Set<string>();
  const clean: string[] = [];
  // Ensure correct option is present first before shuffling
  for (const item of [correct, ...base]) {
    const trimmed = item.trim();
    const norm = trimmed.toLowerCase();
    if (!trimmed || seen.has(norm)) continue;
    seen.add(norm);
    clean.push(trimmed);
  }
  let pad = 1;
  while (clean.length < 2) {
    clean.push(`خيار بديل (${pad++})`);
  }
  return shuffleWithRng(clean.slice(0, 4), rng);
}

function makeShuffledTiles(tokens: string[], rng: () => number): string[] {
  let shuffled = shuffleWithRng(tokens, rng);
  if (shuffled.length >= 2 && shuffled.join(" ") === tokens.join(" ")) {
    shuffled = [...shuffled.slice(1), shuffled[0]];
  }
  return shuffled;
}

function makeGapContext(item: ExamVocabItem): { sentence: string; answer: string } {
  const clean = item.term.trim();
  const sentence = item.contextSentence.trim();
  if (clean && sentence.includes(clean)) {
    return {
      sentence: sentence.replace(clean, "____"),
      answer: clean,
    };
  }
  return {
    sentence: `اختر المصطلح المطابق للمعنى «${item.arabic}» في هذا السياق: ____`,
    answer: clean,
  };
}

/**
 * Generates 80–100 intensive exam-grade questions tailored to the certification's format:
 * vocabulary, phonetic/script drills (Pinyin/Furigana/Romaja/Stress), collocations,
 * matching pairs, sentence construction, 1–2 min audio blocks, reading passages,
 * grammar traps, speaking evaluation, and writing rubric checks.
 */
export function generateExamStageQuestions(bundle: ExamStageBundle): ExamLessonQuestion[] {
  const { cert, stageNumber, vocab, grammarDrills, sentenceBuilds } = bundle;
  const targetTotal = Math.max(80, Math.min(100, cert.questionsPerStage));
  const rng = createSeededRng(`exam-gen-${cert.id}-${stageNumber}-${targetTotal}`);
  const out: ExamLessonQuestion[] = [];
  const getV = (idx: number): ExamVocabItem => vocab[idx % vocab.length];

  const makeIntro = (v: ExamVocabItem, tag: string): ExamLessonQuestion => ({
    id: `${tag}-${v.id}-${out.length}`,
    kind: "intro_word",
    sectionLabel: `${cert.shortName} · تقديم مفردة معتمدة`,
    item: v,
    prompt: `اختر المعنى الصحيح للمصطلح «${v.term}»:`,
    options: shuffleWithRng(
      [
        v.arabic,
        ...pickUniqueDistractors(vocab, v.arabic, (x) => x.arabic, 3, rng, "معنى مختلف"),
      ],
      rng,
    ),
    answer: v.arabic,
    explanation: `${v.term}${v.reading ? ` (${v.reading})` : ""} = ${v.arabic}. ${v.examTip}`,
  });

  const makePhoneticOrReverse = (v: ExamVocabItem, tag: string): ExamLessonQuestion => {
    const canAskPhonetics = Boolean(v.reading) && (cert.isNonLatin || out.length % 2 === 0);
    if (canAskPhonetics && v.reading) {
      return {
        id: `${tag}-ph-${v.id}-${out.length}`,
        kind: "script_phonetics",
        sectionLabel: `${cert.phoneticLabel} · دقة النطق والكتابة`,
        item: v,
        prompt: cert.isNonLatin
          ? `ما النطق / القراءة الصوتية الصحيحة للرمز «${v.term}» (${v.arabic})؟`
          : `اختر الرسم الصوتي الدقيق (IPA / Stress) للمفردة «${v.term}» (${v.arabic}):`,
        options: shuffleWithRng(
          [
            v.reading,
            ...pickUniqueDistractors(
              vocab.filter((x) => Boolean(x.reading)),
              v.reading,
              (x) => x.reading || x.term,
              3,
              rng,
              "نطق بديل",
            ),
          ],
          rng,
        ),
        answer: v.reading,
        explanation: `قراءة «${v.term}» هي ${v.reading} — ${v.examTip}`,
      };
    }
    return {
      id: `${tag}-rev-${v.id}-${out.length}`,
      kind: "vocab_reverse",
      sectionLabel: `${cert.shortName} · الاستدعاء النشط`,
      item: v,
      prompt: `أي مصطلح يعادل المعنى العربي: «${v.arabic}»؟`,
      options: shuffleWithRng(
        [v.term, ...pickUniqueDistractors(vocab, v.term, (x) => x.term, 3, rng, "Term")],
        rng,
      ),
      answer: v.term,
      explanation: `المقابل المعتمد هو ${v.term}.`,
    };
  };

  const makeInlineDictation = (v: ExamVocabItem, tag: string): ExamLessonQuestion => ({
    id: `${tag}-dict-${v.id}-${out.length}`,
    kind: "listening_block_item",
    sectionLabel: `${cert.shortName} · إملاء سمعي دقيق`,
    blockId: `${tag}-db`,
    blockTitle: `${cert.shortName} · تدريب الإملاء السريع`,
    durationLabel: "Short Audio Clip",
    script: v.contextSentence && v.contextSentence !== v.term ? v.contextSentence : v.term,
    keywords: [v.term],
    itemIndexInBlock: 0,
    blockTotal: 1,
    subKind: "dictation",
    prompt: `استمع إلى النطق ثم اكتب المصطلح المعتمد الذي يعني «${v.arabic}»:`,
    answer: v.term,
    acceptedAnswers: [v.term, v.term.toLowerCase()],
    hint: v.reading ? `تلميح صوتي: ${v.reading}` : v.examTip,
    dictationText: v.term,
    explanation: `الكتابة الصحيحة هي «${v.term}» — ${v.contextArabic}`,
  });

  const makeMeaning = (v: ExamVocabItem, tag: string): ExamLessonQuestion => ({
    id: `${tag}-mn-${v.id}-${out.length}`,
    kind: "vocab_meaning",
    sectionLabel: `${cert.shortName} · المفردات السياقية`,
    item: v,
    prompt: `في اختبار ${cert.shortName}، ما المقصود بـ «${v.term}»؟`,
    sentenceContext: v.contextSentence !== v.term ? v.contextSentence : undefined,
    options: shuffleWithRng(
      [v.arabic, ...pickUniqueDistractors(vocab, v.arabic, (x) => x.arabic, 3, rng, "معنى بديل")],
      rng,
    ),
    answer: v.arabic,
    explanation: `${v.term} = ${v.arabic}. المثال: ${v.contextArabic}`,
  });

  const makeCollocation = (v: ExamVocabItem, tag: string): ExamLessonQuestion => {
    const gap = makeGapContext(v);
    return {
      id: `${tag}-cl-${v.id}-${out.length}`,
      kind: "collocation_fill",
      sectionLabel: `${cert.shortName} · التوظيف السياقي`,
      item: v,
      prompt: `أكمل الفراغ بالمفردة المناسبة (${v.arabic}):`,
      sentenceContext: gap.sentence,
      options: shuffleWithRng(
        [gap.answer, ...pickUniqueDistractors(vocab, gap.answer, (x) => x.term, 3, rng, "Word")],
        rng,
      ),
      answer: gap.answer,
      explanation: `الحل الصحيح هو ${gap.answer} — المتلازمة: ${v.collocation}.`,
    };
  };

  const pushListeningBlock = (block: typeof bundle.listeningRapid, tag: string) => {
    block.questions.forEach((lq, idx) => {
      const safeOpts =
        lq.subKind === "fill" || lq.subKind === "dictation"
          ? undefined
          : safeMakeOptions(
              lq.options,
              lq.answer,
              vocab.map((v) => v.arabic),
              rng,
            );
      out.push({
        id: `${tag}-lb-${idx}-${out.length}`,
        kind: "listening_block_item",
        sectionLabel: `${cert.shortName} · استماع مباشر`,
        blockId: `${tag}-b`,
        blockTitle: block.title,
        durationLabel: block.durationLabel,
        script: block.script,
        keywords: block.keywords,
        itemIndexInBlock: idx,
        blockTotal: block.questions.length,
        subKind: lq.subKind,
        prompt: lq.prompt,
        options: safeOpts,
        answer: lq.answer,
        acceptedAnswers: lq.acceptedAnswers,
        hint: lq.hint,
        explanation: lq.explanation,
        dictationText: lq.dictationText,
      });
    });
  };

  const pushReadingBlock = (tag: string) => {
    const rp = bundle.reading;
    rp.questions.forEach((rq, idx) => {
      const safeOpts =
        rq.subKind === "fill"
          ? undefined
          : safeMakeOptions(
              rq.options,
              rq.answer,
              vocab.map((v) => v.arabic),
              rng,
            );
      out.push({
        id: `${tag}-rb-${idx}-${out.length}`,
        kind: "reading_block_item",
        sectionLabel: `${cert.shortName} · القراءة والاستنتاج`,
        blockId: `${tag}-rd`,
        passageTitle: rp.title,
        passageSubtitle: rp.subtitle,
        paragraphs: rp.paragraphs,
        itemIndexInBlock: idx,
        blockTotal: rp.questions.length,
        subKind: rq.subKind,
        prompt: rq.prompt,
        options: safeOpts,
        answer: rq.answer,
        acceptedAnswers: rq.acceptedAnswers,
        paragraphLabel: rq.paragraphLabel,
        evidenceSentence: rq.evidenceSentence,
        explanation: rq.explanation,
      });
    });
  };

  const pushGrammar = (idx: number, tag: string) => {
    const g = grammarDrills[idx % grammarDrills.length];
    const safeOpts = safeMakeOptions(
      g.options,
      g.answer,
      vocab.map((v) => v.term),
      rng,
    );
    out.push({
      id: `${tag}-gr-${idx}-${out.length}`,
      kind: "grammar_trap",
      sectionLabel: `${cert.shortName} · فخاخ القواعد والأسلوب`,
      category: g.category,
      prompt: g.prompt,
      snippet: g.snippet,
      options: safeOpts,
      answer: g.answer,
      explanation: g.explanation,
    });
  };

  const pushSentenceBuild = (idx: number, tag: string) => {
    const sb = sentenceBuilds[idx % sentenceBuilds.length];
    if (!sb || sb.tokens.length < 2) return;
    out.push({
      id: `${tag}-sb-${idx}-${out.length}`,
      kind: "build_sentence",
      sectionLabel: `${cert.shortName} · بناء الجملة المعتمدة`,
      arabicMeaning: sb.arabicMeaning,
      grammarPoint: sb.grammarPoint,
      tiles: makeShuffledTiles(sb.tokens, rng),
      answer: [...sb.tokens],
      explanation: `الترتيب الصحيح (${sb.grammarPoint}): ${sb.tokens.join(" ")}`,
    });
  };

  const pushMatch = (startIdx: number, tag: string) => {
    const pairs: ExamVocabItem[] = [];
    for (let i = 0; i < 4; i++) pairs.push(getV(startIdx + i));
    out.push({
      id: `${tag}-mp-${startIdx}-${out.length}`,
      kind: "match_pairs",
      sectionLabel: `${cert.shortName} · مطابقة السريعة`,
      pairs,
      explanation: "ربط المصطلحات الدولية بمعانيها يضاعف سرعة الاستيعاب في القاعة.",
    });
  };

  const pushSpeaking = (idx: number, tag: string) => {
    const sp = bundle.speaking[idx % bundle.speaking.length];
    const keyExpr = sp.keyExpressions[0] ?? getV(idx).term;
    out.push({
      id: `${tag}-sp-${idx}-${out.length}`,
      kind: "speaking_prompt",
      sectionLabel: `${cert.shortName} · المحادثة التفاعلية`,
      partLabel: sp.partLabel,
      question: sp.question,
      bullets: sp.bullets,
      modelAnswer: sp.modelAnswer,
      keyExpressions: sp.keyExpressions,
      evalPrompt: "تدرّب بالصوت أولاً، ثم اختر التعبير المفتاحي الأنسب للإجابة في نموذج الامتحان:",
      options: shuffleWithRng(
        [keyExpr, ...pickUniqueDistractors(vocab, keyExpr, (x) => x.term, 3, rng, "Expression")],
        rng,
      ),
      answer: keyExpr,
      explanation: `التعبير المفتاحي «${keyExpr}» يرفع تقييم التماسك والمفردات في الجزء الشفوي.`,
    });
  };

  const pushWritingCheck = (idx: number, tag: string) => {
    const wp = bundle.writingPrompts[idx % bundle.writingPrompts.length];
    const tipCorrect = wp.rubricChecklist[0] ?? "توظيف الروابط المنطقية الرسمية دون أخطاء صرفية";
    const distractors = [
      "استخدام لغة عامية ومختصرات عشوائية",
      "تكرار نفس الفعل البسيط في كل الجمل",
      "إهمال الترابط بين الجملة الرئيسية والاستنتاج",
    ];
    out.push({
      id: `${tag}-wr-${idx}-${out.length}`,
      kind: "writing_studio_check",
      sectionLabel: `${cert.shortName} · معايير الكتابة والتحرير`,
      taskLabel: wp.taskLabel,
      prompt: wp.prompt,
      arabicGuide: wp.arabicGuide,
      options: shuffleWithRng([tipCorrect, ...distractors], rng),
      answer: tipCorrect,
      explanation: `النموذج المثالي (${wp.targetLengthLabel}): ${wp.modelAnswer}`,
    });
  };

  // Wave 1: Rapid Foundations & Script/Phonetics (Q1..Q20)
  for (let i = 0; i < 6; i++) out.push(makeIntro(getV(i), "w1i"));
  for (let i = 0; i < 5; i++) out.push(makePhoneticOrReverse(getV(i), "w1p"));
  pushGrammar(0, "w1g");
  pushMatch(0, "w1m");
  pushListeningBlock(bundle.listeningRapid, "w1l");
  pushSentenceBuild(0, "w1s");
  for (let i = 6; i < 10; i++) out.push(makeMeaning(getV(i), "w1mn"));

  // Wave 2: Deep Vocabulary + Academic Reading Passage (Q21..Q45)
  for (let i = 4; i < 10; i++) out.push(makeCollocation(getV(i), "w2c"));
  pushReadingBlock("w2r");
  pushGrammar(1, "w2g");
  pushWritingCheck(0, "w2w");
  pushSentenceBuild(1, "w2s");
  for (let i = 0; i < 6; i++) out.push(makePhoneticOrReverse(getV(i + 6), "w2p"));
  pushMatch(4, "w2m");

  // Wave 3: Extended Audio Lecture + Speaking Drills + Grammar Mastery (Q46..Q72)
  pushListeningBlock(bundle.listeningExtended, "w3l");
  pushSpeaking(0, "w3sp");
  for (let i = 0; i < Math.max(2, grammarDrills.length); i++) pushGrammar(i, "w3g");
  for (let i = 0; i < 6; i++) out.push(makeMeaning(getV(i + 2), "w3mn"));
  for (let i = 0; i < 6; i++) out.push(makeCollocation(getV(i + 8), "w3cl"));
  pushSentenceBuild(0, "w3sb");
  pushMatch(8 % Math.max(1, vocab.length), "w3m");
  pushSpeaking(1, "w3sp2");

  // Wave 4: High-Density Multi-Skill Mastery Cyclotron until exact targetTotal (80–100)
  let cycle = 0;
  while (out.length < targetTotal) {
    const v = getV(cycle);
    const mod = cycle % 9;
    if (mod === 0) out.push(makeMeaning(v, `w4-${cycle}`));
    else if (mod === 1) out.push(makeCollocation(v, `w4-${cycle}`));
    else if (mod === 2) out.push(makePhoneticOrReverse(v, `w4-${cycle}`));
    else if (mod === 3) pushGrammar(cycle, `w4-${cycle}`);
    else if (mod === 4) {
      if (cycle % 18 === 4) pushReadingBlock(`w4r-${cycle}`);
      else out.push(makeIntro(getV(cycle + 3), `w4-${cycle}`));
    } else if (mod === 5) {
      if (cycle % 18 === 5) pushListeningBlock(bundle.listeningRapid, `w4l-${cycle}`);
      else pushSentenceBuild(cycle, `w4-${cycle}`);
    } else if (mod === 6) {
      out.push(makeInlineDictation(getV(cycle + 5), `w4-${cycle}`));
    } else if (mod === 7) {
      if (cycle % 18 === 7) pushWritingCheck(cycle, `w4w-${cycle}`);
      else pushSpeaking(cycle, `w4sp-${cycle}`);
    } else {
      pushMatch(cycle % Math.max(1, vocab.length), `w4-${cycle}`);
    }
    cycle += 1;
  }

  return out.slice(0, targetTotal);
}
