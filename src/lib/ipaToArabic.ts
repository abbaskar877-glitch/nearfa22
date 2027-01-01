import { localizeClientPhonetic } from "./latinPhoneticRules";

const ARABIC_RE = /[\u0600-\u06FF]/;

// Fast, crystal-clear Arabic readings for common English words (including all Kids Path vocabulary)
const EXACT_EN_AR_PRON: Record<string, string> = {
  // Animals
  cat: "كات",
  dog: "دوغ",
  lion: "لايُن",
  tiger: "تايغَر",
  bear: "بَير",
  rabbit: "رابِت",
  fox: "فوكس",
  wolf: "وُلف",
  elephant: "إليفَنت",
  giraffe: "جِراف",
  monkey: "مَنكي",
  zebra: "زيبرا",
  panda: "باندا",
  horse: "هورس",
  cow: "كاو",
  sheep: "شيب",
  goat: "غوت",
  chicken: "تِشِكِن",
  duck: "دَك",
  bird: "بَيرد",
  eagle: "إيغَل",
  owl: "آول",
  parrot: "بارُت",
  penguin: "بِنغوِن",
  fish: "فِش",
  shark: "شارك",
  whale: "وِيل",
  dolphin: "دولفِن",
  turtle: "تَرتَل",
  frog: "فروغ",
  snake: "سنِيك",
  bee: "بي",
  butterfly: "بَتَرفلاي",
  ant: "آنت",
  spider: "سبايدَر",
  ladybug: "لَيدي بَغ",
  snail: "سنِيل",
  camel: "كامَل",
  deer: "دير",
  hippo: "هِبو",
  rhino: "راينو",
  kangaroo: "كانغَرو",
  koala: "كوالا",
  crab: "كراب",
  octopus: "أوكتوبُس",
  // Food
  apple: "آپَل",
  banana: "بَنانا",
  orange: "أورِنج",
  strawberry: "ستروبَري",
  grape: "غرَيب",
  watermelon: "ووتَرمِلون",
  cherry: "تشَري",
  lemon: "لَمون",
  pear: "بَير",
  peach: "بيتش",
  mango: "مانغو",
  pineapple: "باين آبل",
  carrot: "كارُت",
  tomato: "توماتو",
  potato: "بوتَيتو",
  broccoli: "بروكولي",
  corn: "كورن",
  mushroom: "مَشروم",
  bread: "برِد",
  cheese: "تشيز",
  milk: "مِلك",
  egg: "إيغ",
  water: "ووتَر",
  juice: "جوس",
  cake: "كِيك",
  cookie: "كوكي",
  icecream: "آيس كريم",
  "ice cream": "آيس كريم",
  pizza: "بيتزا",
  burger: "بَرغَر",
  rice: "رايس",
  soup: "سوب",
  honey: "هَني",
  donut: "دونَت",
  // Family & Home / Body / School
  mom: "مام",
  mother: "ماذَر",
  dad: "داد",
  father: "فاذَر",
  baby: "بَيبي",
  boy: "بوي",
  girl: "غَرل",
  family: "فامِلي",
  friend: "فرِند",
  house: "هاوس",
  bed: "بِد",
  chair: "تشَير",
  table: "تَيبَل",
  door: "دور",
  window: "وِندو",
  lamp: "لامب",
  clock: "كلوك",
  key: "كي",
  book: "بوك",
  pencil: "بِنسَل",
  bag: "باغ",
  ball: "بول",
  gift: "غِفت",
  balloon: "بَلون",
  crown: "كراون",
  hat: "هات",
  shoe: "شو",
  shirt: "شَيرت",
  glasses: "غلاسِز",
  phone: "فون",
  camera: "كامِرا",
  cup: "كَب",
  spoon: "سبون",
  toothbrush: "توث برَش",
  soap: "سوب",
  hand: "هاند",
  eye: "آي",
  ear: "إير",
  nose: "نوز",
  mouth: "ماوث",
  heart: "هارت",
  // Nature & Space
  sun: "سَن",
  moon: "مون",
  star: "ستار",
  cloud: "كلاود",
  rain: "رَين",
  snow: "سنو",
  rainbow: "رَينبو",
  tree: "تري",
  flower: "فلاوَر",
  leaf: "ليف",
  mountain: "ماونتِن",
  sea: "سي",
  island: "آيلَند",
  fire: "فايَر",
  lightning: "لايتنِنغ",
  umbrella: "أمبرِلا",
  rock: "روك",
  planet: "بلانِت",
  earth: "إيرث",
  volcano: "فولكِينو",
  cactus: "كاكتُس",
  // Vehicles
  car: "كار",
  bus: "بَس",
  train: "ترَين",
  plane: "بلَين",
  airplane: "إير بلَين",
  helicopter: "هَليكوبتَر",
  rocket: "روكِت",
  ship: "شِب",
  boat: "بوت",
  bike: "بايك",
  bicycle: "بايسِكَل",
  truck: "ترَك",
  tractor: "تراكتَر",
  ambulance: "أمبيولَنس",
  firetruck: "فايَر ترَك",
  policecar: "بوليس كار",
  submarine: "سَبمَرين",
  scooter: "سكوتَر",
  balloon_air: "بالون",
  // Colors & Shapes
  red: "رِد",
  blue: "بلو",
  yellow: "يَلو",
  green: "غرين",
  purple: "بَربَل",
  pink: "بِنك",
  black: "بلاك",
  white: "وايت",
  brown: "براون",
  gray: "غرَي",
  grey: "غرَي",
  circle: "سَركَل",
  square: "سكوِير",
  triangle: "تراي أنغَل",
  diamond: "دايمَند",
  gold: "غولد",
  // Numbers
  one: "وَن",
  two: "تو",
  three: "ثري",
  four: "فور",
  five: "فايف",
  six: "سِكس",
  seven: "سِفَن",
  eight: "إيت",
  nine: "ناين",
  ten: "تِن",
  // Common IELTS / Academic words
  exacerbate: "إغزاسَربَيت",
  mitigate: "مِتِغَيت",
  alleviate: "أليفيَيت",
  ubiquitous: "يوبيكوِتَس",
  pragmatic: "براغماتِك",
  resilience: "رِزِليَنس",
  sustainable: "سَستَينَبَل",
  unprecedented: "أنبرِسِدِنتِد",
  ambiguous: "أمبيغيوَس",
  coherent: "كوهيرَنت",
  inevitable: "إنِفِتَبَل",
  comprehensive: "كومبرِهَنسِف",
  fluctuate: "فلوكتشُوِيت",
  paradigm: "بارَدايم",
  deteriorate: "دِتيريَرَيت",
  substantial: "سَبستانشَل",
  proliferation: "برولِفَرَيشَن",
  meticulous: "مِتِكْيولَس",
  empirical: "إمبيرِكَل",
  preliminary: "برِلِمِنَري",
  subsequent: "سَبسِكوَنت",
  incentive: "إنسَنتِف",
  constraint: "كونسترَينت",
  disparity: "دِسبارِتي",
  prevalent: "برِفَلَنت",
  catalyst: "كاتَلِست",
  serendipity: "سَرِندِبِتي",
  eloquent: "إلوكوَنت",
};

