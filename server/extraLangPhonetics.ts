import { pinyin } from "pinyin-pro";
import { isLatinPhoneticLang } from "../src/lib/latinPhoneticRules.ts";

export const EXTRA_FOREIGN_LANG_CODES = [
  "pt",
  "hi",
  "ur",
  "id",
  "bn",
  "vi",
  "sw",
  "tl",
  "nl",
  "sv",
  "pl",
  "el",
  "uk",
  "ro",
  "th",
  "ms",
  "no",
  "da",
  "fi",
  "cs",
  "hu",
  "az",
  "uz",
  "kk",
  "ps",
  "am",
  "ta",
  "mr",
  "te",
  "ne",
  "zu",
  "so",
  "af",
  "sr",
  "bg",
  "sq",
  "sk",
  "ka",
  "ar",
  "pcm",
  "yue",
  "gu",
  "kn",
  "my",
  "ml",
  "km",
  "si",
  "hr",
] as const;

export type ExtraForeignLang = (typeof EXTRA_FOREIGN_LANG_CODES)[number];

export const EXTRA_FOREIGN_LANG_SET = new Set<string>(EXTRA_FOREIGN_LANG_CODES);

export const EXTRA_NON_LATIN_SCRIPT_LANGS = new Set<string>([
  "hi",
  "ur",
  "bn",
  "el",
  "uk",
  "th",
  "kk",
  "ps",
  "am",
  "ta",
  "mr",
  "te",
  "ne",
  "sr",
  "bg",
  "ka",
  "ar",
  "yue",
  "gu",
  "kn",
  "my",
  "ml",
  "km",
  "si",
]);

export const EXTRA_LANG_NAME_AR: Record<ExtraForeignLang, string> = {
  pt: "البرتغالية",
  hi: "الهندية",
  ur: "الأردية",
  id: "الإندونيسية",
  bn: "البنغالية",
  vi: "الفيتنامية",
  sw: "السواحيلية",
  tl: "التاغالوغية",
  nl: "الهولندية",
  sv: "السويدية",
  pl: "البولندية",
  el: "اليونانية",
  uk: "الأوكرانية",
  ro: "الرومانية",
  th: "التايلاندية",
  ms: "الملايوية",
  no: "النرويجية",
  da: "الدنماركية",
  fi: "الفنلندية",
  cs: "التشيكية",
  hu: "المجرية",
  az: "الأذربيجانية",
  uz: "الأوزبكية",
  kk: "الكازاخية",
  ps: "البشتوية",
  am: "الأمهرية",
  ta: "التاميلية",
  mr: "الماراثية",
  te: "التيلوغوية",
  ne: "النيبالية",
  zu: "الزولو",
  so: "الصومالية",
  af: "الأفريكانية",
  sr: "الصربية",
  bg: "البلغارية",
  sq: "الألبانية",
  sk: "السلوفاكية",
  ka: "الجورجية",
  ar: "العربية",
  pcm: "البيدجن النيجيرية",
  yue: "الكانتونية",
  gu: "الغوجاراتية",
  kn: "الكنادية",
  my: "البورمية",
  ml: "الماليالامية",
  km: "الخميرية",
  si: "السنهالية",
  hr: "الكرواتية",
};

export const EXTRA_LANG_FULL_NAME: Record<ExtraForeignLang, string> = {
  pt: "Portuguese",
  hi: "Hindi",
  ur: "Urdu",
  id: "Indonesian",
  bn: "Bengali",
  vi: "Vietnamese",
  sw: "Swahili",
  tl: "Tagalog (Filipino)",
  nl: "Dutch",
  sv: "Swedish",
  pl: "Polish",
  el: "Greek",
  uk: "Ukrainian",
  ro: "Romanian",
  th: "Thai",
  ms: "Malay",
  no: "Norwegian",
  da: "Danish",
  fi: "Finnish",
  cs: "Czech",
  hu: "Hungarian",
  az: "Azerbaijani",
  uz: "Uzbek",
  kk: "Kazakh",
  ps: "Pashto",
  am: "Amharic",
  ta: "Tamil",
  mr: "Marathi",
  te: "Telugu",
  ne: "Nepali",
  zu: "Zulu",
  so: "Somali",
  af: "Afrikaans",
  sr: "Serbian",
  bg: "Bulgarian",
  sq: "Albanian",
  sk: "Slovak",
  ka: "Georgian",
  ar: "Arabic",
  pcm: "Nigerian Pidgin",
  yue: "Cantonese (Traditional Chinese)",
  gu: "Gujarati",
  kn: "Kannada",
  my: "Burmese (Myanmar)",
  ml: "Malayalam",
  km: "Khmer",
  si: "Sinhala",
  hr: "Croatian",
};

