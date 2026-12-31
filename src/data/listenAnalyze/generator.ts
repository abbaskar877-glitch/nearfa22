import { createSeededRng, shuffleWithRng } from "../../lib/questions";
import { AVAILABLE_LANGS, getLangInfo } from "../../lib/prefs";
import { IELTS_DOMAINS } from "../ielts/domains";
import { IELTS_ACADEMIC_VOCAB_POOL } from "../ielts/vocabBank";
import {
  EN_ACADEMIC_BANK,
  EN_IELTS_GT_BANK,
  EN_OET_BANK,
  EN_TOEIC_BANK,
} from "../exams/banks/englishCertsBank";
import {
  FRENCH_DEEP_BANK,
  GERMAN_DEEP_BANK,
  ITALIAN_DEEP_BANK,
  PORTUGUESE_DEEP_BANK,
  SPANISH_DEEP_BANK,
} from "../exams/banks/europeanCertsBank";
import {
  ARABIC_DEEP_BANK,
  PERSIAN_DEEP_BANK,
  RUSSIAN_DEEP_BANK,
  TURKISH_DEEP_BANK,
} from "../exams/banks/eurasianMenaCertsBank";
import { JLPT_VOCAB_POOL, TOPIK_VOCAB_POOL } from "../exams/banks/eastAsiaBank";
import { HSK_VOCAB_POOL } from "../exams/banks/hskBank";
import { getWorldLangBank } from "../exams/banks/worldLangsBank";
import { getFlagshipExamForLanguage } from "../exams/catalog";
import { getExaminerForLang, LISTEN_ANALYZE_CHAPTERS } from "./examiner";
import type {
  ListenAnalyzeDifficulty,
  ListenAnalyzeExaminerPersona,
  ListenAnalyzePreWarmTerm,
  ListenAnalyzeQuestion,
  ListenAnalyzeSegment,
  ListenAnalyzeSessionBundle,
  ListenAnalyzeSessionSummary,
} from "./types";

export const LISTEN_ANALYZE_SESSIONS_PER_LANG = 500;
export const LISTEN_ANALYZE_SEGMENTS_PER_SESSION = 10; // 10 × 2 min = 20 min
export const LISTEN_ANALYZE_QUESTIONS_PER_SEGMENT = 20; // 200 questions per 20-min audio
export const LISTEN_ANALYZE_SEGMENT_SECONDS = 120;

interface NormalizedEntry {
  term: string;
  arabic: string;
  collocation: string;
  sentence: string;
  sentenceAr: string;
  tip: string;
}

interface DiscourseTemplates {
  intro: (domain: string, segNum: number) => string;
  bridgeA: string;
  bridgeB: string;
  bridgeC: string;
  conclusion: (term: string) => string;
}