// Multi-character IPA sequences MUST be matched before single characters
const IPA_MULTI: ReadonlyArray<[string, string]> = [
  ["tʃ", "تش"],
  ["dʒ", "ج"],
  ["eɪ", "َيت".slice(0, 2)], // َـي
  ["aɪ", "اي"],
  ["ɔɪ", "وي"],
  ["aʊ", "او"],
  ["oʊ", "و"],
  ["əʊ", "و"],
  ["ɪə", "يَ"],
  ["eə", "َير"],
  ["ʊə", "وَر"],
  ["iː", "ي"],
  ["uː", "و"],
  ["ɑː", "ا"],
  ["ɔː", "و"],
  ["ɜː", "َر"],
  ["əː", "َر"],
  ["ɑr", "ار"],
  ["ɔr", "ور"],
  ["ɜr", "َر"],
  ["ər", "َر"],
  ["ŋɡ", "نغ"],
  ["ŋk", "نك"],
];

const IPA_SINGLE: Record<string, string> = {
  p: "ب",
  b: "ب",
  t: "ت",
  d: "د",
  k: "ك",
  g: "غ",
  ɡ: "غ",
  f: "ف",
  v: "ف",
  θ: "ث",
  ð: "ذ",
  s: "س",
  z: "ز",
  ʃ: "ش",
  ʒ: "ج",
  h: "هـ",
  m: "م",
  n: "ن",
  ŋ: "نغ",
  l: "ل",
  r: "ر",
  ɹ: "ر",
  j: "ي",
  w: "و",
  i: "ي",
  ɪ: "ِ",
  e: "ِ",
  ɛ: "َ",
  æ: "ا",
  a: "ا",
  ɑ: "ا",
  ɒ: "و",
  ɔ: "و",
  o: "و",
  ʊ: "ُ",
  u: "و",
  ʌ: "َ",
  ə: "َ",
  ɜ: "َ",
  ɚ: "َر",
  ɝ: "َر",
};

/**
 * Converts an IPA string like "/ɪɡˈzæs.ə.beɪt/" into clean, easy-to-read Arabic
 * transliteration with zero slashes or cryptic phonetic symbols.
 */
