import { GoogleGenAI } from "@google/genai";

export interface TeacherNaInputLine {
  en: string;
  ar?: string;
  pron?: string;
  startSec?: number;
  endSec?: number;
}

export interface TeacherNaChalkWord {
  word: string;
  pronAr: string;
  meaningAr: string;
  contextNoteAr: string;
  exampleTarget: string;
  exampleAr: string;
  wordSpeakAr?: string;
}

export interface TeacherNaQuiz {
  questionAr: string;
  options: string[];
  correctIndex: number;
  praiseAr: string;
  explainAr: string;
}

export interface TeacherNaLesson {
  chalkboardTitle: string;
  greetingAr: string;
  words: TeacherNaChalkWord[];
  quiz: TeacherNaQuiz;
  discussionStarterAr: string;
  spokenScriptAr: string;
}

export interface TeacherNaDiscussReply {
  replyAr: string;
  highlightWord: string;
  followUpQuestionAr: string;
  mood: "explaining" | "asking" | "celebrating";
}

let cachedAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error("MISSING_GEMINI_API_KEY");
    (err as Error & { code?: string }).code = "MISSING_GEMINI_API_KEY";
    throw err;
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
  }
  return cachedAi;
}

function getTargetLanguageLabel(lang: string): string {
  const base = (lang || "en").trim().toLowerCase().split("-")[0];
  const map: Record<string, string> = {
    en: "الإنجليزية (English)",
    fr: "الفرنسية (French)",
    es: "الإسبانية (Spanish)",
    de: "الألمانية (German)",
    it: "الإيطالية (Italian)",
    pt: "البرتغالية (Portuguese)",
    ja: "اليابانية (Japanese)",
    ko: "الكورية (Korean)",
    zh: "الصينية (Chinese)",
    tr: "التركية (Turkish)",
    ru: "الروسية (Russian)",
    fa: "الفارسية (Persian)",
    hi: "الهندية (Hindi)",
    ar: "العربية",
  };
  return map[base] || base.toUpperCase();
}

export function buildTeacherNaSpokenScript(lesson: Omit<TeacherNaLesson, "spokenScriptAr">): string {
  const intro =
    lesson.greetingAr?.trim() || "مرحبا، خلونا نراجع أهم الكلمات اللي انحجت بهذا المقطع على السبورة.";
  const wordSnippets = lesson.words
    .slice(0, 3)
    .map((w, idx) => {
      if (w.wordSpeakAr?.trim()) return w.wordSpeakAr.trim();
      const ordinals = ["أول تعبير", "ثاني كلمة", "ثالث تعبير"];
      const prefix = ordinals[idx] || "كلمة ثانية";
      return `${prefix} عدنا هو: ${w.word}، ومعناها: ${w.meaningAr}. ${w.contextNoteAr}`;
    })
    .join(" ");
  const quizLine = lesson.quiz?.questionAr
    ? `هسة سؤال بسيط حتى نثبت المعنى: ${lesson.quiz.questionAr}`
    : "";
  return [intro, wordSnippets, quizLine].filter(Boolean).join(" ").trim();
}

const IRAQI_STYLE_RULES = `الشخصية والأسلوب (إلزامي 100%):
- أنتِ "الأستاذة نا"، أستاذة لغات عراقية مثقفة، رصينة، هادئة، وواضحة جداً بالشرح.
- تكلّمي باللهجة العراقية البغدادية الطبيعية والمحترمة (مثل أستاذة جامعية عراقية محبوبة تشرح لطلابها بوضوح وبساطة: شوفوا هنا، هاي الكلمة معناها، من نريد نكول، لاحظوا شلون انقرت، هسة ننتقل للكلمة الثانية، عاشت إيدكم، جواب مضبوط).
- ممنوع نهائياً التفاهة أو المبالغة أو التصنّع أو الألفاظ الطفولية والمبتذلة: لا تستعملي أبداً عبارات مثل "يا بطل"، "يا مبدع"، "يا عبقري"، "واوو"، "خرافي"، "رهيب"، "يا سلام"، ولا تكثري علامات التعجب، ولا تستعملي ألفاظ سوقية عشوائية. خلي كلامج مرتب، طبيعي، ذكي، ومباشر بدون حشو.`;