const DISCOURSE_BY_LANG: Record<string, DiscourseTemplates> = {
  en: {
    intro: (domain, n) => `Welcome to segment ${n} of our extended briefing on ${domain}.`,
    bridgeA: "Crucially, analysts emphasise that real-world outcomes rarely follow simplistic forecasts.",
    bridgeB: "Furthermore, when comparing competing evidence across independent studies, a subtle pattern emerges.",
    bridgeC: "Nevertheless, critics caution that overlooking implementation friction can undermine long-term results.",
    conclusion: (t) => `To summarise this section, mastering the concept of ${t} remains essential for full comprehension.`,
  },
  fr: {
    intro: (domain, n) => `Bienvenue dans le segment ${n} de notre analyse approfondie sur ${domain}.`,
    bridgeA: "En effet, les experts soulignent que la réalité dépasse souvent les modèles théoriques.",
    bridgeB: "De plus, lorsqu'on examine les données comparatives, une nuance importante apparaît.",
    bridgeC: "Néanmoins, plusieurs observateurs rappellent qu'une mise en œuvre rapide comporte des risques.",
    conclusion: (t) => `En conclusion de cette partie, la maîtrise de « ${t} » reste indispensable.`,
  },
  de: {
    intro: (domain, n) => `Willkommen zu Abschnitt ${n} unserer ausführlichen Analyse über ${domain}.`,
    bridgeA: "Entscheidend ist dabei, dass praktische Ergebnisse selten einfachen Prognosen entsprechen.",
    bridgeB: "Darüber hinaus zeigt der Vergleich unabhängiger Studien ein differenziertes Gesamtbild.",
    bridgeC: "Dennoch warnen Fachleute davor, strukturelle Hürden bei der Umsetzung zu unterschätzen.",
    conclusion: (t) => `Zusammenfassend bleibt das genaue Verständnis von „${t}“ in diesem Abschnitt zentral.`,
  },
  es: {
    intro: (domain, n) => `Bienvenido al segmento ${n} de nuestro análisis extenso sobre ${domain}.`,
    bridgeA: "De hecho, los especialistas advierten que los efectos reales superan las previsiones iniciales.",
    bridgeB: "Además, al contrastar fuentes independientes surge un patrón especialmente revelador.",
    bridgeC: "Sin embargo, otros analistas insisten en evitar conclusiones apresuradas sin datos verificados.",
    conclusion: (t) => `En resumen, dominar el concepto de «${t}» resulta clave para este segmento.`,
  },
  it: {
    intro: (domain, n) => `Benvenuti al segmento ${n} del nostro approfondimento su ${domain}.`,
    bridgeA: "In effetti, gli esperti osservano che i risultati pratici raramente coincidono con le ipotesi iniziali.",
    bridgeB: "Inoltre, confrontando diverse ricerche emerge un elemento particolarmente significativo.",
    bridgeC: "Tuttavia, occorre valutare attentamente le criticità legate all'applicazione concreta.",
    conclusion: (t) => `In sintesi, comprendere a fondo «${t}» è essenziale per seguire l'argomentazione.`,
  },
  pt: {
    intro: (domain, n) => `Bem-vindo ao segmento ${n} da nossa análise detalhada sobre ${domain}.`,
    bridgeA: "Na prática, os pesquisadores destacam que os impactos reais vão além das projeções simples.",
    bridgeB: "Além disso, ao comparar evidências independentes, surge uma tendência clara.",
    bridgeC: "Contudo, críticos alertam que negligenciar a execução pode comprometer o resultado final.",
    conclusion: (t) => `Em resumo, dominar o termo «${t}» é fundamental nesta etapa do áudio.`,
  },
  ru: {
    intro: (domain, n) => `Добро пожаловать в фрагмент ${n} нашего подробного обзора по теме ${domain}.`,
    bridgeA: "Важно отметить, что практические результаты редко совпадают с упрощёнными прогнозами.",
    bridgeB: "Кроме того, сравнение независимых источников выявляет существенные закономерности.",
    bridgeC: "Тем не менее, эксперты предостерегают от поспешных выводов без проверки данных.",
    conclusion: (t) => `Подводя итог, точное понимание понятия «${t}» играет ключевую роль.`,
  },
  tr: {
    intro: (domain, n) => `${domain} konulu kapsamlı ses analizimizin ${n}. bölümüne hoş geldiniz.`,
    bridgeA: "Uzmanlar, gerçek hayattaki sonuçların çoğu zaman basit tahminlerden ayrıştığını vurgulamaktadır.",
    bridgeB: "Bununla birlikte, bağımsız veriler karşılaştırıldığında dikkat çekici bir eğilim ortaya çıkmaktadır.",
    bridgeC: "Buna rağmen, uygulama aşamasındaki engellerin göz ardı edilmesi uzun vadeli başarıyı zayıflatır.",
    conclusion: (t) => `Özetle bu bölümde «${t}» kavramının doğru anlaşılması büyük önem taşır.`,
  },
  ar: {
    intro: (domain, n) => `مرحباً بكم في المقطع رقم ${n} من التحليل الصوتي المعمّق حول ${domain}.`,
    bridgeA: "في الواقع، يؤكد الباحثون أن النتائج العملية نادراً ما تتطابق مع التقديرات النظرية المبسطة.",
    bridgeB: "فضلاً عن ذلك، تُظهر المقارنة بين الدراسات المستقلة نمطاً دقيقاً يستحق التوقف عنده.",
    bridgeC: "غير أن بعض المحللين يحذّرون من التسرّع في التعميم قبل التحقق من جميع المعطيات.",
    conclusion: (t) => `خلاصة هذا المقطع أن استيعاب مفهوم «${t}» يشكّل ركيزة أساسية للفهم الكامل.`,
  },
  fa: {
    intro: (domain, n) => `به بخش ${n} از تحلیل صوتی جامع درباره ${domain} خوش آمدید.`,
    bridgeA: "در واقع، پژوهشگران تأکید می‌کنند که نتایج عملی به‌ندرت با پیش‌بینی‌های ساده همخوانی دارد.",
    bridgeB: "افزون بر این، مقایسه داده‌های مستقل الگوی مهمی را آشکار می‌سازد.",
    bridgeC: "با این حال، منتقدان هشدار می‌دهند که نادیده گرفتن موانع اجرایی پیامدهای بلندمدت دارد.",
    conclusion: (t) => `در جمع‌بندی، درک دقیق مفهوم «${t}» برای فهم کامل این بخش ضروری است.`,
  },
  zh: {
    intro: (domain, n) => `欢迎收听关于${domain}的第${n}段深度听力分析。`,
    bridgeA: "事实上，研究专家指出，现实结果往往比简单预测更加复杂。",
    bridgeB: "此外，通过对比多项独立研究数据，我们可以发现一个值得关注的趋势。",
    bridgeC: "然而，也有评论人士提醒，忽视执行成本可能会削弱长期效果。",
    conclusion: (t) => `综上所述，准确理解“${t}”这一核心表达是本段的关键。`,
  },
  ja: {
    intro: (domain, n) => `${domain}に関する20分リスニング分析の第${n}パートへようこそ。`,
    bridgeA: "実際、専門家は現場の結果が単純な予測通りには進まない点を強調しています。",
    bridgeB: "さらに、複数の独立したデータを比較すると、重要な傾向が見えてきます。",
    bridgeC: "一方で、実行段階の課題を見落とすと長期的な成果が損なわれるという指摘もあります。",
    conclusion: (t) => `まとめとして、「${t}」の正確な意味と用法を押さえることが不可欠です。`,
  },
  ko: {
    intro: (domain, n) => `${domain}에 관한 심층 듣기 분석 ${n}번째 구간에 오신 것을 환영합니다.`,
    bridgeA: "실제로 전문가들은 현실의 결과가 단순한 예측과 다를 수 있음을 강조합니다.",
    bridgeB: "또한 독립적인 연구 자료를 비교해 보면 중요한 흐름이 드러납니다.",
    bridgeC: "그럼에도 불구하고 실행 과정의 제약을 간과하면 장기적인 성과가 약화될 수 있습니다.",
    conclusion: (t) => `요약하자면, ‘${t}’ 표현을 정확히 이해하는 것이 이번 구간의 핵심입니다.`,
  },
};

