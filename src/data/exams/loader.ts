import { getLangInfo } from "../../lib/prefs";
import { createSeededRng, shuffleWithRng } from "../../lib/questions";
import {
  buildJapaneseBlocks,
  buildKoreanBlocks,
  getJlptVocabForStage,
  getTopikVocabForStage,
  JLPT_DOMAINS,
  JLPT_GRAMMAR_DRILLS,
  JLPT_SENTENCE_BUILDS,
  TOPIK_DOMAINS,
  TOPIK_GRAMMAR_DRILLS,
  TOPIK_SENTENCE_BUILDS,
} from "./banks/eastAsiaBank";
import { buildUniversalFallbackVocab, getFamilyBankForCert } from "./banks/globalCertsBank";
import { getWorldLangBank } from "./banks/worldLangsBank";
import {
  buildHskListeningBlocks,
  buildHskReadingPassage,
  getHskVocabForStage,
  HSK_DOMAINS,
  HSK_GRAMMAR_DRILLS,
  HSK_SENTENCE_BUILDS,
  HSK_SPEAKING_CUES,
  HSK_WRITING_PROMPTS,
} from "./banks/hskBank";
import { getExamById, getExamTierForStage } from "./catalog";
import type {
  ExamCertSpec,
  ExamGrammarDrill,
  ExamListeningBlock,
  ExamReadingPassage,
  ExamSentenceBuildSpec,
  ExamSpeakingCue,
  ExamStageBundle,
  ExamVocabItem,
  ExamWritingPrompt,
} from "./types";

interface ApiStageWord {
  key?: string;
  target: string;
  pron?: string;
  gloss: string;
  examples?: Array<{ target: string; gloss: string }>;
}

interface ApiStageSentence {
  target: string;
  pron?: string;
  gloss: string;
}

interface ApiPathStageResponse {
  stage: number;
  topic?: number;
  words?: ApiStageWord[];
  sentences?: ApiStageSentence[];
}

type WordTuple = [string, string, string, number];

const stageCache = new Map<string, ApiPathStageResponse | null>();
const wordsCache = new Map<string, WordTuple[]>();

function mapApiLang(lang: string): string {
  if (lang === "en-gb") return "en";
  return lang;
}

function getEffectiveUrl(path: string): string {
  if (typeof window === "undefined") return path;
  const base = (import.meta.env.BASE_URL || "/").replace(/\/$/, "");
  if (path.startsWith("/static-api")) return `${base}${path}`;
  return path;
}

async function fetchPathStageSafe(lang: string, stageZeroBased: number): Promise<ApiPathStageResponse | null> {
  if (typeof window === "undefined" || typeof fetch === "undefined") return null;
  const apiLang = mapApiLang(lang);
  const cacheKey = `${apiLang}:${stageZeroBased}`;
  if (stageCache.has(cacheKey)) return stageCache.get(cacheKey) ?? null;

  try {
    const res = await fetch(getEffectiveUrl(`/api/path-stage?lang=${encodeURIComponent(apiLang)}&stage=${stageZeroBased}&uiLang=ar`));
    if (res.ok) {
      const ct = res.headers.get("content-type") || "";
      if (ct.includes("application/json")) {
        const data = (await res.json()) as ApiPathStageResponse;
        stageCache.set(cacheKey, data);
        return data;
      }
    }
  } catch {
    // ignore network errors and try fallback
  }

  stageCache.set(cacheKey, null);
  return null;
}

async function fetchLangWordsSafe(lang: string): Promise<WordTuple[]> {
  if (typeof window === "undefined" || typeof fetch === "undefined") return [];
  const apiLang = mapApiLang(lang);
  if (wordsCache.has(apiLang)) return wordsCache.get(apiLang) ?? [];

  try {
    const res = await fetch(getEffectiveUrl(`/api/words?lang=${encodeURIComponent(apiLang)}&uiLang=ar`));
    if (res.ok) {
      const ct = res.headers.get("content-type") || "";
      if (ct.includes("application/json")) {
        const data = (await res.json()) as WordTuple[];
        if (Array.isArray(data)) {
          wordsCache.set(apiLang, data);
          return data;
        }
      }
    }
  } catch {
    // ignore
  }
  wordsCache.set(apiLang, []);
  return [];
}

