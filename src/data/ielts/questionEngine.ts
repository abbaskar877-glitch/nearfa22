import { createSeededRng, shuffleWithRng } from "../../lib/questions";
import {
  IELTS_BUILD_SENTENCES,
  IELTS_ERROR_SPOTTING_DRILLS,
  IELTS_EXTRA_VOCAB_POOL,
  IELTS_GRAMMAR_WRITING_BANK,
  IELTS_LISTENING_TRAP_SCENARIOS,
  IELTS_TASK1_VISUAL_DRILLS,
} from "./advancedBank";
import { getIeltsDomainForStage } from "./domains";
import type { IeltsLessonQuestion, IeltsStage, IeltsVocabItem } from "./types";
import { IELTS_ACADEMIC_VOCAB_POOL } from "./vocabBank";

const ALL_VOCAB_ITEMS: Omit<IeltsVocabItem, "id">[] = [
  ...IELTS_ACADEMIC_VOCAB_POOL,
  ...IELTS_EXTRA_VOCAB_POOL,
];

function pickUniqueDistractors<T>(
  pool: T[],
  correctValue: string,
  extract: (item: T) => string,
  count: number,
  rng: () => number,
): string[] {
  const seen = new Set<string>([correctValue.trim().toLowerCase()]);
  const out: string[] = [];
  const shuffled = shuffleWithRng(pool, rng);
  for (const candidate of shuffled) {
    const val = extract(candidate).trim();
    const norm = val.toLowerCase();
    if (!val || seen.has(norm)) continue;
    seen.add(norm);
    out.push(val);
    if (out.length >= count) break;
  }
  return out;
}

function makeShuffledTiles(tokens: string[], rng: () => number): string[] {
  let shuffled = shuffleWithRng(tokens, rng);
  if (shuffled.length >= 2 && shuffled.join(" ") === tokens.join(" ")) {
    shuffled = [...shuffled.slice(1), shuffled[0]];
  }
  return shuffled;
}

function makeGapSentence(item: IeltsVocabItem): { sentence: string; gapAnswer: string } {
  const cleanTerm = item.term.trim();
  const escaped = cleanTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`\\b${escaped}\\b`, "i");
  const match = item.contextSentence.match(re);
  if (match) {
    return {
      sentence: item.contextSentence.replace(re, "____"),
      gapAnswer: match[0],
    };
  }
  return {
    sentence: `In Band 9 academic essays, analysts frequently pair "${item.collocation}" to replace "${item.basicWord}" (fill with ____).`,
    gapAnswer: cleanTerm,
  };
}

