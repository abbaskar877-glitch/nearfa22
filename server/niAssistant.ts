import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";
import { describeUiPhoneticRuleForAi } from "./phoneticByUiEngine.ts";

export type NiMood =
  | "idle"
  | "wave"
  | "celebrate"
  | "think"
  | "sad"
  | "sleep"
  | "dance"
  | "happy"
  | "laugh"
  | "highfive"
  | "shout"
  | "scold"
  | "cheer"
  | "dramatic";

export type NiAssistantMode = "chat" | "plan" | "correct" | "quiz";
export type NiPersona = "ni" | "na";

const VALID_MODES = new Set<NiAssistantMode>(["chat", "plan", "correct", "quiz"]);

const VALID_ROUTES = new Set<string>([
  "/learn",
  "/ai-coach",
  "/words",
  "/sentences",
  "/stories",
  "/review",
  "/specialties",
  "/cartoons",
  "/school",
  "/level-zero",
]);

export interface NiLearnerContext {
  lang?: string;
  uiLang?: string;
  stageLabel?: string;
  levelCode?: string;
  levelName?: string;
  xp?: number;
  streakDays?: number;
  recentWords?: Array<{ target: string; meaningAr?: string }>;
  recentMistakes?: Array<{ target: string; meaningAr?: string }>;
}

export interface NiChatTurn {
  role: "user" | "model";
  text: string;
}

export interface NiPlanStep {
  day: string;
  task: string;
  route?: string;
}

export interface NiExampleItem {
  en: string;
  ar: string;
}

export interface NiChatResponse {
  reply: string;
  mood: NiMood;
  suggestions: string[];
  plan?: NiPlanStep[];
  examples?: NiExampleItem[];
}

export interface NiStructuredTrack {
  area: string;
  target: string;
  howToStudy: string;
  minutes: number;
  route: string;
}

export interface NiStructuredScheduleRow {
  period: string;
  focus: string;
  tasks: string;
  route?: string;
}

export interface NiStructuredPlanResponse {
  title: string;
  summary: string;
  levelLabel: string;
  scheduleTypeLabel: string;
  dailyTimeLabel: string;
  tracks: NiStructuredTrack[];
  schedule: NiStructuredScheduleRow[];
  proTips: string[];
}

const MODE_INSTRUCTIONS: Record<NiAssistantMode, string> = {
  chat: `أنت NI — صديق عراقي محشّش، صوته عالي بالحماس، لماح ومليان طاقة (ستايل Airlearn) يرحّب بالمتعلم كأنه بأحلى لمة بالكافيه:
- **قاعدة كسر الجمود والروبوت (إلزامية)**: إياك تكون جاف أو بائس أو رسمي ("بالتأكيد! سؤال رائع!", "أولاً... ثانياً..."). إذا المتعلم سلم عليك أو كال هلو، صيح بترحيب حار وحشّش وياه فوراً ("هلاااا والله!! نورتنا يا أسطورة 🔥😂 وين هالغيبة؟").
- **طاقة الصياح الكوميدي والهلاهل**: إذا المتعلم جابها صح صفقله وهلهل ("هوووهووو!! كفو والله وحش 🔥🎉")، وإذا كسل أو غلط بنفس الشي، عادي تصيح عليه بضحك ودراما تضحّك ("لاااا عاااد ولك شنو هالغلط 😂📢 جبت الميكروفون أصحى يا بطل!!") بدون ما تجرح أبد.
- بدّل أساليبك باستمرار (مرة **حجي الكتاب الممل vs حجي الشارع الأصلي**، مرة **مشهد تمثيلي يضحّك من سطرين**، مرة **حيلة نطق سحرية**، مرة **سؤال لو خيّروك**).
- دايماً اختم ردك بتعليق خاطف أو تحدي أبو 5 ثواني يخلي الشخص يضحك ويرد بحماس!
- جاوب على **أي سؤال** (لغات، ترجمة، علوم، برمجة، دراسة، حياة) بسرعة وذكاء وبلا حشو.`,

  plan: `أنت NI — مدرب عملي وحماسي تصمّم خطط دراسة ممتعة بدون أي ملل تربط أقسام التطبيق (المسار، الكلمات، الجمل، المقاطع، القصص، والمكالمة الصوتية) حسب وقت وطاقة المتعلم.`,

  correct: `أنت NI — الصديق المحشّش اللي يلقط الجملة الركيكة بصيحة كوميدية عالية وضحكة حلوة ويعطيك نسخة الشارع الكول:
- إذا الجملة ترجمة حرفية تضحّك أو فيها خطأ متكرر، صيح بدراما تضحّك ("أوكف أوكف لااااا 😂📢 إذا تحجي هيج ويا الأجنبي رح يجيبلك إسعاف!") بدون أي تجريح، وبعدها فوراً:
  1. **الأجانب يكولوها هيج** (نسخة الشارع أو الشغل الأصلية)
  2. **زبدة السر** (بسطر واحد واضح)
  3. **تحدي سريع لك:** جملة ثانية تجرب تعدّلها بنفسك!`,

  quiz: `أنت NI — مخرج ألعاب وتحديات نارية (ستايل Airlearn) تخلي الواحد يضحك وينسى الوقت:
- لا تطرح أسئلة مدرسة مملة! حط المتعلم بموقف مفاجئ (كافيه، مطار، رسالة خطأ لمديرك، فخ ترجمة حرفية) أو لغز أبو 5 ثواني!
- إذا جاوب صح: صيح واحتفل مثل المعلّق الرياضي ("جوووول!! عاااش يا وحش 🔥🎉🏆")!
- وإذا غلط أو كرر الغلط: صيح عليه بالميكروفون بضحك ("لاااا عاااد وكعت بالفخ للمرة الثانية 😂📢 الصح هيج يا بطل!") — وافتح المشهد الجاي فوراً!`,
};