function tokenizeSentenceText(sentence: string, lang: string): string[] {
  const clean = sentence.trim();
  if (!clean) return [];
  if (lang === "zh" || lang === "yue" || lang === "ja") {
    // Chunk CJK into short 2–3 character study tokens when no spaces exist
    if (!/\s/.test(clean)) {
      const chars = Array.from(clean);
      const out: string[] = [];
      for (let i = 0; i < chars.length; i += 2) {
        out.push(chars.slice(i, i + 2).join(""));
      }
      return out.length >= 3 ? out : chars;
    }
  }
  const spaceTokens = clean.split(/\s+/).filter(Boolean);
  if (spaceTokens.length >= 3) return spaceTokens;
  return Array.from(clean).slice(0, 8);
}

function buildDynamicExamArtifacts(
  cert: ExamCertSpec,
  stageNumber: number,
  tierCode: string,
  vocab: ExamVocabItem[],
  sentences: ApiStageSentence[],
): {
  grammarDrills: ExamGrammarDrill[];
  sentenceBuilds: ExamSentenceBuildSpec[];
  listeningRapid: ExamListeningBlock;
  listeningExtended: ExamListeningBlock;
  reading: ExamReadingPassage;
  speaking: ExamSpeakingCue[];
  writingPrompts: ExamWritingPrompt[];
} {
  const info = getLangInfo(cert.lang);
  const v0 = vocab[0];
  const v1 = vocab[1 % vocab.length];
  const v2 = vocab[2 % vocab.length];
  const v3 = vocab[3 % vocab.length];
  const v4 = vocab[4 % vocab.length];

  const sList = sentences.length
    ? sentences
    : vocab.slice(0, 5).map((v) => ({
        target: v.contextSentence,
        pron: v.reading,
        gloss: v.contextArabic,
      }));

  const s0 = sList[0] ?? { target: v0.contextSentence, gloss: v0.contextArabic };
  const s1 = sList[1 % sList.length] ?? { target: v1.contextSentence, gloss: v1.contextArabic };
  const s2 = sList[2 % sList.length] ?? { target: v2.contextSentence, gloss: v2.contextArabic };

  const rapidScript = `${s0.target} ${s1.target} ${v2.contextSentence}`;
  const extScript = `${s1.target} ${s2.target} ${v3.contextSentence} ${v4.contextSentence}`;

  const grammarDrills: ExamGrammarDrill[] = [
    {
      category: `${cert.shortName} · الدقة السياقية (${tierCode})`,
      prompt: `اختر المفردة الأدق في السياق الرسمي للغة ${info.name}:`,
      snippet: `${v0.contextArabic} (${v0.arabic})`,
      options: [v0.term, v1.term, v2.term, v3.term].filter((x, i, a) => a.indexOf(x) === i),
      answer: v0.term,
      explanation: `${v0.term} تعني «${v0.arabic}». ${v0.examTip}`,
    },
    {
      category: `${cert.shortName} · التمييز بين المترادفات`,
      prompt: `ما المعنى العربي الدقيق للتعبير "${v1.term}"؟`,
      snippet: v1.contextSentence,
      options: [v1.arabic, v0.arabic, v2.arabic, v4.arabic].filter((x, i, a) => a.indexOf(x) === i),
      answer: v1.arabic,
      explanation: `الاستخدام الصحيح: ${v1.collocation}.`,
    },
  ];

  const sentenceBuilds: ExamSentenceBuildSpec[] = sList.slice(0, 3).map((s) => ({
    arabicMeaning: s.gloss,
    grammarPoint: `${cert.shortName} · ${tierCode}`,
    tokens: tokenizeSentenceText(s.target, cert.lang),
  }));

  const listeningRapid: ExamListeningBlock = {
    title: `${cert.shortName} · استماع سريع (${info.native})`,
    durationLabel: "1:10",
    script: rapidScript,
    keywords: [v0.term, v1.term, v2.term],
    questions: [
      {
        id: `dyn-lr-1-${stageNumber}`,
        subKind: "mcq",
        prompt: `أي عبارة تصف مضمون الجملة الأولى المسموعة: «${s0.target}»؟`,
        options: [s0.gloss, v3.contextArabic, v4.contextArabic, v2.arabic].filter((x, i, a) => a.indexOf(x) === i),
        answer: s0.gloss,
        hint: `ركّز على عبارة ${v0.term} عند الاستماع.`,
        explanation: `الترجمة الدقيقة للجملة المسموعة هي: ${s0.gloss}.`,
      },
      {
        id: `dyn-lr-2-${stageNumber}`,
        subKind: "dictation",
        prompt: `اكتب أو أكمل المصطلح المستهدف الذي سمعته في الجملة: (${v0.arabic})`,
        answer: v0.term,
        acceptedAnswers: [v0.term, v0.reading || v0.term],
        hint: v0.reading ? `النطق: ${v0.reading}` : v0.collocation,
        explanation: `المصطلح الصحيح هو ${v0.term} (${v0.arabic}).`,
        dictationText: v0.term,
      },
    ],
  };

  const listeningExtended: ExamListeningBlock = {
    title: `${cert.shortName} · محاضرة / حوار طويل (${info.native})`,
    durationLabel: "1:45",
    script: extScript,
    keywords: [v1.term, v3.term, v4.term],
    questions: [
      {
        id: `dyn-le-1-${stageNumber}`,
        subKind: "mcq",
        prompt: `وفق التسجيل المطوّل، ما المعنى الموافق للتعبير «${v3.term}»؟`,
        options: [v3.arabic, v0.arabic, v1.arabic, v2.arabic].filter((x, i, a) => a.indexOf(x) === i),
        answer: v3.arabic,
        hint: `استمع إلى: ${v3.contextSentence}`,
        explanation: `${v3.term} يعني «${v3.arabic}» في سياق ${cert.shortName}.`,
      },
      {
        id: `dyn-le-2-${stageNumber}`,
        subKind: "tf",
        prompt: `صحيح أم خطأ: الجملة المسموعة «${s1.target}» تعبّر عن «${s1.gloss}».`,
        options: ["صحيح (True)", "خطأ (False)"],
        answer: "صحيح (True)",
        hint: "طابق الصوت بالترجمة العربية المعتمدة.",
        explanation: `نعم، المعنى الصحيح هو: ${s1.gloss}.`,
      },
    ],
  };

  const reading: ExamReadingPassage = {
    title: `${cert.shortName} Reading · ${info.native} (${tierCode})`,
    subtitle: `القراءة التحليلية الرسمية للمرحلة ${stageNumber}`,
    paragraphs: [
      { label: "A", text: `${s0.target} ${s1.target}` },
      { label: "B", text: `${s2.target} ${v4.contextSentence}` },
    ],
    questions: [
      {
        id: `dyn-rd-1-${stageNumber}`,
        subKind: "mcq",
        prompt: `استناداً إلى الفقرة A، ما معنى الجملة: «${s0.target}»؟`,
        options: [s0.gloss, s1.gloss, v2.contextArabic, v4.contextArabic].filter((x, i, a) => a.indexOf(x) === i),
        answer: s0.gloss,
        paragraphLabel: "A",
        evidenceSentence: s0.target,
        explanation: `الفقرة A تورد الجملة صراحةً ومعناها: ${s0.gloss}.`,
      },
      {
        id: `dyn-rd-2-${stageNumber}`,
        subKind: "vocab_in_context",
        prompt: `في الفقرة B، أي كلمة تعني «${v4.arabic}»؟`,
        options: [v4.term, v0.term, v1.term, v2.term].filter((x, i, a) => a.indexOf(x) === i),
        answer: v4.term,
        paragraphLabel: "B",
        evidenceSentence: v4.contextSentence,
        explanation: `الكلمة المطابقة هي ${v4.term}.`,
      },
    ],
  };

  const speaking: ExamSpeakingCue[] = [
    {
      partLabel: `${cert.shortName} Speaking Task`,
      question: s0.target,
      bullets: [s0.gloss, s1.gloss, `${v0.term} (${v0.arabic})`],
      modelAnswer: `${s0.target} ${s1.target}`,
      keyExpressions: [v0.term, v1.term, v2.term],
    },
  ];

  const writingPrompts: ExamWritingPrompt[] = [
    {
      id: `dyn-wrt-${cert.id}-${stageNumber}`,
      taskLabel: `${cert.shortName} Formal Writing`,
      targetLengthLabel: "100–180 words",
      prompt: `Compose a cohesive response incorporating "${v0.term}" and "${v1.term}" (${v0.arabic} / ${v1.arabic}).`,
      arabicGuide: `اكتب فقرة منظّمة باللغة ${info.name} توظّف فيها ${v0.term} و ${v1.term} بوضوح ودقة.`,
      modelAnswer: `${s0.target} ${s1.target}`,
      rubricChecklist: [`توظيف ${v0.term} في سياق طبيعي`, `سلامة التراكيب للغة ${info.name}`, "الربط المنطقي التام"],
    },
  ];

  return {
    grammarDrills,
    sentenceBuilds,
    listeningRapid,
    listeningExtended,
    reading,
    speaking,
    writingPrompts,
  };
}