const SEGMENT_TITLES: Array<{ title: string; titleAr: string }> = [
  { title: "Opening Thesis & Context", titleAr: "الفكرة الافتتاحية والسياق العام" },
  { title: "Core Terminology in Action", titleAr: "المفاهيم المحورية في السياق" },
  { title: "Historical Background & Shift", titleAr: "الخلفية والتحوّل التاريخي" },
  { title: "Empirical Data & Benchmarks", titleAr: "الأدلة والبيانات المقارنة" },
  { title: "Counter-Arguments & Critique", titleAr: "الحجج المضادة والانتقادات" },
  { title: "Policy & Practical Implications", titleAr: "الآثار العملية والتطبيقية" },
  { title: "Case Comparison & Nuance", titleAr: "مقارنة الحالات والفروق الدقيقة" },
  { title: "Risks, Traps & Limitations", titleAr: "المخاطر والفخاخ التحليلية" },
  { title: "Strategic Synthesis", titleAr: "التركيب والاستنتاج الاستراتيجي" },
  { title: "Final Examiner Summary", titleAr: "الخلاصة النهائية ومعيار التمكّن" },
];

const INTERVIEW_SCENARIOS = [
  "مقابلة لجنة القبول الأكاديمي",
  "جلسة تقييم التوظيف القيادي",
  "مناظرة سياسات عامة أمام خبراء",
  "مقابلة إعلامية مباشرة مع محاور صعب",
  "اجتماع مجلس إدارة وتدقيق قرارات",
  "جلسة دفاع عن دراسة أو أطروحة",
  "مفاوضات شراكة وعقود دولية",
  "امتحان شفهي رسمي أمام ممتحن أول",
];

const EXTRA_DOMAIN_THEMES: Array<{ id: string; title: string; arabic: string }> = [
  { id: "workplace-negotiation", title: "Workplace Negotiation & Leadership", arabic: "التفاوض المهني والقيادة" },
  { id: "digital-economy", title: "Digital Markets & Platform Economics", arabic: "الأسواق الرقمية واقتصاد المنصات" },
  { id: "scientific-ethics", title: "Scientific Integrity & Peer Review", arabic: "النزاهة العلمية والتحكيم البحثي" },
  { id: "global-logistics", title: "Global Logistics & Supply Networks", arabic: "اللوجستيات العالمية وسلاسل الإمداد" },
  { id: "intercultural-comm", title: "Intercultural Communication", arabic: "التواصل بين الثقافات" },
  { id: "healthcare-systems", title: "Preventive Healthcare Systems", arabic: "أنظمة الرعاية الصحية الوقائية" },
  { id: "cognitive-memory", title: "Cognitive Memory & Focus", arabic: "الذاكرة الإدراكية والتركيز" },
  { id: "energy-transition", title: "Clean Energy Infrastructure", arabic: "بنية الطاقة النظيفة" },
  { id: "legal-frameworks", title: "Regulatory & Legal Frameworks", arabic: "الأطر التنظيمية والقانونية" },
  { id: "education-reform", title: "Higher Education Reform", arabic: "إصلاح التعليم العالي" },
];

const ALL_THEMES: Array<{ id: string; title: string; arabic: string }> = [
  ...IELTS_DOMAINS.map((d) => ({ id: d.id, title: d.title, arabic: d.arabic })),
  ...EXTRA_DOMAIN_THEMES,
];

const poolCache = new Map<string, NormalizedEntry[]>();

function normExamVocab(
  list: Array<{
    term: string;
    arabic: string;
    collocation?: string;
    contextSentence?: string;
    contextArabic?: string;
    examTip?: string;
  }>,
): NormalizedEntry[] {
  const seen = new Set<string>();
  const out: NormalizedEntry[] = [];
  for (const item of list) {
    const term = (item.term || "").trim();
    const arabic = (item.arabic || "").trim();
    if (!term || !arabic || seen.has(term.toLowerCase())) continue;
    seen.add(term.toLowerCase());
    out.push({
      term,
      arabic,
      collocation: (item.collocation || term).trim(),
      sentence: (item.contextSentence || term).trim(),
      sentenceAr: (item.contextArabic || arabic).trim(),
      tip: (item.examTip || "انتبه لسياق استخدام هذا المصطلح في المقاطع الطويلة.").trim(),
    });
  }
  return out;
}