export async function generateTeacherNaLesson(opts: {
  title: string;
  lang: string;
  uiLang?: string;
  windowStartSec: number;
  windowEndSec: number;
  lines: TeacherNaInputLine[];
}): Promise<TeacherNaLesson> {
  const ai = getAiClient();
  const targetLangName = getTargetLanguageLabel(opts.lang);

  const cleanLines = opts.lines
    .filter((l) => l.en && l.en.trim().length > 0)
    .slice(0, 32)
    .map((l, idx) => {
      const ar = l.ar?.trim() ? ` | المعنى: ${l.ar.trim()}` : "";
      return `${idx + 1}. ${l.en.trim()}${ar}`;
    });

  const dialogueBlock =
    cleanLines.length > 0
      ? cleanLines.join("\n")
      : `(لا توجد نصوص حوار مرفقة لهذا الجزء من "${opts.title}"؛ اختاري 3 عبارات عملية ومفيدة باللغة ${targetLangName} مناسبة لحوار مشهد كرتوني.)`;

  const systemInstruction = `${IRAQI_STYLE_RULES}
مهمتج تشرحين على السبورة خلال استراحة سريعة من الفيديو، وتختارين أهم 2 إلى 3 كلمات أو تعبيرات وردت فعلاً بالحوار المرفق.
القواعد الفنية:
1. اختاري كلمات أو تعبيرات حقيقية مفيدة من جمل الحوار المرفقة (تجنّبي الكلمات البديهية وحدها مثل a, the, is إلا لو داخل تعبير اصطلاحي مفيد).
2. لكل كلمة:
   - pronAr: النطق الصوتي بحروف عربية واضحة ومضبوطة بالحركات.
   - meaningAr: المعنى الدقيق والمباشر.
   - contextNoteAr: جملة واحدة عراقية راقية توضح شلون انكالت بالمشهد أو شوكت نستخدمها.
   - wordSpeakAr: جملة شرح قصيرة طبيعية باللهجة العراقية الرصينة تحجيها الأستاذة نا وهي تأشر عالكلمة بالسبورة (مثلاً: "هاي الكلمة هي ...، معناها ...، ونستخدمها من نريد نكول...").
   - exampleTarget و exampleAr: مثال عملي قصير ومترجم.
3. quiz: سؤال ذكي واحد مرتبط مباشرةً بكلمات السبورة وله 3 خيارات واضحة (خيار واحد صحيح فقط). اجعلي praiseAr محترماً وطبيعياً بالعراقي مثل "عاشت إيدك، جوابك مضبوط." بدون مبالغة.
4. greetingAr: جملة واحدة أو جملتان مرتبتان بالعراقي تدخل مباشرة للموضوع بدون ثرثرة.`;

  const prompt = `عنوان المقطع: ${opts.title || "مقطع أنميشن"}
اللغة المستهدفة: ${targetLangName}
النافذة الزمنية: من الثانية ${Math.round(opts.windowStartSec)} إلى الثانية ${Math.round(opts.windowEndSec)}

الحوار ضمن هذا المقطع:
${dialogueBlock}`;

  const interaction = await ai.interactions.create({
    model: "gemini-helium",
    system_instruction: systemInstruction,
    input: prompt,
    store: false,
    generation_config: {
      thinking_level: "low",
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          chalkboardTitle: { type: "string", description: "عنوان مختصر يكتب أعلى السبورة" },
          greetingAr: { type: "string", description: "مقدمة قصيرة رصينة باللهجة العراقية" },
          words: {
            type: "array",
            minItems: 2,
            maxItems: 3,
            items: {
              type: "object",
              properties: {
                word: { type: "string", description: "الكلمة أو التعبير باللغة المستهدفة" },
                pronAr: { type: "string", description: "النطق بحروف عربية مضبوطة" },
                meaningAr: { type: "string", description: "المعنى الدقيق" },
                contextNoteAr: { type: "string", description: "توضيح استخدامها بالسياق بلهجة عراقية راقية" },
                wordSpeakAr: { type: "string", description: "جملة قصيرة تحكيها الأستاذة نا وهي تشير للكلمة" },
                exampleTarget: { type: "string", description: "مثال قصير جديد باللغة المستهدفة" },
                exampleAr: { type: "string", description: "ترجمة المثال للعربية" },
              },
              required: [
                "word",
                "pronAr",
                "meaningAr",
                "contextNoteAr",
                "wordSpeakAr",
                "exampleTarget",
                "exampleAr",
              ],
            },
          },
          quiz: {
            type: "object",
            properties: {
              questionAr: { type: "string", description: "سؤال واضح بالعراقي حول إحدى الكلمات" },
              options: {
                type: "array",
                minItems: 3,
                maxItems: 3,
                items: { type: "string" },
              },
              correctIndex: { type: "integer", description: "رقم الخيار الصحيح 0 أو 1 أو 2" },
              praiseAr: { type: "string", description: "رد محترم ومختصر بالعراقي عند الإجابة الصحيحة" },
              explainAr: { type: "string", description: "توضيح واضح ومباشر للإجابة" },
            },
            required: ["questionAr", "options", "correctIndex", "praiseAr", "explainAr"],
          },
          discussionStarterAr: { type: "string", description: "سؤال نقاش هادئ وعملي للطالب بالعراقي" },
        },
        required: ["chalkboardTitle", "greetingAr", "words", "quiz", "discussionStarterAr"],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error("EMPTY_GEMINI_RESPONSE");
  }

  const parsed = JSON.parse(rawText) as Omit<TeacherNaLesson, "spokenScriptAr">;
  const words = Array.isArray(parsed.words) ? parsed.words.slice(0, 3) : [];
  const options = Array.isArray(parsed.quiz?.options) ? parsed.quiz.options.slice(0, 3) : [];
  const rawIdx = Number(parsed.quiz?.correctIndex);
  const correctIndex = Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < options.length ? rawIdx : 0;

  const lessonBase: Omit<TeacherNaLesson, "spokenScriptAr"> = {
    chalkboardTitle: parsed.chalkboardTitle || "مراجعة كلمات المشهد",
    greetingAr:
      parsed.greetingAr || "مرحبا، خلونا نركز على أهم التعبيرات اللي سمعناها بهذا المقطع.",
    words,
    quiz: {
      questionAr: parsed.quiz?.questionAr || "أي عبارة تناسب المعنى اللي انكال بالمشهد؟",
      options,
      correctIndex,
      praiseAr: parsed.quiz?.praiseAr || "عاشت إيدك، جوابك مضبوط.",
      explainAr: parsed.quiz?.explainAr || "لاحظ شلون استُعمل هذا التعبير بجملة الحوار.",
    },
    discussionStarterAr:
      parsed.discussionStarterAr || "إذا تحب، جرّب تكتب جملة من عندك على وحدة من الكلمات اللي عالسبورة.",
  };

  return {
    ...lessonBase,
    spokenScriptAr: buildTeacherNaSpokenScript(lessonBase),
  };
}

export async function discussWithTeacherNa(opts: {
  title: string;
  lang: string;
  lines: TeacherNaInputLine[];
  words: Array<{ word: string; meaningAr: string }>;
  history: Array<{ role: "user" | "teacher"; text: string }>;
  userMessage: string;
}): Promise<TeacherNaDiscussReply> {
  const ai = getAiClient();
  const targetLangName = getTargetLanguageLabel(opts.lang);

  const boardSummary = opts.words
    .slice(0, 5)
    .map((w) => `- ${w.word}: ${w.meaningAr}`)
    .join("\n");

  const sceneExcerpt = opts.lines
    .filter((l) => l.en?.trim())
    .slice(0, 18)
    .map((l) => `${l.en.trim()}${l.ar ? ` (${l.ar.trim()})` : ""}`)
    .join(" / ");

  const recentHistory = opts.history
    .slice(-6)
    .map((h) => `${h.role === "user" ? "الطالب" : "الأستاذة نا"}: ${h.text}`)
    .join("\n");

  const systemInstruction = `${IRAQI_STYLE_RULES}
ردّي على الطالب بإيجاز وذكاء (2 إلى 3 جمل مركزة ومفيدة فقط).
- إذا كتب جملة باللغة المستهدفة، صحّحيها بهدوء ووضوح وبينيله السبب.
- إذا سأل عن معنى أو نطق أو سبب استخدام تعبير بالمشهد، اشرحيه بمثال عملي واضح.
- إذا طلب سؤالاً إضافياً، اطرحي سؤالاً عملياً مفيداً بدون تكلّف.
حددي mood المناسب: "explaining" أو "asking" أو "celebrating".`;

  const input = `المشهد: ${opts.title} (${targetLangName})
كلمات السبورة الحالية:
${boardSummary || "(لا توجد)"}

مقتطف من الحوار الأخير:
${sceneExcerpt || "(غير متوفر)"}

سياق النقاش السابق:
${recentHistory || "(بداية النقاش)"}

رسالة الطالب الآن:
${opts.userMessage.trim()}`;

  const interaction = await ai.interactions.create({
    model: "gemini-helium",
    system_instruction: systemInstruction,
    input,
    store: false,
    generation_config: {
      thinking_level: "low",
    },
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: {
        type: "object",
        properties: {
          replyAr: { type: "string", description: "رد الأستاذة نا الموجز باللهجة العراقية الرصينة" },
          highlightWord: { type: "string", description: "كلمة مستهدفة وردت في الرد أو سلسلة فارغة" },
          followUpQuestionAr: { type: "string", description: "سؤال متابعة هادئ اختياري أو سلسلة فارغة" },
          mood: {
            type: "string",
            enum: ["explaining", "asking", "celebrating"],
          },
        },
        required: ["replyAr", "highlightWord", "followUpQuestionAr", "mood"],
      },
    },
  });

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error("EMPTY_GEMINI_RESPONSE");
  }

  const parsed = JSON.parse(rawText) as Partial<TeacherNaDiscussReply>;
  const validMood: TeacherNaDiscussReply["mood"] =
    parsed.mood === "asking" || parsed.mood === "celebrating" ? parsed.mood : "explaining";

  return {
    replyAr: parsed.replyAr?.trim() || "تمام، خلينا نركز على استخدام هذا التعبير بجملة بسيطة وواضحة.",
    highlightWord: (parsed.highlightWord || "").trim(),
    followUpQuestionAr: (parsed.followUpQuestionAr || "").trim(),
    mood: validMood,
  };
}
