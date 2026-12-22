import { deriveChoreographyFromHandPose, type FullBodyChoreography } from "./signAvatarRig3d";
import { FULL_BODY_LANGUAGE_MAP, type FullBodySignItem } from "./signLanguages/fullBodyCorpus";
import { P_C_CUP, P_OPEN_TWO_PALMS } from "./signLanguages/fullBodyCorpusPart1";
import { SIGN_MAP, SIGN_SYSTEM_MAP } from "./signLanguageData";
import type { HandPose, SignEntry } from "./signLanguages/types";

export interface TranslatedSignStep {
  id: string;
  sourceToken: string;
  labelAr: string;
  gloss: string;
  pose: HandPose;
  choreography: FullBodyChoreography;
  durationMs: number;
  kind: "sign" | "letter" | "number";
}

export interface TranslationBuildResult {
  steps: TranslatedSignStep[];
  matchedWordsCount: number;
  spelledLettersCount: number;
}

type ConceptKey =
  | "hello"
  | "welcome"
  | "goodbye"
  | "thankyou"
  | "please"
  | "sorry"
  | "how_are_you"
  | "what_name"
  | "name"
  | "what"
  | "where"
  | "who"
  | "when"
  | "why"
  | "yes"
  | "no"
  | "understand"
  | "not_understand"
  | "water"
  | "eat"
  | "drink"
  | "sleep"
  | "home"
  | "help"
  | "hospital"
  | "doctor"
  | "pain"
  | "stop"
  | "wait"
  | "work"
  | "learn"
  | "good"
  | "happy"
  | "iloveyou"
  | "nice_meet"
  | "good_morning"
  | "want"
  | "me"
  | "you"
  | "mother"
  | "father"
  | "brother"
  | "sister"
  | "family"
  | "friend"
  | "look"
  | "come"
  | "go"
  | "right"
  | "left"
  | "airport"
  | "hotel"
  | "num_0"
  | "num_1"
  | "num_2"
  | "num_3"
  | "num_4"
  | "num_5"
  | "num_6"
  | "num_7"
  | "num_8"
  | "num_9"
  | "num_10";

const WANT_POSE: HandPose = {
  ...P_OPEN_TWO_PALMS,
  index: { ext: 0.65, spread: 8 },
  middle: { ext: 0.65, spread: 2 },
  ring: { ext: 0.65, spread: -3 },
  pinky: { ext: 0.65, spread: -8 },
};

const WANT_CHOREO: FullBodyChoreography = {
  durationSec: 1.9,
  expression: "neutral",
  expressionLabelAr: "سحب الكفين نحو الصدر للتعبير عن الرغبة أو الحاجة",
  twoHanded: true,
  frames: [
    {
      rAnchor: "out-forward",
      rOffset: [-0.08, -0.02, -0.08],
      lAnchor: "neutral-left",
      lOffset: [-0.04, -0.02, 0.16],
    },
    {
      rAnchor: "neutral-center",
      rOffset: [-0.06, -0.02, -0.04],
      lAnchor: "neutral-left",
      lOffset: [-0.14, -0.02, 0.04],
    },
    {
      rAnchor: "chest",
      rOffset: [-0.08, 0.0, 0.06],
      lAnchor: "chest",
      lOffset: [0.18, 0.0, 0.06],
    },
  ],
};

