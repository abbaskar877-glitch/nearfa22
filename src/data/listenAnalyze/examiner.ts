import type {
  ListenAnalyzeChapterMeta,
  ListenAnalyzeExaminerPersona,
  ListenAnalyzeQuestion,
} from "./types";

export const LISTEN_ANALYZE_CHAPTERS: ListenAnalyzeChapterMeta[] = [
  {
    index: 0,
    titleAr: "المستوى 1 · التأسيس والاستيعاب المباشر",
    subtitleAr: "التسجيلات 1–100 · أفكار رئيسية، مفردات سياقية، وإملاء دقيق",
    difficulty: "B1–B2",
    startSession: 1,
    endSession: 100,
  },
  {
    index: 1,
    titleAr: "المستوى 2 · الاستدلال وكشف الفخاخ",
    subtitleAr: "التسجيلات 101–200 · إعادة الصياغة الخادعة وتصحيح الأخطاء الدقيقة",
    difficulty: "B2",
    startSession: 101,
    endSession: 200,
  },
  {
    index: 2,
    titleAr: "المستوى 3 · المقابلات المهنية والتفاوض",
    subtitleAr: "التسجيلات 201–300 · ضغط الأسئلة الحية والرد الدبلوماسي المتوازن",
    difficulty: "B2–C1",
    startSession: 201,
    endSession: 300,
  },
  {
    index: 3,
    titleAr: "المستوى 4 · المناظرات الأكاديمية واللجان",
    subtitleAr: "التسجيلات 301–400 · مقاطعات الممتحن وتفكيك الحجج المضادة",
    difficulty: "C1",
    startSession: 301,
    endSession: 400,
  },
  {
    index: 4,
    titleAr: "المستوى 5 · محاكاة الممتحن الأعلى",
    subtitleAr: "التسجيلات 401–500 · أصعب جلسات الاستنتاج والتلخيص والمقابلة الصارمة",
    difficulty: "C1–C2",
    startSession: 401,
    endSession: 500,
  },
];

const EXAMINER_BY_LANG: Record<string, ListenAnalyzeExaminerPersona> = {
  en: {
    name: "Dr. Elena Vance",
    roleAr: "ممتحنة أولى · لجنة التقييم الدولي",
    accentNoteAr: "نبرة أكاديمية بريطانية/دولية",
    greetingAr: "أهلاً بك في جلسة التقييم. استمع بتركيز لأنني سأقاطعك بأسئلة تحليلية دقيقة بعد كل دقيقتين.",
    interruptLineAr: "لحظة من فضلك — هل يمكن أن تدعم هذا الادعاء بالدليل الدقيق الذي ورد في المقطع؟",
    initials: "EV",
  },
  zh: {
    name: "Prof. Lin Wei (林伟)",
    roleAr: "رئيس لجنة اختبار HSK 7–9",
    accentNoteAr: "نطق الماندرين القياسي الرسمي",
    greetingAr: "مرحباً بك في المقابلة الرسمية. ركّز على النغمات والروابط المنطقية — سأختبر فهمك العميق دون رحمة.",
    interruptLineAr: "توقف قليلاً — يبدو أن هناك فارقاً دقيقاً بين المعنى الظاهري وما قصده المتحدث فعلاً.",
    initials: "LW",
  },
  fr: {
    name: "Mme Claire Moreau",
    roleAr: "عضوة لجنة DALF C1/C2",
    accentNoteAr: "فرنسية أكاديمية واضحة",
    greetingAr: "مرحباً بك. هذه مقابلة جادة لتقييم التحليل والحجاج — لا تكتفِ بالحفظ الحرفي.",
    interruptLineAr: "عذراً على المقاطعة — ما الاستدراك الذي أضافه المتحدث قبل خلاصة الفقرة؟",
    initials: "CM",
  },
  de: {
    name: "Dr. Lukas Weber",
    roleAr: "ممتحن معتمد · Goethe / TestDaF",
    accentNoteAr: "ألمانية معيارية رسمية",
    greetingAr: "أهلاً بك في غرفة الامتحان. استمع جيداً لبنية الجمل المعقدة وموضع الأفعال قبل الرد.",
    interruptLineAr: "سؤال مباشر: أي شرط أساسي قيّد به المتحدث رأيه في نهاية هذا الجزء؟",
    initials: "LW",
  },
  es: {
    name: "Dra. Sofía Morales",
    roleAr: "ممتحنة عليا · DELE C1/C2",
    accentNoteAr: "إسبانية أكاديمية متزنة",
    greetingAr: "مرحباً بك. أريد منك استيعاب النبرة الضمنية والتمييز بين الحقائق والآراء.",
    interruptLineAr: "توقف لحظة — كيف يرد المتحدث على النقد الموجّه لهذه الفكرة؟",
    initials: "SM",
  },
  ja: {
    name: "Prof. Kenji Takahashi",
    roleAr: "لجنة التقييم المتقدم · JLPT N1",
    accentNoteAr: "يابانية رسمية بصيغة التهذيب العالي",
    greetingAr: "أهلاً بك. انتبه للتحفظات اللغوية غير المباشرة في خطاب المتحدث قبل اختيار الإجابة.",
    interruptLineAr: "اسمح لي بالتدخل: ما الموقف الضمني خلف هذه العبارة المترددة؟",
    initials: "KT",
  },
  ko: {
    name: "Dr. Min-ji Park",
    roleAr: "مقيّمة رسمية · TOPIK II (6급)",
    accentNoteAr: "كورية أكاديمية معيارية",
    greetingAr: "مرحباً بك في التقييم الشفهي والسمعي. ركّز على تسلسل السبب والنتيجة.",
    interruptLineAr: "لحظة — أي تفصيل دقيق يتعارض مع الفرضية التي ذكرتها؟",
    initials: "MP",
  },
  ar: {
    name: "د. طارق المنصور",
    roleAr: "عضو لجنة الكفاءة العليا للعربية",
    accentNoteAr: "فصحى أكاديمية معاصرة",
    greetingAr: "أهلاً بك. سأقيس دقتك في التقاط الدلالات السياقية والردّ بأسلوب حجاجي رصين.",
    interruptLineAr: "مهلاً — أين موضع التحفّظ في كلام المتحدث، وهل يؤيد الفكرة بإطلاق؟",
    initials: "طم",
  },
};