function tupleToVocab(tuple: WordTuple, idx: number, lang: string, tierCode: string): ExamVocabItem {
  const [term, pron, gloss, level] = tuple;
  return {
    id: `w-${lang}-${idx}`,
    term,
    reading: pron || undefined,
    toneOrTag: `${tierCode} · L${level || 1}`,
    arabic: gloss,
    collocation: term,
    contextSentence: term,
    contextArabic: gloss,
    examTip: `مفردة معتمدة في المستوى ${tierCode}.`,
  };
}

function mergeStageVocab(
  cert: ExamCertSpec,
  stageNumber: number,
  tierCode: string,
  curatedPool: Omit<ExamVocabItem, "id">[],
  apiStage: ApiPathStageResponse | null,
  langWords: WordTuple[],
): ExamVocabItem[] {
  const rng = createSeededRng(`exam-vocab-${cert.id}-${stageNumber}`);
  const out: ExamVocabItem[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: ExamVocabItem) => {
    const key = item.term.trim().toLowerCase();
    if (!key || !item.arabic.trim() || seen.has(key)) return;
    seen.add(key);
    out.push(item);
  };

  const skipBasicApiInjection = curatedPool.length >= 24;

  // 1. Add stage-unique native words from `/api/path-stage` (skipped when a rich specialized exam bank exists for this cert/language)
  if (!skipBasicApiInjection && apiStage?.words?.length) {
    apiStage.words.forEach((w, idx) => {
      const ex = w.examples?.[0];
      const fallbackSent = apiStage.sentences?.[idx % Math.max(1, apiStage.sentences?.length ?? 0)];
      pushUnique({
        id: `${cert.id}-s${stageNumber}-aw-${idx}`,
        term: w.target,
        reading: w.pron || undefined,
        toneOrTag: `${tierCode} · Stage ${stageNumber}`,
        arabic: w.gloss,
        collocation: w.target,
        contextSentence: ex?.target ?? fallbackSent?.target ?? w.target,
        contextArabic: ex?.gloss ?? fallbackSent?.gloss ?? w.gloss,
        examTip: `مفردة أساسية للمرحلة ${stageNumber} في ${cert.shortName}.`,
      });
    });
  }

  // 2. Inject curated high-stakes exam & workplace terms (IELTS GT Work, TOEIC, OET, TOEFL, CPE, HSK, JLPT...)
  if (curatedPool.length) {
    if (skipBasicApiInjection) {
      const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
      let stride = 7;
      while (curatedPool.length > 1 && gcd(stride, curatedPool.length) !== 1) {
        stride += 1;
      }
      const offset = ((stageNumber - 1) * 5) % curatedPool.length;
      const targetTake = Math.min(16, curatedPool.length);
      for (let i = 0; i < curatedPool.length && out.length < targetTake; i++) {
        const idx = (offset + i * stride) % curatedPool.length;
        const c = curatedPool[idx];
        pushUnique({ ...c, id: `${cert.id}-cur-${idx}-${stageNumber}` });
      }
    } else {
      const rotated = shuffleWithRng(curatedPool, rng);
      const takeCount = Math.min(rotated.length, apiStage?.words?.length ? 6 : 12);
      for (let i = 0; i < takeCount; i++) {
        const c = rotated[i];
        pushUnique({ ...c, id: `${cert.id}-cur-${i}-${stageNumber}` });
      }
    }
  }

  // 3. Slice stage-specific window from `/api/words` (skipped when specialized bank already populated)
  if (!skipBasicApiInjection && out.length < 14 && langWords.length) {
    const offset = ((stageNumber - 1) * 7) % langWords.length;
    for (let i = 0; i < Math.min(20, langWords.length) && out.length < 16; i++) {
      const tuple = langWords[(offset + i) % langWords.length];
      pushUnique(tupleToVocab(tuple, (offset + i) % langWords.length, cert.lang, tierCode));
    }
  }

  // 4. Universal guaranteed seed from LANGUAGES array for Node/offline safety
  const info = getLangInfo(cert.lang);
  if (!skipBasicApiInjection && out.length < 8) {
    info.words.forEach(([w, ar], idx) => {
      pushUnique({
        id: `${cert.id}-base-${idx}`,
        term: w,
        toneOrTag: `${tierCode} · Core`,
        arabic: ar,
        collocation: w,
        contextSentence: `${w} — ${ar}`,
        contextArabic: ar,
        examTip: `الأساس المعتمد في اختبارات ${info.name}.`,
      });
    });
  }

  if (out.length < 8) {
    const synth = buildUniversalFallbackVocab(info.native, info.name, stageNumber);
    synth.forEach((s, idx) => pushUnique({ ...s, id: `${cert.id}-fb-${idx}` }));
  }

  // Always pad at least 8 distinct entries using rotated curated or base items with stage-indexed nuance if needed
  let padIdx = 0;
  while (out.length < 8) {
    const base = out[padIdx % out.length];
    out.push({
      ...base,
      id: `${base.id}-ext-${padIdx}`,
      term: `${base.term} (${padIdx + 1})`,
      arabic: `${base.arabic} · سياق ${padIdx + 1}`,
    });
    padIdx += 1;
  }

  return out.slice(0, 16);
}