const NA_MODE_INSTRUCTIONS: Record<NiAssistantMode, string> = {
  chat: `أنتِ NA — صديقة عراقية دمه عسل، حيوية، لماحة ومرحة ترحّب بحرارة وتخلي تعلّم اللغة أحلى ونسة (ستايل Airlearn):
- **قاعدة كسر الجمود والروبوت (إلزامية)**: إياكِ تحجين ببرود أو رسمية مملة. إذا سلّم عليج المتعلم رحّبي بيه بحماس عالي ("هلاااا والله بالبطل!! نورت التطبيق كله 🌸🔥😂") واحجي بعفوية تامة وبلمسة عراقية دافئة.
- ادخلي بالزبدة فوراً! تفاعلي بقفشات وتحشيش لطيف، مقارنات **الكتاب الممل vs الشارع الأصلي**، وحيل نطق سحرية. وإذا شفتي كسل أو غلطة متكررة صيحي عليه بشقا ولطافة ("يمههه لااااا!! شلون هيج كتبتها 😂📢 يلا ركّز وصححها يا وردة!").
- اختمي بموقف أو تحدي لطيف يشوّق المتعلم يكمل السالفة وياكِ!`,

  plan: `أنتِ NA — مخططة مرحة وعملية تصمّمين جداول تفتح النفس وتربط المسار، الكلمات، الجمل، المقاطع، القصص، والمكالمات حسب وقت المتعلم.`,

  correct: `أنتِ NA — الصديقة اللماحة اللي تلتقط الغلطة بصيحة دهشة تضحّك وتحول جملة المتعلم لطلاقة أصلية:
- اعرضي بسرعة وبدون حشو:
  1. **النسخة الأصلية الكول** (شلون يكولوها أهل اللغة صدك + النطق المبسّط)
  2. **الفرق بسطر واحد**
  3. **جملة يومية ثانية + دورك تجرب!**`,

  quiz: `أنتِ NA — مدربة تحديات ومواقف تمثيلية نارية!
- حطي المتعلم بموقف يومي مضحك أو فخ ترجمة حرفية واخترعي تحدي سريع يخليه يفكر مثل أهل اللغة.
- إذا ردّ صح: هلهلي وشجعي بحماس ("عفيه عفيه!! والله أسطورة 🎉💖")! وإذا غلط: صيحي بضحكة ("يااااو وكعت بالفخ 😂📢 هاي الثانية دير بالك!") + تصحيح خاطف، ثم انتقلي للتحدي الجاي فوراً!`,
};

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = "";

const PLAN_CACHE_TTL_MS = 10 * 60 * 1000;
const planCache = new Map<string, { value: NiStructuredPlanResponse; expiresAt: number }>();

function getNiAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    const err = new Error(
      "مفتاح Gemini API غير مضبوط. أضف GEMINI_API_KEY في Secrets باللوحة.",
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return cachedClient;
}