export function getExaminerForLang(langCode: string): ListenAnalyzeExaminerPersona {
  const base = langCode === "en-gb" ? "en" : langCode.split("-")[0];
  return (
    EXAMINER_BY_LANG[base] ?? {
      name: "Dr. Martin Keller",
      roleAr: "ممتحن دولي معتمد · لجنة الكفاءة",
      accentNoteAr: "نبرة رسمية واضحة بسرعة طبيعية",
      greetingAr: "أهلاً بك في جلسة الاستماع والمقابلة. استمع للمقطع كاملاً ثم أجب بدقة وهدوء تحت الضغط.",
      interruptLineAr: "لحظة من فضلك — هل يمكنك التمييز بين ما قيل فعلاً وما تم افتراضه خارج النص؟",
      initials: "MK",
    }
  );
}

const DISCOURSE_MARKERS = [
  "however", "nevertheless", "although", "whereas", "furthermore", "consequently",
  "moreover", "therefore", "overall", "despite", "while", "balanced", "evidence",
  "néanmoins", "toutefois", "cependant", "bien que", "en revanche",
  "jedoch", "dennoch", "obwohl", "darüber hinaus", "zusammenfassend",
  "sin embargo", "aunque", "además", "no obstante",
  "ومع ذلك", "غير أن", "بينما", "بالإضافة", "بالتالي", "رغم", "من جهة", "في المقابل", "بناءً على",
  "然而", "但是", "尽管", "因此", "此外", "不仅",
  "しかし", "ただし", "一方で", "したがって",
  "하지만", "그러나", "따라서", "비록",
];

export interface RubricEvaluation {
  score: number; // 0..100
  passed: boolean;
  bandLabel: string;
  keywordScore: number; // 0..40
  discourseScore: number; // 0..25
  depthScore: number; // 0..20
  structureScore: number; // 0..15
  matchedKeywords: string[];
  missedKeywords: string[];
  feedbackAr: string;
}