export function ipaToReadableArabic(rawIpa: string): string {
  const cleaned = (rawIpa || "")
    .replace(/[\/\[\]]/g, " ")
    .replace(/[ˈˌ.·ː]/g, (m) => (m === "ː" ? m : ""))
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return "";

  const words = cleaned.split(" ");
  const outWords = words.map((w) => {
    let out = "";
    let i = 0;
    while (i < w.length) {
      let matched = false;
      for (const [seq, ar] of IPA_MULTI) {
        if (w.startsWith(seq, i)) {
          // Handle diphthongs carefully
          if (seq === "eɪ") out += "َي";
          else out += ar;
          i += seq.length;
          matched = true;
          break;
        }
      }
      if (matched) continue;
      const ch = w[i];
      if (ch === "ː") {
        i++;
        continue;
      }
      if (ch === "-") {
        out += "-";
        i++;
        continue;
      }
      const mapped = IPA_SINGLE[ch];
      if (mapped) {
        // Avoid leading haraka without carrier alif
        if (!out && (mapped === "َ" || mapped === "ِ" || mapped === "ُ")) {
          out += mapped === "ِ" ? "إِ" : mapped === "ُ" ? "أُ" : "أَ";
        } else if (mapped === "هـ" && i === w.length - 1) {
          out += "ه";
        } else {
          out += mapped;
        }
      }
      i++;
    }
    return out
      .replace(/^هـ/, "هـ")
      .replace(/ََ+/g, "َ")
      .replace(/ِِ+/g, "ِ")
      .replace(/ُُ+/g, "ُ")
      .replace(/َا/g, "ا")
      .replace(/ِي/g, "ي")
      .replace(/ُو/g, "و")
      .replace(/ـ$/g, "")
      .replace(/هـ$/g, "ه");
  });

  return outWords.filter(Boolean).join(" ").trim();
}

/**
 * Returns a clean, slash-free pronunciation readable by Arabic speakers.
 * - Uses curated exact readings for common words
 * - Converts IPA ("/.../") accurately into Arabic letters (never displays ugly slashes!)
 * - Falls back to client phonetic engine for all 60 languages
 */
function getActiveUiLangSafe(explicit?: string): string {
  if (explicit && explicit.trim()) return explicit.trim().toLowerCase().split("-")[0];
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem("lugha-prefs");
      if (raw) {
        const parsed = JSON.parse(raw) as { uiLang?: string };
        if (typeof parsed?.uiLang === "string" && parsed.uiLang.trim()) {
          return parsed.uiLang.trim().toLowerCase().split("-")[0];
        }
      }
    } catch {
      // ignore
    }
  }
  return "ar";
}

export function formatReadablePron(
  rawPron: string | undefined | null,
  term: string,
  lang = "en",
  uiLang?: string,
): string {
  const cleanTerm = (term || "").trim();
  const cleanRaw = (rawPron || "").trim();
  const baseLang = (lang || "en").split("-")[0].toLowerCase();
  const uiBase = getActiveUiLangSafe(uiLang);
  const isArabicUi = uiBase === "ar" || uiBase === "fa" || uiBase === "ur" || uiBase === "ckb" || uiBase === "ps";

  // Non-Arabic UI: NEVER emit Arabic phonetic guide — use client phonetic localizer
  if (!isArabicUi) {
    if (cleanRaw && !ARABIC_RE.test(cleanRaw) && !cleanRaw.includes("/")) {
      return localizeClientPhonetic(cleanRaw, cleanTerm, lang, { uiLang: uiBase })
        .replace(/[\/\[\]]/g, "")
        .trim();
    }
    return localizeClientPhonetic("", cleanTerm, lang, { uiLang: uiBase })
      .replace(/[\/\[\]]/g, "")
      .trim();
  }

  // If already clean Arabic with no slashes/IPA brackets, return it directly
  if (cleanRaw && ARABIC_RE.test(cleanRaw) && !cleanRaw.includes("/")) {
    return cleanRaw;
  }

  // Exact fast dictionary for English words (single or simple phrases)
  if (baseLang === "en" && cleanTerm) {
    const key = cleanTerm.toLowerCase().replace(/[.,!?;:"'()]/g, "").trim();
    if (EXACT_EN_AR_PRON[key]) return EXACT_EN_AR_PRON[key];
  }

  // CJK languages stay in clean Latin pinyin/romaji/romanization without slashes
  if (baseLang === "zh" || baseLang === "yue" || baseLang === "ja" || baseLang === "ko") {
    return cleanRaw.replace(/[\/\[\]]/g, "").trim();
  }

  // If rawPron looks like IPA (has slashes or IPA symbols), convert accurately!
  const looksLikeIpa =
    cleanRaw.includes("/") ||
    /[ɪʊæɑɒɔəɜɛʌʃʒθðŋɡˈˌː]/.test(cleanRaw);

  if (looksLikeIpa) {
    const converted = ipaToReadableArabic(cleanRaw);
    if (converted && ARABIC_RE.test(converted)) {
      return converted;
    }
  }

  // Fallback to built-in transliteration engine
  if (cleanTerm) {
    const fallback = localizeClientPhonetic("", cleanTerm, lang, { uiLang: "ar" })
      .replace(/[\/\[\]]/g, "")
      .trim();
    if (fallback && ARABIC_RE.test(fallback)) return fallback;
  }

  return cleanRaw.replace(/[\/\[\]]/g, "").trim();
}