export interface ExamStageSummary {
  stageNumber: number;
  tierCode: string;
  tierName: string;
  domainTitle: string;
  domainArabic: string;
}

export function getAllExamStageSummaries(cert: ExamCertSpec): ExamStageSummary[] {
  const bank = getFamilyBankForCert(cert) ?? getWorldLangBank(cert.lang);
  const domains =
    cert.lang === "zh"
      ? HSK_DOMAINS
      : cert.lang === "ja"
        ? JLPT_DOMAINS
        : cert.lang === "ko"
          ? TOPIK_DOMAINS
          : bank?.domains ?? [
              { title: `${cert.shortName} Core Proficiency`, arabic: `إتقان ${cert.shortName} الأساسي` },
              { title: `${cert.shortName} Listening & Reading`, arabic: `الاستماع والقراءة المتقدمة` },
              { title: `${cert.shortName} Academic Mastery`, arabic: `التمكّن الأكاديمي والدرجة القصوى` },
            ];

  const list: ExamStageSummary[] = [];
  for (let s = 1; s <= cert.totalStages; s++) {
    const tier = getExamTierForStage(cert, s);
    const domain = domains[(s - 1) % domains.length];
    list.push({
      stageNumber: s,
      tierCode: tier.code,
      tierName: tier.name,
      domainTitle: domain.title,
      domainArabic: domain.arabic,
    });
  }
  return list;
}