export function evaluateInterviewResponse(
  answerText: string,
  requiredKeywords: string[],
): RubricEvaluation {
  const clean = answerText.trim();
  const lower = clean.toLowerCase();
  const words = clean.split(/\s+/).filter(Boolean);

  const uniqueReq = Array.from(new Set(requiredKeywords.map((k) => k.trim()).filter(Boolean)));
  const matchedKeywords = uniqueReq.filter((k) => lower.includes(k.toLowerCase()));
  const missedKeywords = uniqueReq.filter((k) => !lower.includes(k.toLowerCase()));

  const keywordRatio = uniqueReq.length > 0 ? matchedKeywords.length / Math.min(uniqueReq.length, 2) : 0;
  const keywordScore = Math.min(40, Math.round(keywordRatio * 40));

  const markerHits = DISCOURSE_MARKERS.filter((m) => lower.includes(m.toLowerCase())).length;
  const discourseScore = Math.min(25, markerHits > 0 ? 13 + Math.min(2, markerHits - 1) * 6 : 0);

  // Support both spaced languages and CJK compact characters
  const effectiveLen = words.length > 2 ? words.length : Math.floor(clean.length / 4);
  const depthScore =
    effectiveLen >= 18 ? 20 : effectiveLen >= 10 ? 15 : effectiveLen >= 5 ? 9 : effectiveLen > 0 ? 4 : 0;

  const hasPunctuation = /[.,;!?،؛]/.test(clean);
  const structureScore = clean.length >= 25 && hasPunctuation ? 15 : clean.length >= 16 ? 10 : clean.length > 0 ? 5 : 0;

  const score = Math.min(100, keywordScore + discourseScore + depthScore + structureScore);
  const passed = score >= 55;
  const bandLabel =
    score >= 90 ? "C2 / Band 9.0" :
    score >= 78 ? "C1+ / Band 8.0" :
    score >= 65 ? "C1 / Band 7.5" :
    score >= 52 ? "B2+ / Band 6.5" :
    "B1–B2 / يحتاج تعميقاً";

  let feedbackAr = "";
  if (score >= 82) {
    feedbackAr = "أداء مقابلة استثنائي! دمجت المصطلحات المستهدفة مع روابط حجاجية متزنة وصياغة واثقة.";
  } else if (score >= 55) {
    feedbackAr = `إجابة مقبولة وجيدة.${missedKeywords.length ? ` لرفع درجتك حاول توظيف: ${missedKeywords.slice(0, 2).join("، ")}.` : ""}`;
  } else {
    feedbackAr = `إجابتك قصيرة أو ينقصها الربط والمصطلح المسموع. اذكر على الأقل مصطلحاً من (${uniqueReq.slice(0, 2).join("، ")}) واستخدم رابط تضاد أو نتيجة (مثل however / ومع ذلك).`;
  }

  return {
    score,
    passed,
    bandLabel,
    keywordScore,
    discourseScore,
    depthScore,
    structureScore,
    matchedKeywords,
    missedKeywords,
    feedbackAr,
  };
}

export interface ExaminerVerdict {
  overallPct: number;
  bandLabel: string;
  listeningPct: number;
  trapsPct: number;
  interviewPct: number;
  vocabPct: number;
  adviceAr: string;
}

export function computeExaminerVerdict(
  questions: ListenAnalyzeQuestion[],
  graded: Record<string, { correct: boolean }>,
): ExaminerVerdict {
  const bucketPct = (kinds: string[]) => {
    const subset = questions.filter((q) => kinds.includes(q.kind));
    if (!subset.length) return 0;
    const ok = subset.filter((q) => graded[q.id]?.correct).length;
    return Math.round((ok / subset.length) * 100);
  };

  const listeningPct = bucketPct(["mcq", "sequence", "tone"]);
  const trapsPct = bucketPct(["tfng", "error_correction", "paraphrase_trap"]);
  const interviewPct = bucketPct(["interview_response", "interviewer_followup", "summary_write"]);
  const vocabPct = bucketPct(["fill", "dictation", "match"]);

  const totalOk = questions.filter((q) => graded[q.id]?.correct).length;
  const overallPct = questions.length ? Math.round((totalOk / questions.length) * 100) : 0;

  const bandLabel =
    overallPct >= 92 ? "Band 9.0 · C2" :
    overallPct >= 82 ? "Band 8.0–8.5 · C1+" :
    overallPct >= 70 ? "Band 7.0–7.5 · C1" :
    overallPct >= 55 ? "Band 6.0–6.5 · B2" :
    "Band 5.0–5.5 · B1";

  const axes = [
    { key: "listening", pct: listeningPct, advice: "ركز على التقاط الفكرة الكلية وتسلسل الروابط قبل التفاصيل الصغيرة." },
    { key: "traps", pct: trapsPct, advice: "احذر من المبالغات والتعميم المطلق في أسئلة صح/خطأ وإعادة الصياغة." },
    { key: "interview", pct: interviewPct, advice: "تدرّب في وضع «المقابلة الصارمة» على الرد المتوازن مع ذكر دليل من المقطع." },
    { key: "vocab", pct: vocabPct, advice: "راجع بطاقة المفردات التمهيدية قبل التشغيل وحاول كتابة الكلمات أثناء الاستماع." },
  ].sort((a, b) => a.pct - b.pct);

  return {
    overallPct,
    bandLabel,
    listeningPct,
    trapsPct,
    interviewPct,
    vocabPct,
    adviceAr: axes[0].advice,
  };
}