function getPoolForLang(langCode: string): NormalizedEntry[] {
  const cached = poolCache.get(langCode);
  if (cached) return cached;

  const base = langCode === "en-gb" ? "en" : langCode;
  let result: NormalizedEntry[] = [];

  if (base === "en") {
    result = normExamVocab([
      ...IELTS_ACADEMIC_VOCAB_POOL.map((v) => ({
        term: v.term,
        arabic: v.arabic,
        collocation: v.collocation,
        contextSentence: v.contextSentence,
        contextArabic: v.arabic,
        examTip: v.examTip,
      })),
      ...EN_IELTS_GT_BANK.vocab,
      ...EN_TOEIC_BANK.vocab,
      ...EN_OET_BANK.vocab,
      ...EN_ACADEMIC_BANK.vocab,
    ]);
  } else if (base === "fr") {
    result = normExamVocab(FRENCH_DEEP_BANK.vocab);
  } else if (base === "de") {
    result = normExamVocab(GERMAN_DEEP_BANK.vocab);
  } else if (base === "es") {
    result = normExamVocab(SPANISH_DEEP_BANK.vocab);
  } else if (base === "it") {
    result = normExamVocab(ITALIAN_DEEP_BANK.vocab);
  } else if (base === "pt") {
    result = normExamVocab(PORTUGUESE_DEEP_BANK.vocab);
  } else if (base === "ru") {
    result = normExamVocab(RUSSIAN_DEEP_BANK.vocab);
  } else if (base === "tr") {
    result = normExamVocab(TURKISH_DEEP_BANK.vocab);
  } else if (base === "ar") {
    result = normExamVocab(ARABIC_DEEP_BANK.vocab);
  } else if (base === "fa") {
    result = normExamVocab(PERSIAN_DEEP_BANK.vocab);
  } else if (base === "zh" || base === "yue") {
    result = normExamVocab(HSK_VOCAB_POOL);
  } else if (base === "ja") {
    result = normExamVocab(JLPT_VOCAB_POOL);
  } else if (base === "ko") {
    result = normExamVocab(TOPIK_VOCAB_POOL);
  } else {
    const worldBank = getWorldLangBank(base);
    if (worldBank && worldBank.vocab.length > 0) {
      result = normExamVocab(worldBank.vocab);
    }
  }

  if (result.length < 8) {
    const info = getLangInfo(langCode);
    const supplemental: NormalizedEntry[] = IELTS_ACADEMIC_VOCAB_POOL.slice(0, 20).map((v) => ({
      term: v.term,
      arabic: v.arabic,
      collocation: v.collocation,
      sentence: `${info.native}: ${v.contextSentence}`,
      sentenceAr: v.arabic,
      tip: v.examTip,
    }));
    result = [...result, ...supplemental];
  }

  poolCache.set(langCode, result);
  return result;
}