export async function loadExamStage(examId: string, stageNumber: number): Promise<ExamStageBundle> {
  const cert = getExamById(examId);
  if (!cert) {
    throw new Error(`Unknown exam certification: ${examId}`);
  }
  const safeStage = Math.max(1, Math.min(cert.totalStages, Math.floor(stageNumber)));
  const tier = getExamTierForStage(cert, safeStage);
  const mapped0Based = ((safeStage - 1) * 3) % 780;

  const [apiStage, langWords] = await Promise.all([
    fetchPathStageSafe(cert.lang, mapped0Based),
    fetchLangWordsSafe(cert.lang),
  ]);

  const summaries = getAllExamStageSummaries(cert);
  const summary = summaries[safeStage - 1];

  // Mandarin Chinese (HSK 1-9, HSKK, BCT, TOCFL, YCT)
  if (cert.lang === "zh") {
    const vocab = mergeStageVocab(cert, safeStage, tier.code, getHskVocabForStage(safeStage), apiStage, langWords);
    const listeningBlocks = buildHskListeningBlocks(summary.domainArabic, safeStage);
    const reading = buildHskReadingPassage(summary.domainArabic, safeStage);
    return {
      cert,
      stageNumber: safeStage,
      tier,
      domainTitle: summary.domainTitle,
      domainArabic: summary.domainArabic,
      vocab,
      listeningRapid: listeningBlocks[0],
      listeningExtended: listeningBlocks[1],
      reading,
      speaking: HSK_SPEAKING_CUES,
      grammarDrills: HSK_GRAMMAR_DRILLS,
      sentenceBuilds: HSK_SENTENCE_BUILDS,
      writingPrompts: HSK_WRITING_PROMPTS,
    };
  }

  // Japanese (JLPT N5-N1, BJT, EJU, J.TEST, NAT-TEST)
  if (cert.lang === "ja") {
    const vocab = mergeStageVocab(cert, safeStage, tier.code, getJlptVocabForStage(safeStage), apiStage, langWords);
    const blocks = buildJapaneseBlocks(summary.domainArabic, safeStage);
    return {
      cert,
      stageNumber: safeStage,
      tier,
      domainTitle: summary.domainTitle,
      domainArabic: summary.domainArabic,
      vocab,
      listeningRapid: blocks.listening[0],
      listeningExtended: blocks.listening[1] ?? blocks.listening[0],
      reading: blocks.reading,
      speaking: blocks.speaking,
      grammarDrills: JLPT_GRAMMAR_DRILLS,
      sentenceBuilds: JLPT_SENTENCE_BUILDS,
      writingPrompts: blocks.writing,
    };
  }

  // Korean (TOPIK 1-6, KLAT, KIIP, EPS-TOPIK)
  if (cert.lang === "ko") {
    const vocab = mergeStageVocab(cert, safeStage, tier.code, getTopikVocabForStage(safeStage), apiStage, langWords);
    const blocks = buildKoreanBlocks(summary.domainArabic, safeStage);
    return {
      cert,
      stageNumber: safeStage,
      tier,
      domainTitle: summary.domainTitle,
      domainArabic: summary.domainArabic,
      vocab,
      listeningRapid: blocks.listening[0],
      listeningExtended: blocks.listening[1] ?? blocks.listening[0],
      reading: blocks.reading,
      speaking: blocks.speaking,
      grammarDrills: TOPIK_GRAMMAR_DRILLS,
      sentenceBuilds: TOPIK_SENTENCE_BUILDS,
      writingPrompts: blocks.writing,
    };
  }

  // Curated Global Family Banks & All Remaining 44+ World Languages (100% coverage)
  const familyBank = getFamilyBankForCert(cert) ?? getWorldLangBank(cert.lang);
  if (familyBank) {
    const vocab = mergeStageVocab(cert, safeStage, tier.code, familyBank.vocab, apiStage, langWords);
    return {
      cert,
      stageNumber: safeStage,
      tier,
      domainTitle: summary.domainTitle,
      domainArabic: summary.domainArabic,
      vocab,
      listeningRapid: familyBank.listeningRapid(safeStage),
      listeningExtended: familyBank.listeningExtended(safeStage),
      reading: familyBank.reading(safeStage),
      speaking: familyBank.speaking,
      grammarDrills: familyBank.grammarDrills,
      sentenceBuilds: familyBank.sentenceBuilds,
      writingPrompts: familyBank.writingPrompts,
    };
  }

  // Ultimate resilience safety net
  const vocab = mergeStageVocab(cert, safeStage, tier.code, [], apiStage, langWords);
  const dynamic = buildDynamicExamArtifacts(cert, safeStage, tier.code, vocab, apiStage?.sentences ?? []);

  return {
    cert,
    stageNumber: safeStage,
    tier,
    domainTitle: summary.domainTitle,
    domainArabic: summary.domainArabic,
    vocab,
    listeningRapid: dynamic.listeningRapid,
    listeningExtended: dynamic.listeningExtended,
    reading: dynamic.reading,
    speaking: dynamic.speaking,
    grammarDrills: dynamic.grammarDrills,
    sentenceBuilds: dynamic.sentenceBuilds,
    writingPrompts: dynamic.writingPrompts,
  };
}
