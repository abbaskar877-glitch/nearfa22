import path from "node:path";
import type {
  PodcastCefrCode,
  PodcastChapter,
  PodcastEpisodeFull,
  PodcastEpisodeSummary,
  PodcastHostId,
  PodcastLine,
  PodcastVocabHighlight,
  PodcastsListResponse,
} from "../src/lib/podcasts.ts";
import { PODCAST_LEVEL_META, PODCAST_PAGE_SIZE } from "../src/lib/podcasts.ts";
import { isBritishLang, toBritishEnglishText } from "./britishEnglish.ts";
import { resolvePhoneticForUiLang } from "./phoneticByUiEngine.ts";
import { PODCAST_TOPICS_A, type PodcastTopicSeed } from "./podcastTopicsA.ts";
import { PODCAST_TOPICS_B } from "./podcastTopicsB.ts";
import {
  cachePath,
  isTargetForeignLang,
  japaneseToRomajiAsync,
  normalizeTargetLang,
  readJsonFile,
  translateUniqueStrings,
  writeJsonFile,
} from "./targetLangService.ts";
import {
  isArabicScriptUi,
  localizeMeaningListAsync,
  normalizeUiLang,
} from "./uiContentLocalizer.ts";

const ALL_TOPIC_SEEDS: PodcastTopicSeed[] = [...PODCAST_TOPICS_A, ...PODCAST_TOPICS_B];
const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;

const COVER_IMAGES = [
  "/images/podcast-studio.jpg",
  "/images/podcast-cafe.jpg",
  "/images/podcast-night.jpg",
] as const;

const HOST_PAIRS: ReadonlyArray<{
  a: { name: string; nameAr: string; roleAr: string; voiceSlot: "m1" | "m2" };
  b: { name: string; nameAr: string; roleAr: string; voiceSlot: "f1" | "f2" };
}> = [
  {
    a: { name: "Adam", nameAr: "آدم", roleAr: "المقدّم الرئيسي", voiceSlot: "m1" },
    b: { name: "Layla", nameAr: "ليلى", roleAr: "المحاوِرة", voiceSlot: "f1" },
  },
  {
    a: { name: "Omar", nameAr: "عمر", roleAr: "المقدّم الرئيسي", voiceSlot: "m2" },
    b: { name: "Noor", nameAr: "نور", roleAr: "المحاوِرة", voiceSlot: "f2" },
  },
];

const LEVEL_CODES: Record<number, PodcastCefrCode> = {
  0: "A1",
  1: "A2",
  2: "B1",
  3: "B2",
  4: "C1",
  5: "C2",
};

const LEVEL_WPM: Record<number, number> = {
  0: 118,
  1: 126,
  2: 134,
  3: 142,
  4: 148,
  5: 152,
};

interface RawTurn {
  chapterIdx: number;
  speaker: PodcastHostId;
  text: string;
  ar: string;
}

function episodeIdFromSeed(seed: PodcastTopicSeed): string {
  const code = LEVEL_CODES[seed.level].toLowerCase();
  return `pod-${code}-${String(seed.num).padStart(2, "0")}`;
}

function getGlobalIndex(seed: PodcastTopicSeed): number {
  return seed.level * 30 + seed.num;
}