function getDiscourse(langCode: string): DiscourseTemplates {
  const base = langCode === "en-gb" ? "en" : langCode;
  if (DISCOURSE_BY_LANG[base]) return DISCOURSE_BY_LANG[base];
  return DISCOURSE_BY_LANG.en;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function uniqueOptions(correct: string, candidates: string[], rng: () => number): string[] {
  const out = new Set<string>([correct]);
  const shuffled = shuffleWithRng(
    candidates.filter(
      (c) => c && c.trim() && c.trim().toLowerCase() !== correct.trim().toLowerCase(),
    ),
    rng,
  );
  for (const c of shuffled) {
    if (out.size >= 4) break;
    out.add(c.trim());
  }
  return shuffleWithRng(Array.from(out), rng);
}

function replaceCaseInsensitive(text: string, target: string, replacement: string): string {
  if (!target.trim()) return text;
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(escaped, "i");
  if (re.test(text)) return text.replace(re, replacement);
  return `${text} (${replacement})`;
}

const summariesCache = new Map<string, ListenAnalyzeSessionSummary[]>();

export function getAllSupportedListenAnalyzeLangs(): string[] {
  return [...AVAILABLE_LANGS];
}

export function getSessionsForLang(langCode: string): ListenAnalyzeSessionSummary[] {
  const cached = summariesCache.get(langCode);
  if (cached) return cached;

  const pool = getPoolForLang(langCode);
  const flagship = getFlagshipExamForLanguage(langCode);
  const list: ListenAnalyzeSessionSummary[] = [];

  for (let i = 1; i <= LISTEN_ANALYZE_SESSIONS_PER_LANG; i++) {
    const chapterIndex = Math.min(4, Math.floor((i - 1) / 100));
    const chapter = LISTEN_ANALYZE_CHAPTERS[chapterIndex];
    const theme = ALL_THEMES[(i - 1) % ALL_THEMES.length];
    const wave = Math.floor((i - 1) / ALL_THEMES.length) + 1;
    const difficulty: ListenAnalyzeDifficulty = chapter.difficulty;
    const startIdx = ((i - 1) * 3) % pool.length;
    const kw = [0, 1, 2, 3].map((k) => pool[(startIdx + k) % pool.length].term);
    const sample = pool[startIdx];
    const scenarioAr = INTERVIEW_SCENARIOS[(i - 1) % INTERVIEW_SCENARIOS.length];

    list.push({
      sessionId: i,
      lang: langCode,
      chapterIndex,
      title: `${theme.title} — Session #${i}`,
      titleAr: `${theme.arabic} · جلسة ${i}${wave > 1 ? ` (دفعة ${wave})` : ""}`,
      domainId: theme.id,
      domainAr: theme.arabic,
      difficulty,
      durationMin: 20,
      segmentCount: LISTEN_ANALYZE_SEGMENTS_PER_SESSION,
      questionsPerSegment: LISTEN_ANALYZE_QUESTIONS_PER_SEGMENT,
      totalQuestions: LISTEN_ANALYZE_SEGMENTS_PER_SESSION * LISTEN_ANALYZE_QUESTIONS_PER_SEGMENT,
      previewText: sample.sentence,
      keywords: kw,
      examBadge: flagship.shortName,
      scenarioAr,
    });
  }

  summariesCache.set(langCode, list);
  return list;
}

function buildSegmentQuestions(opts: {
  langCode: string;
  sessionId: number;
  segmentIndex: number;
  segEntries: NormalizedEntry[];
  allPool: NormalizedEntry[];
  themeAr: string;
  examiner: ListenAnalyzeExaminerPersona;
  rng: () => number;
}): ListenAnalyzeQuestion[] {
  const { langCode, sessionId, segmentIndex, segEntries, allPool, themeAr, examiner, rng } = opts;
  const e0 = segEntries[0];
  const e1 = segEntries[1 % segEntries.length];
  const e2 = segEntries[2 % segEntries.length];
  const e3 = segEntries[3 % segEntries.length];
  const qBase = `la-${langCode}-${sessionId}-${segmentIndex}`;
  const arabicDistractors = allPool.map((x) => x.arabic);
  const termDistractors = allPool.map((x) => x.term);

  const questions: ListenAnalyzeQuestion[] = [];

  // Q1–Q2: Multiple Choice (mcq)
  questions.push({
    id: `${qBase}-q1`,
    number: 1,
    kind: "mcq",
    labelAr: "اختيار من متعدد · المعنى السياقي",
    prompt: `ما المعنى الدقيق للمصطلح المسموع «${e0.term}» ضمن سياق ${themeAr}؟`,
    snippet: e0.sentence,
    options: uniqueOptions(e0.arabic, arabicDistractors, rng),
    answer: e0.arabic,
    keyword: e0.term,
    timeLimitSec: 35,
    explanation: `«${e0.term}» تعني: ${e0.arabic}. ${e0.tip}`,
  });

  questions.push({
    id: `${qBase}-q2`,
    number: 2,
    kind: "mcq",
    labelAr: "اختيار من متعدد · الفكرة المحورية",
    prompt: `أي عبارة تلخّص الرسالة الرئيسية في الموضع الذي ذكر فيه المتحدث «${e1.term}»؟`,
    snippet: e1.sentence,
    options: uniqueOptions(e1.sentenceAr, allPool.map((x) => x.sentenceAr), rng),
    answer: e1.sentenceAr,
    keyword: e1.term,
    timeLimitSec: 40,
    explanation: `المعنى المقصود هو: «${e1.sentenceAr}».`,
  });

  // Q3–Q4: Fill in the blank (fill)
  for (let i = 0; i < 2; i++) {
    const entry = segEntries[i % segEntries.length];
    const blanked = replaceCaseInsensitive(entry.sentence, entry.term, "_______");
    questions.push({
      id: `${qBase}-q${3 + i}`,
      number: 3 + i,
      kind: "fill",
      labelAr: "أكمل الفراغ من المسموع",
      prompt: `أكمل الجملة بالمفردة الدقيقة التي نطقها المتحدث (${entry.arabic}):`,
      snippet: blanked,
      options: uniqueOptions(entry.term, termDistractors, rng),
      answer: entry.term,
      acceptedAnswers: [entry.term.toLowerCase()],
      keyword: entry.term,
      hint: `التلميح: ${entry.collocation}`,
      timeLimitSec: 35,
      explanation: `الكلمة الناقصة هي «${entry.term}» ومعناها «${entry.arabic}».`,
    });
  }

  // Q5–Q6: True / False / Not Given (tfng)
  const wrongMeaning =
    allPool.find((x) => x.term !== e1.term && x.arabic !== e1.arabic)?.arabic || "معنى مخالف تماماً";
  questions.push({
    id: `${qBase}-q5`,
    number: 5,
    kind: "tfng",
    labelAr: "صح / خطأ / غير مذكور",
    prompt: `الممتحن يتحقق: ادّعى المتحدث أن مصطلح «${e1.term}» يعني في هذا السياق «${wrongMeaning}».`,
    options: ["صح (TRUE)", "خطأ (FALSE)", "غير مذكور (NOT GIVEN)"],
    answer: "خطأ (FALSE)",
    keyword: e1.term,
    timeLimitSec: 30,
    explanation: `خطأ! في المقطع، «${e1.term}» يعني «${e1.arabic}» وليس «${wrongMeaning}».`,
  });

  questions.push({
    id: `${qBase}-q6`,
    number: 6,
    kind: "tfng",
    labelAr: "صح / خطأ / غير مذكور",
    prompt: `ذكر المتحدث قراراً رسمياً مُلزماً يدخل حيز التنفيذ في عام 2048 ويلغي كل الدراسات السابقة.`,
    options: ["صح (TRUE)", "خطأ (FALSE)", "غير مذكور (NOT GIVEN)"],
    answer: "غير مذكور (NOT GIVEN)",
    timeLimitSec: 30,
    explanation: `لم يُذكر هذا التاريخ أو القرار في المقطع إطلاقاً — فخ كلاسيكي في اختبارات الاستماع الدولية.`,
  });

  // Q7–Q8: Spot & Correct the Error (error_correction)
  for (let i = 0; i < 2; i++) {
    const entry = segEntries[(i + 1) % segEntries.length];
    const decoy = allPool[(segmentIndex + i + 7) % allPool.length];
    const altered = replaceCaseInsensitive(
      entry.sentence,
      entry.term,
      decoy.term !== entry.term ? decoy.term : "INVALID",
    );
    questions.push({
      id: `${qBase}-q${7 + i}`,
      number: 7 + i,
      kind: "error_correction",
      labelAr: "صحّح الخطأ المقصود",
      prompt: `ورد تحريف مقصود في العبارة التالية. اختر الكلمة الصحيحة التي نطقها المتحدث فعلاً:`,
      alteredStatement: altered,
      options: uniqueOptions(entry.term, [decoy.term, ...termDistractors], rng),
      answer: entry.term,
      keyword: entry.term,
      hint: `ابحث عن المصطلح الذي يعبّر عن: ${entry.arabic}`,
      timeLimitSec: 40,
      explanation: `الخطأ هو استبدال «${entry.term}». التصحيح المطابق للمقطع هو «${entry.term}».`,
    });
  }

  // Q9–Q10: Paraphrase Trap (NEW — authentic Band 8/C1 challenge!)
  const paraCorrect1 = `يتعامل التحليل مع «${e0.arabic}» باعتباره عنصراً مؤثراً يخضع لقيود الواقع والبيانات.`;
  questions.push({
    id: `${qBase}-q9`,
    number: 9,
    kind: "paraphrase_trap",
    labelAr: "فخ إعادة الصياغة",
    prompt: `أي إعادة صياغة تنقل موقف المتحدث حول «${e0.term}» بدقة دون مبالغة أو تحريف؟`,
    snippet: e0.sentence,
    options: shuffleWithRng(
      [
        paraCorrect1,
        `يثبت المتحدث أن «${e0.arabic}» يحل جميع المشكلات بشكل فوري ومطلق دون أي مخاطر.`,
        `يرفض المتحدث فكرة «${e0.arabic}» كلياً ويعتبرها عديمة القيمة في كل السياقات.`,
        `يجزم المتحدث بأن أحداً لم يدرس «${e0.arabic}» من قبل إطلاقاً.`,
      ],
      rng,
    ),
    answer: paraCorrect1,
    keyword: e0.term,
    timeLimitSec: 45,
    explanation: `الصياغة الدقيقة تحافظ على نبرة التحفظ الواقعي وتتجنب التعميم المطلق مثل (دائماً / مطلقاً / كلياً).`,
  });

  const paraCorrect2 = `تتطلب الاستفادة من «${e2.arabic}» توازناً بين الأدلة المقارنة وتفادي الأخطاء التنفيذية.`;
  questions.push({
    id: `${qBase}-q10`,
    number: 10,
    kind: "paraphrase_trap",
    labelAr: "فخ إعادة الصياغة المتقدمة",
    prompt: `اختر البديل الأقرب للمعنى الضمني بشأن «${e2.term}» في سياق المقطع:`,
    options: shuffleWithRng(
      [
        paraCorrect2,
        `التقيد الحرفي بالنظريات دون مقارنة البيانات يضمن النجاح الدائم.`,
        `لا توجد أي صلة بين «${e2.arabic}» والنتائج طويلة المدى.`,
        `أخطاء التنفيذ لا تؤثر نهائياً على جودة النتائج العملية.`,
      ],
      rng,
    ),
    answer: paraCorrect2,
    keyword: e2.term,
    timeLimitSec: 45,
    explanation: `تعتمد الأسئلة العليا على الربط بين الأدلة المقارنة والقيود العملية لا على التبسيط المخل.`,
  });

  // Q11–Q12: Audio Dictation (dictation)
  for (let i = 0; i < 2; i++) {
    const entry = segEntries[(i + 2) % segEntries.length];
    questions.push({
      id: `${qBase}-q${11 + i}`,
      number: 11 + i,
      kind: "dictation",
      labelAr: "إملاء سمعي دقيق",
      prompt: `استمع جيداً واكتب المصطلح الذي نُطق في المقطع والذي يعني «${entry.arabic}»:`,
      answer: entry.term,
      acceptedAnswers: [
        entry.term.toLowerCase(),
        entry.term.replace(/[.,;:!?]/g, "").toLowerCase(),
      ],
      keyword: entry.term,
      hint: `يبدأ بـ «${entry.term.slice(0, 2)}…» (${entry.term.length} حرف)`,
      timeLimitSec: 45,
      explanation: `الإملاء الدقيق هو: «${entry.term}».`,
    });
  }

  // Q13–Q14: Sequence Ordering (sequence)
  const correctOrder1 = `${e0.term} ← ${e1.term} ← ${e2.term}`;
  questions.push({
    id: `${qBase}-q13`,
    number: 13,
    kind: "sequence",
    labelAr: "الترتيب المنطقي للأفكار",
    prompt: `بأي ترتيب وردت المصطلحات التالية داخل هذا المقطع (من البداية إلى النهاية)؟`,
    options: uniqueOptions(
      correctOrder1,
      [
        `${e2.term} ← ${e0.term} ← ${e1.term}`,
        `${e1.term} ← ${e2.term} ← ${e0.term}`,
        `${e0.term} ← ${e2.term} ← ${e1.term}`,
      ],
      rng,
    ),
    answer: correctOrder1,
    timeLimitSec: 35,
    explanation: `الترتيب الزمني الدقيق في المقطع هو: ${correctOrder1}.`,
  });

  const correctOrder2 = `مقدمة السياق ← ${e1.arabic.slice(0, 18)} ← استدراك نقدي ← الخلاصة`;
  questions.push({
    id: `${qBase}-q14`,
    number: 14,
    kind: "sequence",
    labelAr: "الهيكل الخطابي للمقطع",
    prompt: `كيف تدرّجت حجة المتحدث خلال الدقيقتين؟`,
    options: uniqueOptions(
      correctOrder2,
      [
        `الخلاصة ← مقدمة السياق ← استدراك نقدي ← ${e1.arabic.slice(0, 18)}`,
        `استدراك نقدي ← الخلاصة ← مقدمة السياق ← ${e1.arabic.slice(0, 18)}`,
        `قصة شخصية ← إعلان تجاري ← إنهاء مفاجئ`,
      ],
      rng,
    ),
    answer: correctOrder2,
    timeLimitSec: 40,
    explanation: `اتّبع المتحدث البنية الأكاديمية القياسية: تمهيد ثم محور ثم استدراك ثم خلاصة.`,
  });

  // Q15: Speaker Tone (tone)
  questions.push({
    id: `${qBase}-q15`,
    number: 15,
    kind: "tone",
    labelAr: "نبرة المتحدث وموقفه",
    prompt: `كيف تصف موقف المتحدث ونبرته عند عرض الفروقات في البيانات؟`,
    options: shuffleWithRng(
      [
        "تحليلية متوازنة وحذرة من التعميم",
        "انفعالية هجومية ترفض كل الأدلة",
        "ساخرة وغير مهتمة بالموضوع",
        "دعائية تبالغ في الوعود المطلقة",
      ],
      rng,
    ),
    answer: "تحليلية متوازنة وحذرة من التعميم",
    timeLimitSec: 30,
    explanation: `يوازن المتحدث بين الأدلة والمخاطر التنفيذية دون انحياز انفعالي.`,
  });

  // Q16–Q17: Interviewer Interruption & Follow-Up (NEW — live board exam tension!)
  const followCorrect1 = `الاعتراف بالمخاطر التنفيذية وربط الرأي بدليل مقارن حول «${e0.arabic}» وتجنّب الجزم المطلق.`;
  questions.push({
    id: `${qBase}-q16`,
    number: 16,
    kind: "interviewer_followup",
    labelAr: "مقاطعة الممتحن المباشرة",
    interviewerLine: examiner.interruptLineAr,
    prompt: `قاطعك الممتحن (${examiner.name}) فجأة بخصوص «${e0.term}». أي رد يُثبت تماسكك وحضورك في المقابلة؟`,
    options: shuffleWithRng(
      [
        followCorrect1,
        `التمسك بالرأي بصوت مرتفع وتكرار نفس الجملة دون أي دليل إضافي.`,
        `القول إن المقطع غير واضح والانتقال إلى موضوع شخصي خارج النقاش.`,
        `الموافقة العمياء على اعتراض الممتحن والتراجع الكامل عن الفكرة.`,
      ],
      rng,
    ),
    answer: followCorrect1,
    keyword: e0.term,
    timeLimitSec: 45,
    explanation: `في المقابلات الحقيقية، الممتحن يختبر مرونتك تحت الضغط: اعترف بالاستدراك ثم أعد ربط إجابتك بالدليل السمعي.`,
  });

  const followCorrect2 = `توضيح التوازن بين الجانب النظري وواقع التنفيذ عند مناقشة «${e3.arabic}».`;
  questions.push({
    id: `${qBase}-q17`,
    number: 17,
    kind: "interviewer_followup",
    labelAr: "سؤال المتابعة الضاغط",
    interviewerLine: `ممتاز، لكن ما أضعف نقطة قد يستغلها منتقدو الطرح حول «${e3.term}»؟`,
    prompt: `اختر الإجابة الأكثر إقناعاً للجنة التقييم عند توجيه هذا السؤال المحرج:`,
    options: shuffleWithRng(
      [
        followCorrect2,
        `ادّعاء عدم وجود أي نقطة ضعف على الإطلاق لأن الفكرة مثالية.`,
        `الانسحاب من الإجابة وترك القرار للمستمع وحده دون تحليل.`,
        `توجيه اللوم للجهات الأخرى بدلاً من معالجة الحجة المطروحة.`,
      ],
      rng,
    ),
    answer: followCorrect2,
    keyword: e3.term,
    timeLimitSec: 45,
    explanation: `تُكافئ لجان التقييم العليا المرشّح الذي يستبق الحجة المضادة ويشرح التوازن بوضوح وهدوء.`,
  });

  // Q18: Live Interview Spoken / Typed Response (NEW — microphone + rubric!)
  questions.push({
    id: `${qBase}-q18`,
    number: 18,
    kind: "interview_response",
    labelAr: "مقابلة حية (تحدث أو اكتب)",
    interviewerLine: examiner.greetingAr,
    prompt: `ردّ الآن كما لو كنت أمام اللجنة مباشرةً: ما رأيك في طرح المتحدث حول «${e0.term}» و«${e1.term}»؟ (استخدم المصطلحين أو أحدهما مع رابط منطقي مثل however / néanmoins / ومع ذلك)`,
    rubricKeywords: [e0.term, e1.term, e2.term],
    answer: `${e0.term} — ${e1.term}`,
    keyword: e0.term,
    hint: `حاول دمج: «${e0.collocation}» أو «${e1.collocation}» مع عبارة استدراك وتبرير عملي.`,
    timeLimitSec: 60,
    explanation: `يتم تقييم إجابتك بمعيار المقابلة الحقيقية: توظيف المصطلحات (40%)، الروابط الحجاجية (25%)، العمق (20%)، وبنية الجملة (15%).`,
  });

  // Q19: Executive Summary Write (NEW — compact synthesis + rubric!)
  questions.push({
    id: `${qBase}-q19`,
    number: 19,
    kind: "summary_write",
    labelAr: "تلخيص تحريري مضغوط",
    prompt: `اكتب ملخصاً من جملة أو جملتين للمقطع المسموع يضمّ اثنين من المصطلحات التالية: ${segEntries
      .slice(0, 3)
      .map((e) => `«${e.term}»`)
      .join("، ")}.`,
    rubricKeywords: segEntries.slice(0, 3).map((e) => e.term),
    answer: `${e0.term} · ${e1.term}`,
    keyword: e1.term,
    hint: `اجمع بين الفكرة الرئيسية والاستدراك في نهاية المقطع باستخدام رابط مثل although / رغم / غير أن.`,
    timeLimitSec: 60,
    explanation: `التلخيص المضغوط يختبر قدرتك على استخلاص الجوهر دون حشو — وهو عنصر حاسم في اختبارات DALF وHSK 6 وIELTS وTOEFL.`,
  });

  // Q20: Interactive Match 4 Key Terms with Arabic Meanings (match)
  const uniqueMatch: NormalizedEntry[] = [];
  const seenMatch = new Set<string>();
  for (const m of [...segEntries, ...allPool]) {
    if (seenMatch.has(m.term.toLowerCase())) continue;
    seenMatch.add(m.term.toLowerCase());
    uniqueMatch.push(m);
    if (uniqueMatch.length >= 4) break;
  }

  questions.push({
    id: `${qBase}-q20`,
    number: 20,
    kind: "match",
    labelAr: "مطابقة المصطلحات بالمعاني",
    prompt: `طابق كل مصطلح ورد في هذا المقطع بمعناه العربي الدقيق:`,
    matchPairs: uniqueMatch.map((m) => ({ left: m.term, right: m.arabic })),
    answer: uniqueMatch.map((m) => `${m.term}=${m.arabic}`).join("|"),
    timeLimitSec: 45,
    explanation: `المطابقات الصحيحة هي: ${uniqueMatch.map((m) => `${m.term} (${m.arabic})`).join(" · ")}.`,
  });

  return questions;
}

const sessionBundleCache = new Map<string, ListenAnalyzeSessionBundle>();

export function buildListenAnalyzeSession(
  langCode: string,
  sessionId: number,
): ListenAnalyzeSessionBundle {
  const safeId = Math.max(1, Math.min(LISTEN_ANALYZE_SESSIONS_PER_LANG, Math.floor(sessionId)));
  const cacheKey = `${langCode}:${safeId}`;
  const cached = sessionBundleCache.get(cacheKey);
  if (cached) return cached;

  const summaries = getSessionsForLang(langCode);
  const summary = summaries[safeId - 1];
  const allPool = getPoolForLang(langCode);
  const discourse = getDiscourse(langCode);
  const flagship = getFlagshipExamForLanguage(langCode);
  const examiner = getExaminerForLang(langCode);

  const segments: ListenAnalyzeSegment[] = [];

  for (let sIdx = 0; sIdx < LISTEN_ANALYZE_SEGMENTS_PER_SESSION; sIdx++) {
    const rng = createSeededRng(`${langCode}:la:${safeId}:seg:${sIdx}`);
    const baseOffset = (safeId * 7 + sIdx * 4) % allPool.length;
    const segEntries: NormalizedEntry[] = [];
    for (let k = 0; k < 4; k++) {
      segEntries.push(allPool[(baseOffset + k) % allPool.length]);
    }

    const segTitleMeta = SEGMENT_TITLES[sIdx];
    const startSec = sIdx * LISTEN_ANALYZE_SEGMENT_SECONDS;
    const endSec = startSec + LISTEN_ANALYZE_SEGMENT_SECONDS;
    const timeLabel = `${formatClock(startSec)} – ${formatClock(endSec)}`;

    const script = [
      discourse.intro(summary.domainAr, sIdx + 1),
      segEntries[0].sentence,
      discourse.bridgeA,
      segEntries[1].sentence,
      discourse.bridgeB,
      segEntries[2].sentence,
      discourse.bridgeC,
      segEntries[3].sentence,
      discourse.conclusion(segEntries[0].term),
    ].join(" ");

    const arabicSummary = `يغطي هذا المقطع (${timeLabel}) محور «${segTitleMeta.titleAr}» ضمن سيناريو ${summary.scenarioAr}.`;

    const preWarmTerms: ListenAnalyzePreWarmTerm[] = segEntries.map((e) => ({
      term: e.term,
      arabic: e.arabic,
      collocation: e.collocation,
      tip: e.tip,
    }));

    const questions = buildSegmentQuestions({
      langCode,
      sessionId: safeId,
      segmentIndex: sIdx,
      segEntries,
      allPool,
      themeAr: summary.domainAr,
      examiner,
      rng,
    });

    segments.push({
      index: sIdx,
      startSec,
      endSec,
      timeLabel,
      title: segTitleMeta.title,
      titleAr: segTitleMeta.titleAr,
      script,
      arabicSummary,
      keywords: segEntries.map((e) => e.term),
      preWarmTerms,
      questions,
    });
  }

  const bundle: ListenAnalyzeSessionBundle = {
    ...summary,
    ttsLang: flagship.ttsLang,
    examiner,
    segments,
  };

  sessionBundleCache.set(cacheKey, bundle);
  return bundle;
}