// ---------- Basic Latin -> Arabic Phonetic Mapper ----------
function latinPhoneticToArabic(
  text: string,
  wordOverrides?: Record<string, string>,
  preRules?: Array<[RegExp, string]>,
): string {
  const words = (text || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  return words
    .map((token) =>
      token
        .split("-")
        .map((word) => {
          const m = word.match(/^([^A-Za-zÀ-ÖØ-öø-ÿĀ-žƠ-ưẠ-ỹƏəʻʼ]*)([A-Za-zÀ-ÖØ-öø-ÿĀ-žƠ-ưẠ-ỹƏəʻʼ]+)([^A-Za-zÀ-ÖØ-öø-ÿĀ-žƠ-ưẠ-ỹƏəʻʼ]*)$/);
          if (!m) return word;
          const [, pre, core, post] = m;
          const lower = core.toLowerCase();
          if (wordOverrides && wordOverrides[lower]) {
            return `${pre}${wordOverrides[lower]}${post}`;
          }
          let w = lower;
          if (preRules) {
            for (const [rx, rep] of preRules) {
              w = w.replace(rx, rep);
            }
          }
          w = w
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/ph/g, "ف")
            .replace(/sh/g, "ش")
            .replace(/ch/g, "تش")
            .replace(/th/g, "ث")
            .replace(/kh/g, "خ")
            .replace(/gh/g, "غ")
            .replace(/ng/g, "نغ")
            .replace(/ny/g, "ني")
            .replace(/qu/g, "كو")
            .replace(/b/g, "ب")
            .replace(/c/g, "ك")
            .replace(/d/g, "د")
            .replace(/f/g, "ف")
            .replace(/g/g, "غ")
            .replace(/h/g, "هـ")
            .replace(/j/g, "ج")
            .replace(/k/g, "ك")
            .replace(/l/g, "ل")
            .replace(/m/g, "م")
            .replace(/n/g, "ن")
            .replace(/p/g, "پ")
            .replace(/q/g, "ك")
            .replace(/r/g, "ر")
            .replace(/s/g, "س")
            .replace(/t/g, "ت")
            .replace(/v/g, "ڤ")
            .replace(/w/g, "و")
            .replace(/x/g, "كس")
            .replace(/y/g, "ي")
            .replace(/z/g, "ز")
            .replace(/^a/, "آ")
            .replace(/a/g, "ا")
            .replace(/^e/, "إي")
            .replace(/e$/g, "يه")
            .replace(/e/g, "ي")
            .replace(/^i/, "إي")
            .replace(/i/g, "ي")
            .replace(/^o/, "أو")
            .replace(/o/g, "و")
            .replace(/^u/, "أو")
            .replace(/u/g, "و");
          return `${pre}${w}${post}`;
        })
        .join("-"),
    )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function portugueseToArabic(ptRaw: string): string {
  return latinPhoneticToArabic(
    ptRaw,
    {
      o: "أو",
      a: "آ",
      os: "أوش",
      as: "آش",
      um: "أوم",
      uma: "أوما",
      de: "دجي",
      do: "دو",
      da: "دا",
      em: "إين",
      no: "نو",
      na: "نا",
      e: "إي",
      é: "إيه",
      são: "ساو",
      não: "ناو",
      sim: "سين",
      olá: "أولا",
      obrigado: "أوبريغادو",
      obrigada: "أوبريغادا",
      por: "پور",
      para: "پارا",
      com: "كوم",
      eu: "إيو",
      você: "ڤوسيه",
      ele: "إيلي",
      ela: "إيلا",
      nós: "نوش",
      que: "كيه",
      quem: "كين",
      bom: "بوم",
      boa: "بوا",
      dia: "دجيا",
    },
    [
      [/ões$/g, "أويش"],
      [/ão$/g, "آو"],
      [/ãe$/g, "آين"],
      [/lh/g, "لي"],
      [/nh/g, "ني"],
      [/ch/g, "ش"],
      [/ç/g, "س"],
      [/qu(?=[ei])/g, "ك"],
      [/gu(?=[ei])/g, "غ"],
      [/rr/g, "رّ"],
      [/ss/g, "سّ"],
      [/j/g, "ژ"],
      [/g(?=[eiéêí])/g, "ژ"],
      [/c(?=[eiéêí])/g, "س"],
      [/x/g, "ش"],
      [/s$/g, "ش"],
    ],
  );
}

export function indonesianToArabic(idRaw: string): string {
  return latinPhoneticToArabic(
    idRaw,
    {
      saya: "سايا",
      aku: "آكو",
      kamu: "كامو",
      anda: "آندا",
      dia: "ديا",
      kami: "كامي",
      kita: "كيتا",
      mereka: "ميريكا",
      dan: "دان",
      atau: "آتاو",
      di: "دي",
      ke: "كيه",
      dari: "داري",
      ini: "إيني",
      itu: "إيتو",
      ya: "يا",
      tidak: "تيداك",
      terima: "تيريما",
      kasih: "كاسيه",
      halo: "هالو",
      apa: "آپا",
      siapa: "سياپا",
      mana: "مانا",
    },
    [
      [/sy/g, "ش"],
      [/kh/g, "خ"],
      [/ny/g, "ني"],
      [/ng/g, "نغ"],
      [/c/g, "تش"],
      [/g/g, "غ"],
      [/j/g, "ج"],
    ],
  );
}

export function vietnameseToArabic(viRaw: string): string {
  return latinPhoneticToArabic(
    viRaw,
    {
      tôi: "توي",
      bạn: "بان",
      anh: "آن",
      em: "إيم",
      và: "ڤا",
      là: "لا",
      có: "كو",
      không: "خونغ",
      vâng: "ڤانغ",
      cảm: "كام",
      ơn: "أون",
      xin: "سين",
      chào: "تشاو",
      nước: "نووك",
      người: "نغووي",
      đây: "داي",
      đó: "دو",
    },
    [
      [/đ/g, "د"],
      [/ngh|ng/g, "نغ"],
      [/nh/g, "ني"],
      [/ch|tr/g, "تش"],
      [/ph/g, "ف"],
      [/th/g, "ت"],
      [/kh/g, "خ"],
      [/gh/g, "غ"],
      [/gi/g, "ز"],
      [/qu/g, "كو"],
      [/ư/g, "او"],
      [/ơ/g, "او"],
      [/ă|â/g, "ا"],
      [/ê/g, "يه"],
      [/ô/g, "و"],
      [/x/g, "س"],
      [/s/g, "ش"],
      [/d/g, "ز"],
    ],
  );
}

export function swahiliToArabic(swRaw: string): string {
  return latinPhoneticToArabic(
    swRaw,
    {
      mimi: "ميمي",
      wewe: "ويوي",
      yeye: "ييي",
      sisi: "سيسي",
      nyinyi: "نينيي",
      wao: "واو",
      habari: "هابآري",
      asante: "آسانتي",
      ndiyo: "نديو",
      hapana: "هاپانا",
      na: "نا",
      ya: "يا",
      wa: "وا",
      kwa: "كوا",
      katika: "كاتيكا",
      maji: "ماجي",
      nyumba: "نيومبا",
    },
    [
      [/ng'/g, "نغ"],
      [/dh/g, "ذ"],
      [/th/g, "ث"],
      [/gh/g, "غ"],
      [/kh/g, "خ"],
      [/sh/g, "ش"],
      [/ch/g, "تش"],
      [/ny/g, "ني"],
      [/ng/g, "نغ"],
      [/g/g, "غ"],
    ],
  );
}

export function tagalogToArabic(tlRaw: string): string {
  return latinPhoneticToArabic(
    tlRaw,
    {
      ang: "آنغ",
      ng: "نانغ",
      mga: "مانغا",
      sa: "سا",
      na: "نا",
      ay: "آي",
      at: "آت",
      ako: "آكو",
      ikaw: "إيكاو",
      ka: "كا",
      siya: "سيا",
      kami: "كامي",
      tayo: "تايو",
      sila: "سيلا",
      oo: "أوؤ",
      hindi: "هيندي",
      kumusta: "كوموستا",
      salamat: "سالامات",
      po: "پو",
      tubig: "توبيغ",
    },
    [
      [/ng/g, "نغ"],
      [/ts/g, "تش"],
      [/g/g, "غ"],
    ],
  );
}

export function dutchToArabic(nlRaw: string): string {
  return latinPhoneticToArabic(
    nlRaw,
    {
      de: "ديه",
      het: "هيت",
      een: "إين",
      en: "إن",
      of: "أوف",
      ik: "إيك",
      jij: "ياي",
      je: "يه",
      hij: "هاي",
      zij: "زاي",
      wij: "ڤاي",
      jullie: "يولي",
      is: "إيس",
      zijn: "زاين",
      ja: "يا",
      nee: "نيه",
      dank: "دانك",
      hallo: "هالو",
      goed: "خوت",
      water: "ڤاتر",
      niet: "نيت",
      met: "ميت",
      van: "ڤان",
      voor: "ڤور",
    },
    [
      [/sch/g, "سخ"],
      [/sj/g, "ش"],
      [/tj/g, "تش"],
      [/ij|ei/g, "آي"],
      [/ui/g, "آوي"],
      [/oe/g, "أو"],
      [/eu/g, "أو"],
      [/ou|au/g, "آو"],
      [/aa/g, "آ"],
      [/ee/g, "إيه"],
      [/oo/g, "أو"],
      [/uu/g, "يو"],
      [/ch/g, "خ"],
      [/g/g, "خ"],
      [/j/g, "ي"],
      [/v/g, "ف"],
      [/w/g, "ڤ"],
    ],
  );
}

export function swedishToArabic(svRaw: string): string {
  return latinPhoneticToArabic(
    svRaw,
    {
      och: "أوك",
      att: "آت",
      det: "ديه",
      är: "إير",
      jag: "ياغ",
      du: "دو",
      han: "هان",
      hon: "هون",
      vi: "ڤي",
      ni: "ني",
      de: "دوم",
      en: "إن",
      ett: "إيت",
      hej: "هاي",
      tack: "تاك",
      ja: "يا",
      nej: "ناي",
      bra: "برا",
      vatten: "ڤاتن",
      inte: "إينته",
      med: "ميه",
      för: "فور",
    },
    [
      [/skj|stj|sch|sj/g, "ش"],
      [/sk(?=[eiyäö])/g, "ش"],
      [/tj|kj/g, "تش"],
      [/k(?=[eiyäö])/g, "تش"],
      [/g(?=[eiyäö])/g, "ي"],
      [/dj|hj|lj/g, "ي"],
      [/å/g, "أو"],
      [/ä/g, "إيه"],
      [/ö/g, "أو"],
      [/j/g, "ي"],
    ],
  );
}

export function polishToArabic(plRaw: string): string {
  return latinPhoneticToArabic(
    plRaw,
    {
      i: "إي",
      w: "ڤ",
      z: "ز",
      na: "نا",
      do: "دو",
      nie: "نيه",
      tak: "تاك",
      ja: "يا",
      ty: "تي",
      on: "أون",
      ona: "أونا",
      my: "مي",
      wy: "ڤي",
      oni: "أوني",
      jest: "ييست",
      cześć: "تشيشتش",
      dziękuję: "دزينكويه",
      proszę: "پروشيه",
      woda: "ڤودا",
      dobrze: "دوبژيه",
    },
    [
      [/szcz/g, "شتش"],
      [/dz|dź|dż/g, "دج"],
      [/cz/g, "تش"],
      [/sz/g, "ش"],
      [/rz|ż/g, "ژ"],
      [/ch/g, "خ"],
      [/ć|ci/g, "تش"],
      [/ś|si/g, "ش"],
      [/ź|zi/g, "ژ"],
      [/ń|ni/g, "ني"],
      [/ł/g, "و"],
      [/w/g, "ڤ"],
      [/j/g, "ي"],
      [/c/g, "تس"],
      [/ó/g, "أو"],
      [/ą/g, "أون"],
      [/ę/g, "إين"],
    ],
  );
}

export function romanianToArabic(roRaw: string): string {
  return latinPhoneticToArabic(
    roRaw,
    {
      și: "شي",
      cu: "كو",
      în: "إين",
      la: "لا",
      de: "ديه",
      pe: "پيه",
      eu: "ييو",
      tu: "تو",
      el: "ييل",
      ea: "يا",
      noi: "نوي",
      voi: "ڤوي",
      da: "دا",
      nu: "نو",
      bună: "بونا",
      mulțumesc: "مولتسوميسك",
      apă: "آپا",
      este: "ييستيه",
      bine: "بينيه",
    },
    [
      [/che|chi/g, "كيه"],
      [/ghe|ghi/g, "غيه"],
      [/ce|ci/g, "تشيه"],
      [/ge|gi/g, "جيه"],
      [/ș/g, "ش"],
      [/ț/g, "تس"],
      [/ă/g, "ا"],
      [/â|î/g, "إى"],
      [/j/g, "ژ"],
    ],
  );
}

export function malayToArabic(msRaw: string): string {
  return latinPhoneticToArabic(
    msRaw,
    {
      saya: "سايا",
      aku: "آكو",
      anda: "آندا",
      kamu: "كامو",
      dia: "ديا",
      kami: "كامي",
      kita: "كيتا",
      mereka: "ميريكا",
      dan: "دان",
      atau: "آتاو",
      di: "دي",
      ke: "كيه",
      dari: "داري",
      ini: "إيني",
      itu: "إيتو",
      ya: "يا",
      tidak: "تيداك",
      terima: "تيريما",
      kasih: "كاسيه",
      selamat: "سيلامات",
      pagi: "پاغي",
      apa: "آپا",
      khabar: "خبار",
    },
    [
      [/sy/g, "ش"],
      [/kh/g, "خ"],
      [/ny/g, "ني"],
      [/ng/g, "نغ"],
      [/c/g, "تش"],
      [/g/g, "غ"],
      [/j/g, "ج"],
    ],
  );
}

export function norwegianToArabic(noRaw: string): string {
  return latinPhoneticToArabic(
    noRaw,
    {
      jeg: "ياي",
      du: "دو",
      han: "هان",
      hun: "هون",
      vi: "ڤي",
      dere: "ديريه",
      de: "دي",
      og: "أوغ",
      er: "آر",
      det: "ديه",
      en: "إين",
      ei: "آي",
      et: "إيت",
      hei: "هاي",
      takk: "تاك",
      ja: "يا",
      nei: "ناي",
      god: "غو",
      morgen: "مورغن",
      vann: "ڤان",
      bra: "برا",
    },
    [
      [/skj|sj/g, "ش"],
      [/kj|tj/g, "ش"],
      [/hv/g, "ڤ"],
      [/gj/g, "ي"],
      [/å/g, "أو"],
      [/ø/g, "أو"],
      [/æ/g, "آ"],
      [/ei|eg/g, "آي"],
      [/øi|øy/g, "أوي"],
      [/au/g, "أو"],
      [/j/g, "ي"],
    ],
  );
}

export function danishToArabic(daRaw: string): string {
  return latinPhoneticToArabic(
    daRaw,
    {
      jeg: "ياي",
      du: "دو",
      han: "هان",
      hun: "هون",
      vi: "ڤي",
      i: "إي",
      de: "دي",
      og: "أو",
      er: "آر",
      det: "ديه",
      en: "إين",
      et: "إيت",
      hej: "هاي",
      tak: "تاك",
      ja: "يا",
      nej: "ناي",
      god: "غو",
      morgen: "مورن",
      vand: "ڤان",
      ikke: "إيكيه",
    },
    [
      [/sj/g, "ش"],
      [/hv/g, "ڤ"],
      [/å/g, "أو"],
      [/ø/g, "أو"],
      [/æ/g, "آ"],
      [/ej|eg/g, "آي"],
      [/øj|øg/g, "أوي"],
      [/j/g, "ي"],
    ],
  );
}

export function finnishToArabic(fiRaw: string): string {
  return latinPhoneticToArabic(
    fiRaw,
    {
      minä: "مينا",
      sinä: "سينا",
      hän: "هان",
      me: "ميه",
      te: "تيه",
      he: "هيه",
      ja: "يا",
      tai: "تاي",
      on: "أون",
      ei: "إيي",
      kyllä: "كولّا",
      kiitos: "كيتوس",
      hei: "هيه",
      moi: "موي",
      hyvä: "هوفا",
      vesi: "ڤيسي",
      että: "إيتا",
    },
    [
      [/ä/g, "ا"],
      [/ö/g, "أو"],
      [/y/g, "و"],
      [/aa/g, "آ"],
      [/ee/g, "ييه"],
      [/ii/g, "يي"],
      [/oo/g, "أو"],
      [/uu/g, "أو"],
      [/j/g, "ي"],
    ],
  );
}

export function czechToArabic(csRaw: string): string {
  return latinPhoneticToArabic(
    csRaw,
    {
      já: "يا",
      ty: "تي",
      on: "أون",
      ona: "أونا",
      my: "مي",
      vy: "ڤي",
      oni: "أوني",
      a: "آ",
      je: "ييه",
      jsou: "يسوو",
      ano: "آنو",
      ne: "نيه",
      ahoj: "آهوي",
      děkuji: "ديكويي",
      prosím: "پروسيم",
      voda: "ڤودا",
      dobrý: "دوبري",
    },
    [
      [/ch/g, "خ"],
      [/ř/g, "رژ"],
      [/č/g, "تش"],
      [/š/g, "ش"],
      [/ž/g, "ژ"],
      [/dě/g, "ديه"],
      [/tě/g, "تيه"],
      [/ně/g, "نيه"],
      [/ě/g, "ييه"],
      [/ů|ú/g, "أو"],
      [/c/g, "تس"],
      [/j/g, "ي"],
    ],
  );
}

export function hungarianToArabic(huRaw: string): string {
  return latinPhoneticToArabic(
    huRaw,
    {
      én: "إين",
      te: "تيه",
      ő: "أو",
      mi: "مي",
      ti: "تي",
      ők: "أوك",
      és: "إيش",
      vagy: "ڤادج",
      igen: "إيغين",
      nem: "نيم",
      szia: "سيا",
      köszönöm: "كوسونوم",
      víz: "ڤيز",
      jó: "يو",
    },
    [
      [/dzs/g, "ج"],
      [/sz/g, "س"],
      [/zs/g, "ژ"],
      [/cs/g, "تش"],
      [/gy/g, "دج"],
      [/ny/g, "ني"],
      [/ty/g, "تي"],
      [/ly|j/g, "ي"],
      [/s/g, "ش"],
      [/c/g, "تس"],
      [/á/g, "آ"],
      [/é/g, "إيه"],
      [/ó|ő|ö/g, "أو"],
      [/ú|ű|ü/g, "أو"],
    ],
  );
}

export function azerbaijaniToArabic(azRaw: string): string {
  return latinPhoneticToArabic(
    azRaw,
    {
      mən: "مَنْ",
      sən: "سَنْ",
      o: "أُو",
      biz: "بِيزْ",
      siz: "سِيزْ",
      onlar: "أُونْلَارْ",
      və: "ڤَ",
      bəli: "بَلِي",
      xeyr: "خَيْرْ",
      salam: "سَلَامْ",
      sağ: "سَاغْ",
      olun: "أُولُونْ",
      su: "سُو",
      yaxşı: "يَاخْشِى",
      gözəl: "گُوزَلْ",
      təşəkkür: "تَشَكُّرْ",
    },
    [
      [/ş/g, "ش"],
      [/ç/g, "تش"],
      [/c/g, "ج"],
      [/ğ/g, "غ"],
      [/x/g, "خ"],
      [/q/g, "گ"],
      [/g/g, "گ"],
      [/ə/g, "َ"],
      [/ö|ü/g, "ُو"],
      [/ı/g, "ِ"],
      [/j/g, "ژ"],
      [/y/g, "ي"],
    ],
  );
}

export function uzbekToArabic(uzRaw: string): string {
  return latinPhoneticToArabic(
    uzRaw,
    {
      men: "مين",
      sen: "سين",
      u: "أو",
      biz: "بيز",
      siz: "سيز",
      ular: "أولار",
      va: "ڤا",
      ha: "ها",
      yoʻq: "يوك",
      salom: "سلام",
      rahmat: "رحمت",
      suv: "سوڤ",
      yaxshi: "ياخشي",
    },
    [
      [/oʻ|o'|oʼ/g, "أو"],
      [/gʻ|g'|gʼ/g, "غ"],
      [/sh/g, "ش"],
      [/ch/g, "تش"],
      [/ng/g, "نغ"],
      [/x/g, "خ"],
      [/q/g, "ق"],
      [/j/g, "ج"],
    ],
  );
}

// ---------- Cyrillic Ukrainian -> Latin & Arabic ----------
const UK_TO_LATIN_MAP: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ye",
  ж: "zh", з: "z", и: "y", і: "i", ї: "yi", й: "y", к: "k", л: "l",
  м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u",
  ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "",
  ю: "yu", я: "ya",
};

export function ukrainianToLatin(ukRaw: string): string {
  let out = "";
  for (const ch of ukRaw || "") {
    const low = ch.toLowerCase();
    if (UK_TO_LATIN_MAP[low] !== undefined) {
      const rep = UK_TO_LATIN_MAP[low];
      out += ch !== low && rep ? rep[0].toUpperCase() + rep.slice(1) : rep;
    } else {
      out += ch;
    }
  }
  return out.replace(/\s+/g, " ").trim();
}

export function ukrainianToArabic(ukRaw: string): string {
  const words = (ukRaw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const COMMON_UK: Record<string, string> = {
    і: "إي",
    та: "تا",
    в: "ڤ",
    у: "أو",
    на: "نا",
    з: "ز",
    до: "دو",
    не: "نيه",
    так: "تاك",
    ні: "ني",
    я: "يا",
    ти: "تي",
    він: "ڤين",
    вона: "ڤونا",
    ми: "مي",
    ви: "ڤي",
    вони: "ڤوني",
    це: "تسيه",
    привіт: "پريڤيت",
    дякую: "دياكويو",
    вода: "ڤودا",
    добре: "دوبريه",
  };
  const map: Record<string, string> = {
    а: "ا", б: "ب", в: "ڤ", г: "هـ", ґ: "غ", д: "د", е: "يه", є: "ييه",
    ж: "ژ", з: "ز", и: "ي", і: "ي", ї: "يي", й: "ي", к: "ك", л: "ل",
    м: "م", н: "ن", о: "و", п: "پ", р: "ر", с: "س", т: "ت", у: "و",
    ф: "ف", х: "خ", ц: "تس", ч: "تش", ш: "ش", щ: "شتش", ь: "",
    ю: "يو", я: "يا", "'": "", "’": "",
  };
  return words
    .map((word) => {
      const m = word.match(/^([^А-Яа-яЄєІіЇїҐґ'’]*)([А-Яа-яЄєІіЇїҐґ'’]+)([^А-Яа-яЄєІіЇїҐґ'’]*)$/);
      if (!m) return word;
      const [, pre, core, post] = m;
      const lower = core.toLowerCase();
      if (COMMON_UK[lower]) return `${pre}${COMMON_UK[lower]}${post}`;
      let out = "";
      for (let i = 0; i < lower.length; i++) {
        const ch = lower[i];
        if (i === 0) {
          if (ch === "а") { out += "آ"; continue; }
          if (ch === "і" || ch === "и") { out += "إي"; continue; }
          if (ch === "о" || ch === "у") { out += "أو"; continue; }
          if (ch === "е") { out += "إيه"; continue; }
        }
        out += map[ch] ?? ch;
      }
      return `${pre}${out}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- Modern Greek -> Latin & Arabic ----------
function greekNormalizeTone(s: string): string {
  return s
    .replace(/[άα]/g, "α")
    .replace(/[έε]/g, "ε")
    .replace(/[ήη]/g, "η")
    .replace(/[ίϊΐι]/g, "ι")
    .replace(/[όο]/g, "ο")
    .replace(/[ύϋΰυ]/g, "υ")
    .replace(/[ώω]/g, "ω");
}

export function greekToLatin(elRaw: string): string {
  const s = greekNormalizeTone((elRaw || "").toLowerCase())
    .replace(/μπ/g, "b")
    .replace(/ντ/g, "d")
    .replace(/γκ|γγ/g, "g")
    .replace(/τσ/g, "ts")
    .replace(/τζ/g, "dz")
    .replace(/ου/g, "ou")
    .replace(/αι/g, "e")
    .replace(/ει|οι|υι/g, "i")
    .replace(/αυ/g, "af")
    .replace(/ευ/g, "ef");
  const map: Record<string, string> = {
    α: "a", β: "v", γ: "gh", δ: "dh", ε: "e", ζ: "z", η: "i", θ: "th",
    ι: "i", κ: "k", λ: "l", μ: "m", ν: "n", ξ: "x", ο: "o", π: "p",
    ρ: "r", σ: "s", ς: "s", τ: "t", υ: "i", φ: "f", χ: "kh", ψ: "ps", ω: "o",
  };
  let out = "";
  for (const ch of s) out += map[ch] ?? ch;
  return out.replace(/\s+/g, " ").trim();
}

export function greekToArabic(elRaw: string): string {
  const words = (elRaw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  return words
    .map((word) => {
      const m = word.match(/^([^\p{Script=Greek}]*)([\p{Script=Greek}]+)([^\p{Script=Greek}]*)$/u);
      if (!m) return word;
      const [, pre, core, post] = m;
      const s = greekNormalizeTone(core.toLowerCase())
        .replace(/μπ/g, "B")
        .replace(/ντ/g, "D")
        .replace(/γκ|γγ/g, "G")
        .replace(/τσ/g, "TS")
        .replace(/τζ/g, "DZ")
        .replace(/ου/g, "OU")
        .replace(/αι/g, "E")
        .replace(/ει|οι|υι/g, "I")
        .replace(/αυ/g, "AF")
        .replace(/ευ/g, "EF");
      const map: Record<string, string> = {
        B: "ب", D: "د", G: "غ", TS: "تس", DZ: "دز", OU: "أو", E: "يه", I: "ي", AF: "أف", EF: "إف",
        α: "ا", β: "ڤ", γ: "غ", δ: "ذ", ε: "يه", ζ: "ز", η: "ي", θ: "ث",
        ι: "ي", κ: "ك", λ: "ل", μ: "م", ν: "ن", ξ: "كس", ο: "و", π: "پ",
        ρ: "ر", σ: "س", ς: "س", τ: "ت", υ: "ي", φ: "ف", χ: "خ", ψ: "پس", ω: "و",
      };
      // Handle multi-char placeholders cleanly
      const tokens = s.match(/TS|DZ|OU|AF|EF|[BDGEI]|./g) ?? [];
      const res = tokens
        .map((tok, i) => {
          if (i === 0) {
            if (tok === "α") return "آ";
            if (tok === "ε" || tok === "E" || tok === "η" || tok === "ι" || tok === "υ" || tok === "I") return "إي";
            if (tok === "ο" || tok === "ω" || tok === "OU") return "أو";
          }
          return map[tok] ?? tok;
        })
        .join("");
      return `${pre}${res}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- Cyrillic Kazakh -> Latin & Arabic ----------
const KK_TO_LATIN_MAP: Record<string, string> = {
  а: "a", ә: "a", б: "b", в: "v", г: "g", ғ: "gh", д: "d", е: "e", ё: "yo",
  ж: "zh", з: "z", и: "i", й: "y", к: "k", қ: "q", л: "l", м: "m", н: "n",
  ң: "ng", о: "o", ө: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ұ: "u",
  ү: "u", ф: "f", х: "kh", һ: "h", ц: "ts", ч: "ch", ш: "sh", щ: "shch",
  ъ: "", ы: "y", і: "i", ь: "", э: "e", ю: "yu", я: "ya",
};

export function kazakhToLatin(kkRaw: string): string {
  let out = "";
  for (const ch of kkRaw || "") {
    const low = ch.toLowerCase();
    if (KK_TO_LATIN_MAP[low] !== undefined) {
      const rep = KK_TO_LATIN_MAP[low];
      out += ch !== low && rep ? rep[0].toUpperCase() + rep.slice(1) : rep;
    } else {
      out += ch;
    }
  }
  return out.replace(/\s+/g, " ").trim();
}

export function kazakhToArabic(kkRaw: string): string {
  const words = (kkRaw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const COMMON_KK: Record<string, string> = {
    сәлем: "ساليم",
    рақмет: "راقميت",
    иә: "إيا",
    жоқ: "جوك",
    су: "سو",
    жақсы: "جاقسي",
    мен: "مين",
    сен: "سين",
    ол: "أول",
    біз: "بيز",
    және: "جانيه",
  };
  const map: Record<string, string> = {
    а: "ا", ә: "ا", б: "ب", в: "ڤ", г: "غ", ғ: "غ", д: "د", е: "يه", ё: "يو",
    ж: "ج", з: "ز", и: "ي", й: "ي", к: "ك", қ: "ق", л: "ل", м: "م", н: "ن",
    ң: "نغ", о: "و", ө: "و", п: "پ", р: "ر", с: "س", т: "ت", у: "و", ұ: "و",
    ү: "و", ф: "ف", х: "خ", һ: "هـ", ц: "تس", ч: "تش", ш: "ش", щ: "شتش",
    ъ: "", ы: "ي", і: "ي", ь: "", э: "يه", ю: "يو", я: "يا",
  };
  return words
    .map((word) => {
      const m = word.match(/^([^А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІіЁё]*)([А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІіЁё]+)([^А-Яа-яӘәҒғҚқҢңӨөҰұҮүҺһІіЁё]*)$/);
      if (!m) return word;
      const [, pre, core, post] = m;
      const lower = core.toLowerCase();
      if (COMMON_KK[lower]) return `${pre}${COMMON_KK[lower]}${post}`;
      let out = "";
      for (let i = 0; i < lower.length; i++) {
        const ch = lower[i];
        if (i === 0) {
          if (ch === "а" || ch === "ә") { out += "آ"; continue; }
          if (ch === "и" || ch === "і") { out += "إي"; continue; }
          if (ch === "о" || ch === "ө" || ch === "у" || ch === "ұ" || ch === "ү") { out += "أو"; continue; }
          if (ch === "е" || ch === "э") { out += "إيه"; continue; }
        }
        out += map[ch] ?? ch;
      }
      return `${pre}${out}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- Urdu (Arabic Script -> Latin Transliteration) ----------
export function urduToPron(urRaw: string): string {
  const s = (urRaw || "").trim();
  if (!s) return "";
  const map: Record<string, string> = {
    ا: "a", آ: "aa", ب: "b", پ: "p", ت: "t", ٹ: "t", ث: "s", ج: "j", چ: "ch",
    ح: "h", خ: "kh", د: "d", ڈ: "d", ذ: "z", ر: "r", ڑ: "r", ز: "z", ژ: "zh",
    س: "s", ش: "sh", ص: "s", ض: "z", ط: "t", ظ: "z", ع: "'", غ: "gh", ف: "f",
    ق: "q", ک: "k", ك: "k", گ: "g", ل: "l", م: "m", ن: "n", ں: "n", و: "o",
    ہ: "h", ۂ: "h", ھ: "h", ء: "'", ی: "i", ي: "i", ے: "e", ئ: "y", ؤ: "o",
  };
  let latin = "";
  for (const ch of s) {
    latin += map[ch] ?? ch;
  }
  const cleanLatin = latin.replace(/\s+/g, " ").trim();
  return cleanLatin && cleanLatin !== s ? cleanLatin : s;
}

// ---------- Pashto (Arabic Script -> Latin Transliteration) ----------
export function pashtoToPron(psRaw: string): string {
  const s = (psRaw || "").trim();
  if (!s) return "";
  const map: Record<string, string> = {
    ا: "a", آ: "aa", ب: "b", پ: "p", ت: "t", ټ: "t", ث: "s", ج: "j", چ: "ch",
    ځ: "dz", څ: "ts", ح: "h", خ: "kh", د: "d", ډ: "d", ذ: "z", ر: "r", ړ: "r",
    ز: "z", ژ: "zh", ږ: "zh", س: "s", ش: "sh", ښ: "kh", ص: "s", ض: "z",
    ط: "t", ظ: "z", ع: "'", غ: "gh", ف: "f", ق: "q", ک: "k", ك: "k", ګ: "g",
    ل: "l", م: "m", ن: "n", ڼ: "n", و: "o", ه: "h", ہ: "h", ء: "'",
    ی: "i", ي: "i", ې: "e", ۍ: "ai", ئ: "y", ؤ: "o",
  };
  let latin = "";
  for (const ch of s) {
    latin += map[ch] ?? ch;
  }
  const cleanLatin = latin.replace(/\s+/g, " ").trim();
  return cleanLatin && cleanLatin !== s ? cleanLatin : s;
}

// ---------- Hindi / Marathi Devanagari -> Latin & Arabic ----------
const HI_CONS: Record<string, [string, string]> = {
  क: ["k", "ك"], ख: ["kh", "كه"], ग: ["g", "غ"], घ: ["gh", "غ"], ङ: ["ng", "نغ"],
  च: ["ch", "تش"], छ: ["chh", "تش"], ज: ["j", "ج"], झ: ["jh", "جه"], ञ: ["ny", "ني"],
  ट: ["t", "ت"], ठ: ["th", "ت"], ड: ["d", "د"], ढ: ["dh", "ده"], ण: ["n", "ن"],
  त: ["t", "ت"], थ: ["th", "ث"], द: ["d", "د"], ध: ["dh", "ده"], न: ["n", "ن"],
  प: ["p", "پ"], फ: ["ph", "ف"], ब: ["b", "ب"], भ: ["bh", "به"], म: ["m", "م"],
  य: ["y", "ي"], र: ["r", "ر"], ऱ: ["r", "ر"], ल: ["l", "ل"], ळ: ["l", "ل"], व: ["v", "ڤ"],
  श: ["sh", "ش"], ष: ["sh", "ش"], स: ["s", "س"], ह: ["h", "هـ"],
  क़: ["q", "ق"], ख़: ["kh", "خ"], ग़: ["gh", "غ"], ज़: ["z", "ز"], ड़: ["r", "ر"], ढ़: ["rh", "ره"], फ़: ["f", "ف"],
};
const HI_VOWELS: Record<string, [string, string]> = {
  अ: ["a", "أ"], आ: ["aa", "آ"], इ: ["i", "إي"], ई: ["ee", "إي"],
  उ: ["u", "أو"], ऊ: ["oo", "أو"], ए: ["e", "إيه"], ऐ: ["ai", "أي"],
  ओ: ["o", "أو"], औ: ["au", "أو"], ऋ: ["ri", "ري"],
};
const HI_MATRAS: Record<string, [string, string]> = {
  "ा": ["aa", "ا"], "ि": ["i", "ي"], "ी": ["ee", "ي"],
  "ु": ["u", "و"], "ू": ["oo", "و"], "े": ["e", "يه"], "ै": ["ai", "اي"],
  "ो": ["o", "و"], "ौ": ["au", "او"], "ृ": ["ri", "ري"],
};
const HI_MODS: Record<string, [string, string]> = {
  "ं": ["n", "ن"], "ँ": ["n", "ن"], "ः": ["h", "هـ"],
};

function devanagariTransliterate(raw: string): { latin: string; arabic: string } {
  const chars = [...(raw || "")];
  let lat = "";
  let ar = "";
  for (let i = 0; i < chars.length; i++) {
    let ch = chars[i];
    if (chars[i + 1] === "\u093C" && HI_CONS[ch + "\u093C"]) {
      ch = ch + "\u093C";
      i++;
    }
    if (HI_VOWELS[ch]) {
      lat += HI_VOWELS[ch][0];
      ar += HI_VOWELS[ch][1];
      continue;
    }
    if (HI_CONS[ch]) {
      const [cl, ca] = HI_CONS[ch];
      const next = chars[i + 1];
      if (next === "्") {
        lat += cl;
        ar += ca;
        i++;
      } else if (next && HI_MATRAS[next]) {
        lat += cl + HI_MATRAS[next][0];
        ar += ca + HI_MATRAS[next][1];
        i++;
      } else {
        const isWordEnd = !next || /\s|[.,!?।]/.test(next);
        lat += isWordEnd ? cl : `${cl}a`;
        ar += ca;
      }
      continue;
    }
    if (HI_MODS[ch]) {
      lat += HI_MODS[ch][0];
      ar += HI_MODS[ch][1];
      continue;
    }
    if (ch === "।") {
      lat += ".";
      ar += ".";
      continue;
    }
    if (ch === "\u093C" || ch === "्") continue;
    lat += ch;
    ar += ch;
  }
  return {
    latin: lat.replace(/\s+/g, " ").trim(),
    arabic: ar.replace(/\s+/g, " ").trim(),
  };
}

// ---------- Bengali -> Latin & Arabic ----------
const BN_CONS: Record<string, [string, string]> = {
  ক: ["k", "ك"], খ: ["kh", "كه"], গ: ["g", "غ"], ঘ: ["gh", "غ"], ঙ: ["ng", "نغ"],
  চ: ["ch", "تش"], ছ: ["chh", "تش"], জ: ["j", "ج"], ঝ: ["jh", "جه"], ঞ: ["ny", "ني"],
  ট: ["t", "ت"], ঠ: ["th", "ت"], ড: ["d", "د"], ঢ: ["dh", "ده"], ণ: ["n", "ن"],
  ত: ["t", "ت"], থ: ["th", "ث"], দ: ["d", "د"], ধ: ["dh", "ده"], ন: ["n", "ن"],
  প: ["p", "پ"], ফ: ["ph", "ف"], ব: ["b", "ب"], ভ: ["bh", "به"], ম: ["m", "م"],
  য: ["j", "ج"], র: ["r", "ر"], ল: ["l", "ل"], শ: ["sh", "ش"], ষ: ["sh", "ش"],
  স: ["s", "س"], হ: ["h", "هـ"], ড়: ["r", "ر"], ঢ়: ["rh", "ره"], য়: ["y", "ي"],
  ড়: ["r", "ر"], ঢ়: ["rh", "ره"], য়: ["y", "ي"], ৎ: ["t", "ت"],
};
const BN_VOWELS: Record<string, [string, string]> = {
  অ: ["o", "أو"], আ: ["aa", "آ"], ই: ["i", "إي"], ঈ: ["ee", "إي"],
  উ: ["u", "أو"], ঊ: ["oo", "أو"], এ: ["e", "إيه"], ঐ: ["oi", "أوي"],
  ও: ["o", "أو"], ঔ: ["ou", "أو"], ঋ: ["ri", "ري"],
};
const BN_MATRAS: Record<string, [string, string]> = {
  "া": ["aa", "ا"], "ি": ["i", "ي"], "ী": ["ee", "ي"],
  "ু": ["u", "و"], "ূ": ["oo", "و"], "ে": ["e", "يه"], "ৈ": ["oi", "وي"],
  "ো": ["o", "و"], "ৌ": ["ou", "او"], "ৃ": ["ri", "ري"],
};

function bengaliTransliterate(raw: string): { latin: string; arabic: string } {
  const chars = [...(raw || "")];
  let lat = "";
  let ar = "";
  for (let i = 0; i < chars.length; i++) {
    let ch = chars[i];
    if (chars[i + 1] === "\u09BC" && BN_CONS[ch + "\u09BC"]) {
      ch = ch + "\u09BC";
      i++;
    }
    if (BN_VOWELS[ch]) {
      lat += BN_VOWELS[ch][0];
      ar += BN_VOWELS[ch][1];
      continue;
    }
    if (BN_MATRAS[ch]) {
      lat += BN_MATRAS[ch][0];
      ar += BN_MATRAS[ch][1];
      continue;
    }
    if (BN_CONS[ch]) {
      const [cl, ca] = BN_CONS[ch];
      const next = chars[i + 1];
      if (next === "্" && chars[i + 2] === "য") {
        const afterY = chars[i + 3];
        if (afterY && BN_MATRAS[afterY]) {
          lat += `${cl}y${BN_MATRAS[afterY][0]}`;
          ar += `${ca}ي${BN_MATRAS[afterY][1]}`;
          i += 3;
        } else {
          lat += `${cl}yo`;
          ar += `${ca}ي`;
          i += 2;
        }
      } else if (next === "্") {
        lat += cl;
        ar += ca;
        i++;
      } else if (next && BN_MATRAS[next]) {
        lat += cl + BN_MATRAS[next][0];
        ar += ca + BN_MATRAS[next][1];
        i++;
      } else {
        const isWordEnd = !next || /\s|[.,!?।]/.test(next);
        lat += isWordEnd ? cl : `${cl}o`;
        ar += ca;
      }
      continue;
    }
    if (ch === "ং" || ch === "ঁ") {
      lat += ch === "ং" ? "ng" : "n";
      ar += ch === "ং" ? "نغ" : "ن";
      continue;
    }
    if (ch === "ঃ") {
      lat += "h";
      ar += "هـ";
      continue;
    }
    if (ch === "।") {
      lat += ".";
      ar += ".";
      continue;
    }
    if (ch === "্" || ch === "়") continue;
    lat += ch;
    ar += ch;
  }
  return {
    latin: lat.replace(/\s+/g, " ").trim(),
    arabic: ar.replace(/\s+/g, " ").trim(),
  };
}

// ---------- Thai -> Latin & Arabic ----------
const TH_CONS: Record<string, [string, string]> = {
  ก: ["k", "ك"], ข: ["kh", "ك"], ฃ: ["kh", "ك"], ค: ["kh", "ك"], ฅ: ["kh", "ك"], ฆ: ["kh", "ك"],
  ง: ["ng", "نغ"], จ: ["ch", "ج"], ฉ: ["ch", "تش"], ช: ["ch", "تش"], ซ: ["s", "س"], ฌ: ["ch", "تش"],
  ญ: ["y", "ي"], ฎ: ["d", "د"], ฏ: ["t", "ت"], ฐ: ["th", "ت"], ฑ: ["th", "ت"], ฒ: ["th", "ت"],
  ณ: ["n", "ن"], ด: ["d", "د"], ต: ["t", "ت"], ถ: ["th", "ت"], ท: ["th", "ت"], ธ: ["th", "ت"],
  น: ["n", "ن"], บ: ["b", "ب"], ป: ["p", "پ"], ผ: ["ph", "پ"], ฝ: ["f", "ف"], พ: ["ph", "پ"],
  ฟ: ["f", "ف"], ภ: ["ph", "پ"], ม: ["m", "م"], ย: ["y", "ي"], ร: ["r", "ر"], ล: ["l", "ل"],
  ว: ["w", "و"], ศ: ["s", "س"], ษ: ["s", "س"], ส: ["s", "س"], ห: ["h", "هـ"], ฬ: ["l", "ل"],
  อ: ["o", "أ"], ฮ: ["h", "هـ"],
};
const TH_VOWELS: Record<string, [string, string]> = {
  ะ: ["a", "ا"], "ั": ["a", "ا"], า: ["aa", "ا"], "ำ": ["am", "ام"],
  "ิ": ["i", "ي"], "ี": ["ii", "ي"], "ึ": ["ue", "و"], "ื": ["ue", "و"],
  "ุ": ["u", "و"], "ู": ["uu", "و"], เ: ["e", "يه"], แ: ["ae", "يه"],
  โ: ["o", "و"], ใ: ["ai", "اي"], ไ: ["ai", "اي"], "็": ["", ""], "์": ["", ""],
};
const TH_TONES = new Set(["่", "้", "๊", "๋", "ๆ", "ฯ"]);

function thaiTransliterate(raw: string): { latin: string; arabic: string } {
  const chars = [...(raw || "")];
  let lat = "";
  let ar = "";
  let leadLat = "";
  let leadAr = "";

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (TH_TONES.has(ch)) continue;
    if (ch === "เ" || ch === "แ" || ch === "โ" || ch === "ใ" || ch === "ไ") {
      leadLat = TH_VOWELS[ch][0];
      leadAr = TH_VOWELS[ch][1];
      continue;
    }
    if (TH_CONS[ch]) {
      const [cl, ca] = TH_CONS[ch];
      lat += cl + leadLat;
      ar += ca + leadAr;
      leadLat = "";
      leadAr = "";
      continue;
    }
    if (TH_VOWELS[ch]) {
      lat += TH_VOWELS[ch][0];
      ar += TH_VOWELS[ch][1];
      continue;
    }
    if (leadLat) {
      lat += leadLat;
      ar += leadAr;
      leadLat = "";
      leadAr = "";
    }
    lat += ch;
    ar += ch;
  }
  return {
    latin: lat.replace(/\s+/g, " ").trim(),
    arabic: ar.replace(/\s+/g, " ").trim(),
  };
}

// ---------- Amharic (Ethiopic Syllabary U+1200..U+1357 -> Latin & Arabic) ----------
const ETH_SERIES: Record<number, [string, string]> = {
  0x1200: ["h", "هـ"], 0x1208: ["l", "ل"], 0x1210: ["h", "ح"], 0x1218: ["m", "م"],
  0x1220: ["s", "س"], 0x1228: ["r", "ر"], 0x1230: ["s", "س"], 0x1238: ["sh", "ش"],
  0x1240: ["q", "ق"], 0x1250: ["q", "ق"], 0x1260: ["b", "ب"], 0x1268: ["v", "ڤ"],
  0x1270: ["t", "ت"], 0x1278: ["ch", "تش"], 0x1280: ["h", "خ"], 0x1290: ["n", "ن"],
  0x1298: ["ny", "ني"], 0x12a0: ["", "أ"], 0x12a8: ["k", "ك"], 0x12b8: ["kh", "خ"],
  0x12c8: ["w", "و"], 0x12d0: ["'", "ع"], 0x12d8: ["z", "ز"], 0x12e0: ["zh", "ژ"],
  0x12e8: ["y", "ي"], 0x12f0: ["d", "د"], 0x1300: ["j", "ج"], 0x1308: ["g", "غ"],
  0x1320: ["t", "ط"], 0x1328: ["ch", "تش"], 0x1330: ["p", "پ"], 0x1338: ["ts", "تس"],
  0x1340: ["ts", "تس"], 0x1348: ["f", "ف"], 0x1350: ["p", "پ"],
};
const ETH_VOWEL_LAT = ["e", "u", "i", "a", "ie", "e", "o", "wa"];
const ETH_VOWEL_AR = ["يه", "و", "ي", "ا", "ييه", "", "و", "وا"];

function amharicTransliterate(raw: string): { latin: string; arabic: string } {
  let lat = "";
  let ar = "";
  for (const ch of raw || "") {
    if (ch === "።") { lat += "."; ar += "."; continue; }
    if (ch === "፣" || ch === "፤") { lat += ","; ar += "،"; continue; }
    if (ch === "፡") { lat += " "; ar += " "; continue; }
    const cp = ch.codePointAt(0) ?? 0;
    if (cp >= 0x1200 && cp <= 0x1357) {
      const order = cp % 8;
      const base = cp - order;
      const entry = ETH_SERIES[base];
      if (entry) {
        const [cl, ca] = entry;
        if (!cl) {
          lat += ETH_VOWEL_LAT[order] || "a";
          ar += ca + (ETH_VOWEL_AR[order] || "");
        } else {
          lat += cl + (order === 5 ? "" : ETH_VOWEL_LAT[order]);
          ar += ca + (ETH_VOWEL_AR[order] || "");
        }
        continue;
      }
    }
    lat += ch;
    ar += ch;
  }
  return {
    latin: lat.replace(/\s+/g, " ").trim(),
    arabic: ar.replace(/\s+/g, " ").trim(),
  };
}

// ---------- Tamil (U+0B80..U+0BFF -> Latin & Arabic) ----------
const TA_CONS: Record<string, [string, string]> = {
  க: ["k", "ك"], ங: ["ng", "نغ"], ச: ["ch", "تش"], ஞ: ["ny", "ني"],
  ட: ["t", "ت"], ண: ["n", "ن"], த: ["th", "ث"], ந: ["n", "ن"],
  ன: ["n", "ن"], ப: ["p", "پ"], ம: ["m", "م"], ய: ["y", "ي"],
  ர: ["r", "ر"], ற: ["r", "ر"], ல: ["l", "ل"], ள: ["l", "ل"],
  ழ: ["zh", "ژ"], வ: ["v", "ڤ"], ஜ: ["j", "ج"], ஷ: ["sh", "ش"],
  ஸ: ["s", "س"], ஹ: ["h", "هـ"],
};
const TA_VOWELS: Record<string, [string, string]> = {
  அ: ["a", "أ"], ஆ: ["aa", "آ"], இ: ["i", "إي"], ஈ: ["ee", "إي"],
  உ: ["u", "أو"], ஊ: ["oo", "أو"], எ: ["e", "إيه"], ஏ: ["ae", "إيه"],
  ஐ: ["ai", "أي"], ஒ: ["o", "أو"], ஓ: ["oo", "أو"], ஔ: ["au", "أو"],
};
const TA_MATRAS: Record<string, [string, string]> = {
  "ா": ["aa", "ا"], "ி": ["i", "ي"], "ீ": ["ee", "ي"],
  "ு": ["u", "و"], "ூ": ["oo", "و"], "ெ": ["e", "يه"], "ே": ["ae", "يه"],
  "ை": ["ai", "اي"], "ொ": ["o", "و"], "ோ": ["oo", "و"], "ௌ": ["au", "او"],
};

function tamilTransliterate(raw: string): { latin: string; arabic: string } {
  const chars = [...(raw || "")];
  let lat = "";
  let ar = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (TA_VOWELS[ch]) {
      lat += TA_VOWELS[ch][0];
      ar += TA_VOWELS[ch][1];
      continue;
    }
    if (TA_CONS[ch]) {
      const [cl, ca] = TA_CONS[ch];
      const next = chars[i + 1];
      if (next === "்") {
        lat += cl;
        ar += ca;
        i++;
      } else if (next && TA_MATRAS[next]) {
        lat += cl + TA_MATRAS[next][0];
        ar += ca + TA_MATRAS[next][1];
        i++;
      } else {
        lat += `${cl}a`;
        ar += ca;
      }
      continue;
    }
    if (TA_MATRAS[ch]) {
      lat += TA_MATRAS[ch][0];
      ar += TA_MATRAS[ch][1];
      continue;
    }
    if (ch === "்" || ch === "ஃ") continue;
    lat += ch;
    ar += ch;
  }
  return {
    latin: lat.replace(/\s+/g, " ").trim(),
    arabic: ar.replace(/\s+/g, " ").trim(),
  };
}

// ---------- Telugu (U+0C00..U+0C7F -> Latin & Arabic) ----------
const TE_CONS: Record<string, [string, string]> = {
  క: ["k", "ك"], ఖ: ["kh", "ك"], గ: ["g", "غ"], ఘ: ["gh", "غ"], ఙ: ["ng", "نغ"],
  చ: ["ch", "تش"], ఛ: ["chh", "تش"], జ: ["j", "ج"], ఝ: ["jh", "ج"], ఞ: ["ny", "ني"],
  ట: ["t", "ت"], ఠ: ["th", "ت"], డ: ["d", "د"], ఢ: ["dh", "ده"], ణ: ["n", "ن"],
  త: ["t", "ت"], త్: ["t", "ت"], థ: ["th", "ث"], ద: ["d", "د"], ధ: ["dh", "ده"], న: ["n", "ن"],
  ప: ["p", "پ"], ఫ: ["ph", "ف"], బ: ["b", "ب"], భ: ["bh", "به"], మ: ["m", "م"],
  య: ["y", "ي"], ర: ["r", "ر"], ఱ: ["r", "ر"], ల: ["l", "ل"], ళ: ["l", "ل"],
  వ: ["v", "ڤ"], శ: ["sh", "ش"], ష: ["sh", "ش"], స: ["s", "س"], హ: ["h", "هـ"],
};
const TE_VOWELS: Record<string, [string, string]> = {
  అ: ["a", "أ"], ఆ: ["aa", "آ"], ఇ: ["i", "إي"], ఈ: ["ee", "إي"],
  ఉ: ["u", "أو"], ఊ: ["oo", "أو"], ఋ: ["ru", "رو"], ఎ: ["e", "إيه"],
  ఏ: ["ae", "إيه"], ఐ: ["ai", "أي"], ఒ: ["o", "أو"], ఓ: ["oo", "أو"], ఔ: ["au", "أو"],
};
const TE_MATRAS: Record<string, [string, string]> = {
  "ా": ["aa", "ا"], "ి": ["i", "ي"], "ీ": ["ee", "ي"],
  "ు": ["u", "و"], "ూ": ["oo", "و"], "ృ": ["ru", "رو"],
  "ె": ["e", "يه"], "ే": ["ae", "يه"], "ై": ["ai", "اي"],
  "ొ": ["o", "و"], "ో": ["oo", "و"], "ౌ": ["au", "او"],
};

function teluguTransliterate(raw: string): { latin: string; arabic: string } {
  const chars = [...(raw || "")];
  let lat = "";
  let ar = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (TE_VOWELS[ch]) {
      lat += TE_VOWELS[ch][0];
      ar += TE_VOWELS[ch][1];
      continue;
    }
    if (TE_CONS[ch]) {
      const [cl, ca] = TE_CONS[ch];
      const next = chars[i + 1];
      if (next === "్") {
        lat += cl;
        ar += ca;
        i++;
      } else if (next && TE_MATRAS[next]) {
        lat += cl + TE_MATRAS[next][0];
        ar += ca + TE_MATRAS[next][1];
        i++;
      } else {
        lat += `${cl}a`;
        ar += ca;
      }
      continue;
    }
    if (TE_MATRAS[ch]) {
      lat += TE_MATRAS[ch][0];
      ar += TE_MATRAS[ch][1];
      continue;
    }
    if (ch === "ం") { lat += "m"; ar += "م"; continue; }
    if (ch === "ః") { lat += "h"; ar += "هـ"; continue; }
    if (ch === "్") continue;
    lat += ch;
    ar += ch;
  }
  return {
    latin: lat.replace(/\s+/g, " ").trim(),
    arabic: ar.replace(/\s+/g, " ").trim(),
  };
}

// ---------- Arabic (Arabic Script -> Latin Transliteration) ----------
export function arabicToPron(arRaw: string): string {
  const s = (arRaw || "").trim();
  if (!s) return "";
  const COMMON_AR: Record<string, string> = {
    مرحبا: "marhaban",
    مرحباً: "marhaban",
    أهلا: "ahlan",
    أهلاً: "ahlan",
    سلام: "salam",
    السلام: "as-salam",
    عليكم: "'alaykum",
    شكرا: "shukran",
    شكراً: "shukran",
    عفوا: "'afwan",
    عفواً: "'afwan",
    نعم: "na'am",
    لا: "la",
    صباح: "sabah",
    الخير: "al-khayr",
    مساء: "masa'",
    ماء: "ma'",
    خبز: "khubz",
    حليب: "halib",
    قهوة: "qahwa",
    شاي: "shay",
    بيت: "bayt",
    كتاب: "kitab",
    باب: "bab",
    أنا: "ana",
    أنت: "anta",
    هو: "huwa",
    هي: "hiya",
    نحن: "nahnu",
    هم: "hum",
    اليوم: "al-yawm",
    غدا: "ghadan",
    غداً: "ghadan",
    أمس: "ams",
    جيد: "jayyid",
    كبير: "kabir",
    صغير: "saghir",
    جديد: "jadid",
    سعيد: "sa'id",
    صديق: "sadiq",
    أم: "umm",
    أب: "ab",
    كيف: "kayfa",
    ماذا: "madha",
    أين: "ayna",
    متى: "mata",
    لماذا: "limadha",
    من: "min",
    في: "fi",
    على: "'ala",
    إلى: "ila",
    و: "wa",
    أو: "aw",
    هذا: "hadha",
    هذه: "hadhihi",
    واحد: "wahid",
    اثنان: "ithnan",
    ثلاثة: "thalatha",
    أربعة: "arba'a",
    خمسة: "khamsa",
  };
  const map: Record<string, string> = {
    ا: "a", أ: "a", إ: "i", آ: "aa", ى: "a", ب: "b", ت: "t", ث: "th",
    ج: "j", ح: "h", خ: "kh", د: "d", ذ: "dh", ر: "r", ز: "z", س: "s",
    ش: "sh", ص: "s", ض: "d", ط: "t", ظ: "z", ع: "'", غ: "gh", ف: "f",
    ق: "q", ك: "k", ل: "l", م: "m", ن: "n", ه: "h", ة: "a", و: "w",
    ي: "y", ئ: "y", ؤ: "w", ء: "'",
    "\u064E": "a", "\u064F": "u", "\u0650": "i",
    "\u064B": "an", "\u064C": "un", "\u064D": "in",
    "\u0652": "", "\u0651": "", "\u0640": "",
  };
  const words = s.split(/\s+/).filter(Boolean);
  const out = words.map((word) => {
    const m = word.match(/^([^\u0600-\u06FF]*)([\u0600-\u06FF]+)([^\u0600-\u06FF]*)$/);
    if (!m) return word;
    const [, pre, core, post] = m;
    const stripped = core.replace(/[\u064B-\u065F\u0670\u0640]/g, "");
    if (COMMON_AR[core]) return `${pre}${COMMON_AR[core]}${post}`;
    if (COMMON_AR[stripped]) return `${pre}${COMMON_AR[stripped]}${post}`;
    let latin = "";
    for (const ch of core) {
      latin += map[ch] ?? ch;
    }
    return `${pre}${latin}${post}`;
  });
  const res = out.join(" ").replace(/\s+/g, " ").trim();
  return res && res !== s ? res : s;
}

// ---------- Cantonese (yue -> Arabic & Romanization) ----------
const CANTO_COMMON_MAP: Record<string, [string, string]> = {
  你好: ["nei5 hou2", "ني هو"],
  早晨: ["zou2 san4", "جو سن"],
  早安: ["zou2 on1", "جو أون"],
  晚安: ["maan5 on1", "مان أون"],
  多謝: ["do1 ze6", "دو جيه"],
  唔該: ["m4 goi1", "م غوي"],
  對唔住: ["deoi3 m4 zyu6", "دوي م جو"],
  再見: ["zoi3 gin3", "جوي غين"],
  拜拜: ["baai1 baai3", "باي باي"],
  係: ["hai6", "هاي"],
  唔係: ["m4 hai6", "م هاي"],
  我: ["ngo5", "نغو"],
  你: ["nei5", "ني"],
  佢: ["keoi5", "كوي"],
  我哋: ["ngo5 dei6", "نغو ديه"],
  你哋: ["nei5 dei6", "ني ديه"],
  佢哋: ["keoi5 dei6", "كوي ديه"],
  嘅: ["ge3", "غيه"],
  喺: ["hai2", "هاي"],
  咗: ["zo2", "جو"],
  乜嘢: ["mat1 je5", "مات ييه"],
  邊度: ["bin1 dou6", "بين دو"],
  點解: ["dim2 gaai2", "ديم غاي"],
  點樣: ["dim2 joeng2", "ديم يونغ"],
  幾多: ["gei2 do1", "غي دو"],
  邊個: ["bin1 go3", "بين غو"],
  水: ["seoi2", "سوي"],
  茶: ["caa4", "تشا"],
  咖啡: ["gaa3 fe1", "غا فيه"],
  麵包: ["min6 baau1", "مين باو"],
  牛奶: ["ngau4 naai5", "نغاو ناي"],
  蘋果: ["ping4 gwo2", "پينغ غوو"],
  朋友: ["pang4 jau5", "پانغ ياو"],
  屋企: ["uk1 kei2", "أوك كي"],
  學校: ["hok6 haau6", "هوك هاو"],
  醫院: ["ji1 jyun2", "يي يون"],
  好: ["hou2", "هو"],
  唔好: ["m4 hou2", "م هو"],
  一: ["jat1", "يات"],
  二: ["ji6", "يي"],
  三: ["saam1", "سام"],
  四: ["sei3", "سيه"],
  五: ["ng5", "نغ"],
  六: ["luk6", "لوك"],
  七: ["cat1", "تسات"],
  八: ["baat3", "بات"],
  九: ["gau2", "غاو"],
  十: ["sap6", "ساپ"],
  今日: ["gam1 jat6", "غام يات"],
  聽日: ["ting1 jat6", "تينغ يات"],
  尋日: ["cam4 jat6", "تسام يات"],
  食: ["sik6", "سيك"],
  飲: ["jam2", "يم"],
  去: ["heoi3", "هوي"],
  嚟: ["lai4", "لي"],
  睇: ["tai2", "تاي"],
  知: ["zi1", "جي"],
  想: ["soeng2", "سونغ"],
  大: ["daai6", "داي"],
  細: ["sai3", "ساي"],
  新: ["san1", "سان"],
  熱: ["jit6", "ييت"],
  凍: ["dung3", "دونغ"],
};

function pinyinSyllableToArabic(rmRaw: string): string {
  let s = (rmRaw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  if (!s) return "";
  const rules: Array<[RegExp, string]> = [
    [/zh/g, "ج"],
    [/ch/g, "تش"],
    [/sh/g, "ش"],
    [/ng/g, "نغ"],
    [/iang/g, "يانغ"],
    [/iong/g, "يونغ"],
    [/uang/g, "وانغ"],
    [/ang/g, "انغ"],
    [/eng/g, "نغ"],
    [/ing/g, "ينغ"],
    [/ong/g, "ونغ"],
    [/iao/g, "ياو"],
    [/ian/g, "يان"],
    [/uan/g, "وان"],
    [/ai/g, "اي"],
    [/ei/g, "يي"],
    [/ao/g, "او"],
    [/ou/g, "و"],
    [/an/g, "ان"],
    [/en/g, "ن"],
    [/in/g, "ين"],
    [/un/g, "ون"],
    [/q/g, "تش"],
    [/x/g, "ش"],
    [/j/g, "ج"],
    [/c/g, "تس"],
    [/z/g, "دز"],
    [/r/g, "ر"],
    [/b/g, "ب"],
    [/p/g, "پ"],
    [/m/g, "م"],
    [/f/g, "ف"],
    [/d/g, "د"],
    [/t/g, "ت"],
    [/n/g, "ن"],
    [/l/g, "ل"],
    [/g/g, "غ"],
    [/k/g, "ك"],
    [/h/g, "هـ"],
    [/s/g, "س"],
    [/w/g, "و"],
    [/y/g, "ي"],
    [/a/g, "ا"],
    [/e/g, "يه"],
    [/i/g, "ي"],
    [/o/g, "و"],
    [/u|ü|v/g, "و"],
  ];
  for (const [rx, rep] of rules) s = s.replace(rx, rep);
  return s.replace(/\s+/g, " ").trim();
}

function cantoneseTransliterate(raw: string): { latin: string; arabic: string } {
  const clean = (raw || "").trim();
  if (!clean) return { latin: "", arabic: "" };
  const exact = CANTO_COMMON_MAP[clean];
  if (exact) return { latin: exact[0], arabic: exact[1] };
  let rem = clean;
  const knownEntries = Object.entries(CANTO_COMMON_MAP).sort((a, b) => b[0].length - a[0].length);
  for (const [k, v] of knownEntries) {
    if (rem.includes(k)) {
      rem = rem.split(k).join(` ${v[0]} `);
    }
  }
  const pyOut = /[\u4e00-\u9fff]/.test(rem)
    ? pinyin(rem, { toneType: "symbol" })
    : rem;
  const latin = pyOut.replace(/\s+/g, " ").trim();
  let arLine = clean;
  for (const [k, v] of knownEntries) {
    if (arLine.includes(k)) {
      arLine = arLine.split(k).join(` ${v[1]} `);
    }
  }
  if (/[\u4e00-\u9fff]/.test(arLine)) {
    const restPy = pinyin(arLine, { toneType: "none" });
    arLine = restPy
      .split(/\s+/)
      .map((tok) => (/[\u0600-\u06FF]/.test(tok) ? tok : pinyinSyllableToArabic(tok)))
      .join(" ");
  }
  return {
    latin: latin.replace(/\s+/g, " ").trim(),
    arabic: arLine.replace(/\s+/g, " ").trim(),
  };
}

// ---------- Generic Indic Abugida Helper (Gujarati, Kannada, Malayalam, Sinhala) ----------
function abugidaTransliterate(
  raw: string,
  cons: Record<string, [string, string]>,
  vowels: Record<string, [string, string]>,
  matras: Record<string, [string, string]>,
  virama: string,
  extras: Record<string, [string, string]>,
): { latin: string; arabic: string } {
  const chars = [...(raw || "")];
  let lat = "";
  let ar = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (vowels[ch]) {
      lat += vowels[ch][0];
      ar += vowels[ch][1];
      continue;
    }
    if (cons[ch]) {
      const [cl, ca] = cons[ch];
      const next = chars[i + 1];
      if (next === virama) {
        lat += cl;
        ar += ca;
        i++;
      } else if (next && matras[next]) {
        lat += cl + matras[next][0];
        ar += ca + matras[next][1];
        i++;
      } else {
        lat += `${cl}a`;
        ar += ca;
      }
      continue;
    }
    if (matras[ch]) {
      lat += matras[ch][0];
      ar += matras[ch][1];
      continue;
    }
    if (extras[ch]) {
      lat += extras[ch][0];
      ar += extras[ch][1];
      continue;
    }
    if (ch === virama) continue;
    lat += ch;
    ar += ch;
  }
  return {
    latin: lat.replace(/\s+/g, " ").trim(),
    arabic: ar.replace(/\s+/g, " ").trim(),
  };
}

// ---------- Gujarati (gu U+0A80..U+0AFF) ----------
const GU_CONS: Record<string, [string, string]> = {
  ક: ["k", "ك"], ખ: ["kh", "كه"], ગ: ["g", "غ"], ઘ: ["gh", "غ"], ઙ: ["ng", "نغ"],
  ચ: ["ch", "تش"], છ: ["chh", "تش"], જ: ["j", "ج"], ઝ: ["jh", "جه"], ઞ: ["ny", "ني"],
  ટ: ["t", "ت"], ઠ: ["th", "ت"], ડ: ["d", "د"], ઢ: ["dh", "ده"], ણ: ["n", "ن"],
  ત: ["t", "ت"], થ: ["th", "ث"], દ: ["d", "د"], ધ: ["dh", "ده"], ન: ["n", "ن"],
  પ: ["p", "پ"], ફ: ["ph", "ف"], બ: ["b", "ب"], ભ: ["bh", "به"], મ: ["m", "م"],
  ય: ["y", "ي"], ર: ["r", "ر"], લ: ["l", "ل"], વ: ["v", "ڤ"], ળ: ["l", "ل"],
  શ: ["sh", "ش"], ષ: ["sh", "ش"], સ: ["s", "س"], હ: ["h", "هـ"],
};
const GU_VOWELS: Record<string, [string, string]> = {
  અ: ["a", "أ"], આ: ["aa", "آ"], ઇ: ["i", "إي"], ઈ: ["ee", "إي"],
  ઉ: ["u", "أو"], ઊ: ["oo", "أو"], ઋ: ["ru", "رو"], એ: ["e", "إيه"],
  ઐ: ["ai", "أي"], ઓ: ["o", "أو"], ઔ: ["au", "أو"],
};
const GU_MATRAS: Record<string, [string, string]> = {
  "ા": ["aa", "ا"], "િ": ["i", "ي"], "ી": ["ee", "ي"], "ુ": ["u", "و"],
  "ૂ": ["oo", "و"], "ૃ": ["ru", "رو"], "ે": ["e", "يه"], "ૈ": ["ai", "اي"],
  "ો": ["o", "و"], "ૌ": ["au", "او"],
};
const gujaratiTransliterate = (raw: string) =>
  abugidaTransliterate(raw, GU_CONS, GU_VOWELS, GU_MATRAS, "્", {
    "ં": ["n", "ن"], "ઃ": ["h", "هـ"], "ઁ": ["n", "ن"],
  });

// ---------- Kannada (kn U+0C80..U+0CFF) ----------
const KN_CONS: Record<string, [string, string]> = {
  ಕ: ["k", "ك"], ಖ: ["kh", "ك"], ಗ: ["g", "غ"], ಘ: ["gh", "غ"], ಙ: ["ng", "نغ"],
  ಚ: ["ch", "تش"], ಛ: ["chh", "تش"], ಜ: ["j", "ج"], ಝ: ["jh", "ج"], ಞ: ["ny", "ني"],
  ಟ: ["t", "ت"], ಠ: ["th", "ت"], ಡ: ["d", "د"], ಢ: ["dh", "ده"], ಣ: ["n", "ن"],
  ತ: ["t", "ت"], ಥ: ["th", "ث"], ದ: ["d", "د"], ಧ: ["dh", "ده"], ನ: ["n", "ن"],
  ಪ: ["p", "پ"], ಫ: ["ph", "ف"], ಬ: ["b", "ب"], ಭ: ["bh", "به"], ಮ: ["m", "م"],
  ಯ: ["y", "ي"], ರ: ["r", "ر"], ಲ: ["l", "ل"], ವ: ["v", "ڤ"], ಳ: ["l", "ل"],
  ಶ: ["sh", "ش"], ಷ: ["sh", "ش"], ಸ: ["s", "س"], ಹ: ["h", "هـ"],
};
const KN_VOWELS: Record<string, [string, string]> = {
  ಅ: ["a", "أ"], ಆ: ["aa", "آ"], ಇ: ["i", "إي"], ಈ: ["ee", "إي"],
  ಉ: ["u", "أو"], ಊ: ["oo", "أو"], ಋ: ["ru", "رو"], ಎ: ["e", "إيه"],
  ಏ: ["ae", "إيه"], ಐ: ["ai", "أي"], ಒ: ["o", "أو"], ಓ: ["oo", "أو"], ಔ: ["au", "أو"],
};
const KN_MATRAS: Record<string, [string, string]> = {
  "ಾ": ["aa", "ا"], "ಿ": ["i", "ي"], "ೀ": ["ee", "ي"], "ು": ["u", "و"],
  "ೂ": ["oo", "و"], "ೃ": ["ru", "رو"], "ೆ": ["e", "يه"], "ೇ": ["ae", "يه"],
  "ೈ": ["ai", "اي"], "ೊ": ["o", "و"], "ೋ": ["oo", "و"], "ೌ": ["au", "او"],
};
const kannadaTransliterate = (raw: string) =>
  abugidaTransliterate(raw, KN_CONS, KN_VOWELS, KN_MATRAS, "್", {
    "ಂ": ["m", "م"], "ಃ": ["h", "هـ"],
  });

// ---------- Malayalam (ml U+0D00..U+0D7F) ----------
const ML_CONS: Record<string, [string, string]> = {
  ക: ["k", "ك"], ഖ: ["kh", "ك"], ഗ: ["g", "غ"], ഘ: ["gh", "غ"], ങ: ["ng", "نغ"],
  ച: ["ch", "تش"], ഛ: ["chh", "تش"], ജ: ["j", "ج"], ഝ: ["jh", "ج"], ഞ: ["ny", "ني"],
  ട: ["t", "ت"], ഠ: ["th", "ت"], ഡ: ["d", "د"], ഢ: ["dh", "ده"], ണ: ["n", "ن"],
  ത: ["t", "ت"], ഥ: ["th", "ث"], ദ: ["d", "د"], ധ: ["dh", "ده"], ന: ["n", "ن"],
  പ: ["p", "پ"], ഫ: ["ph", "ف"], ബ: ["b", "ب"], ഭ: ["bh", "به"], മ: ["m", "م"],
  യ: ["y", "ي"], ര: ["r", "ر"], റ: ["r", "ر"], ല: ["l", "ل"], ള: ["l", "ل"],
  ഴ: ["zh", "ژ"], വ: ["v", "ڤ"], ശ: ["sh", "ش"], ഷ: ["sh", "ش"], സ: ["s", "س"], హ: ["h", "هـ"],
  ഹ: ["h", "هـ"],
};
const ML_VOWELS: Record<string, [string, string]> = {
  അ: ["a", "أ"], ആ: ["aa", "آ"], ഇ: ["i", "إي"], ഈ: ["ee", "إي"],
  ഉ: ["u", "أو"], ഊ: ["oo", "أو"], ഋ: ["ru", "رو"], എ: ["e", "إيه"],
  ഏ: ["ae", "إيه"], ഐ: ["ai", "أي"], ഒ: ["o", "أو"], ഓ: ["oo", "أو"], ഔ: ["au", "أو"],
};
const ML_MATRAS: Record<string, [string, string]> = {
  "ാ": ["aa", "ا"], "ി": ["i", "ي"], "ീ": ["ee", "ي"], "ു": ["u", "و"],
  "ൂ": ["oo", "و"], "ൃ": ["ru", "رو"], "െ": ["e", "يه"], "േ": ["ae", "يه"],
  "ൈ": ["ai", "اي"], "ൊ": ["o", "و"], "ോ": ["oo", "و"], "ൌ": ["au", "او"], "ൗ": ["au", "او"],
};
const malayalamTransliterate = (raw: string) =>
  abugidaTransliterate(raw, ML_CONS, ML_VOWELS, ML_MATRAS, "്", {
    "ം": ["m", "م"], "ഃ": ["h", "هـ"], "ൻ": ["n", "ن"], "ൽ": ["l", "ل"], "ർ": ["r", "ر"], "ൾ": ["l", "ل"], "ൺ": ["n", "ن"],
  });

// ---------- Sinhala (si U+0D80..U+0DFF) ----------
const SI_CONS: Record<string, [string, string]> = {
  ක: ["k", "ك"], ඛ: ["kh", "ك"], ග: ["g", "غ"], ඝ: ["gh", "غ"], ඞ: ["ng", "نغ"],
  ච: ["ch", "تش"], ඡ: ["chh", "تش"], ජ: ["j", "ج"], ඣ: ["jh", "ج"], ඤ: ["ny", "ني"],
  ට: ["t", "ت"], ඨ: ["th", "ت"], ඩ: ["d", "د"], ඪ: ["dh", "ده"], ණ: ["n", "ن"],
  ත: ["th", "ت"], ථ: ["th", "ث"], ද: ["d", "د"], ධ: ["dh", "ده"], න: ["n", "ن"],
  ප: ["p", "پ"], ඵ: ["ph", "ف"], බ: ["b", "ب"], භ: ["bh", "به"], ම: ["m", "م"],
  ය: ["y", "ي"], ර: ["r", "ر"], ල: ["l", "ل"], ව: ["v", "ڤ"], ළ: ["l", "ل"],
  ශ: ["sh", "ش"], ෂ: ["sh", "ش"], ස: ["s", "س"], හ: ["h", "هـ"], ෆ: ["f", "ف"],
};
const SI_VOWELS: Record<string, [string, string]> = {
  අ: ["a", "أ"], ආ: ["aa", "آ"], ඇ: ["ae", "أيه"], ඈ: ["aae", "آيه"],
  ඉ: ["i", "إي"], ඊ: ["ee", "إي"], උ: ["u", "أو"], ඌ: ["oo", "أو"],
  එ: ["e", "إيه"], ඒ: ["ee", "إيه"], ඓ: ["ai", "أي"], ඔ: ["o", "أو"], ඕ: ["oo", "أو"], ඖ: ["au", "أو"],
};
const SI_MATRAS: Record<string, [string, string]> = {
  "ා": ["aa", "ا"], "ැ": ["ae", "ا"], "ෑ": ["aae", "ا"],
  "ි": ["i", "ي"], "ී": ["ee", "ي"], "ු": ["u", "و"], "ූ": ["oo", "و"],
  "ෙ": ["e", "يه"], "ේ": ["ee", "يه"], "ෛ": ["ai", "اي"], "ො": ["o", "و"], "ෝ": ["oo", "و"], "ෞ": ["au", "او"],
};
const sinhalaTransliterate = (raw: string) =>
  abugidaTransliterate(raw, SI_CONS, SI_VOWELS, SI_MATRAS, "්", {
    "ං": ["ng", "نغ"], "ඃ": ["h", "هـ"],
  });

// ---------- Myanmar / Burmese (my U+1000..U+109F) ----------
const MY_CONS: Record<string, [string, string]> = {
  က: ["k", "ك"], ခ: ["kh", "كه"], ဂ: ["g", "غ"], ဃ: ["gh", "غ"], င: ["ng", "نغ"],
  စ: ["s", "س"], ဆ: ["hs", "س"], ဇ: ["z", "ز"], ဈ: ["z", "ز"], ည: ["ny", "ني"],
  ဋ: ["t", "ت"], ဌ: ["ht", "ت"], ဍ: ["d", "د"], ဎ: ["d", "د"], ဏ: ["n", "ن"],
  တ: ["t", "ت"], ထ: ["ht", "ت"], ဒ: ["d", "د"], ဓ: ["d", "د"], န: ["n", "ن"],
  ပ: ["p", "پ"], ဖ: ["hp", "ف"], ဗ: ["b", "ب"], ဘ: ["bh", "ب"], မ: ["m", "م"],
  ယ: ["y", "ي"], ရ: ["y", "ر"], လ: ["l", "ل"], ဝ: ["w", "و"],
  သ: ["th", "ث"], ဟ: ["h", "هـ"], ဠ: ["l", "ل"], အ: ["a", "أ"],
};
const MY_MATRAS: Record<string, [string, string]> = {
  "ာ": ["aa", "ا"], "ါ": ["aa", "ا"], "ိ": ["i", "ي"], "ီ": ["ee", "ي"],
  "ု": ["u", "و"], "ူ": ["oo", "و"], "ေ": ["e", "يه"], "ဲ": ["ae", "اي"],
  "ျ": ["y", "ي"], "ြ": ["y", "ي"], "ွ": ["w", "و"], "ှ": ["h", "هـ"],
  "ံ": ["an", "ن"], "း": ["", ""], "်": ["", ""], "့်": ["", ""], "့": ["", ""],
  "ဣ": ["i", "إي"], "ဤ": ["ee", "إي"], "ဥ": ["u", "أو"], "ဦ": ["oo", "أو"], "ဧ": ["e", "إيه"],
};
function myanmarTransliterate(raw: string): { latin: string; arabic: string } {
  const chars = [...(raw || "")];
  let lat = "";
  let ar = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (MY_CONS[ch]) {
      const [cl, ca] = MY_CONS[ch];
      const next = chars[i + 1];
      if (next === "်") {
        lat += cl;
        ar += ca;
        i++;
      } else if (next && MY_MATRAS[next]) {
        lat += cl + MY_MATRAS[next][0];
        ar += ca + MY_MATRAS[next][1];
        i++;
      } else {
        lat += `${cl}a`;
        ar += ca;
      }
      continue;
    }
    if (MY_MATRAS[ch]) {
      lat += MY_MATRAS[ch][0];
      ar += MY_MATRAS[ch][1];
      continue;
    }
    if (ch === "၊" || ch === "။") {
      lat += ". ";
      ar += ". ";
      continue;
    }
    lat += ch;
    ar += ch;
  }
  return {
    latin: lat.replace(/\s+/g, " ").trim(),
    arabic: ar.replace(/\s+/g, " ").trim(),
  };
}

// ---------- Khmer (km U+1780..U+17FF) ----------
const KM_CONS: Record<string, [string, string]> = {
  ក: ["k", "ك"], ខ: ["kh", "كه"], គ: ["k", "ك"], ឃ: ["kh", "كه"], ង: ["ng", "نغ"],
  ច: ["ch", "تش"], ឆ: ["chh", "تش"], ជ: ["ch", "ج"], ឈ: ["chh", "تش"], ញ: ["ny", "ني"],
  ដ: ["d", "د"], ឋ: ["th", "ت"], ឌ: ["d", "د"], ឍ: ["th", "ت"], ណ: ["n", "ن"],
  ត: ["t", "ت"], ថ: ["th", "ث"], ទ: ["t", "ت"], ធ: ["th", "ث"], ន: ["n", "ن"],
  ប: ["b", "ب"], ផ: ["ph", "پ"], ព: ["p", "پ"], ភ: ["ph", "ف"], ម: ["m", "م"],
  យ: ["y", "ي"], រ: ["r", "ر"], ល: ["l", "ل"], វ: ["v", "ڤ"],
  ស: ["s", "س"], ហ: ["h", "هـ"], ឡ: ["l", "ل"], អ: ["a", "أ"],
};
const KM_MATRAS: Record<string, [string, string]> = {
  "ា": ["aa", "ا"], "ិ": ["i", "ي"], "ី": ["ei", "ي"], "ឹ": ["eu", "ي"], "ឺ": ["eu", "ي"],
  "ុ": ["o", "و"], "ូ": ["ou", "و"], "ួ": ["ua", "وا"],
  "ើ": ["aeu", "يه"], "ឿ": ["eua", "يا"], "ៀ": ["ie", "يه"],
  "េ": ["e", "يه"], "ែ": ["ae", "اي"], "ៃ": ["ai", "اي"],
  "ោ": ["o", "و"], "ៅ": ["au", "او"], "ំ": ["om", "م"], "ះ": ["ah", "هـ"], "ៈ": ["a", "ا"],
  "័": ["a", "ا"], "៍": ["", ""], "៉": ["", ""], "៊": ["", ""], "់": ["", ""], "្": ["", ""],
  ឥ: ["e", "إي"], ឦ: ["ei", "إي"], ឧ: ["o", "أو"], ឪ: ["au", "أو"], ឯ: ["ae", "إيه"], ឱ: ["ao", "أو"],
};
function khmerTransliterate(raw: string): { latin: string; arabic: string } {
  const chars = [...(raw || "")];
  let lat = "";
  let ar = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (KM_CONS[ch]) {
      const [cl, ca] = KM_CONS[ch];
      const next = chars[i + 1];
      if (next && KM_MATRAS[next]) {
        lat += cl + KM_MATRAS[next][0];
        ar += ca + KM_MATRAS[next][1];
        i++;
      } else {
        lat += `${cl}a`;
        ar += ca;
      }
      continue;
    }
    if (KM_MATRAS[ch]) {
      lat += KM_MATRAS[ch][0];
      ar += KM_MATRAS[ch][1];
      continue;
    }
    if (ch === "។" || ch === "៕") {
      lat += ". ";
      ar += ". ";
      continue;
    }
    lat += ch;
    ar += ch;
  }
  return {
    latin: lat.replace(/\s+/g, " ").trim(),
    arabic: ar.replace(/\s+/g, " ").trim(),
  };
}

// ---------- Nigerian Pidgin (pcm) & Croatian (hr) ----------
function pidginToArabic(text: string): string {
  return latinPhoneticToArabic(
    text,
    {
      how: "هاو",
      far: "فار",
      dey: "ديه",
      don: "دون",
      sabi: "سابي",
      wahala: "واهالا",
      abeg: "آبيغ",
      pikin: "پيكين",
      chop: "تشوپ",
      waka: "واكا",
      wey: "ويه",
      sef: "سيف",
      una: "أونا",
      oya: "أويا",
      na: "نا",
      fit: "فيت",
      wan: "وان",
      go: "غو",
      come: "كوم",
      no: "نو",
      yes: "ييس",
      tank: "تانك",
      you: "يو",
      water: "واتا",
      house: "هاوس",
      good: "غود",
      morning: "مورنينغ",
      fine: "فاين",
      well: "ويل",
      i: "آي",
      we: "وي",
      dem: "ديم",
      am: "آم",
      make: "ميك",
      ting: "تينغ",
      person: "پيرسن",
      plenty: "پلينتي",
      small: "سمول",
      big: "بيغ",
    },
    [
      [/ch/g, "تش"],
      [/sh/g, "ش"],
      [/ng/g, "نغ"],
      [/ee/g, "ي"],
      [/oo/g, "و"],
      [/ai|ay/g, "اي"],
      [/ei|ey/g, "يه"],
      [/oi|oy/g, "وي"],
    ],
  );
}

function croatianToArabic(text: string): string {
  return latinPhoneticToArabic(
    text,
    {
      bok: "بوك",
      dobro: "دوبرو",
      jutro: "يوترو",
      dan: "دان",
      hvala: "هڤالا",
      molim: "موليم",
      da: "دا",
      ne: "نيه",
      voda: "ڤودا",
      kava: "كاڤا",
      čaj: "تشاي",
      kuća: "كوتشا",
      prijatelj: "پرياتيلي",
      kako: "كاكو",
      ste: "ستيه",
    },
    [
      [/dž/g, "ج"],
      [/đ/g, "دج"],
      [/lj/g, "لي"],
      [/nj/g, "ني"],
      [/č|ć/g, "تش"],
      [/š/g, "ش"],
      [/ž/g, "ژ"],
      [/c/g, "تس"],
      [/j/g, "ي"],
      [/v/g, "ڤ"],
    ],
  );
}

// ---------- Georgian (Mkhedruli U+10D0..U+10FA -> Latin & Arabic) ----------
const KA_MAP: Record<string, [string, string]> = {
  ა: ["a", "ا"], ბ: ["b", "ب"], გ: ["g", "غ"], დ: ["d", "د"], ე: ["e", "يه"],
  ვ: ["v", "ڤ"], ზ: ["z", "ز"], თ: ["t", "ت"], ი: ["i", "ي"], კ: ["k", "ك"],
  ლ: ["l", "ل"], მ: ["m", "م"], ნ: ["n", "ن"], ო: ["o", "و"], პ: ["p", "پ"],
  ჟ: ["zh", "ژ"], რ: ["r", "ر"], ს: ["s", "س"], ტ: ["t", "ت"], უ: ["u", "و"],
  ფ: ["p", "ف"], ქ: ["k", "ك"], ღ: ["gh", "غ"], ყ: ["q", "ق"], შ: ["sh", "ش"],
  ჩ: ["ch", "تش"], ც: ["ts", "تس"], ძ: ["dz", "دز"], წ: ["ts", "تس"], ჭ: ["ch", "تش"],
  ხ: ["kh", "خ"], ჯ: ["j", "ج"], ჰ: ["h", "هـ"],
};

function georgianTransliterate(raw: string): { latin: string; arabic: string } {
  const words = (raw || "").trim().split(/\s+/).filter(Boolean);
  const latOut: string[] = [];
  const arOut: string[] = [];
  for (const w of words) {
    let wl = "";
    let wa = "";
    const chars = [...w];
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const entry = KA_MAP[ch];
      if (!entry) {
        wl += ch;
        wa += ch;
        continue;
      }
      wl += entry[0];
      if (i === 0) {
        if (ch === "ა") wa += "آ";
        else if (ch === "ე") wa += "إيه";
        else if (ch === "ი") wa += "إي";
        else if (ch === "ო" || ch === "უ") wa += "أو";
        else wa += entry[1];
      } else {
        wa += entry[1];
      }
    }
    latOut.push(wl);
    arOut.push(wa);
  }
  return {
    latin: latOut.join(" ").trim(),
    arabic: arOut.join(" ").trim(),
  };
}

// ---------- Serbian & Bulgarian (Cyrillic -> Latin & Arabic) ----------
function serbianToLatin(srRaw: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", ђ: "dj", е: "e", ж: "zh",
    з: "z", и: "i", ј: "y", к: "k", л: "l", љ: "lj", м: "m", н: "n",
    њ: "nj", о: "o", п: "p", р: "r", с: "s", т: "t", ћ: "c", у: "u",
    ф: "f", х: "h", ц: "ts", ч: "ch", џ: "dzh", ш: "sh",
  };
  let out = "";
  for (const ch of srRaw || "") {
    const low = ch.toLowerCase();
    const tr = map[low];
    if (!tr) { out += ch; continue; }
    out += ch !== low ? tr[0].toUpperCase() + tr.slice(1) : tr;
  }
  return out.replace(/\s+/g, " ").trim();
}

function serbianToArabic(srRaw: string): string {
  const words = (srRaw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const map: Record<string, string> = {
    а: "ا", б: "ب", в: "ڤ", г: "غ", д: "د", ђ: "دج", е: "يه", ж: "ژ",
    з: "ز", и: "ي", ј: "ي", к: "ك", л: "ل", љ: "لي", м: "م", н: "ن",
    њ: "ني", о: "و", п: "پ", р: "ر", с: "س", т: "ت", ћ: "تش", у: "و",
    ф: "ف", х: "هـ", ц: "تس", ч: "تش", џ: "ج", ш: "ش",
  };
  return words
    .map((word) => {
      const m = word.match(/^([^А-Яа-яЂђЈјЉљЊњЋћЏџ]*)([А-Яа-яЂђЈјЉљЊњЋћЏџ]+)([^А-Яа-яЂђЈјЉљЊњЋћЏџ]*)$/);
      if (!m) return word;
      const [, pre, core, post] = m;
      const lower = core.toLowerCase();
      let out = "";
      for (let i = 0; i < lower.length; i++) {
        const ch = lower[i];
        if (i === 0) {
          if (ch === "а") { out += "آ"; continue; }
          if (ch === "и") { out += "إي"; continue; }
          if (ch === "о" || ch === "у") { out += "أو"; continue; }
          if (ch === "е") { out += "إيه"; continue; }
        }
        out += map[ch] ?? ch;
      }
      return `${pre}${out}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function bulgarianToLatin(bgRaw: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ж: "zh", з: "z",
    и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p",
    р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "ts", ч: "ch",
    ш: "sh", щ: "sht", ъ: "a", ь: "", ю: "yu", я: "ya",
  };
  let out = "";
  for (const ch of bgRaw || "") {
    const low = ch.toLowerCase();
    const tr = map[low];
    if (tr === undefined) { out += ch; continue; }
    out += ch !== low && tr ? tr[0].toUpperCase() + tr.slice(1) : tr;
  }
  return out.replace(/\s+/g, " ").trim();
}

function bulgarianToArabic(bgRaw: string): string {
  const words = (bgRaw || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "";
  const map: Record<string, string> = {
    а: "ا", б: "ب", в: "ڤ", г: "غ", д: "د", е: "يه", ж: "ژ", з: "ز",
    и: "ي", й: "ي", к: "ك", л: "ل", м: "م", н: "ن", о: "و", п: "پ",
    р: "ر", с: "س", т: "ت", у: "و", ф: "ف", х: "هـ", ц: "تس", ч: "تش",
    ш: "ش", щ: "شت", ъ: "أ", ь: "", ю: "يو", я: "يا",
  };
  return words
    .map((word) => {
      const m = word.match(/^([^А-Яа-яЁё]*)([А-Яа-яЁё]+)([^А-Яа-яЁё]*)$/);
      if (!m) return word;
      const [, pre, core, post] = m;
      const lower = core.toLowerCase();
      let out = "";
      for (let i = 0; i < lower.length; i++) {
        const ch = lower[i];
        if (i === 0) {
          if (ch === "а" || ch === "ъ") { out += "آ"; continue; }
          if (ch === "и") { out += "إي"; continue; }
          if (ch === "о" || ch === "у") { out += "أو"; continue; }
          if (ch === "е") { out += "إيه"; continue; }
        }
        out += map[ch] ?? ch;
      }
      return `${pre}${out}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

// ---------- Somali, Albanian, Slovak, Zulu, Afrikaans (Latin -> Arabic) ----------
function somaliToArabic(text: string): string {
  return latinPhoneticToArabic(
    text,
    {
      salaan: "سالان",
      subax: "سوبح",
      wanaagsan: "وناغسان",
      mahadsanid: "ماهادسانيد",
      haa: "ها",
      maya: "مايا",
      biyo: "بيو",
      saaxiib: "ساحيب",
      maanta: "مانتا",
      nabadgelyo: "نبدغيليو",
    },
    [
      [/dh/g, "د"],
      [/kh/g, "خ"],
      [/sh/g, "ش"],
      [/aa/g, "ا"],
      [/ee/g, "ي"],
      [/ii/g, "ي"],
      [/oo/g, "و"],
      [/uu/g, "و"],
      [/c/g, "ع"],
      [/x/g, "ح"],
      [/q/g, "ق"],
    ],
  );
}

function albanianToArabic(text: string): string {
  return latinPhoneticToArabic(
    text,
    {
      përshëndetje: "پرشنديتيه",
      pershendetje: "پرشنديتيه",
      faleminderit: "فالمينديريت",
      po: "پو",
      jo: "يو",
      mirëdita: "ميريديتا",
      miredita: "ميريديتا",
      mirupafshim: "ميروپافشيم",
      ujë: "أوييه",
    },
    [
      [/sh/g, "ش"],
      [/zh/g, "ژ"],
      [/xh/g, "ج"],
      [/dh/g, "ذ"],
      [/th/g, "ث"],
      [/gj/g, "غي"],
      [/nj/g, "ني"],
      [/ll/g, "ل"],
      [/rr/g, "ر"],
      [/ç/g, "تش"],
      [/q/g, "تش"],
      [/c/g, "تس"],
      [/x/g, "دز"],
      [/j/g, "ي"],
      [/y/g, "يو"],
      [/ë/g, "يه"],
    ],
  );
}

function slovakToArabic(text: string): string {
  return latinPhoneticToArabic(
    text,
    {
      ahoj: "آهوي",
      ďakujem: "دياكوييم",
      dakujem: "داكوييم",
      áno: "آنو",
      ano: "آنو",
      nie: "نييه",
      voda: "ڤودا",
      dobre: "دوبريه",
      ráno: "رانو",
    },
    [
      [/dž/g, "ج"],
      [/ch/g, "خ"],
      [/č/g, "تش"],
      [/š/g, "ش"],
      [/ž/g, "ژ"],
      [/ľ/g, "ل"],
      [/ĺ/g, "ل"],
      [/ň/g, "ني"],
      [/ď/g, "د"],
      [/ť/g, "ت"],
      [/ô/g, "و"],
      [/c/g, "تس"],
      [/j/g, "ي"],
      [/w/g, "ڤ"],
    ],
  );
}

function zuluToArabic(text: string): string {
  return latinPhoneticToArabic(
    text,
    {
      sawubona: "ساووبونا",
      ngiyabonga: "نغيابونغا",
      yebo: "ييبو",
      cha: "تشا",
      amanzi: "آمانزي",
      unjani: "أونجاني",
      hamba: "هامبا",
      kahle: "كاهليه",
    },
    [
      [/sh/g, "ش"],
      [/ng/g, "نغ"],
      [/ny/g, "ني"],
      [/hl/g, "هل"],
      [/dl/g, "دل"],
      [/ph/g, "پ"],
      [/th/g, "ت"],
      [/kh/g, "ك"],
      [/q/g, "ق"],
    ],
  );
}

function afrikaansToArabic(text: string): string {
  return latinPhoneticToArabic(
    text,
    {
      hallo: "هالو",
      goeiemôre: "خويه موريه",
      goeiemore: "خويه موريه",
      dankie: "دانكي",
      asseblief: "أسيبليف",
      ja: "يا",
      nee: "نيه",
      water: "ڤاتر",
      vriend: "فريند",
    },
    [
      [/sj/g, "ش"],
      [/tj/g, "تش"],
      [/ch/g, "خ"],
      [/oe/g, "و"],
      [/aa/g, "ا"],
      [/ee/g, "ي"],
      [/oo/g, "و"],
      [/uu/g, "يو"],
      [/j/g, "ي"],
      [/v/g, "ف"],
      [/w/g, "ڤ"],
      [/g/g, "خ"],
    ],
  );
}

// ---------- Public Unified Converters ----------
export function formatExtraPhonetic(
  lang: ExtraForeignLang,
  translatedText: string,
  romanized = "",
): string {
  const cleanText = (translatedText || "").trim();
  const cleanRm = (romanized || "").replace(/\s+/g, " ").trim();
  if (!cleanText) return "";

  if (lang === "ar") {
    if (!/[\u0600-\u06FF]/.test(cleanText)) return cleanText;
    return cleanRm || arabicToPron(cleanText) || cleanText;
  }
  if (lang === "ur") {
    if (!/[\u0600-\u06FF]/.test(cleanText)) return cleanText;
    return cleanRm || urduToPron(cleanText) || cleanText;
  }
  if (lang === "ps") {
    if (!/[\u0600-\u06FF]/.test(cleanText)) return cleanText;
    return cleanRm || pashtoToPron(cleanText) || cleanText;
  }
  if (lang === "yue") {
    if (!/[\u4e00-\u9fff]/.test(cleanText)) return cleanText;
    const rm = cleanRm && !/[\u0600-\u06FF\u4e00-\u9fff]/.test(cleanRm) ? cleanRm : "";
    return rm || cantoneseTransliterate(cleanText).latin || cleanText;
  }
  if (lang === "hi" || lang === "mr" || lang === "ne") {
    if (!/[\u0900-\u097F]/.test(cleanText)) return cleanText;
    const tr = devanagariTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "bn") {
    if (!/[\u0980-\u09FF]/.test(cleanText)) return cleanText;
    const tr = bengaliTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "gu") {
    if (!/[\u0A80-\u0AFF]/.test(cleanText)) return cleanText;
    const tr = gujaratiTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "kn") {
    if (!/[\u0C80-\u0CFF]/.test(cleanText)) return cleanText;
    const tr = kannadaTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "ml") {
    if (!/[\u0D00-\u0D7F]/.test(cleanText)) return cleanText;
    const tr = malayalamTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "si") {
    if (!/[\u0D80-\u0DFF]/.test(cleanText)) return cleanText;
    const tr = sinhalaTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "my") {
    if (!/[\u1000-\u109F]/.test(cleanText)) return cleanText;
    const tr = myanmarTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "km") {
    if (!/[\u1780-\u17FF]/.test(cleanText)) return cleanText;
    const tr = khmerTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "th") {
    if (!/[\u0E00-\u0E7F]/.test(cleanText)) return cleanText;
    const tr = thaiTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "am") {
    if (!/[\u1200-\u137F]/.test(cleanText)) return cleanText;
    const tr = amharicTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "ta") {
    if (!/[\u0B80-\u0BFF]/.test(cleanText)) return cleanText;
    const tr = tamilTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "te") {
    if (!/[\u0C00-\u0C7F]/.test(cleanText)) return cleanText;
    const tr = teluguTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "ka") {
    if (!/[\u10A0-\u10FF]/.test(cleanText)) return cleanText;
    const tr = georgianTransliterate(cleanText);
    const rm = cleanRm || tr.latin;
    const arApprox = tr.arabic;
    if (!arApprox) return rm || cleanText;
    if (!rm || rm === cleanText) return arApprox;
    return rm.length <= 45 ? `${arApprox} (${rm})` : `${arApprox} — ${rm}`;
  }
  if (lang === "uk") {
    if (!/[\u0400-\u04FF]/.test(cleanText)) return cleanText;
    const arApprox = ukrainianToArabic(cleanText);
    const rm = cleanRm || ukrainianToLatin(cleanText);
    if (rm && rm !== cleanText && !/[\u0400-\u04FF]/.test(rm)) {
      if (!arApprox) return rm;
      return rm.length <= 45 ? `${arApprox} (${rm})` : arApprox;
    }
    return arApprox || cleanText;
  }
  if (lang === "kk") {
    if (!/[\u0400-\u04FF]/.test(cleanText)) return cleanText;
    const arApprox = kazakhToArabic(cleanText);
    const rm = cleanRm || kazakhToLatin(cleanText);
    if (rm && rm !== cleanText && !/[\u0400-\u04FF]/.test(rm)) {
      if (!arApprox) return rm;
      return rm.length <= 45 ? `${arApprox} (${rm})` : arApprox;
    }
    return arApprox || cleanText;
  }
  if (lang === "sr") {
    if (!/[\u0400-\u04FF]/.test(cleanText)) return cleanText;
    const arApprox = serbianToArabic(cleanText);
    const rm = cleanRm || serbianToLatin(cleanText);
    if (rm && rm !== cleanText && !/[\u0400-\u04FF]/.test(rm)) {
      if (!arApprox) return rm;
      return rm.length <= 45 ? `${arApprox} (${rm})` : arApprox;
    }
    return arApprox || cleanText;
  }
  if (lang === "bg") {
    if (!/[\u0400-\u04FF]/.test(cleanText)) return cleanText;
    const arApprox = bulgarianToArabic(cleanText);
    const rm = cleanRm || bulgarianToLatin(cleanText);
    if (rm && rm !== cleanText && !/[\u0400-\u04FF]/.test(rm)) {
      if (!arApprox) return rm;
      return rm.length <= 45 ? `${arApprox} (${rm})` : arApprox;
    }
    return arApprox || cleanText;
  }
  if (lang === "el") {
    if (!/[\u0370-\u03FF]/.test(cleanText)) return cleanText;
    const arApprox = greekToArabic(cleanText);
    const rm = cleanRm || greekToLatin(cleanText);
    if (rm && rm !== cleanText && !/[\u0370-\u03FF]/.test(rm)) {
      if (!arApprox) return rm;
      return rm.length <= 45 ? `${arApprox} (${rm})` : arApprox;
    }
    return arApprox || cleanText;
  }

  if (isLatinPhoneticLang(lang)) {
    const cleanFallback = cleanRm && !/[\u0600-\u06FF]/.test(cleanRm) ? cleanRm : "";
    return cleanFallback || cleanText;
  }

  switch (lang) {
    case "pt": return portugueseToArabic(cleanText) || cleanText;
    case "id": return indonesianToArabic(cleanText) || cleanText;
    case "vi": return vietnameseToArabic(cleanText) || cleanText;
    case "sw": return swahiliToArabic(cleanText) || cleanText;
    case "tl": return tagalogToArabic(cleanText) || cleanText;
    case "nl": return dutchToArabic(cleanText) || cleanText;
    case "sv": return swedishToArabic(cleanText) || cleanText;
    case "pl": return polishToArabic(cleanText) || cleanText;
    case "ro": return romanianToArabic(cleanText) || cleanText;
    case "ms": return malayToArabic(cleanText) || cleanText;
    case "no": return norwegianToArabic(cleanText) || cleanText;
    case "da": return danishToArabic(cleanText) || cleanText;
    case "fi": return finnishToArabic(cleanText) || cleanText;
    case "cs": return czechToArabic(cleanText) || cleanText;
    case "hu": return hungarianToArabic(cleanText) || cleanText;
    case "az": return azerbaijaniToArabic(cleanText) || cleanText;
    case "uz": return uzbekToArabic(cleanText) || cleanText;
    case "zu": return zuluToArabic(cleanText) || cleanText;
    case "so": return somaliToArabic(cleanText) || cleanText;
    case "af": return afrikaansToArabic(cleanText) || cleanText;
    case "sq": return albanianToArabic(cleanText) || cleanText;
    case "sk": return slovakToArabic(cleanText) || cleanText;
    case "pcm": return pidginToArabic(cleanText) || cleanText;
    case "hr": return croatianToArabic(cleanText) || cleanText;
  }
}

export function toArabicStoryPronLineExtra(
  lang: ExtraForeignLang,
  lineText: string,
): string {
  const cleanLine = (lineText || "").trim();
  if (!cleanLine) return "";
  if (lang === "ar") return arabicToPron(cleanLine) || cleanLine;
  if (lang === "ur") return urduToPron(cleanLine) || cleanLine;
  if (lang === "ps") return pashtoToPron(cleanLine) || cleanLine;
  if (lang === "yue") return cantoneseTransliterate(cleanLine).latin || cleanLine;
  if (lang === "hi" || lang === "mr" || lang === "ne") return devanagariTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "bn") return bengaliTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "gu") return gujaratiTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "kn") return kannadaTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "ml") return malayalamTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "si") return sinhalaTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "my") return myanmarTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "km") return khmerTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "th") return thaiTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "am") return amharicTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "ta") return tamilTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "te") return teluguTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "ka") return georgianTransliterate(cleanLine).arabic || cleanLine;
  if (lang === "uk") return ukrainianToArabic(cleanLine) || cleanLine;
  if (lang === "kk") return kazakhToArabic(cleanLine) || cleanLine;
  if (lang === "sr") return serbianToArabic(cleanLine) || cleanLine;
  if (lang === "bg") return bulgarianToArabic(cleanLine) || cleanLine;
  if (lang === "el") return greekToArabic(cleanLine) || cleanLine;
  return formatExtraPhonetic(lang, cleanLine, "") || cleanLine;
}

export function toLatinPhoneticExtra(baseLang: string, text: string): string {
  const clean = (text || "").trim();
  if (!clean) return "";
  switch (baseLang) {
    case "ar":
      return arabicToPron(clean);
    case "ru": {
      const map: Record<string, string> = {
        а: "a", б: "b", в: "v", г: "g", д: "d", е: "ye", ё: "yo", ж: "zh",
        з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
        п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts",
        ч: "ch", ш: "sh", щ: "shch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
      };
      let out = "";
      for (const ch of clean) {
        const low = ch.toLowerCase();
        const rep = map[low];
        out += rep !== undefined ? (ch !== low && rep ? rep[0].toUpperCase() + rep.slice(1) : rep) : ch;
      }
      return out.replace(/\s+/g, " ").trim();
    }
    case "yue":
      return cantoneseTransliterate(clean).latin;
    case "uk":
      return ukrainianToLatin(clean);
    case "kk":
      return kazakhToLatin(clean);
    case "sr":
      return serbianToLatin(clean);
    case "bg":
      return bulgarianToLatin(clean);
    case "el":
      return greekToLatin(clean);
    case "ur":
      return urduToPron(clean);
    case "ps":
      return pashtoToPron(clean);
    case "hi":
    case "mr":
    case "ne":
      return devanagariTransliterate(clean).latin;
    case "bn":
      return bengaliTransliterate(clean).latin;
    case "gu":
      return gujaratiTransliterate(clean).latin;
    case "kn":
      return kannadaTransliterate(clean).latin;
    case "ml":
      return malayalamTransliterate(clean).latin;
    case "si":
      return sinhalaTransliterate(clean).latin;
    case "my":
      return myanmarTransliterate(clean).latin;
    case "km":
      return khmerTransliterate(clean).latin;
    case "th":
      return thaiTransliterate(clean).latin;
    case "am":
      return amharicTransliterate(clean).latin;
    case "ta":
      return tamilTransliterate(clean).latin;
    case "te":
      return teluguTransliterate(clean).latin;
    case "ka":
      return georgianTransliterate(clean).latin;
    default:
      return "";
  }
}