// Map each language's curated FullBodySignItem IDs to canonical semantic ConceptKeys
const LANG_CONCEPT_SIGN_IDS: Record<string, Partial<Record<ConceptKey, string[]>>> = {
  arsl: {
    hello: ["arsl-salam"],
    welcome: ["arsl-ahlan"],
    thankyou: ["arsl-shukran"],
    please: ["arsl-minfadlak"],
    how_are_you: ["arsl-kaifa-haluk"],
    what_name: ["arsl-ma-ismuk"],
    where: ["arsl-ayna"],
    yes: ["arsl-naam"],
    no: ["arsl-la"],
    understand: ["arsl-afham"],
    water: ["arsl-water"],
    drink: ["arsl-water"],
    home: ["arsl-bayt"],
    help: ["arsl-help"],
    hospital: ["arsl-hospital"],
    doctor: ["arsl-hospital"],
  },
  asl: {
    hello: ["asl-hello"],
    thankyou: ["asl-thankyou"],
    please: ["asl-please"],
    sorry: ["asl-sorry"],
    name: ["asl-name"],
    what_name: ["asl-name"],
    what: ["asl-what"],
    where: ["asl-where"],
    understand: ["asl-understand"],
    water: ["asl-water"],
    iloveyou: ["asl-ily"],
    nice_meet: ["asl-nice-meet"],
    home: ["asl-home"],
    help: ["asl-help"],
    hospital: ["asl-hospital"],
  },
  bsl: {
    hello: ["bsl-hello"],
    thankyou: ["bsl-thankyou"],
    please: ["bsl-please"],
    sorry: ["bsl-sorry"],
    name: ["bsl-name"],
    what: ["bsl-what"],
    where: ["bsl-where"],
    how_are_you: ["bsl-how-are-you"],
    understand: ["bsl-understand"],
    water: ["bsl-water"],
    home: ["bsl-home"],
    help: ["bsl-help"],
    doctor: ["bsl-doctor"],
    good_morning: ["bsl-good-morning"],
  },
  lsf: {
    hello: ["lsf-bonjour"],
    thankyou: ["lsf-merci"],
    please: ["lsf-svp"],
    sorry: ["lsf-pardon"],
    how_are_you: ["lsf-cava"],
    name: ["lsf-nom"],
    what: ["lsf-quoi"],
    where: ["lsf-ou"],
    understand: ["lsf-comprendre"],
    water: ["lsf-eau"],
    home: ["lsf-maison"],
    help: ["lsf-aider"],
    hospital: ["lsf-hopital"],
    yes: ["lsf-oui"],
  },
  dgs: {
    hello: ["dgs-hallo"],
    thankyou: ["dgs-danke"],
    please: ["dgs-bitte"],
    sorry: ["dgs-entschuldigung"],
    how_are_you: ["dgs-wie-gehts"],
    name: ["dgs-name"],
    what: ["dgs-was"],
    where: ["dgs-wo"],
    understand: ["dgs-verstehen"],
    water: ["dgs-wasser"],
    home: ["dgs-haus"],
    help: ["dgs-hilfe"],
    doctor: ["dgs-arzt"],
    yes: ["dgs-ja"],
  },
  tid: {
    hello: ["tid-merhaba"],
    thankyou: ["tid-tesekkur"],
    please: ["tid-lutfen"],
    sorry: ["tid-ozur"],
    how_are_you: ["tid-nasilsin"],
    name: ["tid-ad"],
    what: ["tid-ne"],
    where: ["tid-nerede"],
    understand: ["tid-anliyorum"],
    water: ["tid-su"],
    home: ["tid-ev"],
    help: ["tid-yardim"],
    hospital: ["tid-hastane"],
    yes: ["tid-evet"],
  },
  rsl: {
    hello: ["rsl-privet"],
    thankyou: ["rsl-spasibo"],
    please: ["rsl-pozhaluysta"],
    sorry: ["rsl-izvinite"],
    how_are_you: ["rsl-kak-dela"],
    name: ["rsl-imya"],
    what: ["rsl-chto"],
    where: ["rsl-gde"],
    understand: ["rsl-ponimayu"],
    water: ["rsl-voda"],
    home: ["rsl-dom"],
    help: ["rsl-pomosh"],
    hospital: ["rsl-bolnitsa"],
    yes: ["rsl-da"],
  },
  jsl: {
    hello: ["jsl-konnichiwa"],
    thankyou: ["jsl-arigatou"],
    sorry: ["jsl-sumimasen"],
    please: ["jsl-onegaishimasu"],
    how_are_you: ["jsl-genki"],
    name: ["jsl-namae"],
    what: ["jsl-nani"],
    where: ["jsl-doko"],
    understand: ["jsl-wakarimasu"],
    water: ["jsl-mizu"],
    home: ["jsl-ie"],
    help: ["jsl-tasukete"],
    hospital: ["jsl-byouin"],
    yes: ["jsl-hai"],
  },
  is: {
    hello: ["is-hello"],
    thankyou: ["is-thankyou"],
    please: ["is-please"],
    sorry: ["is-sorry"],
    how_are_you: ["is-how-are-you"],
    name: ["is-name"],
    what: ["is-what"],
    where: ["is-where"],
    understand: ["is-understand"],
    water: ["is-water"],
    airport: ["is-airport"],
    hotel: ["is-hotel"],
    help: ["is-help"],
    hospital: ["is-medical"],
  },
};

