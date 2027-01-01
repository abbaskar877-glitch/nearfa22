// Shared, zero-dependency phonetic rules.
// In Arabic UI, ALL languages use Arabic phonetic script EXCEPT East Asian tonal/ideographic
// languages (Chinese, Cantonese, Japanese, Korean) which keep Latin Pinyin/Jyutping/Romaji.
// In non-Arabic UIs (French, Russian, English, German, etc.), phonetics adapt to the UI language's script.

export const ROMANIZED_ASIAN_LANGS = new Set<string>(["zh", "yue", "ja", "ko"]);

export const LATIN_PHONETIC_LANGS = ROMANIZED_ASIAN_LANGS;

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;
const ARABIC_UI_BASES = new Set(["ar", "fa", "ur", "ckb", "ps", "sd", "ug"]);
const CYRILLIC_UI_BASES = new Set(["ru", "uk", "bg", "sr", "kk", "be", "mn"]);

export function normalizeLatinPhoneticLangCode(lang: string): string {
  const clean = (lang || "en").trim().toLowerCase().replace(/_/g, "-");
  if (!clean) return "en";
  if (clean === "en-gb" || clean === "en-uk") return "en-gb";
  if (clean.startsWith("zh-tw") || clean.startsWith("zh-hant")) return "zh";
  return clean.split("-")[0] || "en";
}

export function isLatinPhoneticLang(lang: string): boolean {
  return ROMANIZED_ASIAN_LANGS.has(normalizeLatinPhoneticLangCode(lang));
}

/**
 * Extracts clean Latin phonetic spelling from strings shaped like
 * "ني هاو (nǐ hǎo)" or "أريغاتو — arigatou".
 */