export function normalizeIeltsAnswer(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/['’]/g, "'")
    .replace(/[^\w\s'-]/g, "")
    .replace(/\s+/g, " ");
}

export function isIeltsQuestionAnswerCorrect(
  q: IeltsLessonQuestion,
  userVal: string,
): boolean {
  const norm = normalizeIeltsAnswer(userVal);
  if (!norm) return false;

  switch (q.kind) {
    case "match_pairs":
      return userVal === "matched";
    case "build_sentence":
      return normalizeIeltsAnswer(userVal) === normalizeIeltsAnswer(q.answer.join(" "));
    case "listening_block_item":
    case "reading_block_item": {
      if (norm === normalizeIeltsAnswer(q.answer)) return true;
      return Boolean(q.acceptedAnswers?.some((a) => normalizeIeltsAnswer(a) === norm));
    }
    default:
      return norm === normalizeIeltsAnswer(q.answer);
  }
}

export function getIeltsCorrectAnswerDisplay(q: IeltsLessonQuestion): string {
  switch (q.kind) {
    case "match_pairs":
      return q.pairs.map((p) => `${p.term} = ${p.arabic}`).join(" · ");
    case "build_sentence":
      return q.answer.join(" ");
    default:
      return q.answer;
  }
}

/**
 * Generates an intensive 100-question IELTS Mastery session for any stage 1..300.
 * Integrates Academic Vocabulary, 1–2 min Audio Listening Briefings & Traps,
 * Multi-Paragraph Academic Reading with evidence highlights, Interactive Speaking,
 * Writing Task 1 Visual Charts/Maps/Processes, Error Spotting, and Band 9 Synthesis.
 */
export function generateIeltsStageQuestions(stage: IeltsStage): IeltsLessonQuestion[] {
  const rng = createSeededRng(`ielts-100q-stage-${stage.stageNumber}`);
  const { domain } = getIeltsDomainForStage(stage.stageNumber);
  const vocab = stage.vocab;
  const out: IeltsLessonQuestion[] = [];

  const getVocab = (idx: number): IeltsVocabItem => vocab[idx % vocab.length];

  // =========================================================================
  // WAVE 1 (Q1–Q9): Lexical Activation, Band 6->9 Upgrades & Core Meaning
  // =========================================================================
  for (let i = 0; i < 3; i++) {
    const item = getVocab(i);
    const distractors = pickUniqueDistractors(ALL_VOCAB_ITEMS, item.arabic, (x) => x.arabic, 3, rng);
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "intro_word",
      sectionLabel: "تفعيل المفردات الأكاديمية",
      item,
      prompt: "اختر المعنى الأدق لهذه المفردة بمستوى IELTS:",
      options: shuffleWithRng([item.arabic, ...distractors], rng),
      answer: item.arabic,
      explanation: `${item.term} (${item.partOfSpeech}) = ${item.arabic}. التلازم المقترح: "${item.collocation}". ${item.examTip}`,
    });
  }

  for (let i = 3; i < 6; i++) {
    const item = getVocab(i);
    const distractors = pickUniqueDistractors(ALL_VOCAB_ITEMS, item.term, (x) => x.term, 3, rng);
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "band_upgrade",
      sectionLabel: "ترقية الأسلوب من Band 6 إلى Band 9",
      item,
      prompt: `استبدل العبارة البسيطة "${item.basicWord}" بالمصطلح الأكاديمي الأنسب:`,
      sentenceContext: `Band 6 draft: "...policy makers tried to [${item.basicWord}] the long-term impact."`,
      options: shuffleWithRng([item.term, ...distractors], rng),
      answer: item.term,
      explanation: `استخدام "${item.term}" (${item.band9Upgrade}) يرفع درجة المعجم اللغوي فوراً. مثال: "${item.contextSentence}"`,
    });
  }

  for (let i = 6; i < 9; i++) {
    const item = getVocab(i);
    if (i % 2 === 0) {
      const distractors = pickUniqueDistractors(ALL_VOCAB_ITEMS, item.arabic, (x) => x.arabic, 3, rng);
      out.push({
        id: `s${stage.stageNumber}-q${out.length + 1}`,
        kind: "vocab_meaning",
        sectionLabel: "الدقة الدلالية",
        item,
        prompt: `ما المعنى الدقيق لـ "${item.term}" في السياق الأكاديمي؟`,
        sentenceContext: item.contextSentence,
        options: shuffleWithRng([item.arabic, ...distractors], rng),
        answer: item.arabic,
        explanation: `"${item.term}" تعني «${item.arabic}» وتُستخدم غالباً في عبارة: ${item.collocation}.`,
      });
    } else {
      const distractors = pickUniqueDistractors(ALL_VOCAB_ITEMS, item.term, (x) => x.term, 3, rng);
      out.push({
        id: `s${stage.stageNumber}-q${out.length + 1}`,
        kind: "vocab_reverse",
        sectionLabel: "الاسترجاع العكسي",
        item,
        prompt: `اختر المصطلح الإنجليزي الأكاديمي المطابق لـ: «${item.arabic}»`,
        options: shuffleWithRng([item.term, ...distractors], rng),
        answer: item.term,
        explanation: `المعنى «${item.arabic}» يقابله "${item.term}" (${item.ipa}). نصيحة الممتحن: ${item.examTip}`,
      });
    }
  }

  // =========================================================================
  // WAVE 2 (Q10–Q18): Inline 1–2 Min Audio Briefing #1 + 9 Diverse Questions
  // =========================================================================
  const rapidBlockBase = {
    kind: "listening_block_item" as const,
    sectionLabel: "الاستماع المكثف ١ · مقطع 1–2 دقيقة",
    blockId: `s${stage.stageNumber}-listen-rapid`,
    blockTitle: stage.listening.rapidScriptTitle || stage.listening.title,
    blockFormat: `${stage.listening.formatLabel} · Rapid Briefing`,
    durationLabel: stage.listening.rapidDurationLabel || "1:20 Audio",
    script: stage.listening.rapidScript,
    targetKeywords: stage.listening.targetKeywords,
    paraphraseHighlights: stage.listening.paraphraseHighlights,
    blockTotal: 9,
  };

  const lq0 = stage.listening.questions[0];
  const lq1 = stage.listening.questions[1];
  const lq2 = stage.listening.questions[2];
  const para0 = stage.listening.paraphraseHighlights[0] ?? {
    spoken: domain.policyTension,
    questionEquivalent: `competing goals of ${domain.policyTension}`,
  };
  const para1 = stage.listening.paraphraseHighlights[1] ?? {
    spoken: domain.mitigationStrategy,
    questionEquivalent: `balanced mitigation combining policy and oversight`,
  };
  const kw0 = stage.listening.targetKeywords[0] || domain.keyTerms[0];
  const kw1 = stage.listening.targetKeywords[1] || domain.keyTerms[1];

  const rapidItems: Omit<Extract<IeltsLessonQuestion, { kind: "listening_block_item" }>, "id" | "kind" | "sectionLabel" | "blockId" | "blockTitle" | "blockFormat" | "durationLabel" | "script" | "targetKeywords" | "paraphraseHighlights" | "blockTotal">[] = [
    {
      itemIndexInBlock: 1,
      subKind: "mcq",
      prompt: `After listening to the briefing, what is the central policy focus of ${domain.title}?`,
      options: shuffleWithRng(
        [
          `${domain.anchorConcept.charAt(0).toUpperCase() + domain.anchorConcept.slice(1)} and ${domain.policyTension}`,
          "Eliminating all scientific measurement across municipal agencies",
          "Reverting exclusively to pre-industrial manual record keeping",
          "Suspending stakeholder consultations for twenty years",
        ],
        rng,
      ),
      answer: `${domain.anchorConcept.charAt(0).toUpperCase() + domain.anchorConcept.slice(1)} and ${domain.policyTension}`,
      keywordHint: domain.anchorConcept,
      trapAnalysis: "Global IELTS briefings frame a specific anchor mechanism alongside competing stakeholder trade-offs.",
      paraphraseNote: "Always match the dual policy trade-off rather than extreme single-sided distractors.",
    },
    {
      itemIndexInBlock: 2,
      subKind: "tfng",
      prompt: `${domain.stakeholderA.charAt(0).toUpperCase() + domain.stakeholderA.slice(1)} rely strictly on casual anecdotes rather than ${domain.empiricalMetric}.`,
      options: ["TRUE", "FALSE", "NOT GIVEN"],
      answer: "FALSE",
      keywordHint: domain.empiricalMetric,
      trapAnalysis: "The speaker explicitly stresses that regulators scrutinise empirical metrics, contradicting 'casual anecdotes'.",
      paraphraseNote: "Polarity reversal between empirical vs anecdotal evidence.",
    },
    {
      itemIndexInBlock: 3,
      subKind: lq0.kind,
      prompt: lq0.prompt,
      options: lq0.options ? shuffleWithRng(lq0.options, rng) : undefined,
      answer: lq0.answer,
      acceptedAnswers: lq0.acceptedAnswers,
      keywordHint: lq0.keywordHint,
      trapAnalysis: lq0.trapAnalysis,
      paraphraseNote: lq0.paraphraseNote,
    },
    {
      itemIndexInBlock: 4,
      subKind: lq1.kind,
      prompt: lq1.prompt,
      options: lq1.options ? shuffleWithRng(lq1.options, rng) : undefined,
      answer: lq1.answer,
      acceptedAnswers: lq1.acceptedAnswers,
      keywordHint: lq1.keywordHint,
      trapAnalysis: lq1.trapAnalysis,
      paraphraseNote: lq1.paraphraseNote,
    },
    {
      itemIndexInBlock: 5,
      subKind: "paraphrase",
      prompt: `In the audio, you heard the phrase "${para0.spoken}". Which exam question phrasing means the exact same thing?`,
      options: shuffleWithRng(
        [
          para0.questionEquivalent,
          "Immediately halting all public financing projects",
          "Guaranteed unanimity among opposing commercial lobbies",
          "Abandoning environmental transparency metrics permanently",
        ],
        rng,
      ),
      answer: para0.questionEquivalent,
      keywordHint: para0.spoken,
      trapAnalysis: "IELTS Listening rarely repeats exact wording in MCQ options—recognise paraphrased equivalents.",
      paraphraseNote: `"${para0.spoken}" → "${para0.questionEquivalent}".`,
    },
    {
      itemIndexInBlock: 6,
      subKind: lq2.kind,
      prompt: lq2.prompt,
      options: lq2.options ? shuffleWithRng(lq2.options, rng) : undefined,
      answer: lq2.answer,
      acceptedAnswers: lq2.acceptedAnswers,
      keywordHint: lq2.keywordHint,
      trapAnalysis: lq2.trapAnalysis,
      paraphraseNote: lq2.paraphraseNote,
    },
    {
      itemIndexInBlock: 7,
      subKind: "dictation",
      prompt: "Listen to this key spoken term from the briefing and type its exact spelling:",
      dictationAudioText: kw0,
      answer: kw0,
      acceptedAnswers: [kw0, kw0.replace(/-/g, " ")],
      keywordHint: `Exact spelling matters in Section 1–4 gaps (${kw0.length} chars)`,
      trapAnalysis: "Double letters or hyphens are common spelling traps that cost marks even when comprehension is high.",
      paraphraseNote: `Target academic spelling: ${kw0}`,
    },
    {
      itemIndexInBlock: 8,
      subKind: "paraphrase",
      prompt: `Which statement best captures the nuance of "${para1.spoken}" heard in the briefing?`,
      options: shuffleWithRng(
        [
          para1.questionEquivalent,
          "Zero administrative coordination required from institutions",
          "Complete rejection of measurable target outcomes",
          "Temporary publicity stunt without policy teeth",
        ],
        rng,
      ),
      answer: para1.questionEquivalent,
      keywordHint: para1.spoken,
      trapAnalysis: "Watch for semantic shifts where distractors invert cooperative solutions into inaction.",
      paraphraseNote: `"${para1.spoken}" → "${para1.questionEquivalent}".`,
    },
    {
      itemIndexInBlock: 9,
      subKind: "dictation",
      prompt: "Audio Dictation Check: Listen and type the exact second key phrase from the lecture:",
      dictationAudioText: kw1,
      answer: kw1,
      acceptedAnswers: [kw1, kw1.replace(/-/g, " ")],
      keywordHint: "Pay attention to British/Academic spelling accuracy",
      trapAnalysis: "Practise transcribing multi-syllable technical collocations quickly under timed conditions.",
      paraphraseNote: `Verified spelling: ${kw1}`,
    },
  ];

  for (const item of rapidItems) {
    out.push({
      ...rapidBlockBase,
      ...item,
      id: `s${stage.stageNumber}-q${out.length + 1}`,
    });
  }

  // =========================================================================
  // WAVE 3 (Q19–Q28): Collocations, Match Pairs & Sentence Architecture
  // =========================================================================
  for (let i = 9; i < 13; i++) {
    const item = getVocab(i);
    const { sentence, gapAnswer } = makeGapSentence(item);
    const distractors = pickUniqueDistractors(ALL_VOCAB_ITEMS, gapAnswer, (x) => x.term, 3, rng);
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "collocation_fill",
      sectionLabel: "المتلازمات اللفظية في السياق",
      item,
      prompt: "أكمل الفراغ بالكلمة أو المتلازمة الأكاديمية الصحيحة:",
      sentenceContext: sentence,
      options: shuffleWithRng([gapAnswer, ...distractors], rng),
      answer: gapAnswer,
      explanation: `الجملة الكاملة: "${item.contextSentence}". تلازم مهم: ${item.collocation}.`,
    });
  }

  for (let m = 0; m < 2; m++) {
    const pairs = [getVocab(m * 4), getVocab(m * 4 + 1), getVocab(m * 4 + 2), getVocab(m * 4 + 3)];
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "match_pairs",
      sectionLabel: "تطابق سريع للمتلازمات",
      pairs,
      explanation: pairs.map((p) => `${p.term} = ${p.arabic}`).join(" · "),
    });
  }

  for (let b = 0; b < 4; b++) {
    const spec = IELTS_BUILD_SENTENCES[(stage.stageNumber * 3 + b) % IELTS_BUILD_SENTENCES.length];
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "build_sentence",
      sectionLabel: "بناء جملة Band 9 متقدمة",
      arabicMeaning: spec.arabicMeaning,
      grammarPoint: spec.grammarPoint,
      tiles: makeShuffledTiles(spec.tokens, rng),
      answer: spec.tokens,
      explanation: `التركيب الصحيح (${spec.grammarPoint}): "${spec.tokens.join(" ")}"`,
    });
  }

  // =========================================================================
  // WAVE 4 (Q29–Q38): Academic Reading Passage Block #1 (10 Diverse Qs)
  // =========================================================================
  const readingBlock1Meta = {
    kind: "reading_block_item" as const,
    sectionLabel: "القراءة الأكاديمية ١ · تحليل الأدلة",
    blockId: `s${stage.stageNumber}-read-1`,
    passageTitle: stage.reading.title,
    passageSubtitle: stage.reading.subtitle,
    wordCountLabel: stage.reading.wordCountLabel,
    paragraphs: stage.reading.paragraphs,
    blockTotal: stage.reading.questions.length,
  };

  stage.reading.questions.forEach((rq, idx) => {
    out.push({
      ...readingBlock1Meta,
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      itemIndexInBlock: idx + 1,
      subKind: rq.kind,
      prompt: rq.prompt,
      options: rq.options ? shuffleWithRng(rq.options, rng) : undefined,
      answer: rq.answer,
      acceptedAnswers: rq.acceptedAnswers,
      paragraphLabel: rq.paragraphLabel,
      evidenceSentence: rq.evidenceSentence,
      explanation: rq.explanation,
    });
  });

  // =========================================================================
  // WAVE 5 (Q39–Q43): Speaking Part 1 & Part 2 Cue Card Studio (5 Interactive Qs)
  // =========================================================================
  stage.speaking.part1.slice(0, 2).forEach((p1, idx) => {
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "speaking_prompt",
      sectionLabel: `المحادثة التفاعلية · Part 1 (${idx + 1}/2)`,
      part: 1,
      question: p1.question,
      modelAnswer: p1.modelAnswer,
      idioms: p1.idioms,
      evalPrompt: "تدرّب بصوتك أو سجّل إجابتك، ثم اختر أي استجابة تمنحك Band 8.5–9.0 في القسم الأول:",
      options: shuffleWithRng(
        [
          p1.modelAnswer,
          "Yes, very good. I like it sometimes because my friend told me it is normal for everyone.",
          "No, I don't know nothing about this because it is boring for people.",
          "Maybe yes, maybe no, it depends on the weather and many things in my city.",
        ],
        rng,
      ),
      answer: p1.modelAnswer,
      explanation: `الإجابة النموذجية توظف تلازمات طبيعية مثل (${p1.idioms.join(" / ")}) مع توسيع الإجابة بسببية واضحة دون حشو.`,
    });
  });

  const p2 = stage.speaking.part2;
  out.push({
    id: `s${stage.stageNumber}-q${out.length + 1}`,
    kind: "speaking_prompt",
    sectionLabel: "المحادثة التفاعلية · Part 2 Cue Card (التحضير والتسجيل)",
    part: 2,
    question: p2.topic,
    bullets: p2.bullets,
    modelAnswer: p2.modelAnswer,
    idioms: p2.idioms,
    discourseMarkers: p2.discourseMarkers,
    evalPrompt: "شغّل مؤقت الدقيقة الواحدة للتحضير ثم التحدث دقيقتين، وبعدها اختر الافتتاحية الأنسب بمستوى Band 9:",
    options: shuffleWithRng(
      [
        `I'd like to discuss an illuminating debate surrounding ${domain.anchorConcept}, marked by the tension between ${domain.policyTension}.`,
        "Okay, today I will talk about my cue card topic which is very nice and important for humans.",
        "I forgot what I want to say first, so I will just read the four bullet points slowly.",
        "This topic is difficult, but I will speak very fast to finish before two minutes.",
      ],
      rng,
    ),
    answer: `I'd like to discuss an illuminating debate surrounding ${domain.anchorConcept}, marked by the tension between ${domain.policyTension}.`,
    explanation: "الافتتاحية القوية في Part 2 تحدد المحور فوراً بصفات دقيقة ('illuminating', 'tension') بدلاً من الحشو التقليدي.",
  });

  out.push({
    id: `s${stage.stageNumber}-q${out.length + 1}`,
    kind: "speaking_prompt",
    sectionLabel: "المحادثة التفاعلية · Part 2 أدوات الربط",
    part: 2,
    question: `During your 2-minute talk on ${domain.title.toLowerCase()}, which discourse transition signals balanced contrast naturally?`,
    bullets: p2.bullets,
    modelAnswer: p2.modelAnswer,
    idioms: p2.idioms,
    discourseMarkers: p2.discourseMarkers,
    evalPrompt: "اختر أداة الربط الشفهية الأقرب لأسلوب المتحدثين بمعيار Band 9:",
    options: shuffleWithRng(
      [
        `On one side, ${domain.stakeholderA} pointed to evidence; on the other, ${domain.stakeholderB} raised a cogent objection.`,
        "First point is good. Second point is bad. Last point is finish.",
        "Besides that, moreover, furthermore, in addition to the aforementioned things...",
        "Anyway, forget about that, let's change the subject completely.",
      ],
      rng,
    ),
    answer: `On one side, ${domain.stakeholderA} pointed to evidence; on the other, ${domain.stakeholderB} raised a cogent objection.`,
    explanation: "التناوب السلس بين 'On one side... on the other...' يرفع علامة الترابط والانسجام الشفهي مقارنة بالروابط الكتابية الجامدة.",
  });

  out.push({
    id: `s${stage.stageNumber}-q${out.length + 1}`,
    kind: "speaking_prompt",
    sectionLabel: "المحادثة التفاعلية · Part 2 توظيف الاصطلاحات",
    part: 2,
    question: `Which idiomatic Band 9 closing accurately synthesises ${domain.mitigationStrategy}?`,
    bullets: p2.bullets,
    modelAnswer: p2.modelAnswer,
    idioms: p2.idioms,
    discourseMarkers: p2.discourseMarkers,
    evalPrompt: "اختر الخاتمة التي توظّف الاصطلاح الإنجليزي بدقة طبيعية:",
    options: shuffleWithRng(
      [
        `That's precisely why this compromise refused to ${domain.idioms[0]} and struck a pragmatic balance.`,
        `It is raining cats and dogs in ${domain.title.toLowerCase()} every single day.`,
        `We should every time try our best to make everything become super amazing.`,
        `In a nutshell, as an idiom says, time is money and people like money.`,
      ],
      rng,
    ),
    answer: `That's precisely why this compromise refused to ${domain.idioms[0]} and struck a pragmatic balance.`,
    explanation: `الاصطلاحات مثل "${domain.idioms[0]}" ترفع تقييم المعجم عند توظيفها في سياق سياسي أو واقعي ملائم بعيداً عن الكليشيهات.`,
  });

  // =========================================================================
  // WAVE 6 (Q44–Q50): Writing Task 1 / Task 2 & Band 9 Grammar (7 Qs)
  // =========================================================================
  for (let g = 0; g < 7; g++) {
    const drill =
      IELTS_GRAMMAR_WRITING_BANK[(stage.stageNumber * 5 + g) % IELTS_GRAMMAR_WRITING_BANK.length];
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "grammar_writing",
      sectionLabel: "الكتابة الأكاديمية والقواعد المتقدمة",
      categoryLabel: drill.category,
      prompt: drill.prompt,
      sentenceSnippet: drill.snippet,
      options: shuffleWithRng(drill.options, rng),
      answer: drill.answer,
      explanation: drill.explanation,
    });
  }

  // =========================================================================
  // WAVE 7 (Q51–Q61): Full 2–3 Min Audio Seminar / Trap Block #2 (11 Qs)
  // =========================================================================
  const trapScenario =
    IELTS_LISTENING_TRAP_SCENARIOS[stage.stageNumber % IELTS_LISTENING_TRAP_SCENARIOS.length];
  const combinedFullScript = `${stage.listening.fullScript}\n\n--- Applied Exam Dialogue (${trapScenario.sectionTag}) ---\n${trapScenario.script}`;

  const fullBlockBase = {
    kind: "listening_block_item" as const,
    sectionLabel: "الاستماع المكثف ٢ · مقطع موسّع (2–3 دقائق)",
    blockId: `s${stage.stageNumber}-listen-full`,
    blockTitle: `${stage.listening.fullScriptTitle} + ${trapScenario.title}`,
    blockFormat: `${stage.listening.formatLabel} & ${trapScenario.sectionTag}`,
    durationLabel: "2:45 Full Listening Block",
    script: combinedFullScript,
    targetKeywords: stage.listening.targetKeywords,
    paraphraseHighlights: [
      ...stage.listening.paraphraseHighlights,
      ...trapScenario.paraphrases,
    ],
    blockTotal: 11,
  };

  stage.listening.questions.slice(3, 10).forEach((lq, idx) => {
    out.push({
      ...fullBlockBase,
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      itemIndexInBlock: idx + 1,
      subKind: lq.kind,
      prompt: lq.prompt,
      options: lq.options ? shuffleWithRng(lq.options, rng) : undefined,
      answer: lq.answer,
      acceptedAnswers: lq.acceptedAnswers,
      keywordHint: lq.keywordHint,
      trapAnalysis: lq.trapAnalysis,
      paraphraseNote: lq.paraphraseNote,
    });
  });

  // Add the 4 Section 1–3 Distractor/Agreement/Number Trap questions from trapScenario!
  trapScenario.questions.slice(0, 4).forEach((tq, idx) => {
    out.push({
      ...fullBlockBase,
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      itemIndexInBlock: 8 + idx,
      subKind: tq.subKind,
      prompt: tq.prompt,
      options: tq.options ? shuffleWithRng(tq.options, rng) : undefined,
      answer: tq.answer,
      acceptedAnswers: tq.acceptedAnswers,
      keywordHint: tq.keywordHint,
      trapAnalysis: tq.trapAnalysis,
      paraphraseNote: tq.paraphraseNote,
    });
  });

  // =========================================================================
  // WAVE 8 (Q62–Q72): Deep Vocabulary Activation Part 2 (11 Qs)
  // =========================================================================
  for (let i = 13; i < 16; i++) {
    const item = getVocab(i);
    const distractors = pickUniqueDistractors(ALL_VOCAB_ITEMS, item.arabic, (x) => x.arabic, 3, rng);
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "intro_word",
      sectionLabel: "مفردات الجزء الثاني · Band 8.5–9.0",
      item,
      prompt: "اختر الترجمة الدقيقة لهذا التعبير الأكاديمي:",
      options: shuffleWithRng([item.arabic, ...distractors], rng),
      answer: item.arabic,
      explanation: `${item.term} (${item.partOfSpeech}) = ${item.arabic}. مثال: "${item.contextSentence}"`,
    });
  }

  for (let i = 16; i < 19; i++) {
    const item = getVocab(i);
    const distractors = pickUniqueDistractors(ALL_VOCAB_ITEMS, item.term, (x) => x.term, 3, rng);
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "band_upgrade",
      sectionLabel: "التبديل المعجمي العالي",
      item,
      prompt: `أي بديل بمستوى Band 9 يعبّر بدقة عن "${item.basicWord}"؟`,
      sentenceContext: item.contextSentence.replace(
        new RegExp(`\\b${item.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"),
        `[${item.basicWord}]`,
      ),
      options: shuffleWithRng([item.term, ...distractors], rng),
      answer: item.term,
      explanation: `الترقية المطلوبة: ${item.band9Upgrade}. التلازم: ${item.collocation}.`,
    });
  }

  for (let i = 19; i < 22; i++) {
    const item = getVocab(i);
    const distractors = pickUniqueDistractors(ALL_VOCAB_ITEMS, item.term, (x) => x.term, 3, rng);
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "vocab_reverse",
      sectionLabel: "إتقان المعجم النشط",
      item,
      prompt: `ما التعبير الإنجليزي الأعلى دقةً للمعنى: «${item.arabic}»؟`,
      options: shuffleWithRng([item.term, ...distractors], rng),
      answer: item.term,
      explanation: `"${item.term}" (${item.ipa}) — ${item.examTip}`,
    });
  }

  for (let m = 2; m < 4; m++) {
    const pairs = [getVocab(m * 4), getVocab(m * 4 + 1), getVocab(m * 4 + 2), getVocab(m * 4 + 3)];
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "match_pairs",
      sectionLabel: "تثبيت التلازمات",
      pairs,
      explanation: pairs.map((p) => `${p.term} = ${p.arabic}`).join(" · "),
    });
  }

  // =========================================================================
  // WAVE 9 (Q73–Q82): Deep Reading Analysis Block #2 (10 Qs)
  // =========================================================================
  const paras = stage.reading.paragraphs;
  const pA = paras[0];
  const pB = paras[1] ?? paras[0];
  const pC = paras[2] ?? paras[0];
  const pD = paras[3] ?? paras[0];
  const pE = paras[4] ?? paras[paras.length - 1];
  const [kt0, kt1, kt2, kt3] = domain.keyTerms;

  const readingBlock2Meta = {
    kind: "reading_block_item" as const,
    sectionLabel: "القراءة الأكاديمية ٢ · الاستنتاج وموقف الكاتب",
    blockId: `s${stage.stageNumber}-read-2`,
    passageTitle: stage.reading.title,
    passageSubtitle: `${stage.reading.subtitle} — Deep Analysis`,
    wordCountLabel: stage.reading.wordCountLabel,
    paragraphs: stage.reading.paragraphs,
    blockTotal: 10,
  };

  const deepReadingItems: Omit<Extract<IeltsLessonQuestion, { kind: "reading_block_item" }>, "id" | "kind" | "sectionLabel" | "blockId" | "passageTitle" | "passageSubtitle" | "wordCountLabel" | "paragraphs" | "blockTotal">[] = [
    {
      itemIndexInBlock: 1,
      subKind: "ynng",
      prompt: `YES / NO / NOT GIVEN — The author agrees that ${domain.title.toLowerCase()} challenges can be settled through quick, simplistic verdicts.`,
      options: ["YES", "NO", "NOT GIVEN"],
      answer: "NO",
      paragraphLabel: pA.label,
      evidenceSentence: pA.text.split(". ")[0] + ".",
      explanation: "Paragraph A states debates 'rarely yield simplistic verdicts', directly rejecting the claim (NO).",
    },
    {
      itemIndexInBlock: 2,
      subKind: "inference",
      prompt: "Why does Paragraph B warn against relying solely on isolated quarterly anomalies?",
      options: shuffleWithRng(
        [
          "Short-term fluctuations can disguise underlying multi-year dynamics",
          "Quarterly budgets are never published in English academic journals",
          "Longitudinal researchers lack statistical software tools",
          "Stakeholders prefer discarding empirical data altogether",
        ],
        rng,
      ),
      answer: "Short-term fluctuations can disguise underlying multi-year dynamics",
      paragraphLabel: pB.label,
      evidenceSentence: pB.text.split(". ")[1] || pB.text,
      explanation: "Paragraph B argues robust appraisal must scrutinise multi-year interactions rather than isolated quarterly anomalies.",
    },
    {
      itemIndexInBlock: 3,
      subKind: "ynng",
      prompt: "YES / NO / NOT GIVEN — The writer believes abrupt, rigid mandates with zero transitional support invite pushback.",
      options: ["YES", "NO", "NOT GIVEN"],
      answer: "YES",
      paragraphLabel: pD.label,
      evidenceSentence: pD.text.split(". ").slice(-1)[0] || pD.text,
      explanation: "Paragraph D explicitly warns that rigid mandates without transitional support risk 'retaliatory non-compliance' (YES).",
    },
    {
      itemIndexInBlock: 4,
      subKind: "vocab_in_context",
      prompt: `In Paragraph A, what does "dichotomy" refer to?`,
      options: shuffleWithRng(
        [
          "A sharp division between two seemingly opposed approaches",
          "A mandatory financial audit scheduled every two quarters",
          "A rapid increase in international treaty membership",
          "An outdated engineering blueprint from early factories",
        ],
        rng,
      ),
      answer: "A sharp division between two seemingly opposed approaches",
      paragraphLabel: pA.label,
      evidenceSentence: pA.text.split(". ")[1] || pA.text,
      explanation: "'Stark dichotomy' refers to an artificial two-way split between rapid intervention and cautious preservation.",
    },
    {
      itemIndexInBlock: 5,
      subKind: "ynng",
      prompt: "YES / NO / NOT GIVEN — According to Paragraph C, institutional regulators receive higher annual salaries than frontline coordinators.",
      options: ["YES", "NO", "NOT GIVEN"],
      answer: "NOT GIVEN",
      paragraphLabel: pC.label,
      evidenceSentence: pC.text.split(". ")[0] + ".",
      explanation: "Paragraph C contrasts policy priorities and adjustment costs, never mentioning anyone's personal salary (NOT GIVEN).",
    },
    {
      itemIndexInBlock: 6,
      subKind: "mcq",
      prompt: `Which phrase captures the structural function of Paragraph D within the passage?`,
      options: shuffleWithRng(
        [
          "Evaluating the twin hazards of weak loopholes versus overly inflexible mandates",
          "Listing biographical histories of twentieth-century economists",
          "Describing laboratory equipment calibration procedures",
          "Proposing immediate abolition of municipal governance",
        ],
        rng,
      ),
      answer: "Evaluating the twin hazards of weak loopholes versus overly inflexible mandates",
      paragraphLabel: pD.label,
      evidenceSentence: pD.text.split(". ")[0] + ".",
      explanation: "Paragraph D critiques both vague carve-outs (too weak) and rigid mandates lacking transition help (too harsh).",
    },
    {
      itemIndexInBlock: 7,
      subKind: "summary_completion",
      prompt: `Summary Completion (ONE WORD ONLY from the passage): Robust policy appraisal demands scrutinising interactions across ____-year horizons.`,
      answer: "multi",
      acceptedAnswers: ["multi", "multi-year", "multiple"],
      paragraphLabel: pB.label,
      evidenceSentence: pB.text,
      explanation: "Paragraph B emphasises examining metrics 'across multi-year horizons'.",
    },
    {
      itemIndexInBlock: 8,
      subKind: "vocab_in_context",
      prompt: `In the context of Paragraph D, "entrenching structural inertia" means:`,
      options: shuffleWithRng(
        [
          "Deepening resistance that slows genuine institutional reform",
          "Accelerating rapid modernisation across regional factories",
          "Publishing open datasets for university peer review",
          "Compensating smaller participants with zero-interest loans",
        ],
        rng,
      ),
      answer: "Deepening resistance that slows genuine institutional reform",
      paragraphLabel: pD.label,
      evidenceSentence: pD.text.split(". ")[1] || pD.text,
      explanation: "Entrenching inertia means locking in stagnation and institutional resistance to change.",
    },
    {
      itemIndexInBlock: 9,
      subKind: "inference",
      prompt: "Which recommendation best mirrors the overall conclusion in Paragraph E?",
      options: shuffleWithRng(
        [
          `Combining harmonised ${kt2 || kt0} standards with open verification and collaborative financing`,
          "Pursuing zero-sum competition until weaker stakeholders exit the sector",
          "Leaving outcomes entirely to rhetorical declarations without auditing",
          "Restricting empirical datasets strictly to private corporate boards",
        ],
        rng,
      ),
      answer: `Combining harmonised ${kt2 || kt0} standards with open verification and collaborative financing`,
      paragraphLabel: pE.label,
      evidenceSentence: pE.text.split(". ")[1] || pE.text,
      explanation: "Paragraph E rejects zero-sum thinking in favour of harmonised standards, shared financing, and empirical verification.",
    },
    {
      itemIndexInBlock: 10,
      subKind: "tfng",
      prompt: `Paragraph E suggests ${kt3 || kt1} reforms can succeed durably even without empirical rigour.`,
      options: ["TRUE", "FALSE", "NOT GIVEN"],
      answer: "FALSE",
      paragraphLabel: pE.label,
      evidenceSentence: pE.text.split(". ").slice(-1)[0] || pE.text,
      explanation: "'Only when empirical rigour underpins shared expectations' makes empirical rigour strictly necessary (FALSE).",
    },
  ];

  for (const r2 of deepReadingItems) {
    out.push({
      ...readingBlock2Meta,
      ...r2,
      id: `s${stage.stageNumber}-q${out.length + 1}`,
    });
  }

  // =========================================================================
  // WAVE 10 (Q83–Q86): Visual Writing Task 1 (SVG Chart/Process/Map) Analysis (4 Qs)
  // =========================================================================
  for (let v = 0; v < 4; v++) {
    const drill =
      IELTS_TASK1_VISUAL_DRILLS[(stage.stageNumber + v) % IELTS_TASK1_VISUAL_DRILLS.length];
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "writing_task_analysis",
      sectionLabel: "تحليل بيانات الكتابة · Task 1 Visual Lab",
      visualKind: drill.visualKind,
      visualTitle: drill.visualTitle,
      visualSubtitle: drill.visualSubtitle,
      chartSeries: drill.chartSeries,
      steps: drill.steps,
      mapCompare: drill.mapCompare,
      prompt: drill.prompt,
      options: shuffleWithRng(drill.options, rng),
      answer: drill.answer,
      explanation: drill.explanation,
    });
  }

  // =========================================================================
  // WAVE 11 (Q87–Q90): Band 6 -> Band 9 Error Spotting & Register Surgery (4 Qs)
  // =========================================================================
  for (let e = 0; e < 4; e++) {
    const ed =
      IELTS_ERROR_SPOTTING_DRILLS[(stage.stageNumber * 2 + e) % IELTS_ERROR_SPOTTING_DRILLS.length];
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "error_spotting",
      sectionLabel: "تشخيص وتصحيح الأخطاء · Band 9 Polish",
      flawCategory: ed.flawCategory,
      flawedDraft: ed.flawedDraft,
      prompt: ed.prompt,
      options: shuffleWithRng(ed.options, rng),
      answer: ed.answer,
      explanation: ed.explanation,
    });
  }

  // =========================================================================
  // WAVE 12 (Q91–Q100): Speaking Part 3 Defence, Extra Builds & Band 9 Capstone (10 Qs)
  // =========================================================================
  stage.speaking.part3.slice(0, 2).forEach((p3, idx) => {
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "speaking_prompt",
      sectionLabel: `المحادثة التفاعلية · Part 3 نقاش مجرد (${idx + 1}/2)`,
      part: 3,
      question: p3.question,
      abstractAngle: p3.abstractAngle,
      modelAnswer: p3.modelAnswer,
      idioms: p3.idioms,
      evalPrompt: "تدرّب على الإجابة التحليلية المجردة بالمايكروفون، ثم اختر الطرح الجدلي بمستوى Band 9:",
      options: shuffleWithRng(
        [
          p3.modelAnswer,
          "In my opinion yes, because governments should help people and everything will be fine in the future.",
          "I totally agree 100% without any doubt because everybody thinks the same way.",
          "I never thought about this question so I think my friend knows better.",
        ],
        rng,
      ),
      answer: p3.modelAnswer,
      explanation: `في Part 3 يكافئ الممتحن التحفظ المنطقي وربط الآفاق المجردة (${p3.abstractAngle}) باستخدام عبارات مثل "${p3.idioms.join(" / ")}".`,
    });
  });

  // 3 additional Band 9 sentence builds
  for (let b = 4; b < 7; b++) {
    const spec = IELTS_BUILD_SENTENCES[(stage.stageNumber * 3 + b) % IELTS_BUILD_SENTENCES.length];
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "build_sentence",
      sectionLabel: "التركيب الأكاديمي بمستوى 9",
      arabicMeaning: spec.arabicMeaning,
      grammarPoint: spec.grammarPoint,
      tiles: makeShuffledTiles(spec.tokens, rng),
      answer: spec.tokens,
      explanation: `صياغة Band 9 مكتملة: "${spec.tokens.join(" ")}"`,
    });
  }

  // 3 high-band Writing/Grammar drills
  for (let g = 7; g < 10; g++) {
    const drill =
      IELTS_GRAMMAR_WRITING_BANK[(stage.stageNumber * 5 + g) % IELTS_GRAMMAR_WRITING_BANK.length];
    out.push({
      id: `s${stage.stageNumber}-q${out.length + 1}`,
      kind: "grammar_writing",
      sectionLabel: "مراجعة أسلوب الممتحن",
      categoryLabel: drill.category,
      prompt: drill.prompt,
      sentenceSnippet: drill.snippet,
      options: shuffleWithRng(drill.options, rng),
      answer: drill.answer,
      explanation: drill.explanation,
    });
  }

  // Q99: Domain Collocation Precision Check
  const item22 = getVocab(22);
  const { sentence: gapSent22, gapAnswer: gapAns22 } = makeGapSentence(item22);
  out.push({
    id: `s${stage.stageNumber}-q${out.length + 1}`,
    kind: "collocation_fill",
    sectionLabel: "تثبيت التلازم الختامي",
    item: item22,
    prompt: "اختر المفردة الدقيقة لإتمام الجملة الأكاديمية قبل الختام:",
    sentenceContext: gapSent22,
    options: shuffleWithRng(
      [gapAns22, ...pickUniqueDistractors(ALL_VOCAB_ITEMS, gapAns22, (x) => x.term, 3, rng)],
      rng,
    ),
    answer: gapAns22,
    explanation: `${item22.term} = ${item22.arabic}. "${item22.contextSentence}"`,
  });

  // Q100: Final Band 9 Domain Capstone Synthesis
  const item23 = getVocab(23);
  out.push({
    id: `s${stage.stageNumber}-q${out.length + 1}`,
    kind: "band_upgrade",
    sectionLabel: "الاختبار الختامي للمرحلة · Band 9 Capstone",
    item: item23,
    prompt: `Final Capstone: Replace "${item23.basicWord}" with precise Band 9 lexis in this ${domain.title} policy conclusion:`,
    sentenceContext: `"Durable progress in ${domain.title.toLowerCase()} requires replacing [${item23.basicWord}] approaches with verifiable ${domain.keyTerms[5]}."`,
    options: shuffleWithRng(
      [item23.term, ...pickUniqueDistractors(ALL_VOCAB_ITEMS, item23.term, (x) => x.term, 3, rng)],
      rng,
    ),
    answer: item23.term,
    explanation: `ممتاز! إتقان "${item23.term}" (${item23.arabic}) يختتم هذه المرحلة بمستوى Band ${stage.targetBand}.`,
  });

  return out;
}