// Shared hand-entry fallback concepts from EVERYDAY_SIGNS + numbers
const FALLBACK_SIGN_MAP: Partial<Record<ConceptKey, string>> = {
  hello: "greet-hello",
  goodbye: "greet-goodbye",
  thankyou: "greet-thankyou",
  please: "greet-please",
  sorry: "greet-sorry",
  yes: "greet-yes",
  no: "greet-no",
  iloveyou: "greet-iloveyou",
  happy: "greet-happy",
  good: "greet-good",
  name: "greet-name",
  me: "fam-me",
  you: "fam-you",
  mother: "fam-mother",
  father: "fam-father",
  brother: "fam-brother",
  sister: "fam-sister",
  family: "fam-family",
  friend: "fam-friend",
  water: "daily-water",
  eat: "daily-eat",
  drink: "daily-drink",
  sleep: "daily-sleep",
  home: "daily-home",
  learn: "daily-learn",
  understand: "daily-understand",
  wait: "daily-wait",
  work: "daily-work",
  what: "q-what",
  where: "q-where",
  who: "q-who",
  when: "q-when",
  why: "q-why",
  look: "q-look",
  come: "q-come",
  go: "q-go",
  help: "em-help",
  stop: "em-stop",
  pain: "em-pain",
  doctor: "em-doctor",
  hospital: "em-hospital",
  right: "em-right",
  left: "em-left",
  num_0: "num-0",
  num_1: "num-1",
  num_2: "num-2",
  num_3: "num-3",
  num_4: "num-4",
  num_5: "num-5",
  num_6: "num-6",
  num_7: "num-7",
  num_8: "num-8",
  num_9: "num-9",
  num_10: "num-10",
};

function normalizePhraseText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "") // Arabic tashkeel
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[.,!؟?،؛:"'()[\]{}]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const PHRASE_SYNONYMS: Array<[string, ConceptKey[]]> = [
  ["السلام عليكم", ["hello"]],
  ["وعليكم السلام", ["hello"]],
  ["اهلا وسهلا", ["welcome"]],
  ["يا هلا", ["welcome"]],
  ["صباح الخير", ["good_morning"]],
  ["good morning", ["good_morning"]],
  ["مع السلامه", ["goodbye"]],
  ["في امان الله", ["goodbye"]],
  ["good bye", ["goodbye"]],
  ["goodbye", ["goodbye"]],
  ["bye", ["goodbye"]],
  ["كيف حالك", ["how_are_you"]],
  ["كيف الحال", ["how_are_you"]],
  ["how are you", ["how_are_you"]],
  ["شلونك", ["how_are_you"]],
  ["شلونكم", ["how_are_you"]],
  ["شخبارك", ["how_are_you"]],
  ["شكو ماكو", ["how_are_you"]],
  ["من فضلك", ["please"]],
  ["لو سمحت", ["please"]],
  ["رحمه لوالديك", ["please"]],
  ["الله يخليك", ["please"]],
  ["شكرا جزيلا", ["thankyou"]],
  ["شكرا لك", ["thankyou"]],
  ["thank you", ["thankyou"]],
  ["ma ismak", ["what_name"]],
  ["ما اسمك", ["what_name"]],
  ["شنو اسمك", ["what_name"]],
  ["ايش اسمك", ["what_name"]],
  ["what is your name", ["what_name"]],
  ["تشرفنا", ["nice_meet"]],
  ["تشرفت بلقائك", ["nice_meet"]],
  ["nice to meet you", ["nice_meet"]],
  ["احبك", ["iloveyou"]],
  ["i love you", ["iloveyou"]],
  ["لا افهم", ["no", "understand"]],
  ["ما افتهمت", ["no", "understand"]],
  ["ما فهمت", ["no", "understand"]],
  ["dont understand", ["no", "understand"]],
  ["i am sorry", ["sorry"]],
  ["excuse me", ["sorry"]],
  ["احتاج مساعده", ["want", "help"]],
  ["اريد مساعده", ["want", "help"]],
  ["ساعدني من فضلك", ["help", "please"]],
];