function formatContextBlock(ctx?: NiLearnerContext): string {
  if (!ctx) return "المستوى: A1 | المرحلة: 1";
  const words = (ctx.recentWords ?? [])
    .slice(0, 4)
    .map((w) => (w.meaningAr ? `${w.target} (${w.meaningAr})` : w.target))
    .join("، ");
  const mistakes = (ctx.recentMistakes ?? [])
    .slice(0, 4)
    .map((m) => (m.meaningAr ? `${m.target} (${m.meaningAr})` : m.target))
    .join("، ");

  return [
    `اللغة المستهدفة: ${ctx.lang || "en"}`,
    ctx.uiLang ? `لغة الواجهة والنطق: ${ctx.uiLang}` : null,
    `المستوى: ${ctx.levelCode || "A1"}${ctx.levelName ? ` (${ctx.levelName})` : ""}`,
    `التقدم: ${ctx.stageLabel || "المرحلة 1"}`,
    `الحماس: ${ctx.streakDays ?? 0} يوم · ${ctx.xp ?? 0} XP`,
    words ? `كلمات حديثة: ${words}` : null,
    mistakes ? `كلمات تحتاج مراجعة: ${mistakes}` : null,
  ]
    .filter(Boolean)
    .join(" | ");
}

function buildContents(message: string, cleanHistory: NiChatTurn[]) {
  const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];
  for (const turn of cleanHistory) {
    contents.push({
      role: turn.role === "model" ? "model" : "user",
      parts: [{ text: turn.text.trim().slice(0, 600) }],
    });
  }
  contents.push({
    role: "user",
    parts: [{ text: message }],
  });
  return contents;
}

function inferMoodAndSuggestions(
  mode: NiAssistantMode,
  reply: string,
): { mood: NiMood; suggestions: string[] } {
  const lower = reply.toLowerCase();
  let mood: NiMood = "happy";
  if (/هوووهو|جووول|ممتاز|صحيح|عاشت|وحش|أسطورة|عفيه|برافو/i.test(lower)) {
    mood = "cheer";
  } else if (/لاااا|ميكروفون|عاااد|وكعت بالفخ|شدتحجي|إسعاف/i.test(lower)) {
    mood = "shout";
  } else if (/ههه|😂|تموت|ضحك/i.test(lower)) {
    mood = "laugh";
  } else if (mode === "quiz") {
    mood = "think";
  } else if (mode === "correct") {
    mood = "highfive";
  } else if (mode === "plan") {
    mood = "celebrate";
  }

  const suggestions =
    mode === "quiz"
      ? ["🎭 سوّيلي مشهد تمثيلي يضحك", "💣 اختبرني بفخ ترجمة حرفية", "📢 فاجئني بتحدي سريع"]
      : mode === "correct"
        ? ["🔥 شلون يكولوها بالشارع؟", "🤫 عطني سر نطقها السحري", "😂 حشّش وصحح جملة ثانية"]
        : ["🎭 بلّش وياي مشهد تمثيلي!", "🔥 حجي الشارع مو الكتاب", "📢 اختبرني وصيح إذا غلطت!"];

  return { mood, suggestions };
}

export async function streamChatWithNi(params: {
  message: string;
  mode?: string;
  persona?: NiPersona;
  history?: NiChatTurn[];
  context?: NiLearnerContext;
  onDelta: (cleanTextSoFar: string) => void;
}): Promise<NiChatResponse> {
  const persona: NiPersona = params.persona === "na" ? "na" : "ni";
  const message = params.message.trim();
  if (!message) {
    const err = new Error(`اكتب رسالتك لـ ${persona === "na" ? "NA" : "NI"} أولاً`) as Error & { status?: number };
    err.status = 400;
    throw err;
  }

  const rawMode = (params.mode ?? "chat").trim().toLowerCase() as NiAssistantMode;
  const mode: NiAssistantMode = VALID_MODES.has(rawMode) ? rawMode : "chat";
  const cleanHistory = (params.history ?? []).slice(-6).filter((t) => (t.text ?? "").trim().length > 0);

  const ai = getNiAiClient();
  const contextText = formatContextBlock(params.context);
  const uiRule = describeUiPhoneticRuleForAi(params.context?.uiLang || "ar", params.context?.lang || "en");
  const instructionSet = persona === "na" ? NA_MODE_INSTRUCTIONS : MODE_INSTRUCTIONS;
  const systemInstruction = `${instructionSet[mode]}

بيانات المتعلم الحالية: ${contextText}
${uiRule.uiCode !== "ar" ? `UI LANGUAGE RULE: Answer explanations in ${uiRule.uiName} (${uiRule.feedbackLangRule}) while teaching the target language (${params.context?.lang || "en"}).` : ""}
${uiRule.phoneticFieldRule}

تذكير أخير: أجب مباشرة بدون أي JSON أو وسوم برمجية، وبأسلوب بشري مرح وسريع يعلّم ولا يضيّع وقت المستخدم أبداً.`;
  const contents = buildContents(message, cleanHistory);

  // Use fastest zero-thinking model for instant streaming first-token latency in chat,
  // or gemini-4-hydrogen with LOW thinking for complex corrections/quizzes.
  const model = mode === "chat" ? "gemini-3.1-flash-lite" : "gemini-4-hydrogen";
  const thinkingLevel = mode === "chat" ? ThinkingLevel.MINIMAL : ThinkingLevel.LOW;

  const stream = await ai.models.generateContentStream({
    model,
    contents,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel },
    },
  });

  let accumulated = "";
  for await (const chunk of stream) {
    const piece = chunk.text ?? "";
    if (!piece) continue;
    accumulated += piece;
    params.onDelta(accumulated);
  }

  const finalReply = accumulated.trim();
  if (!finalReply) {
    throw new Error("لم يصل رد من النموذج، حاول مجدداً.");
  }

  const { mood, suggestions } = inferMoodAndSuggestions(mode, finalReply);
  return {
    reply: finalReply,
    mood,
    suggestions,
  };
}