function pick<T>(arr: readonly T[], index: number): T {
  return arr[((index % arr.length) + arr.length) % arr.length];
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function buildConversationScript(seed: PodcastTopicSeed): {
  turns: RawTurn[];
  chapters: Array<{ titleEn: string; titleAr: string }>;
} {
  const gIdx = getGlobalIndex(seed);
  const pair = HOST_PAIRS[gIdx % HOST_PAIRS.length];
  const hostA = pair.a.name;
  const hostB = pair.b.name;
  const lvl = seed.level;
  const code = LEVEL_CODES[lvl];

  const [p1, p2, p3, p4] = seed.phrases;

  const openersA = [
    `Hey everyone, welcome back to the studio! I'm ${hostA}, and across the table with fresh tea is ${hostB}.`,
    `Good to have you tuned in today! This is ${hostA}, sitting here with ${hostB} on a crisp morning.`,
    `Welcome back, listeners! I'm ${hostA}, and ${hostB} is right here with me for episode ${seed.num} of our ${code} series.`,
  ];
  const openersAAr = [
    `أهلاً بكم جميعاً في الاستوديو! معكم ${pair.a.nameAr}، وأمامي مع كوب شاي طازج ${pair.b.nameAr}.`,
    `سعداء بانضمامكم إلينا اليوم! معكم ${pair.a.nameAr}، وتشاركني الجلسة ${pair.b.nameAr} في هذا الصباح الهادئ.`,
    `مرحباً بكم من جديد أيها المستمعون! أنا ${pair.a.nameAr}، ومعي ${pair.b.nameAr} في الحلقة ${seed.num} من مستوى ${code}.`,
  ];

  const openersB = [
    `Hey ${hostA}! Honestly, I've been looking forward to today's topic all week because everyone runs into this.`,
    `Hi ${hostA}, and hi everyone listening! I actually smiled when I saw today's notes—this hits so close to home.`,
    `Hey! Glad to be here. Grab your headphones and settle in, because today's conversation is super practical.`,
  ];
  const openersBAr = [
    `أهلاً يا ${pair.a.nameAr}! بصراحة كنت متحمسة لموضوع اليوم طوال الأسبوع لأن الجميع يمر بهذا الموقف.`,
    `مرحباً ${pair.a.nameAr} ومرحباً بكل المستمعين! ابتسمت فعلاً عندما قرأت ملاحظات اليوم لأنها قريبة جداً من حياتنا.`,
    `أهلاً بكم! ضعوا السماعات واسترخوا، لأن حوار اليوم عملي وممتع للغاية.`,
  ];

  const chapters = [
    { titleEn: "Warm Welcome & Opening Hook", titleAr: "الترحيب وبداية الفكرة" },
    { titleEn: "Real-Life Story & Scene", titleAr: "القصة والموقف الواقعي" },
    { titleEn: "Live Expressions & Pronunciation", titleAr: "التعابير الحية ونطقها الدقيق" },
    { titleEn: "Deeper Questions & Perspectives", titleAr: "نقاش أعمق ووجهات نظر" },
    { titleEn: "Key Takeaways & Listener Challenge", titleAr: "الخلاصة وتحدي المستمع" },
  ];

  const isBasic = lvl <= 1;
  const turns: RawTurn[] = [];
  const push = (chapterIdx: number, speaker: PodcastHostId, text: string, ar: string) => {
    turns.push({ chapterIdx, speaker, text: text.trim(), ar: ar.trim() });
  };

  // --- Chapter 0: Intro & Hook (~1.5 min) ---
  push(0, "a", pick(openersA, gIdx), pick(openersAAr, gIdx));
  push(0, "b", pick(openersB, gIdx + 1), pick(openersBAr, gIdx + 1));
  push(
    0,
    "a",
    `Today we're talking about "${seed.titleEn}." And I want to kick things off with a simple question for you and our listeners.`,
    `اليوم سنتحدث عن "${seed.titleAr}". وأريد أن أبدأ بسؤال بسيط لك وللمستمعين.`,
  );
  push(0, "b", `Sure, go ahead and ask!`, `تفضل، أسمعني سؤالك!`);
  push(0, "a", seed.hookEn, seed.hookAr);
  push(
    0,
    "b",
    isBasic
      ? `Oh, that's such a good question! Most people freeze for two seconds right there because they overthink the words.`
      : `That question gets right to the heart of it. Usually, people either rush past the moment or freeze trying to sound overly formal.`,
    isBasic
      ? `أوه، هذا سؤال رائع جداً! معظم الناس يترددون لثانيتين في تلك اللحظة لأنهم يفكرون كثيراً في الكلمات.`
      : `هذا السؤال يصيب جوهر الموضوع تماماً. غالباً إما أن يتعجل الناس اللحظة أو يتجمدوا محاولين التحدث برسمية زائدة.`,
  );
  push(
    0,
    "a",
    `Right! And remember, you don't need fancy robotic sentences. You just need warm, natural rhythm and clear words you actually mean.`,
    `بالضبط! وتذكّروا أنكم لا تحتاجون جملاً معقدة كالروبوتات. كل ما تحتاجونه إيقاع طبيعي دافئ وكلمات واضحة تعبّر عنكم.`,
  );
  push(
    0,
    "b",
    `Exactly. In this ten-minute episode, we're going to walk through a real moment, break down four expressions step by step, debate a tricky angle, and leave you with one practical challenge for today.`,
    `تماماً. في هذه الحلقة ذات العشر دقائق سنمر بموقف واقعي، ونحلل أربعة تعابير خطوة بخطوة، ونناقش زاوية مثيرة، ونختم بتحدٍ عملي ليومكم.`,
  );
  push(
    0,
    "a",
    `Wait, before we jump into the story, let's remind learners: listen first for the general feeling, then glance at the transcript and pronunciation whenever you want to lock in a phrase.`,
    `وقبل أن ندخل في القصة، نذكّر المتعلمين: استمعوا أولاً للإحساس العام للجمل، ثم راجعوا النص والنطق متى أردتم تثبيت عبارة معينة.`,
  );

  // --- Chapter 1: Real-Life Story & Scene (~2.5 min) ---
  push(
    1,
    "b",
    `Okay, let's picture a real scene around ${seed.titleEn.toLowerCase()}. Listen carefully to how it unfolded.`,
    `حسناً، لنتخيل مشهداً حقيقياً حول ${seed.titleAr}. استمعوا جيداً لما حدث.`,
  );
  push(1, "a", seed.storyEn, seed.storyAr);
  push(
    1,
    "b",
    `Hold on—I love that detail! What makes that story work isn't perfection; it's how calm and human the reaction was.`,
    `توقف لحظة—أعجبني هذا التفصيل جداً! ما جعل الموقف ينجح ليس المثالية، بل الهدوء والتصرف الإنساني الطبيعي.`,
  );
  push(
    1,
    "a",
    isBasic
      ? `Yes! Notice what happened first: nobody shouted or panicked. One person took a breath, smiled, and used simple clear language.`
      : `Totally. Notice what shifted the atmosphere right away: neither person hid behind stiff phrases. They stayed attentive, reacted naturally, and listened actively.`,
    isBasic
      ? `نعم! لاحظ ما حدث أولاً: لم يصرخ أحد أو يرتبك. أخذ أحدهم نفساً، ابتسم، واستخدم كلمات بسيطة وواضحة.`
      : `تماماً. لاحظ ما غيّر الأجواء فوراً: لم يختبئ أي منهما خلف عبارات جامدة، بل حافظا على الانتباه والاستجابة العفوية.`,
  );
  push(
    1,
    "b",
    `Let's actually act out a quick mini-exchange based on that exact moment, so listeners can hear the natural back-and-forth flow.`,
    `لنقم بتمثيل حوار قصير مبني على تلك اللحظة بالذات، حتى يسمع المستمعون انسيابية الأخذ والرد الطبيعية.`,
  );
  push(
    1,
    "a",
    `Sounds fun. You start—imagine we just walked into that situation right now.`,
    `فكرة جميلة. ابدئي أنتِ—تخيلي أننا دخلنا ذلك الموقف الآن للتو.`,
  );
  push(
    1,
    "b",
    `Excuse me, I hope you don't mind me asking—this is actually my first time handling ${seed.titleEn.toLowerCase()} here. Could you point me in the right direction?`,
    `عفواً، أرجو ألا تمانع سؤالي—هذه في الحقيقة أول مرة أتعامل فيها مع ${seed.titleAr} هنا. هل يمكنك إرشادي للاتجاه الصحيح؟`,
  );
  push(
    1,
    "a",
    `Not at all! Take your time. Honestly, most people appreciate it when you speak clearly and ask openly instead of guessing quietly.`,
    `على الرحب والسعة! خذ وقتك. بصراحة يقدّر معظم الناس أن تتحدث بوضوح وتسأل بصراحة بدلاً من التخمين الصامت.`,
  );
  push(
    1,
    "b",
    `That helps a lot. So ${p1[0]}`,
    `هذا يساعد كثيراً. إذاً ${p1[1]}`,
  );
  push(
    1,
    "a",
    `See how natural that sounded? Even pausing for half a second before answering makes your voice warmer and easier to trust.`,
    `هل رأيتِ كم بدا ذلك طبيعياً؟ حتى التوقف لنصف ثانية قبل الإجابة يجعل صوتك أدفأ وأقرب للثقة.`,
  );
  push(
    1,
    "b",
    `And notice the stress on the key words—you don't stress every single word equally like a machine. You let small words stay light and land gently on the main idea.`,
    `ولاحظوا النبر على الكلمات الأساسية—نحن لا نضغط على كل كلمة بالتساوي كالآلة، بل نمر بخفة على الكلمات الصغيرة ونرتكز على المعنى الرئيسي.`,
  );
  push(
    1,
    "a",
    `One more detail from that scene: when someone feels heard, their shoulders drop, their voice softens, and suddenly you're no longer two strangers reciting lines—you're having a real conversation.`,
    `تفصيل آخر من المشهد: عندما يشعر الشخص بأنك تسمعه فعلاً، يزول التوتر ويلين صوته، وفجأة لا تعودان غريبين ترددان جملاً—بل تخوضان حواراً حقيقياً.`,
  );
  push(
    1,
    "b",
    `That's the whole secret. Real fluency feels like breathing together, not performing a test.`,
    `هذا هو السر كله. الطلاقة الحقيقية تشبه التنفس المشترك، لا أداء امتحان جامد.`,
  );
  push(
    1,
    "a",
    `Wait—let's try one second quick scenario, this time when things don't go quite as smoothly. What happens if there's noise, a delay, or someone misunderstands your accent?`,
    `انتظري—لنجرّب مشهداً ثانياً سريعاً، وهذه المرة عندما لا تسير الأمور بسلاسة تامة. ماذا لو كان هناك ضجيج أو تأخير أو لم يفهم أحدهم نطقك؟`,
  );
  push(
    1,
    "b",
    `Ooh, good test! Watch this: instead of repeating the exact same phrase louder and stiffer, rephrase it calmly using simpler words. Let's roleplay it.`,
    `أوه، اختبار ممتاز! انظر كيف نتصرف: بدلاً من تكرار الجملة نفسها بصوت أعلى وتوتر، نعيد صياغتها بهدوء بكلمات أبسط. لنجرّب الحوار.`,
  );
  push(
    1,
    "a",
    `I didn't quite catch that—did you mention we should meet before five or after five regarding ${seed.titleEn.toLowerCase()}?`,
    `لم ألتقط كلامك جيداً—هل ذكرت أن نلتقي قبل الخامسة أم بعد الخامسة بخصوص ${seed.titleAr}؟`,
  );
  push(
    1,
    "b",
    `Sorry, it's a little noisy over here! Let's make it five fifteen by the main entrance—does that work for you?`,
    `عذراً، الصوت مزدحم قليلاً هنا! لنجعلها الخامسة والربع عند المدخل الرئيسي—هل يناسبك ذلك؟`,
  );
  push(
    1,
    "a",
    `Five fifteen works great. See how natural that repair was? Neither person apologized ten times or panicked—they just clarified warmly and kept moving.`,
    `الخامسة والربع تناسبني جداً. رأيتم كم كان تصحيح الفهم طبيعياً؟ لم يعتذر أي طرف عشر مرات أو يرتبك—فقط وضحا الموعد بلطف وأكملا الحديث.`,
  );

  // --- Chapter 2: Live Expressions Breakdown (~2.5 min) ---
  push(
    2,
    "a",
    `Alright, let's zoom in on four high-value expressions from today's episode on "${seed.titleEn}." First up: "${p1[0]}"`,
    `حسناً، لنركز الآن على أربعة تعابير عالية الفائدة من حلقة اليوم حول "${seed.titleAr}". أولاً: "${p1[1]}"`,
  );
  push(
    2,
    "b",
    `Say that one more time a little slower so everyone can hear where the voice rises and falls.`,
    `أعدها مرة أخرى ببطء قليلاً ليسمع الجميع أين يرتفع الصوت وأين ينخفض.`,
  );
  push(
    2,
    "a",
    `Listen closely: "${p1[0]}" ${p1[2]}`,
    `استمعوا جيداً: "${p1[1]}" ${p1[3]}`,
  );
  push(
    2,
    "b",
    `I love using that one because it instantly lowers tension. Let's move to expression number two: "${p2[0]}"`,
    `أحب استخدام هذا التعبير لأنه يخفف التوتر فوراً. لننتقل إلى التعبير الثاني: "${p2[1]}"`,
  );
  push(
    2,
    "a",
    `Oh, that's a staple! ${p2[2]} Imagine using it this week when you're in a real conversation—it rolls right off the tongue.`,
    `أوه، هذا تعبير أساسي جداً! ${p2[3]} تخيل استخدامه هذا الأسبوع في محادثة حقيقية—ينساب على اللسان بسلاسة.`,
  );
  push(
    2,
    "b",
    `Now let's try expression number three: "${p3[0]}"`,
    `الآن لنجرّب التعبير الثالث: "${p3[1]}"`,
  );
  push(
    2,
    "a",
    `${p3[2]} One quick tip for listeners: don't memorize it as isolated words—hear it as one smooth musical chunk.`,
    `${p3[3]} نصيحة سريعة للمستمعين: لا تحفظوها ككلمات منفصلة، بل اسمعوها ككتلة موسيقية مترابطة.`,
  );
  push(
    2,
    "b",
    `Yes! Linking words smoothly makes a massive difference. For example, instead of stopping rigidly between each word, let the ending sound glide gently into the next word.`,
    `نعم! ربط الكلمات بسلاسة يصنع فرقاً كبيراً. بدلاً من التوقف الجامد بين كل كلمة وأخرى، دع نهاية الكلمة تنساب بهدوء نحو الكلمة التالية.`,
  );
  push(
    2,
    "a",
    `And finally, expression number four: "${p4[0]}"`,
    `وأخيراً، التعبير الرابع: "${p4[1]}"`,
  );
  push(
    2,
    "b",
    `${p4[2]} Notice how adaptable that fourth line is—you can drop it naturally into friendly chats, work catch-ups, or travel moments.`,
    `${p4[3]} لاحظوا مرونة هذه العبارة الرابعة—يمكنك استخدامها بشكل طبيعي في الأحاديث الودية أو اجتماعات العمل أو السفر.`,
  );
  push(
    2,
    "a",
    `Let's do a quick rapid-fire recap of all four expressions, leaving a tiny pause so listeners can echo each one softly right where they are.`,
    `لنقُم بمراجعة سريعة للتعابير الأربعة، مع ترك وقفة قصيرة ليردد المستمعون كل عبارة بهدوء من أماكنهم.`,
  );
  push(
    2,
    "b",
    `Ready? Number one: "${p1[0]}" ... Number two: "${p2[0]}"`,
    `مستعدون؟ الأول: "${p1[1]}" ... والثاني: "${p2[1]}"`,
  );
  push(
    2,
    "a",
    `And number three: "${p3[0]}" ... Number four: "${p4[0]}" Great job staying with us!`,
    `والثالث: "${p3[1]}" ... والرابع: "${p4[1]}" أحسنتم المتابعة معنا!`,
  );

  // --- Chapter 3: Deep Debate & Nuances (~2 min) ---
  push(
    3,
    "b",
    `Now let's shift gears into the deeper question behind today's episode. Every listener seems to have a strong opinion on this one.`,
    `والآن لننتقل إلى السؤال الأعمق خلف حلقة اليوم، فكل مستمع يبدو أن لديه رأياً واضحاً حول هذه النقطة.`,
  );
  push(3, "a", seed.debateEn, seed.debateAr);
  push(
    3,
    "b",
    isBasic
      ? `Hmm, let me think honestly about that. On one hand, having a clear routine helps when you feel tired or shy. On the other hand, life rarely follows a tidy script!`
      : `That's a genuine tension, isn't it? On one side, structure gives you reliable guardrails when pressure rises. On the other, clinging too tightly to a script makes you miss the real human cues right in front of you.`,
    isBasic
      ? `همم، دعني أفكر بصدق في ذلك. من جهة، وجود روتين واضح يساعد عندما تشعر بالتعب أو الخجل. ومن جهة أخرى، الحياة نادراً ما تتبع نصاً مرتباً!`
      : `هذا توتر حقيقي، أليس كذلك؟ فمن جانب، يمنحك التنظيم حدوداً آمنة عند ارتفاع الضغط، ومن جانب آخر، التمسك الصارم بنص مسبق يفوّت عليك الإشارات الإنسانية الحية أمامك.`,
  );
  push(
    3,
    "a",
    `That reminds me of something I learned the hard way last year. When you focus only on sounding impressive, you stop noticing the other person's face. The moment you shift focus to being helpful and clear, your phrasing actually gets sharper automatically.`,
    `يذكرني ذلك بشيء تعلمته بالطريقة الصعبة العام الماضي. عندما تركز فقط على أن تبدو مبهراً، تتوقف عن ملاحظة ملامح الطرف الآخر. وحين تحول تركيزك إلى الوضوح والفائدة، تتحسن صياغتك تلقائياً.`,
  );
  push(
    3,
    "b",
    `So true! Plus, let's talk about common mistakes learners make around ${seed.titleEn.toLowerCase()}. The first trap is translating word-for-word from their native language instead of borrowing whole natural phrases.`,
    `صحيح جداً! وأيضاً دعنا نتحدث عن الأخطاء الشائعة للمتعلمين حول ${seed.titleAr}. الفخ الأول هو الترجمة الحرفية كلمة بكلمة بدلاً من التقاط العبارات الكاملة الطبيعية.`,
  );
  push(
    3,
    "a",
    `And the second trap is speaking way too softly because of self-doubt. Even a tiny hesitation sounds confident when your voice stays steady and warm.`,
    `والفخ الثاني هو التحدث بصوت خافت جداً بسبب الشك بالنفس. حتى التردد البسيط يبدو واثقاً عندما يظل صوتك ثابتاً ودافئاً.`,
  );
  push(
    3,
    "b",
    `A listener actually wrote in earlier this week asking: "What should I do if someone responds faster than I expected and I miss half of it?"`,
    `أرسل لنا أحد المستمعين سؤالاً هذا الأسبوع يقول: "ماذا أفعل إذا رد الشخص أسرع مما توقعت وفاتني نصف الكلام؟"`,
  );
  push(
    3,
    "a",
    `Love that question! Never nod politely while completely lost. Smile warmly and say, "Sorry, I caught the first part—could you say that last piece one more time?" People respect honesty nine times out of ten.`,
    `أعجبني هذا السؤال! لا تهز رأسك مجاملةً وأنت تائه تماماً. ابتسم بلطف وقل: "عذراً، فهمت الجزء الأول—هل يمكنك إعادة الجملة الأخيرة؟" فالناس يحترمون الصدق دائماً.`,
  );
  push(
    3,
    "b",
    `And if you're practicing alone at home, read our transcript aloud once with the pronunciation guide on, then close the translation and listen purely with your ears.`,
    `وإذا كنت تتدرب وحدك في البيت، اقرأ النص بصوت مسموع مرة مع إظهار النطق، ثم أخفِ الترجمة واستمع بأذنيك فقط.`,
  );

  // --- Chapter 4: Recap & Listener Challenge (~1.5 min) ---
  push(
    4,
    "a",
    `Before we wrap up our ten minutes together, let's zoom out and summarize the big takeaway from "${seed.titleEn}."`,
    `وقبل أن نختم دقائقنا العشر معاً، لنلخص الخلاصة الكبرى من حلقة "${seed.titleAr}".`,
  );
  push(4, "b", seed.takeawayEn, seed.takeawayAr);
  push(
    4,
    "a",
    `And remember the four anchor expressions we practiced today: "${p1[0]}", "${p2[0]}", "${p3[0]}", and "${p4[0]}". Pick just one of them and actually use it within the next twenty-four hours—even if you say it out loud while making tea!`,
    `وتذكّروا التعابير الأربعة التي تدربنا عليها اليوم: "${p1[1]}"، و"${p2[1]}"، و"${p3[1]}"، و"${p4[1]}". اختر تعبيراً واحداً فقط واستخدمه فعلياً خلال الأربع والعشرين ساعة القادمة!`,
  );
  push(
    4,
    "b",
    `Even speaking to yourself for thirty seconds counts! Your mouth muscles learn rhythm through real sound, not silent reading alone.`,
    `حتى التحدث بصوت مسموع لنفسك ثلاثين ثانية يُحتسب! فعضلات النطق تتعلم الإيقاع عبر الصوت الفعلي لا القراءة الصامتة وحدها.`,
  );
  push(
    4,
    "a",
    `Don't forget you can tap any difficult word in the transcript below to save it straight into your daily review list, so nothing you learned today slips away.`,
    `لا تنسَ أنك تستطيع الضغط على أي كلمة صعبة في النص بالأسفل لحفظها في مراجعة اليوم، كي لا يضيع أي شيء تعلمته الآن.`,
  );
  push(
    4,
    "b",
    `Thank you so much for spending these ten minutes listening closely with us. Take care of yourselves, keep your curiosity alive, and we'll catch you right here in the next episode!`,
    `شكراً جزيلاً لقضاء هذه الدقائق العشر معنا بالاستماع والتركيز. اعتنوا بأنفسكم، أبقوا فضولكم حياً، ونلقاكم في الحلقة القادمة!`,
  );
  push(
    4,
    "a",
    `See you next time—happy listening!`,
    `إلى اللقاء في الحلقة القادمة—استماعاً ممتعاً!`,
  );

  return { turns, chapters };
}

function assignTenMinuteTimings(
  turns: RawTurn[],
  level: number,
): {
  timedLines: Array<RawTurn & { startSec: number; endSec: number }>;
  durationSec: number;
} {
  const TARGET_TOTAL_SEC = 600; // Exactly 10:00 per episode
  const wpm = LEVEL_WPM[level] ?? 135;
  const rawDurations = turns.map((t, idx) => {
    const words = Math.max(3, countWords(t.text));
    const speechSec = (words / wpm) * 60;
    const prevSpeaker = idx > 0 ? turns[idx - 1].speaker : t.speaker;
    const pauseSec = idx === 0 ? 0.5 : prevSpeaker !== t.speaker ? 0.75 : 0.45;
    return Math.max(2.6, speechSec + pauseSec);
  });

  const rawSum = rawDurations.reduce((a, b) => a + b, 0) || 1;
  const scale = TARGET_TOTAL_SEC / rawSum;

  let cursor = 0;
  const timedLines = turns.map((t, idx) => {
    const isLast = idx === turns.length - 1;
    const dur = Math.max(2.5, Number((rawDurations[idx] * scale).toFixed(2)));
    const startSec = Number(cursor.toFixed(2));
    const endSec = isLast ? TARGET_TOTAL_SEC : Number((cursor + dur).toFixed(2));
    cursor = endSec;
    return {
      ...t,
      startSec,
      endSec,
    };
  });

  return { timedLines, durationSec: TARGET_TOTAL_SEC };
}

function buildEnglishEpisode(seed: PodcastTopicSeed, british: boolean): PodcastEpisodeFull {
  const id = episodeIdFromSeed(seed);
  const gIdx = getGlobalIndex(seed);
  const pair = HOST_PAIRS[gIdx % HOST_PAIRS.length];
  const { turns, chapters: rawChapters } = buildConversationScript(seed);
  const { timedLines, durationSec } = assignTenMinuteTimings(turns, seed.level);

  const adapt = (s: string) => (british ? toBritishEnglishText(s) : s);

  const lines: PodcastLine[] = timedLines.map((t, index) => {
    const targetText = adapt(t.text);
    const pron = resolvePhoneticForUiLang({
      learningLang: british ? "en-gb" : "en",
      targetText,
      rawPron: "",
      uiLang: "ar",
    });
    return {
      id: `${id}-l-${index + 1}`,
      index,
      chapterIdx: t.chapterIdx,
      speaker: t.speaker,
      speakerName: t.speaker === "a" ? pair.a.name : pair.b.name,
      voiceSlot: t.speaker === "a" ? pair.a.voiceSlot : pair.b.voiceSlot,
      startSec: t.startSec,
      endSec: t.endSec,
      text: targetText,
      pron,
      translation: t.ar,
    };
  });

  const chapters: PodcastChapter[] = rawChapters.map((ch, chapterIdx) => {
    const matching = lines.filter((l) => l.chapterIdx === chapterIdx);
    const startSec = matching[0]?.startSec ?? 0;
    const endSec = matching[matching.length - 1]?.endSec ?? durationSec;
    return {
      index: chapterIdx,
      titleEn: adapt(ch.titleEn),
      titleAr: ch.titleAr,
      startSec,
      endSec,
    };
  });

  const vocabHighlights: PodcastVocabHighlight[] = seed.phrases.map(([en, ar]) => {
    const term = adapt(en);
    return {
      term,
      pron: resolvePhoneticForUiLang({
        learningLang: british ? "en-gb" : "en",
        targetText: term,
        rawPron: "",
        uiLang: "ar",
      }),
      translation: ar,
    };
  });

  const wordCount = lines.reduce((sum, l) => sum + countWords(l.text), 0);
  const prevSeed = gIdx > 1 ? ALL_TOPIC_SEEDS[gIdx - 2] : null;
  const nextSeed = gIdx < ALL_TOPIC_SEEDS.length ? ALL_TOPIC_SEEDS[gIdx] : null;

  return {
    id,
    episodeNumber: seed.num,
    globalIndex: gIdx,
    level: seed.level,
    cefrCode: LEVEL_CODES[seed.level],
    title: adapt(seed.titleEn),
    arabicTitle: seed.titleAr,
    descriptionAr: seed.hookAr,
    topicTagAr: seed.tagAr,
    coverImage: COVER_IMAGES[gIdx % COVER_IMAGES.length],
    durationSec,
    wordCount,
    lineCount: lines.length,
    hosts: {
      a: {
        name: pair.a.name,
        roleAr: pair.a.roleAr,
        voiceSlot: pair.a.voiceSlot,
      },
      b: {
        name: pair.b.name,
        roleAr: pair.b.roleAr,
        voiceSlot: pair.b.voiceSlot,
      },
    },
    chapters,
    lines,
    vocabHighlights,
    prevId: prevSeed ? episodeIdFromSeed(prevSeed) : null,
    nextId: nextSeed ? episodeIdFromSeed(nextSeed) : null,
  };
}

function buildSummaryFromSeed(seed: PodcastTopicSeed, british: boolean): PodcastEpisodeSummary {
  const id = episodeIdFromSeed(seed);
  const gIdx = getGlobalIndex(seed);
  const pair = HOST_PAIRS[gIdx % HOST_PAIRS.length];
  const adapt = (s: string) => (british ? toBritishEnglishText(s) : s);

  return {
    id,
    episodeNumber: seed.num,
    globalIndex: gIdx,
    level: seed.level,
    cefrCode: LEVEL_CODES[seed.level],
    title: adapt(seed.titleEn),
    arabicTitle: seed.titleAr,
    descriptionAr: seed.hookAr,
    topicTagAr: seed.tagAr,
    coverImage: COVER_IMAGES[gIdx % COVER_IMAGES.length],
    durationSec: 600,
    wordCount: 980 + (seed.level * 95),
    lineCount: 54,
    hosts: {
      a: { name: pair.a.name, roleAr: pair.a.roleAr, voiceSlot: pair.a.voiceSlot },
      b: { name: pair.b.name, roleAr: pair.b.roleAr, voiceSlot: pair.b.voiceSlot },
    },
  };
}

const seedById = new Map<string, PodcastTopicSeed>(
  ALL_TOPIC_SEEDS.map((s) => [episodeIdFromSeed(s), s]),
);

const episodeMemoryCache = new Map<string, PodcastEpisodeFull>();

function isEpisodeSubstantiallyUntranslated(
  baseEpisode: PodcastEpisodeFull,
  candidate: PodcastEpisodeFull | null | undefined,
): boolean {
  if (!candidate || !Array.isArray(candidate.lines) || candidate.lines.length === 0) {
    return true;
  }
  const total = Math.min(baseEpisode.lines.length, candidate.lines.length);
  if (total === 0) return true;
  let sameCount = 0;
  for (let i = 0; i < total; i++) {
    const a = (baseEpisode.lines[i]?.text || "").trim().toLowerCase();
    const b = (candidate.lines[i]?.text || "").trim().toLowerCase();
    if (a && a === b) sameCount++;
  }
  // If >= 70% of dialogue lines stayed identical to English, translation failed
  return sameCount / total >= 0.7;
}

async function localizeEpisodeToTargetLang(
  baseEpisode: PodcastEpisodeFull,
  rawLang: string,
): Promise<PodcastEpisodeFull> {
  const norm = normalizeTargetLang(rawLang);
  if (!isTargetForeignLang(norm)) {
    return baseEpisode;
  }

  const memKey = `${norm}:${baseEpisode.id}`;
  const mem = episodeMemoryCache.get(memKey);
  if (mem) {
    if (!isEpisodeSubstantiallyUntranslated(baseEpisode, mem)) {
      return mem;
    }
    episodeMemoryCache.delete(memKey);
  }

  const diskFile = cachePath(norm, "podcasts", `${baseEpisode.id}.json`);
  const onDisk = readJsonFile<PodcastEpisodeFull>(diskFile);
  const staleJapaneseCache =
    norm === "ja" &&
    Boolean(
      onDisk?.lines?.some(
        (l) => /[\u3040-\u30ff\u4e00-\u9faf]/.test(l.pron || "") || l.text.includes("殴"),
      ),
    );
  const staleUntranslatedCache =
    Boolean(onDisk) && isEpisodeSubstantiallyUntranslated(baseEpisode, onDisk);
  if (
    onDisk &&
    Array.isArray(onDisk.lines) &&
    onDisk.lines.length > 0 &&
    !staleJapaneseCache &&
    !staleUntranslatedCache
  ) {
    episodeMemoryCache.set(memKey, onDisk);
    return onDisk;
  }

  const uniqueTexts = new Set<string>();
  if (baseEpisode.title.trim()) uniqueTexts.add(baseEpisode.title.trim());
  for (const ch of baseEpisode.chapters) {
    if (ch.titleEn.trim()) uniqueTexts.add(ch.titleEn.trim());
  }
  for (const l of baseEpisode.lines) {
    if (l.text.trim()) uniqueTexts.add(l.text.trim());
  }
  for (const v of baseEpisode.vocabHighlights) {
    if (v.term.trim()) uniqueTexts.add(v.term.trim());
  }

  const translatedMap = await translateUniqueStrings([...uniqueTexts], norm);

  const localizedLines: PodcastLine[] = await Promise.all(
    baseEpisode.lines.map(async (l) => {
      const pair = translatedMap.get(l.text.trim());
      const nextText = pair?.text || l.text;
      let rawPron = pair?.pron || "";
      if (norm === "ja" && (!rawPron || /[\u3040-\u30ff\u4e00-\u9faf]/.test(rawPron))) {
        rawPron = await japaneseToRomajiAsync(nextText);
      }
      const nextPron = resolvePhoneticForUiLang({
        learningLang: norm,
        targetText: nextText,
        rawPron,
        uiLang: "ar",
      });
      return {
        ...l,
        text: nextText,
        pron: nextPron,
      };
    }),
  );

  const localizedHighlights: PodcastVocabHighlight[] = await Promise.all(
    baseEpisode.vocabHighlights.map(async (v) => {
      const pair = translatedMap.get(v.term.trim());
      const nextTerm = pair?.text || v.term;
      let rawPron = pair?.pron || "";
      if (norm === "ja" && (!rawPron || /[\u3040-\u30ff\u4e00-\u9faf]/.test(rawPron))) {
        rawPron = await japaneseToRomajiAsync(nextTerm);
      }
      return {
        ...v,
        term: nextTerm,
        pron: resolvePhoneticForUiLang({
          learningLang: norm,
          targetText: nextTerm,
          rawPron,
          uiLang: "ar",
        }),
      };
    }),
  );

  const localized: PodcastEpisodeFull = {
    ...baseEpisode,
    title: translatedMap.get(baseEpisode.title.trim())?.text || baseEpisode.title,
    chapters: baseEpisode.chapters.map((ch) => ({
      ...ch,
      titleEn: translatedMap.get(ch.titleEn.trim())?.text || ch.titleEn,
    })),
    lines: localizedLines,
    vocabHighlights: localizedHighlights,
  };

  if (!isEpisodeSubstantiallyUntranslated(baseEpisode, localized)) {
    writeJsonFile(diskFile, localized);
    episodeMemoryCache.set(memKey, localized);
  }
  return localized;
}

async function applyUiLangToSummaryList(
  list: PodcastEpisodeSummary[],
  learningLang: string,
  uiLang: string,
): Promise<PodcastEpisodeSummary[]> {
  const cleanUi = normalizeUiLang(uiLang);
  if (cleanUi === "ar") return list;
  const arabicUi = isArabicScriptUi(cleanUi);
  const isForeign = isTargetForeignLang(learningLang);

  const entries = list.flatMap((ep) => [
    { enKey: !isForeign ? ep.title : undefined, arabic: ep.arabicTitle, targetFallback: ep.title },
    { arabic: ep.descriptionAr, targetFallback: ep.title },
    { arabic: ep.topicTagAr, targetFallback: ep.cefrCode },
  ]);

  const translated = await localizeMeaningListAsync(entries, cleanUi);
  let idx = 0;
  return list.map((ep) => {
    const nextTitle = translated[idx++] || ep.title;
    const nextDesc = translated[idx++] || ep.title;
    const nextTag = translated[idx++] || ep.cefrCode;
    return {
      ...ep,
      arabicTitle: !arabicUi && ARABIC_CHAR_RE.test(nextTitle) ? ep.title : nextTitle,
      descriptionAr: !arabicUi && ARABIC_CHAR_RE.test(nextDesc) ? ep.title : nextDesc,
      topicTagAr: !arabicUi && ARABIC_CHAR_RE.test(nextTag) ? ep.cefrCode : nextTag,
    };
  });
}

async function applyUiLangToEpisodeFull(
  ep: PodcastEpisodeFull,
  learningLang: string,
  uiLang: string,
): Promise<PodcastEpisodeFull> {
  const cleanUi = normalizeUiLang(uiLang);
  const arabicUi = isArabicScriptUi(cleanUi);
  const isForeign = isTargetForeignLang(learningLang);

  // Enforce UI-appropriate pure Latin phonetics for every line and highlight
  const phoneticallySynced: PodcastEpisodeFull = {
    ...ep,
    lines: ep.lines.map((l) => ({
      ...l,
      pron: resolvePhoneticForUiLang({
        learningLang,
        targetText: l.text,
        rawPron: l.pron,
        uiLang: cleanUi,
      }),
    })),
    vocabHighlights: ep.vocabHighlights.map((v) => ({
      ...v,
      pron: resolvePhoneticForUiLang({
        learningLang,
        targetText: v.term,
        rawPron: v.pron,
        uiLang: cleanUi,
      }),
    })),
  };

  if (cleanUi === "ar") return phoneticallySynced;

  const metaEntries = [
    { enKey: !isForeign ? ep.title : undefined, arabic: ep.arabicTitle, targetFallback: ep.title },
    { arabic: ep.descriptionAr, targetFallback: ep.title },
    { arabic: ep.topicTagAr, targetFallback: ep.cefrCode },
    ...ep.chapters.map((ch) => ({
      enKey: !isForeign ? ch.titleEn : undefined,
      arabic: ch.titleAr,
      targetFallback: ch.titleEn,
    })),
  ];

  const lineEntries = ep.lines.map((l) => ({
    enKey: !isForeign ? l.text : undefined,
    arabic: l.translation,
    targetFallback: l.text,
  }));

  const highlightEntries = ep.vocabHighlights.map((v) => ({
    enKey: !isForeign ? v.term : undefined,
    arabic: v.translation,
    targetFallback: v.term,
  }));

  const [metaOut, lineOut, hlOut] = await Promise.all([
    localizeMeaningListAsync(metaEntries, cleanUi),
    localizeMeaningListAsync(lineEntries, cleanUi),
    localizeMeaningListAsync(highlightEntries, cleanUi),
  ]);

  let mCursor = 0;
  const nextTitle = metaOut[mCursor++] || ep.title;
  const nextDesc = metaOut[mCursor++] || ep.title;
  const nextTag = metaOut[mCursor++] || ep.cefrCode;

  return {
    ...phoneticallySynced,
    arabicTitle: !arabicUi && ARABIC_CHAR_RE.test(nextTitle) ? ep.title : nextTitle,
    descriptionAr: !arabicUi && ARABIC_CHAR_RE.test(nextDesc) ? ep.title : nextDesc,
    topicTagAr: !arabicUi && ARABIC_CHAR_RE.test(nextTag) ? ep.cefrCode : nextTag,
    chapters: phoneticallySynced.chapters.map((ch) => {
      const nextCh = metaOut[mCursor++] || ch.titleEn;
      return {
        ...ch,
        titleAr: !arabicUi && ARABIC_CHAR_RE.test(nextCh) ? ch.titleEn : nextCh,
      };
    }),
    lines: phoneticallySynced.lines.map((l, idx) => {
      const nextTr = lineOut[idx] || l.text;
      return {
        ...l,
        translation: !arabicUi && ARABIC_CHAR_RE.test(nextTr) ? l.text : nextTr,
      };
    }),
    vocabHighlights: phoneticallySynced.vocabHighlights.map((v, idx) => {
      const nextTr = hlOut[idx] || v.term;
      return {
        ...v,
        translation: !arabicUi && ARABIC_CHAR_RE.test(nextTr) ? v.term : nextTr,
      };
    }),
  };
}

export async function getPodcastsListResponse(opts: {
  lang?: string;
  uiLang?: string;
  level?: number;
  search?: string;
  page?: number;
  pageSize?: number;
}): Promise<PodcastsListResponse> {
  const lang = opts.lang || "en";
  const uiLang = opts.uiLang || "ar";
  const british = isBritishLang(lang);
  const levelFilter =
    typeof opts.level === "number" && Number.isFinite(opts.level) && opts.level >= 0 && opts.level <= 5
      ? opts.level
      : -1;
  const search = (opts.search || "").trim().toLowerCase();
  const page = Math.max(0, opts.page ?? 0);
  const pageSize = Math.min(60, Math.max(6, opts.pageSize ?? PODCAST_PAGE_SIZE));

  const levelCounts: Record<number, number> = {};
  for (const meta of PODCAST_LEVEL_META) {
    levelCounts[meta.level] = 0;
  }
  for (const s of ALL_TOPIC_SEEDS) {
    levelCounts[s.level] = (levelCounts[s.level] ?? 0) + 1;
  }

  let filtered = ALL_TOPIC_SEEDS.map((seed) => buildSummaryFromSeed(seed, british));

  if (levelFilter !== -1) {
    filtered = filtered.filter((e) => e.level === levelFilter);
  }

  const normLang = normalizeTargetLang(lang);
  const start = page * pageSize;

  let items: PodcastEpisodeSummary[];
  let total: number;

  if (!search) {
    total = filtered.length;
    items = filtered.slice(start, start + pageSize);
    if (isTargetForeignLang(normLang) && items.length > 0) {
      const titleList = items.map((e) => e.title.trim()).filter(Boolean);
      const translatedTitles = await translateUniqueStrings(titleList, normLang);
      items = items.map((e) => ({
        ...e,
        title: translatedTitles.get(e.title.trim())?.text || e.title,
      }));
    }
    items = await applyUiLangToSummaryList(items, lang, uiLang);
  } else {
    if (isTargetForeignLang(normLang) && filtered.length > 0) {
      const titleList = filtered.map((e) => e.title.trim()).filter(Boolean);
      const translatedTitles = await translateUniqueStrings(titleList, normLang);
      filtered = filtered.map((e) => ({
        ...e,
        title: translatedTitles.get(e.title.trim())?.text || e.title,
      }));
    }
    filtered = filtered.filter(
      (e) =>
        e.title.toLowerCase().includes(search) ||
        e.arabicTitle.toLowerCase().includes(search) ||
        e.descriptionAr.toLowerCase().includes(search) ||
        e.topicTagAr.toLowerCase().includes(search) ||
        e.cefrCode.toLowerCase().includes(search),
    );
    total = filtered.length;
    items = filtered.slice(start, start + pageSize);
    items = await applyUiLangToSummaryList(items, lang, uiLang);
  }

  return {
    items,
    total,
    totalEpisodes: ALL_TOPIC_SEEDS.length,
    levelCounts,
    page,
    pageSize,
  };
}

export async function getPodcastEpisodeById(
  id: string,
  lang = "en",
  uiLang = "ar",
): Promise<PodcastEpisodeFull | null> {
  const seed = seedById.get(id.trim().toLowerCase());
  if (!seed) return null;

  const british = isBritishLang(lang);
  const baseEpisode = buildEnglishEpisode(seed, british);
  const targetLocalized = await localizeEpisodeToTargetLang(baseEpisode, lang);
  return applyUiLangToEpisodeFull(targetLocalized, lang, uiLang);
}