const WORD_SYNONYMS: Record<string, ConceptKey> = {
  // Greetings
  مرحبا: "hello",
  هلا: "hello",
  اهلا: "welcome",
  هلو: "hello",
  سلام: "hello",
  hello: "hello",
  hi: "hello",
  hey: "hello",
  شلونك: "how_are_you",
  شلونكم: "how_are_you",
  شخبارك: "how_are_you",
  تشرفنا: "nice_meet",
  احبك: "iloveyou",
  merhaba: "hello",
  bonjour: "hello",
  hallo: "hello",
  privet: "hello",
  konnichiwa: "hello",
  شكرا: "thankyou",
  مشكور: "thankyou",
  يسلمو: "thankyou",
  ممنون: "thankyou",
  thanks: "thankyou",
  thank: "thankyou",
  merci: "thankyou",
  danke: "thankyou",
  tesekkur: "thankyou",
  arigatou: "thankyou",
  رجاء: "please",
  please: "please",
  اسف: "sorry",
  اعتذر: "sorry",
  سوري: "sorry",
  عفوا: "sorry",
  معذره: "sorry",
  sorry: "sorry",
  pardon: "sorry",

  // Affirmation / Negation / Comprehension
  نعم: "yes",
  اي: "yes",
  ايه: "yes",
  ايوه: "yes",
  بلي: "yes",
  موافق: "yes",
  اكيد: "yes",
  طبعا: "yes",
  yes: "yes",
  yeah: "yes",
  ok: "yes",
  okay: "yes",
  لا: "no",
  كلا: "no",
  مو: "no",
  ماكو: "no",
  ابدا: "no",
  no: "no",
  not: "no",
  فهمت: "understand",
  افهم: "understand",
  افتهمت: "understand",
  فاهم: "understand",
  استوعب: "understand",
  understand: "understand",

  // Questions
  ماذا: "what",
  شنو: "what",
  ايش: "what",
  شو: "what",
  what: "what",
  اين: "where",
  وين: "where",
  فين: "where",
  where: "where",
  منو: "who",
  who: "who",
  متي: "when",
  يمتي: "when",
  when: "when",
  لماذا: "why",
  ليش: "why",
  ليه: "why",
  why: "why",
  اسم: "name",
  اسمي: "name",
  اسمك: "name",
  name: "name",

  // Needs & Everyday
  اريد: "want",
  احتاج: "want",
  ابغي: "want",
  عايز: "want",
  want: "want",
  need: "want",
  ماء: "water",
  ماي: "water",
  مي: "water",
  مياه: "water",
  عطشان: "water",
  water: "water",
  اشرب: "drink",
  شرب: "drink",
  drink: "drink",
  طعام: "eat",
  اكل: "eat",
  جوعان: "eat",
  خبز: "eat",
  eat: "eat",
  food: "eat",
  نوم: "sleep",
  نام: "sleep",
  نايم: "sleep",
  نعسان: "sleep",
  sleep: "sleep",
  بيت: "home",
  منزل: "home",
  دار: "home",
  home: "home",
  house: "home",
  مساعده: "help",
  ساعدني: "help",
  ساعد: "help",
  النجده: "help",
  انقذني: "help",
  help: "help",
  مستشفي: "hospital",
  مشفه: "hospital",
  عياده: "hospital",
  طوارئ: "hospital",
  hospital: "hospital",
  طبيب: "doctor",
  دكتور: "doctor",
  دكتوره: "doctor",
  مريض: "doctor",
  doctor: "doctor",
  الم: "pain",
  وجع: "pain",
  يوجعني: "pain",
  pain: "pain",
  hurt: "pain",
  توقف: "stop",
  قف: "stop",
  اوكف: "stop",
  stop: "stop",
  انتظر: "wait",
  لحظه: "wait",
  اصبر: "wait",
  شويه: "wait",
  wait: "wait",
  عمل: "work",
  شغل: "work",
  وظيفه: "work",
  work: "work",
  اتعلم: "learn",
  تعلم: "learn",
  درس: "learn",
  learn: "learn",
  جيد: "good",
  بخير: "good",
  زين: "good",
  تمام: "good",
  طيب: "good",
  الحمدلله: "good",
  good: "good",
  fine: "good",
  سعيد: "happy",
  فرحان: "happy",
  مبسوط: "happy",
  happy: "happy",
  انا: "me",
  اني: "me",
  me: "me",
  i: "me",
  انت: "you",
  انتي: "you",
  you: "you",
  ام: "mother",
  امي: "mother",
  ماما: "mother",
  والده: "mother",
  mother: "mother",
  mom: "mother",
  اب: "father",
  ابي: "father",
  بابا: "father",
  والد: "father",
  father: "father",
  dad: "father",
  اخ: "brother",
  اخوي: "brother",
  brother: "brother",
  اخت: "sister",
  اختي: "sister",
  sister: "sister",
  عائله: "family",
  اهلي: "family",
  اسره: "family",
  family: "family",
  صديق: "friend",
  صديقي: "friend",
  صاحب: "friend",
  friend: "friend",
  انظر: "look",
  شوف: "look",
  look: "look",
  تعال: "come",
  come: "come",
  اذهب: "go",
  روح: "go",
  go: "go",
  يمين: "right",
  right: "right",
  يسار: "left",
  شمال: "left",
  left: "left",
  مطار: "airport",
  طائره: "airport",
  airport: "airport",
  فندق: "hotel",
  hotel: "hotel",

  // Numbers 0..10
  "0": "num_0",
  صفر: "num_0",
  zero: "num_0",
  "1": "num_1",
  واحد: "num_1",
  one: "num_1",
  "2": "num_2",
  اثنين: "num_2",
  اثنان: "num_2",
  two: "num_2",
  "3": "num_3",
  ثلاثه: "num_3",
  three: "num_3",
  "4": "num_4",
  اربعه: "num_4",
  four: "num_4",
  "5": "num_5",
  خمسه: "num_5",
  five: "num_5",
  "6": "num_6",
  سته: "num_6",
  six: "num_6",
  "7": "num_7",
  سبعه: "num_7",
  seven: "num_7",
  "8": "num_8",
  ثمانيه: "num_8",
  eight: "num_8",
  "9": "num_9",
  تسعه: "num_9",
  nine: "num_9",
  "10": "num_10",
  عشره: "num_10",
  ten: "num_10",
};