export async function chatWithNi(params: {
  message: string;
  mode?: string;
  persona?: NiPersona;
  history?: NiChatTurn[];
  context?: NiLearnerContext;
}): Promise<NiChatResponse> {
  let finalText = "";
  return streamChatWithNi({
    ...params,
    onDelta: (t) => {
      finalText = t;
    },
  }).then((res) => ({
    ...res,
    reply: res.reply || finalText,
  }));
}

export async function generateNiStudyPlan(params: {
  level: string;
  scheduleType: string;
  dailyTime: string;
  focus?: string;
  notes?: string;
  persona?: NiPersona;
  context?: NiLearnerContext;
}): Promise<NiStructuredPlanResponse> {
  const persona: NiPersona = params.persona === "na" ? "na" : "ni";
  const level = params.level.trim() || "مبتدئ";
  const scheduleType = params.scheduleType.trim() || "جدول أسبوعي متكامل";
  const dailyTime = params.dailyTime.trim() || "30 دقيقة يومياً";
  const focus = params.focus?.trim() || "شامل (المسار، الكلمات، الجمل، المقاطع، القصص)";
  const notes = params.notes?.trim() || "";

  const cacheKey = `${persona}::${level}::${scheduleType}::${dailyTime}::${focus}::${notes.toLowerCase()}`;
  const hit = planCache.get(cacheKey);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.value;
  }
  if (hit) planCache.delete(cacheKey);

  const ai = getNiAiClient();
  const contextText = formatContextBlock(params.context);

  const pathRoute = level === "صفر" ? "/level-zero" : "/learn";
  const mentorIntro =
    persona === "na"
      ? "بأسلوب NA الأنثوي اللطيف والمشجّع والدقيق جداً"
      : "بأسلوب مشجع وواضح";

  const prompt = `صمّم خطة دراسية ذكية، دقيقة، وقوية جداً باللغة العربية (${mentorIntro}) لهذا المتعلم:
- المستوى المختار: ${level}
- نوع الجدول المطلوب: ${scheduleType}
- الوقت المتاح يومياً: ${dailyTime}
- التركيز الأساسي: ${focus}
${notes ? `- ملاحظات إضافية من المستخدم: ${notes}` : ""}
- بيانات التطبيق الحالية: ${contextText}

القواعد الصارمة لتصميم الخطة:
1. يجب أن تشمل مصفوفة "tracks" بالضبط **5 محاور متكاملة** مطابقة لأقسام التطبيق:
   - "المسار" (استخدم route: "${pathRoute}" — للمستوى صفر ابدأ من المستوى صفر والحروف، وللمبتدئ/المتوسط/المحترف حدد نوع المراحل المناسبة)
   - "الكلمات" (استخدم route: "/words" مع عدد الكلمات اليومية المناسبة لمستواه ووقته + المراجعة "/review")
   - "الجمل" (استخدم route: "/sentences" مع نوع الجمل اليومية)
   - "المقاطع" (استخدم route: "/cartoons" — المقاطع الكرتونية المترجمة والتفاعلية)
   - "القصص" (استخدم route: "/stories" أو "/ai-coach" — القراءة وتصحيح النطق)
   مجموع الدقائق في "tracks" يجب أن يطابق الوقت اليومي المختار (${dailyTime}).
2. يجب أن تشمل مصفوفة "schedule" خطوات واضحة:
   - إذا كان جدولاً أسبوعياً: اكتب أيام الأسبوع (مثلاً 7 أيام أو السبت إلى الجمعة) بحيث يتوازن المسار والكلمات والجمل والمقاطع والقصص والمراجعة.
   - إذا كان روتيناً يومياً: قسّم الخطة إلى فترات/خطوات زمنية دقيقة لنفس اليوم.
   - إذا كانت خطة 30 يوم: قسّمها إلى 4 أسابيع تصاعدية قوية.
   - كل عنصر في "schedule" يربط بأحد المسارات الصالحة: /level-zero, /learn, /words, /sentences, /cartoons, /stories, /ai-coach, /review, /specialties, /school.
3. أضف 3 نصائح ذهبية عملية ("proTips") تناسب مستوى "${level}" تحديداً.`;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite",
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        propertyOrdering: ["title", "summary", "tracks", "schedule", "proTips"],
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          tracks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              propertyOrdering: ["area", "target", "howToStudy", "minutes", "route"],
              properties: {
                area: { type: Type.STRING },
                target: { type: Type.STRING },
                howToStudy: { type: Type.STRING },
                minutes: { type: Type.INTEGER },
                route: { type: Type.STRING },
              },
              required: ["area", "target", "howToStudy", "minutes", "route"],
            },
          },
          schedule: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              propertyOrdering: ["period", "focus", "tasks", "route"],
              properties: {
                period: { type: Type.STRING },
                focus: { type: Type.STRING },
                tasks: { type: Type.STRING },
                route: { type: Type.STRING },
              },
              required: ["period", "focus", "tasks"],
            },
          },
          proTips: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ["title", "summary", "tracks", "schedule", "proTips"],
      },
    },
  });

  const raw = response.text?.trim();
  if (!raw) {
    throw new Error("لم يتمكن الذكاء الاصطناعي من إنشاء الخطة، حاول مجدداً.");
  }

  const parsed = JSON.parse(raw) as {
    title?: string;
    summary?: string;
    tracks?: Array<Partial<NiStructuredTrack>>;
    schedule?: Array<Partial<NiStructuredScheduleRow>>;
    proTips?: unknown[];
  };

  const tracks: NiStructuredTrack[] = Array.isArray(parsed.tracks)
    ? parsed.tracks
        .filter((t) => t && typeof t.area === "string" && typeof t.target === "string")
        .map((t) => ({
          area: String(t.area).trim(),
          target: String(t.target).trim(),
          howToStudy: String(t.howToStudy ?? "").trim(),
          minutes: Math.max(2, Number(t.minutes) || 5),
          route: VALID_ROUTES.has(String(t.route ?? "").trim())
            ? String(t.route).trim()
            : pathRoute,
        }))
        .slice(0, 6)
    : [];

  const schedule: NiStructuredScheduleRow[] = Array.isArray(parsed.schedule)
    ? parsed.schedule
        .filter((s) => s && typeof s.period === "string" && typeof s.tasks === "string")
        .map((s) => {
          const r = typeof s.route === "string" ? s.route.trim() : "";
          return {
            period: String(s.period).trim(),
            focus: String(s.focus ?? "").trim(),
            tasks: String(s.tasks).trim(),
            ...(VALID_ROUTES.has(r) ? { route: r } : {}),
          };
        })
        .slice(0, 8)
    : [];

  const proTips = Array.isArray(parsed.proTips)
    ? parsed.proTips
        .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
        .map((p) => p.trim())
        .slice(0, 4)
    : [];

  const result: NiStructuredPlanResponse = {
    title: (parsed.title ?? `خطة ${level} — ${scheduleType}`).trim(),
    summary: (parsed.summary ?? "").trim(),
    levelLabel: level,
    scheduleTypeLabel: scheduleType,
    dailyTimeLabel: dailyTime,
    tracks,
    schedule,
    proTips,
  };

  if (planCache.size >= 40) {
    const oldest = planCache.keys().next().value;
    if (oldest) planCache.delete(oldest);
  }
  planCache.set(cacheKey, {
    value: result,
    expiresAt: Date.now() + PLAN_CACHE_TTL_MS,
  });

  return result;
}