export function extractPureLatinTail(rawPron: string): string {
  const clean = (rawPron || "").trim();
  if (!clean) return "";

  const parenMatch = /\(([^()]+)\)\s*$/.exec(clean);
  if (parenMatch?.[1]) {
    const inside = parenMatch[1].trim();
    if (
      inside &&
      !ARABIC_CHAR_RE.test(inside) &&
      !/[\u3040-\u30ff\u4e00-\u9faf\uac00-\ud7a3]/.test(inside) &&
      /[a-zA-ZÀ-ÿāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(inside)
    ) {
      return inside;
    }
  }

  if (clean.includes(" — ")) {
    const tail = clean.split(" — ").slice(1).join(" — ").trim();
    if (
      tail &&
      !ARABIC_CHAR_RE.test(tail) &&
      !/[\u3040-\u30ff\u4e00-\u9faf\uac00-\ud7a3]/.test(tail) &&
      /[a-zA-ZÀ-ÿāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(tail)
    ) {
      return tail;
    }
  }

  const anyParenMatch = /\(([^()]{1,60})\)/.exec(clean);
  if (anyParenMatch?.[1]) {
    const inside = anyParenMatch[1].trim();
    if (
      inside &&
      !ARABIC_CHAR_RE.test(inside) &&
      !/[\u3040-\u30ff\u4e00-\u9faf\uac00-\ud7a3]/.test(inside) &&
      /[a-zA-ZÀ-ÿāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(inside)
    ) {
      return inside;
    }
  }

  return "";
}

export function stripArabicCharsClean(raw: string): string {
  return (raw || "")
    .replace(/[\u0600-\u06FF\u064B-\u065F\u0670]+/g, " ")
    .replace(/\(\s*\)/g, "")
    .replace(/\s*[—\-·/]+\s*$/g, "")
    .replace(/^\s*[—\-·/]+\s*/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function applyLatinWordTransform(text: string, fn: (w: string) => string): string {
  const tokens = (text || "").trim().split(/\s+/).filter(Boolean);
  if (!tokens.length) return "";
  return tokens
    .map((tok) => {
      const m =
        /^([^a-zA-ZÀ-ÿßçğışöüəƏąčęėįšųūžłńśźżćřžáčďéěíňóřšťúůýžăîâșțđơưĐƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ'ʻ’-]*)([a-zA-ZÀ-ÿßçğışöüəƏąčęėįšųūžłńśźżćřžáčďéěíňóřšťúůýžăîâșțđơưĐƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ'ʻ’-]+)([^a-zA-ZÀ-ÿßçğışöüəƏąčęėįšųūžłńśźżćřžáčďéěíňóřšťúůýžăîâșțđơưĐƠƯạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ'ʻ’-]*)$/.exec(
          tok,
        );
      if (!m) return tok;
      return `${m[1]}${fn(m[2])}${m[3]}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function europeanTargetToLatinPhonetic(lBaseRaw: string, text: string): string {
  const lBase = normalizeLatinPhoneticLangCode(lBaseRaw).split("-")[0];
  const clean = (text || "").trim();
  if (!clean) return "";

  const adapt = (fn: (w: string) => string) => applyLatinWordTransform(clean, fn);

  switch (lBase) {
    case "fr":
      return adapt((word) => {
        const low = word.toLowerCase();
        const frDict: Record<string, string> = {
          bonjour: "bon-zhoor",
          bonsoir: "bon-swahr",
          merci: "mehr-see",
          oui: "wee",
          non: "non",
          salut: "sah-loo",
          comment: "koh-mahn",
          allez: "ah-lay",
          vous: "voo",
          nous: "noo",
          je: "zheu",
          tu: "too",
          il: "eel",
          elle: "ehl",
          suis: "swee",
          est: "eh",
          et: "ay",
          sont: "son",
          très: "treh",
          tres: "treh",
          heureux: "eu-reu",
          heureuse: "eu-reuz",
          bien: "byahn",
          avec: "ah-vehk",
          pour: "poor",
          dans: "dahn",
          pas: "pah",
          plus: "ploo",
          tout: "too",
          tous: "toos",
          fait: "feh",
          faire: "fehr",
          être: "ehtr",
          avoir: "ah-vwahr",
          maison: "may-zon",
          eau: "oh",
          beaucoup: "boh-koo",
          pardon: "pahr-don",
          revoir: "reu-vwahr",
        };
        if (frDict[low]) return frDict[low];
        // Use placeholders so removing silent French 'h' never strips 'h' from sh/zh/oh/ah
        return low
          .replace(/eaux?\b/g, "OH_")
          .replace(/au/g, "OH_")
          .replace(/ou/g, "oo")
          .replace(/oi/g, "WAH_")
          .replace(/ai|ei/g, "eh")
          .replace(/eu|œu/g, "eu")
          .replace(/ch/g, "SH_")
          .replace(/gn/g, "ny")
          .replace(/ph/g, "f")
          .replace(/qu/g, "k")
          .replace(/th/g, "t")
          .replace(/j/g, "ZH_")
          .replace(/g(?=[eiyéèê])/g, "ZH_")
          .replace(/c(?=[eiyéèê])/g, "s")
          .replace(/ç/g, "s")
          .replace(/c/g, "k")
          .replace(/h/g, "")
          .replace(/SH_/g, "sh")
          .replace(/ZH_/g, "zh")
          .replace(/OH_/g, "oh")
          .replace(/WAH_/g, "wah")
          .replace(/er\b/g, "ay")
          .replace(/ez\b/g, "ay")
          .replace(/(?<=[a-zà-ÿ]{2})[stdpxz]\b/g, "")
          .replace(/(?<=[a-zà-ÿ]{2})e\b/g, "");
      });
    case "es":
      return adapt((word) =>
        word
          .toLowerCase()
          .normalize("NFD")
          .replace(/n\u0303/g, "NY_")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/NY_/g, "ny")
          .replace(/ll/g, "y")
          .replace(/qu(?=[ei])/g, "k")
          .replace(/gu(?=[ei])/g, "g")
          .replace(/ch/g, "CH_")
          .replace(/j/g, "KH_")
          .replace(/g(?=[ei])/g, "KH_")
          .replace(/z/g, "s")
          .replace(/c(?=[ei])/g, "s")
          .replace(/c/g, "k")
          .replace(/h/g, "")
          .replace(/CH_/g, "ch")
          .replace(/KH_/g, "kh"),
      );
    case "de":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/tsch/g, "CH_")
          .replace(/sch/g, "SH_")
          .replace(/ch/g, "KH_")
          .replace(/qu/g, "kv")
          .replace(/ß/g, "ss")
          .replace(/äu|eu/g, "oy")
          .replace(/ei|ai/g, "eye")
          .replace(/ie/g, "ee")
          .replace(/ä/g, "eh")
          .replace(/ö/g, "oe")
          .replace(/ü/g, "ue")
          .replace(/^sp/g, "SH_p")
          .replace(/^st/g, "SH_t")
          .replace(/v/g, "f")
          .replace(/w/g, "v")
          .replace(/z/g, "ts")
          .replace(/j/g, "y")
          .replace(/CH_/g, "ch")
          .replace(/SH_/g, "sh")
          .replace(/KH_/g, "kh"),
      );
    case "it":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/sc(?=[eiéèì])/g, "sh")
          .replace(/ch(?=[eiéèì])/g, "k")
          .replace(/gh(?=[eiéèì])/g, "g")
          .replace(/c(?=[eiéèì])/g, "ch")
          .replace(/g(?=[eiéèì])/g, "j")
          .replace(/gn/g, "ny")
          .replace(/gl(?=[iì])/g, "ly")
          .replace(/qu/g, "kw")
          .replace(/z/g, "ts"),
      );
    case "pt":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/lh/g, "ly")
          .replace(/nh/g, "ny")
          .replace(/ch/g, "sh")
          .replace(/ção\b/g, "sowng")
          .replace(/ções\b/g, "soyngsh")
          .replace(/ç/g, "s")
          .replace(/j/g, "zh")
          .replace(/g(?=[eiéêí])/g, "zh")
          .replace(/rr|^r/g, "h")
          .replace(/qu(?=[eiéêí])/g, "k"),
      );
    case "tr":
      return adapt((word) =>
        word
          .replace(/İ/g, "i")
          .replace(/I/g, "ı")
          .toLowerCase()
          .replace(/ç/g, "ch")
          .replace(/ş/g, "sh")
          .replace(/c/g, "j")
          .replace(/ğ/g, "")
          .replace(/ı/g, "uh")
          .replace(/ö/g, "oe")
          .replace(/ü/g, "ue")
          .replace(/j/g, "zh"),
      );
    case "az":
      return adapt((word) =>
        word
          .replace(/İ/g, "i")
          .replace(/I/g, "ı")
          .toLowerCase()
          .replace(/ə/g, "ae")
          .replace(/ş/g, "sh")
          .replace(/ç/g, "ch")
          .replace(/ğ/g, "gh")
          .replace(/x/g, "kh")
          .replace(/j/g, "zh")
          .replace(/c/g, "j")
          .replace(/ı/g, "uh")
          .replace(/ö/g, "oe")
          .replace(/ü/g, "ue"),
      );
    case "nl":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/ij|ei/g, "ay")
          .replace(/oe/g, "oo")
          .replace(/eu/g, "eu")
          .replace(/ui/g, "ow")
          .replace(/sch/g, "skh")
          .replace(/ch|g/g, "kh")
          .replace(/j/g, "y")
          .replace(/w/g, "v"),
      );
    case "af":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/ij|ei/g, "ay")
          .replace(/oe/g, "oo")
          .replace(/ui/g, "oy")
          .replace(/g|ch/g, "kh")
          .replace(/v/g, "f")
          .replace(/w/g, "v")
          .replace(/j/g, "y"),
      );
    case "pl":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/cz/g, "ch")
          .replace(/sz/g, "sh")
          .replace(/rz|ż/g, "zh")
          .replace(/dż|dz/g, "j")
          .replace(/ć|ci/g, "ch")
          .replace(/ś|si/g, "sh")
          .replace(/w/g, "v")
          .replace(/j/g, "y")
          .replace(/ł/g, "w")
          .replace(/c/g, "ts"),
      );
    case "sv":
    case "no":
    case "da":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/sj|skj|stj|sh/g, "sh")
          .replace(/kj|tj/g, "ch")
          .replace(/å/g, "aw")
          .replace(/ä|æ/g, "eh")
          .replace(/ö|ø/g, "eu")
          .replace(/j/g, "y"),
      );
    case "fi":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/ä/g, "ae")
          .replace(/ö/g, "oe")
          .replace(/y/g, "yu")
          .replace(/j/g, "y"),
      );
    case "cs":
    case "sk":
    case "hr":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/č/g, "ch")
          .replace(/š/g, "sh")
          .replace(/ž/g, "zh")
          .replace(/ř/g, "rzh")
          .replace(/đ/g, "j")
          .replace(/j/g, "y")
          .replace(/c/g, "ts"),
      );
    case "hu":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/cs/g, "ch")
          .replace(/sz/g, "s")
          .replace(/zs/g, "zh")
          .replace(/gy/g, "dy")
          .replace(/ny/g, "ny")
          .replace(/ly|j/g, "y")
          .replace(/s/g, "sh"),
      );
    case "ro":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/ș|ş/g, "sh")
          .replace(/ț|ţ/g, "ts")
          .replace(/ch(?=[ei])/g, "k")
          .replace(/gh(?=[ei])/g, "g")
          .replace(/c(?=[ei])/g, "ch")
          .replace(/g(?=[ei])/g, "j")
          .replace(/ă|â|î/g, "uh"),
      );
    case "sq":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/gj/g, "j")
          .replace(/xh/g, "j")
          .replace(/sh/g, "sh")
          .replace(/zh/g, "zh")
          .replace(/dh/g, "dh")
          .replace(/th/g, "th")
          .replace(/q|ç/g, "ch")
          .replace(/c/g, "ts")
          .replace(/j/g, "y")
          .replace(/ë/g, "uh")
          .replace(/y/g, "ue"),
      );
    case "vi":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/ngh/g, "ng")
          .replace(/nh/g, "ny")
          .replace(/ng/g, "ng")
          .replace(/kh/g, "kh")
          .replace(/ph/g, "f")
          .replace(/th/g, "th")
          .replace(/tr|ch/g, "ch")
          .replace(/gi/g, "z")
          .replace(/qu/g, "kw")
          .replace(/đ/g, "d")
          .replace(/^d/g, "z")
          .replace(/x/g, "s")
          .replace(/s/g, "sh"),
      );
    case "id":
    case "ms":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/sy/g, "sh")
          .replace(/kh/g, "kh")
          .replace(/ny/g, "ny")
          .replace(/ng/g, "ng")
          .replace(/c/g, "ch"),
      );
    case "sw":
    case "tl":
    case "zu":
    case "so":
      return adapt((word) => word.toLowerCase().replace(/ng'/g, "ng"));
    case "uz":
      return adapt((word) =>
        word
          .toLowerCase()
          .replace(/o[ʻ'’`]/g, "o")
          .replace(/g[ʻ'’`]/g, "gh")
          .replace(/sh/g, "sh")
          .replace(/ch/g, "ch")
          .replace(/x/g, "kh")
          .replace(/q/g, "k"),
      );
    default:
      return "";
  }
}

const EURO_ARABIC_WORD_OVERRIDES: Record<string, Record<string, string>> = {
  fr: {
    bonjour: "بونجور",
    bonsoir: "بونسوار",
    merci: "ميرسي",
    oui: "وي",
    non: "نو",
    le: "لو",
    la: "لا",
    les: "ليه",
    de: "دو",
    du: "ديو",
    des: "ديه",
    un: "أن",
    une: "أون",
    est: "إيه",
    et: "إيه",
    dans: "دان",
    pour: "پور",
    avec: "أڤيك",
    vous: "ڤو",
    nous: "نو",
    je: "جو",
    tu: "تو",
    il: "إيل",
    elle: "إل",
    cela: "سلا",
    ceci: "سسي",
    ça: "سا",
    pas: "پا",
    ou: "أو",
    être: "إيتر",
    avoir: "أڤوار",
    comment: "كومان",
    au: "أو",
    revoir: "روڤوار",
    salut: "سالو",
    pardon: "پاردون",
    eau: "أو",
    bien: "بيان",
    très: "تريه",
    plus: "پلو",
    tout: "تو",
    faire: "فير",
    maison: "ميزون",
    temps: "تان",
  },
  de: {
    hallo: "هالو",
    danke: "دانكيه",
    bitte: "بيتيه",
    ja: "يا",
    nein: "ناين",
    tschüss: "تشوس",
    der: "دير",
    die: "دي",
    das: "داس",
    und: "أوند",
    ist: "إست",
    sind: "زيند",
    sein: "زاين",
    nicht: "نيخت",
    für: "فور",
    von: "فون",
    zu: "تسو",
    in: "إن",
    mit: "ميت",
    auf: "أوف",
    aus: "أوس",
    ich: "إيخ",
    du: "دو",
    wir: "ڤير",
    sie: "زي",
    es: "إس",
    ein: "آين",
    eine: "آينيه",
    gut: "غوت",
    wasser: "ڤاسر",
    freund: "فرويند",
    haus: "هاوس",
  },
  es: {
    hola: "أولا",
    gracias: "غراسياس",
    sí: "سي",
    no: "نو",
    adiós: "أديوس",
    buenos: "بوينوس",
    días: "دياس",
    el: "إل",
    la: "لا",
    de: "ديه",
    en: "إن",
    con: "كون",
    para: "پارا",
    por: "پور",
    es: "إس",
    son: "سون",
    ser: "سير",
    tú: "تو",
    yo: "يو",
    agua: "آغوا",
    amigo: "أميغو",
    casa: "كاسا",
    bien: "بيين",
    muy: "موي",
  },
  it: {
    ciao: "تشاو",
    grazie: "غراتسيه",
    prego: "پريغو",
    sì: "سي",
    no: "نو",
    buongiorno: "بونجورنو",
    arrivederci: "أريڤيديرتشي",
    il: "إيل",
    la: "لا",
    di: "دي",
    con: "كون",
    per: "پير",
    è: "إيه",
    sono: "سونو",
    tu: "تو",
    io: "إيو",
    acqua: "أكوا",
    amico: "أميكو",
    casa: "كاسا",
    bene: "بينيه",
  },
  tr: {
    merhaba: "ميرهابا",
    teşekkürler: "تيشيكولير",
    teşekkür: "تيشيكور",
    evet: "إيڤيت",
    hayır: "هاير",
    lütfen: "لوتفين",
    günaydın: "غونايدن",
    iyiyim: "إييم",
    su: "سو",
    ben: "بين",
    sen: "سين",
    o: "أو",
    biz: "بيز",
    siz: "سيز",
    ve: "ڤيه",
    bir: "بير",
    bu: "بو",
    ne: "نيه",
    var: "ڤار",
    yok: "يوك",
  },
};

function readableLatinTokenToArabic(token: string): string {
  const clean = token
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (!clean) return "";
  return clean
    .replace(/shch/g, "شتش")
    .replace(/tsch/g, "تش")
    .replace(/sch/g, "ش")
    .replace(/rzh/g, "رژ")
    .replace(/sh/g, "ش")
    .replace(/ch/g, "تش")
    .replace(/zh/g, "ژ")
    .replace(/kh/g, "خ")
    .replace(/gh/g, "غ")
    .replace(/th/g, "ث")
    .replace(/dh/g, "ذ")
    .replace(/ng/g, "نغ")
    .replace(/ny/g, "ني")
    .replace(/ly/g, "لي")
    .replace(/dy/g, "دي")
    .replace(/ts/g, "تس")
    .replace(/kw/g, "كو")
    .replace(/kv/g, "كڤ")
    .replace(/eye/g, "آي")
    .replace(/owng/g, "اونغ")
    .replace(/oyng/g, "وينغ")
    .replace(/wah/g, "وا")
    .replace(/oo/g, "و")
    .replace(/ee/g, "ي")
    .replace(/oh/g, "أو")
    .replace(/eh/g, "إيه")
    .replace(/uh/g, "آه")
    .replace(/aw/g, "أو")
    .replace(/oy/g, "أوي")
    .replace(/ay/g, "اي")
    .replace(/ai/g, "آي")
    .replace(/ow|au/g, "أو")
    .replace(/eu|oe|ue/g, "أو")
    .replace(/ae/g, "إيه")
    .replace(/ph/g, "ف")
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
}

export function europeanTargetToArabicPhonetic(lBaseRaw: string, text: string): string {
  const lBase = normalizeLatinPhoneticLangCode(lBaseRaw).split("-")[0];
  const clean = (text || "").trim();
  if (!clean) return "";

  const overrides = EURO_ARABIC_WORD_OVERRIDES[lBase];
  return applyLatinWordTransform(clean, (word) => {
    const low = word.toLowerCase();
    if (overrides && overrides[low]) return overrides[low];
    const latPhon = europeanTargetToLatinPhonetic(lBase, word) || low;
    return readableLatinTokenToArabic(latPhon);
  });
}

const CLIENT_EN_PHONETIC_DICT: Record<string, string> = {
  a: "uh",
  an: "an",
  the: "dhuh",
  and: "and",
  or: "awr",
  but: "buht",
  i: "ai",
  you: "yoo",
  he: "hee",
  she: "shee",
  it: "it",
  we: "wee",
  they: "dhay",
  my: "mai",
  your: "yor",
  his: "hiz",
  her: "her",
  is: "iz",
  are: "ar",
  am: "am",
  was: "wuz",
  were: "wer",
  hello: "huh-loh",
  hi: "hai",
  bye: "bai",
  goodbye: "gud-bai",
  please: "pleez",
  thank: "thangk",
  thanks: "thangks",
  sorry: "sor-ee",
  yes: "yes",
  no: "noh",
  ok: "oh-kay",
  okay: "oh-kay",
  good: "gud",
  morning: "mawr-ning",
  afternoon: "af-ter-noon",
  evening: "eev-ning",
  night: "nait",
  day: "day",
  today: "tuh-day",
  tomorrow: "tuh-mor-oh",
  water: "waw-ter",
  bread: "bred",
  food: "food",
  milk: "milk",
  tea: "tee",
  coffee: "kof-ee",
  apple: "ap-uhl",
  book: "buk",
  house: "hows",
  home: "hohm",
  family: "fam-uh-lee",
  friend: "frend",
  school: "skool",
  name: "naym",
  love: "luhv",
  help: "help",
  how: "how",
  what: "wuht",
  where: "wair",
  when: "wen",
  who: "hoo",
  why: "wai",
  one: "wuhn",
  two: "too",
  three: "three",
  four: "fawr",
  five: "faiv",
  six: "siks",
  seven: "sev-uhn",
  eight: "ayt",
  nine: "nain",
  ten: "ten",
  mother: "muh-dher",
  father: "fah-dher",
  brother: "bruh-dher",
  sister: "sis-ter",
  happy: "hap-ee",
  welcome: "wel-kuhm",
  excuse: "ik-skyooz",
};

export function englishToReadableLatinClient(text: string): string {
  const clean = (text || "").trim();
  if (!clean) return "";
  return clean
    .split(/\s+/)
    .map((tok) => {
      const m = /^([^A-Za-z']*)([A-Za-z']+)([^A-Za-z']*)$/.exec(tok);
      if (!m) return tok;
      const [, pre, core, post] = m;
      const hit = CLIENT_EN_PHONETIC_DICT[core.toLowerCase()];
      if (hit) return `${pre}${hit}${post}`;
      const approx = core
        .toLowerCase()
        .replace(/tion\b/g, "shuhn")
        .replace(/sion\b/g, "zhuhn")
        .replace(/ough/g, "aw")
        .replace(/igh/g, "ai")
        .replace(/ph/g, "f")
        .replace(/sh/g, "sh")
        .replace(/ch/g, "ch")
        .replace(/th/g, "th")
        .replace(/kn/g, "n")
        .replace(/wr/g, "r")
        .replace(/qu/g, "kw")
        .replace(/ee/g, "ee")
        .replace(/oo/g, "oo")
        .replace(/ou|ow/g, "ow")
        .replace(/ai|ay/g, "ay")
        .replace(/c(?=[eiy])/g, "s")
        .replace(/c(?![h])/g, "k");
      return `${pre}${approx}${post}`;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

const KO_INITIALS = [
  "g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s",
  "ss", "", "j", "jj", "ch", "k", "t", "p", "h",
];
const KO_MEDIALS = [
  "a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa",
  "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i",
];
const KO_FINALS = [
  "", "k", "k", "k", "n", "n", "n", "t", "l", "k",
  "m", "p", "l", "l", "p", "l", "m", "p", "p", "t",
  "t", "ng", "t", "t", "k", "t", "p", "t",
];

export function hangulToRomajiClient(text: string): string {
  const out: string[] = [];
  for (const ch of text || "") {
    const code = ch.charCodeAt(0);
    if (code >= 0xac00 && code <= 0xd7a3) {
      const idx = code - 0xac00;
      const l = Math.floor(idx / 588);
      const v = Math.floor((idx % 588) / 28);
      const t = idx % 28;
      out.push(`${KO_INITIALS[l] ?? ""}${KO_MEDIALS[v] ?? ""}${KO_FINALS[t] ?? ""}`);
    } else if (!ARABIC_CHAR_RE.test(ch)) {
      out.push(ch);
    }
  }
  return out.join("").replace(/\s+/g, " ").trim();
}

function resolveDefaultClientUiLang(): string {
  if (typeof window === "undefined") return "ar";
  try {
    const raw = window.localStorage.getItem("lugha-prefs");
    if (raw) {
      const parsed = JSON.parse(raw) as { uiLang?: string };
      if (typeof parsed?.uiLang === "string" && parsed.uiLang.trim()) {
        return parsed.uiLang.trim().toLowerCase();
      }
    }
  } catch {
    // ignore
  }
  return "ar";
}

function stripArabicParentheticalLatin(raw: string): string {
  let s = raw.trim();
  if (s.includes(" — ")) {
    const head = s.split(" — ")[0]?.trim();
    if (head && ARABIC_CHAR_RE.test(head)) s = head;
  }
  const parenEnd = /\s*\(([^()]+)\)\s*$/.exec(s);
  if (parenEnd?.[1] && !ARABIC_CHAR_RE.test(parenEnd[1]) && /[a-zA-Z]/.test(parenEnd[1])) {
    const without = s.slice(0, parenEnd.index).trim();
    if (without && ARABIC_CHAR_RE.test(without)) s = without;
  }
  return s;
}

function latinSimpleToCyrillicClient(raw: string): string {
  return (raw || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/shch/g, "щ")
    .replace(/zh/g, "ж")
    .replace(/ch/g, "ч")
    .replace(/sh/g, "ш")
    .replace(/kh/g, "х")
    .replace(/th/g, "с")
    .replace(/dh/g, "з")
    .replace(/ah(?![aeiouy])/g, "а")
    .replace(/eh(?![aeiouy])/g, "е")
    .replace(/oh(?![aeiouy])/g, "о")
    .replace(/uh(?![aeiouy])/g, "а")
    .replace(/ng/g, "нг")
    .replace(/ts/g, "ц")
    .replace(/yu/g, "ю")
    .replace(/ya/g, "я")
    .replace(/yeo/g, "ё")
    .replace(/yae/g, "е")
    .replace(/ye/g, "е")
    .replace(/yo/g, "ё")
    .replace(/eo/g, "о")
    .replace(/eu/g, "ы")
    .replace(/oo/g, "у")
    .replace(/ee/g, "и")
    .replace(/ş/g, "ш")
    .replace(/ç/g, "ч")
    .replace(/ğ/g, "г")
    .replace(/ə/g, "э")
    .replace(/ö/g, "ё")
    .replace(/ü/g, "ю")
    .replace(/a/g, "а")
    .replace(/b/g, "б")
    .replace(/c/g, "дж")
    .replace(/d/g, "д")
    .replace(/e/g, "е")
    .replace(/f/g, "ф")
    .replace(/g/g, "г")
    .replace(/h/g, "х")
    .replace(/i/g, "и")
    .replace(/j/g, "ж")
    .replace(/k/g, "к")
    .replace(/l/g, "л")
    .replace(/m/g, "м")
    .replace(/n/g, "н")
    .replace(/o/g, "о")
    .replace(/p/g, "п")
    .replace(/q/g, "к")
    .replace(/r/g, "р")
    .replace(/s/g, "с")
    .replace(/t/g, "т")
    .replace(/u/g, "у")
    .replace(/v/g, "в")
    .replace(/w/g, "у")
    .replace(/x/g, "кс")
    .replace(/y/g, "й")
    .replace(/z/g, "з");
}

function adaptNeutralLatinToUiClient(rawLat: string, uiBase: string): string {
  const clean = (rawLat || "").trim();
  if (!clean) return "";
  if (CYRILLIC_UI_BASES.has(uiBase)) {
    const bare = clean.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return latinSimpleToCyrillicClient(bare);
  }
  switch (uiBase) {
    case "de":
      return clean
        .replace(/sh/gi, "\uE001")
        .replace(/zh/gi, "\uE002")
        .replace(/ch/gi, "\uE003")
        .replace(/\uE001/g, "sch")
        .replace(/\uE002/g, "dsch")
        .replace(/\uE003/g, "tsch")
        .replace(/oo/gi, "u")
        .replace(/ee/gi, "ih")
        .replace(/eye/gi, "ei")
        .replace(/oy/gi, "eu");
    case "fr":
      return clean
        .replace(/ch/gi, "\uE001")
        .replace(/sh/gi, "\uE002")
        .replace(/zh/gi, "j")
        .replace(/\uE001/g, "tch")
        .replace(/\uE002/g, "ch")
        .replace(/oo/gi, "ou")
        .replace(/ee/gi, "i")
        .replace(/eye/gi, "aï");
    case "es":
      return clean
        .replace(/oo/gi, "u")
        .replace(/ee/gi, "i")
        .replace(/kh/gi, "j")
        .replace(/zh/gi, "y")
        .replace(/eye/gi, "ai");
    case "it":
      return clean
        .replace(/oo/gi, "u")
        .replace(/ee/gi, "i")
        .replace(/sh/gi, "sc")
        .replace(/zh/gi, "g")
        .replace(/eye/gi, "ai");
    case "pt":
      return clean
        .replace(/ch/gi, "tch")
        .replace(/sh/gi, "ch")
        .replace(/zh/gi, "j")
        .replace(/oo/gi, "u")
        .replace(/ee/gi, "i");
    case "tr":
      return clean
        .replace(/sh/gi, "ş")
        .replace(/ch/gi, "ç")
        .replace(/zh/gi, "j")
        .replace(/kh/gi, "h")
        .replace(/oo/gi, "u")
        .replace(/ee/gi, "i")
        .replace(/uh/gi, "ı")
        .replace(/oe/gi, "ö")
        .replace(/ue/gi, "ü");
    case "az":
      return clean
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/sh/gi, "ş")
        .replace(/ch/gi, "ç")
        .replace(/zh/gi, "j")
        .replace(/kh/gi, "x")
        .replace(/gh/gi, "ğ")
        .replace(/oo/gi, "u")
        .replace(/ee/gi, "i")
        .replace(/uh/gi, "ə");
    default:
      return clean;
  }
}

const HIRAGANA_DIGRAPHS: Record<string, string> = {
  きゃ: "kya", きゅ: "kyu", きょ: "kyo",
  ぎゃ: "gya", ぎゅ: "gyu", ぎょ: "gyo",
  しゃ: "sha", しゅ: "shu", しょ: "sho", じぇ: "je",
  じゃ: "ja", じゅ: "ju", じょ: "jo",
  ちゃ: "cha", ちゅ: "chu", ちょ: "cho", ちぇ: "che",
  ぢゃ: "ja", ぢゅ: "ju", ぢょ: "jo",
  にゃ: "nya", にゅ: "nyu", にょ: "nyo",
  ひゃ: "hya", ひゅ: "hyu", ひょ: "hyo",
  びゃ: "bya", びゅ: "byu", びょ: "byo",
  ぴゃ: "pya", ぴゅ: "pyu", ぴょ: "pyo",
  みゃ: "mya", みゅ: "myu", みょ: "myo",
  りゃ: "rya", りゅ: "ryu", りょ: "ryo",
  ふぁ: "fa", ふぃ: "fi", ふぇ: "fe", ふぉ: "fo",
  しぇ: "she", てぃ: "ti", でぃ: "di", どぅ: "du",
  うぃ: "wi", うぇ: "we", うぉ: "wo", ゔぁ: "va", ゔぃ: "vi", ゔぇ: "ve", ゔぉ: "vo",
};

const HIRAGANA_SINGLE: Record<string, string> = {
  あ: "a", い: "i", う: "u", え: "e", お: "o",
  か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko",
  が: "ga", ぎ: "gi", ぐ: "gu", げ: "ge", ご: "go",
  さ: "sa", し: "shi", す: "su", せ: "se", そ: "so",
  ざ: "za", じ: "ji", ず: "zu", ぜ: "ze", ぞ: "zo",
  た: "ta", ち: "chi", つ: "tsu", て: "te", と: "to",
  だ: "da", ぢ: "ji", づ: "zu", で: "de", ど: "do",
  な: "na", に: "ni", ぬ: "nu", ね: "ne", の: "no",
  は: "ha", ひ: "hi", ふ: "fu", へ: "he", ほ: "ho",
  ば: "ba", び: "bi", ぶ: "bu", べ: "be", ぼ: "bo",
  ぱ: "pa", ぴ: "pi", ぷ: "pu", ぺ: "pe", ぽ: "po",
  ま: "ma", み: "mi", む: "mu", め: "me", も: "mo",
  や: "ya", ゆ: "yu", よ: "yo",
  ら: "ra", り: "ri", る: "ru", れ: "re", ろ: "ro",
  わ: "wa", ゐ: "wi", ゑ: "we", を: "o", ん: "n",
  ぁ: "a", ぃ: "i", ぅ: "u", ぇ: "e", ぉ: "o",
  ゃ: "ya", ゅ: "yu", ょ: "yo", ゔ: "vu",
  "ー": "-",
};

function katakanaToHiraganaChar(ch: string): string {
  const code = ch.charCodeAt(0);
  if (code >= 0x30a1 && code <= 0x30f6) {
    return String.fromCharCode(code - 0x60);
  }
  return ch;
}

export function kanaToRomajiClient(input: string): string {
  const normalized = Array.from(input || "")
    .map((ch) => {
      if (ch === "。") return ". ";
      if (ch === "、") return ", ";
      if (ch === "？") return "?";
      if (ch === "！") return "!";
      if (ch === "・" || ch === "　") return " ";
      if (ch === "「" || ch === "」" || ch === "『" || ch === "』") return "";
      return katakanaToHiraganaChar(ch);
    })
    .join("");

  let out = "";
  const chars = Array.from(normalized);
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === "っ") {
      const pair = i + 2 < chars.length ? chars[i + 1] + chars[i + 2] : "";
      const nextRom = HIRAGANA_DIGRAPHS[pair] || HIRAGANA_SINGLE[chars[i + 1] || ""] || "";
      if (nextRom && /^[a-z]/.test(nextRom)) {
        out += nextRom.startsWith("ch") ? "t" : nextRom[0];
      }
      continue;
    }
    if (ch === "ー") {
      const lastVowel = out.match(/[aeiou]$/);
      if (lastVowel) {
        out += lastVowel[0] === "o" ? "u" : lastVowel[0];
      }
      continue;
    }
    const pair = i + 1 < chars.length ? ch + chars[i + 1] : "";
    if (pair && HIRAGANA_DIGRAPHS[pair]) {
      out += HIRAGANA_DIGRAPHS[pair];
      i++;
      continue;
    }
    if (HIRAGANA_SINGLE[ch]) {
      if (ch === "ん") {
        const nextPair = i + 2 < chars.length ? chars[i + 1] + chars[i + 2] : "";
        const nextRom = HIRAGANA_DIGRAPHS[nextPair] || HIRAGANA_SINGLE[chars[i + 1] || ""] || "";
        out += /^[aeiouy]/.test(nextRom) ? "n'" : "n";
      } else {
        out += HIRAGANA_SINGLE[ch];
      }
      continue;
    }
    out += ch;
  }

  return out
    .replace(/\s+([,.?!])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

const CJK_OR_NON_LATIN_SCRIPT_RE =
  /[\u3040-\u30ff\u4e00-\u9fff\u3400-\u4dbf\uac00-\ud7af\u0400-\u04ff\u0600-\u06ff\u0e00-\u0e7f\u0900-\u097f]/;

export function localizeClientPhonetic(
  rawPhonetic: string,
  targetText: string,
  lang: string,
  opts?: {
    uiLang?: string;
    zhPinyin?: (text: string) => string;
    jaRomaji?: (text: string) => string;
  },
): string {
  const cleanRaw = (rawPhonetic || "").trim();
  const uiBase = (opts?.uiLang || resolveDefaultClientUiLang()).split("-")[0] || "ar";
  const arabicUi = ARABIC_UI_BASES.has(uiBase);
  const alwaysLatin = isLatinPhoneticLang(lang); // zh, yue, ja, ko only

  const lNorm = normalizeLatinPhoneticLangCode(lang);
  const lBase = lNorm.split("-")[0] || "en";

  const cleanTarget = (targetText || "")
    .replace(/\([^)]*[\u0600-\u06FF][^)]*\)/g, " ")
    .replace(/[\u0600-\u06FF]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Arabic UI & non-CJK language: prefer/produce Arabic script phonetics
  if (arabicUi && !alwaysLatin) {
    if (cleanRaw && ARABIC_CHAR_RE.test(cleanRaw)) {
      return stripArabicParentheticalLatin(cleanRaw);
    }
    if (cleanTarget && (lNorm === "en" || lNorm === "en-gb")) {
      const enLat = englishToReadableLatinClient(cleanTarget);
      if (enLat) {
        const arFallback = enLat
          .split(/\s+/)
          .map((tok) => {
            const m = /^([^A-Za-z']*)([A-Za-z'-]+)([^A-Za-z']*)$/.exec(tok);
            if (!m) return tok;
            return `${m[1]}${readableLatinTokenToArabic(m[2].replace(/-/g, ""))}${m[3]}`;
          })
          .join(" ")
          .trim();
        if (arFallback && ARABIC_CHAR_RE.test(arFallback)) return arFallback;
      }
    }
    if (cleanTarget && lNorm !== "en" && lNorm !== "en-gb") {
      const arEuro = europeanTargetToArabicPhonetic(lBase, cleanTarget);
      if (arEuro && ARABIC_CHAR_RE.test(arEuro)) return arEuro;
    }
    return cleanRaw;
  }

  // Non-Arabic UI OR CJK (zh, yue, ja, ko): compute phonetic spelling then adapt to UI script
  const applyUiScript = (lat: string) => {
    if (!lat) return "";
    if (arabicUi || alwaysLatin) {
      // Keep Pinyin/Romaji/Jyutping intact for Latin/CJK UIs, only transliterate to Cyrillic if Cyrillic UI
      if (!arabicUi && CYRILLIC_UI_BASES.has(uiBase)) {
        return adaptNeutralLatinToUiClient(lat, uiBase);
      }
      return lat;
    }
    return adaptNeutralLatinToUiClient(lat, uiBase);
  };

  if (
    alwaysLatin &&
    cleanRaw &&
    !ARABIC_CHAR_RE.test(cleanRaw) &&
    !CJK_OR_NON_LATIN_SCRIPT_RE.test(cleanRaw) &&
    /[A-Za-z]/.test(cleanRaw)
  ) {
    return applyUiScript(cleanRaw);
  }

  if ((lBase === "zh" || lBase === "yue") && cleanTarget) {
    if (opts?.zhPinyin && /[\u4e00-\u9fff]/.test(cleanTarget)) {
      const py = opts.zhPinyin(cleanTarget).replace(/\s+/g, " ").trim();
      if (py && !ARABIC_CHAR_RE.test(py) && !/[\u4e00-\u9fff]/.test(py)) {
        return applyUiScript(py);
      }
    }
  }
  if (lBase === "ja" && cleanTarget) {
    if (opts?.jaRomaji) {
      const rm = opts.jaRomaji(cleanTarget).replace(/\s+/g, " ").trim();
      if (rm && !ARABIC_CHAR_RE.test(rm) && !/[\u3040-\u30ff\u4e00-\u9fff]/.test(rm)) {
        return applyUiScript(rm);
      }
    }
    if (!/[\u4e00-\u9fff\u3400-\u4dbf]/.test(cleanTarget)) {
      const kanaRm = kanaToRomajiClient(cleanTarget);
      if (kanaRm && /[A-Za-z]/.test(kanaRm) && !CJK_OR_NON_LATIN_SCRIPT_RE.test(kanaRm)) {
        return applyUiScript(kanaRm);
      }
    }
  }
  if (lBase === "ko" && cleanTarget) {
    if (uiBase === "ko") return cleanTarget;
    const rm = hangulToRomajiClient(cleanTarget);
    if (rm && !ARABIC_CHAR_RE.test(rm) && !/[\uac00-\ud7af]/.test(rm)) return applyUiScript(rm);
  }

  const tail = extractPureLatinTail(cleanRaw);
  if (tail && !ARABIC_CHAR_RE.test(tail) && !CJK_OR_NON_LATIN_SCRIPT_RE.test(tail)) {
    return applyUiScript(tail);
  }

  if (cleanRaw && !ARABIC_CHAR_RE.test(cleanRaw) && !CJK_OR_NON_LATIN_SCRIPT_RE.test(cleanRaw)) {
    return applyUiScript(cleanRaw);
  }

  if (lNorm === "en" || lNorm === "en-gb") {
    const enPhon = englishToReadableLatinClient(cleanTarget);
    if (enPhon) return applyUiScript(enPhon);
  }
  if (cleanTarget && !CJK_OR_NON_LATIN_SCRIPT_RE.test(cleanTarget)) {
    const eu = europeanTargetToLatinPhonetic(lBase, cleanTarget);
    if (eu && !ARABIC_CHAR_RE.test(eu)) return applyUiScript(eu);
  }

  const stripped = stripArabicCharsClean(cleanRaw);
  if (
    stripped &&
    !ARABIC_CHAR_RE.test(stripped) &&
    !CJK_OR_NON_LATIN_SCRIPT_RE.test(stripped)
  ) {
    return applyUiScript(stripped);
  }
  if (alwaysLatin) return "";
  return cleanTarget &&
    !ARABIC_CHAR_RE.test(cleanTarget) &&
    !CJK_OR_NON_LATIN_SCRIPT_RE.test(cleanTarget)
    ? cleanTarget
    : "";
}