const STOP_WORDS = new Set([
  "و",
  "في",
  "من",
  "الي",
  "على",
  "عن",
  "مع",
  "ان",
  "اني",
  "هل",
  "يا",
  "هذا",
  "هذه",
  "لو",
  "a",
  "an",
  "the",
  "to",
  "in",
  "on",
  "at",
  "for",
  "of",
  "is",
  "am",
  "are",
  "do",
]);

function resolveConceptToSign(
  concept: ConceptKey,
  langId: string,
  sourceToken: string,
  idx: number,
): TranslatedSignStep | null {
  if (concept === "want") {
    return {
      id: `local-want-${idx}`,
      sourceToken,
      labelAr: "أريد / أحتاج",
      gloss: "WANT / NEED",
      pose: WANT_POSE,
      choreography: WANT_CHOREO,
      durationMs: 1850,
      kind: "sign",
    };
  }

  const curriculum = FULL_BODY_LANGUAGE_MAP[langId];
  const mappedIds = LANG_CONCEPT_SIGN_IDS[langId]?.[concept];
  if (curriculum && mappedIds?.length) {
    const signObj: FullBodySignItem | undefined = curriculum.signs.find((s) =>
      mappedIds.includes(s.id),
    );
    if (signObj) {
      return {
        id: `lang-${signObj.id}-${idx}`,
        sourceToken,
        labelAr: signObj.labelAr,
        gloss: signObj.gloss,
        pose: signObj.handPose,
        choreography: signObj.choreography,
        durationMs: Math.round((signObj.choreography.durationSec ?? 2.1) * 1000),
        kind: "sign",
      };
    }
  }

  // Fallback to shared anatomical signs (including numbers 0..10, family, emergency)
  const fallbackId = FALLBACK_SIGN_MAP[concept];
  if (fallbackId) {
    const entry = SIGN_MAP.get(fallbackId);
    if (entry) {
      return {
        id: `shared-${entry.id}-${idx}`,
        sourceToken,
        labelAr: entry.labelAr,
        gloss: entry.labelEn || entry.symbol,
        pose: entry.pose,
        choreography: deriveChoreographyFromHandPose(entry.pose),
        durationMs: concept.startsWith("num_") ? 1450 : 1950,
        kind: concept.startsWith("num_") ? "number" : "sign",
      };
    }
  }

  // Cross-language fallback for concepts like welcome / airport / hotel / good_morning / iloveyou
  for (const lId of ["arsl", "asl", "is", "bsl"]) {
    const ids = LANG_CONCEPT_SIGN_IDS[lId]?.[concept];
    const curr = FULL_BODY_LANGUAGE_MAP[lId];
    if (curr && ids?.length) {
      const signObj = curr.signs.find((s) => ids.includes(s.id));
      if (signObj) {
        return {
          id: `cross-${signObj.id}-${idx}`,
          sourceToken,
          labelAr: signObj.labelAr,
          gloss: signObj.gloss,
          pose: signObj.handPose,
          choreography: signObj.choreography,
          durationMs: 2050,
          kind: "sign",
        };
      }
    }
  }

  return null;
}

function normalizeArabicCharForSign(ch: string): string {
  if (ch === "ا" || ch === "إ" || ch === "آ") return "أ";
  if (ch === "ى" || ch === "ئ") return "ي";
  if (ch === "ؤ") return "و";
  return ch;
}

function buildCharLookup(systemId: string): Map<string, SignEntry> {
  const sys = SIGN_SYSTEM_MAP.get(systemId) ?? SIGN_SYSTEM_MAP.get("arsl");
  const map = new Map<string, SignEntry>();
  if (!sys) return map;
  for (const e of sys.entries) {
    map.set(e.symbol.toUpperCase(), e);
    map.set(e.symbol, e);
  }
  return map;
}

function spellWordIntoSteps(
  word: string,
  preferredLangId: string,
  startIdx: number,
): TranslatedSignStep[] {
  const isArabicWord = /[\u0600-\u06FF]/.test(word);
  const sysId = isArabicWord
    ? "arsl"
    : SIGN_SYSTEM_MAP.has(preferredLangId) && preferredLangId !== "arsl"
      ? preferredLangId
      : "asl";
  const lookup = buildCharLookup(sysId);
  const steps: TranslatedSignStep[] = [];
  const chars = Array.from(word.slice(0, 10));

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (
      isArabicWord &&
      ch === "ل" &&
      (chars[i + 1] === "ا" || chars[i + 1] === "أ" || chars[i + 1] === "إ") &&
      lookup.has("لا")
    ) {
      const entry = lookup.get("لا")!;
      steps.push({
        id: `spell-${startIdx}-${i}`,
        sourceToken: word,
        labelAr: `تهجئة: ${word} (لا)`,
        gloss: "لا",
        pose: entry.pose,
        choreography: deriveChoreographyFromHandPose(entry.pose),
        durationMs: 1100,
        kind: "letter",
      });
      i++;
      continue;
    }

    const key = isArabicWord ? normalizeArabicCharForSign(ch) : ch.toUpperCase();
    const entry = lookup.get(key) ?? lookup.get(ch);
    if (!entry) continue;

    steps.push({
      id: `spell-${startIdx}-${i}`,
      sourceToken: word,
      labelAr: `تهجئة: ${word} (${entry.symbol})`,
      gloss: entry.symbol,
      pose: entry.pose,
      choreography: deriveChoreographyFromHandPose(entry.pose),
      durationMs: 1050,
      kind: "letter",
    });
  }

  return steps;
}

/**
 * Instant, ZERO-AI-cost local speech/text-to-sign translator.
 * Matches multi-word Arabic/Iraqi/English phrases, single words, numbers, and falls back
 * seamlessly to authentic fingerspelling for names or rare words.
 */
export function translateSpeechOrTextToSigns(
  rawText: string,
  langId: string = "arsl",
): TranslationBuildResult {
  const normalized = normalizePhraseText(rawText);
  if (!normalized) {
    return { steps: [], matchedWordsCount: 0, spelledLettersCount: 0 };
  }

  // Try matching known multi-word phrases from left to right cleanly
  const words = normalized.split(" ").filter(Boolean);
  const steps: TranslatedSignStep[] = [];
  let matchedWordsCount = 0;
  let spelledLettersCount = 0;
  let i = 0;
  let stepCounter = 0;

  while (i < words.length) {
    let matchedMulti = false;
    // Check 3-word and 2-word phrases first
    for (const span of [3, 2]) {
      if (i + span <= words.length) {
        const candidate = words.slice(i, i + span).join(" ");
        const phraseHit = PHRASE_SYNONYMS.find(([phrase]) => phrase === candidate);
        if (phraseHit) {
          for (const concept of phraseHit[1]) {
            const st = resolveConceptToSign(concept, langId, candidate, stepCounter++);
            if (st) steps.push(st);
          }
          matchedWordsCount += span;
          i += span;
          matchedMulti = true;
          break;
        }
      }
    }
    if (matchedMulti) continue;

    const w = words[i];
    i += 1;

    if (STOP_WORDS.has(w)) continue;

    // Strip leading Arabic "و" ("ومستشفى", "وشكرا") or "ال" ("المستشفى", "الماء", "البيت") when unmatched
    const strippedCandidates = [w];
    if (w.startsWith("و") && w.length > 2) strippedCandidates.push(w.slice(1));
    if (w.startsWith("ال") && w.length > 3) strippedCandidates.push(w.slice(2));
    if (w.startsWith("وال") && w.length > 4) strippedCandidates.push(w.slice(3));

    let conceptHit: ConceptKey | undefined;
    for (const cand of strippedCandidates) {
      if (WORD_SYNONYMS[cand]) {
        conceptHit = WORD_SYNONYMS[cand];
        break;
      }
    }

    if (conceptHit) {
      const st = resolveConceptToSign(conceptHit, langId, w, stepCounter++);
      if (st) {
        steps.push(st);
        matchedWordsCount += 1;
        continue;
      }
    }

    // Fallback: Fingerspell unknown words/names smoothly using real Sign Alphabet
    const spelled = spellWordIntoSteps(w, langId, stepCounter++);
    if (spelled.length > 0) {
      steps.push(...spelled);
      spelledLettersCount += spelled.length;
    }
  }

  // Fallback gentle open-cup if user typed only punctuation/stopwords
  if (steps.length === 0 && rawText.trim().length > 0) {
    steps.push({
      id: "fallback-pose",
      sourceToken: rawText.trim(),
      labelAr: rawText.trim(),
      gloss: rawText.trim().toUpperCase(),
      pose: P_C_CUP,
      choreography: deriveChoreographyFromHandPose(P_C_CUP),
      durationMs: 1800,
      kind: "sign",
    });
  }

  return {
    steps: steps.slice(0, 36),
    matchedWordsCount,
    spelledLettersCount,
  };
}
