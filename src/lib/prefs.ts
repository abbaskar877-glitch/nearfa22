import { useEffect, useState } from "react";
import { isRtlUiLang, normalizeUiLangCode } from "./uiLanguages";

export interface LanguageItem {
  code: string;
  name: string;
  native: string;
  flag: string;
  speakers: string;
  words: [string, string][];
}

const makeWords = (...pairs: [string, string][]): [string, string][] => pairs;

export const LANGUAGES: LanguageItem[] = [
  { code: "en", name: "الإنجليزية (الأمريكية)", native: "English", flag: "🇺🇸", speakers: "1.5B", words: makeWords(["Hello", "مرحباً"], ["Thank you", "شكراً"], ["Goodbye", "مع السلامة"], ["Yes", "نعم"], ["No", "لا"]) },
  { code: "en-gb", name: "اللهجة البريطانية", native: "British English", flag: "🇬🇧", speakers: "400M+", words: makeWords(["Cheers", "شكراً"], ["Colour / Flat", "لون / شقة"], ["Brilliant", "رائع"], ["Queue", "طابور"], ["Cheerio", "مع السلامة"]) },
  { code: "zh", name: "الصينية", native: "中文", flag: "🇨🇳", speakers: "1.1B", words: makeWords(["你好", "مرحباً"], ["谢谢", "شكراً"], ["再见", "مع السلامة"], ["是", "نعم"], ["不是", "لا"]) },
  { code: "hi", name: "الهندية", native: "हिन्दी", flag: "🇮🇳", speakers: "609M", words: makeWords(["नमस्ते", "مرحباً"], ["धन्यवाद", "شكراً"], ["अलविदा", "مع السلامة"], ["हाँ", "نعم"], ["नहीं", "لا"]) },
  { code: "es", name: "الإسبانية", native: "Español", flag: "🇪🇸", speakers: "559M", words: makeWords(["Hola", "مرحباً"], ["Gracias", "شكراً"], ["Adiós", "مع السلامة"], ["Sí", "نعم"], ["No", "لا"]) },
  { code: "fr", name: "الفرنسية", native: "Français", flag: "🇫🇷", speakers: "312M", words: makeWords(["Bonjour", "مرحباً"], ["Merci", "شكراً"], ["Au revoir", "مع السلامة"], ["Oui", "نعم"], ["Non", "لا"]) },
  { code: "ar", name: "العربية", native: "العربية", flag: "🇸🇦", speakers: "335M", words: makeWords(["مرحباً", "Hello"], ["شكراً", "Thank you"], ["مع السلامة", "Goodbye"], ["نعم", "Yes"], ["لا", "No"]) },
  { code: "bn", name: "البنغالية", native: "বাংলা", flag: "🇧🇩", speakers: "278M", words: makeWords(["নমস্কার", "مرحباً"], ["ধন্যবাদ", "شكراً"], ["বিদায়", "مع السلامة"], ["হ্যাঁ", "نعم"], ["না", "لا"]) },
  { code: "pt", name: "البرتغالية", native: "Português", flag: "🇧🇷", speakers: "264M", words: makeWords(["Olá", "مرحباً"], ["Obrigado", "شكراً"], ["Tchau", "مع السلامة"], ["Sim", "نعم"], ["Não", "لا"]) },
  { code: "ru", name: "الروسية", native: "Русский", flag: "🇷🇺", speakers: "255M", words: makeWords(["Привет", "مرحباً"], ["Спасибо", "شكراً"], ["Пока", "مع السلامة"], ["Да", "نعم"], ["Нет", "لا"]) },
  { code: "ur", name: "الأردية", native: "اردو", flag: "🇵🇰", speakers: "238M", words: makeWords(["سلام", "مرحباً"], ["شکریہ", "شكراً"], ["خدا حافظ", "مع السلامة"], ["جی ہاں", "نعم"], ["نہیں", "لا"]) },
  { code: "id", name: "الإندونيسية", native: "Bahasa Indonesia", flag: "🇮🇩", speakers: "199M", words: makeWords(["Halo", "مرحباً"], ["Terima kasih", "شكراً"], ["Selamat tinggal", "مع السلامة"], ["Ya", "نعم"], ["Tidak", "لا"]) },
  { code: "de", name: "الألمانية", native: "Deutsch", flag: "🇩🇪", speakers: "134M", words: makeWords(["Hallo", "مرحباً"], ["Danke", "شكراً"], ["Tschüss", "مع السلامة"], ["Ja", "نعم"], ["Nein", "لا"]) },
  { code: "ja", name: "اليابانية", native: "日本語", flag: "🇯🇵", speakers: "123M", words: makeWords(["こんにちは", "مرحباً"], ["ありがとう", "شكراً"], ["さようなら", "مع السلامة"], ["はい", "نعم"], ["いいえ", "لا"]) },
  { code: "pcm", name: "البيدجن النيجيرية", native: "Naijá", flag: "🇳🇬", speakers: "121M", words: makeWords(["How far", "مرحباً"], ["Tank you", "شكراً"], ["Waka well", "مع السلامة"], ["Yes", "نعم"], ["No", "لا"]) },
  { code: "mr", name: "الماراثية", native: "मराठी", flag: "🇮🇳", speakers: "99M", words: makeWords(["नमस्कार", "مرحباً"], ["धन्यवाद", "شكراً"], ["निरोप", "مع السلامة"], ["हो", "نعم"], ["नाही", "لا"]) },
  { code: "te", name: "التيلوغوية", native: "తెలుగు", flag: "🇮🇳", speakers: "96M", words: makeWords(["నమస్కారం", "مرحباً"], ["ధన్యవాదాలు", "شكراً"], ["వీడ్కోలు", "مع السلامة"], ["అవును", "نعم"], ["కాదు", "لا"]) },
  { code: "tr", name: "التركية", native: "Türkçe", flag: "🇹🇷", speakers: "90M", words: makeWords(["Merhaba", "مرحباً"], ["Teşekkürler", "شكراً"], ["Hoşça kal", "مع السلامة"], ["Evet", "نعم"], ["Hayır", "لا"]) },
  { code: "ta", name: "التاميلية", native: "தமிழ்", flag: "🇮🇳", speakers: "86M", words: makeWords(["வணக்கம்", "مرحباً"], ["நன்றி", "شكراً"], ["போய் வருகிறேன்", "مع السلامة"], ["ஆம்", "نعم"], ["இல்லை", "لا"]) },
  { code: "yue", name: "الكانتونية", native: "粵語", flag: "🇭🇰", speakers: "85M", words: makeWords(["你好", "مرحباً"], ["多謝", "شكراً"], ["拜拜", "مع السلامة"], ["係", "نعم"], ["唔係", "لا"]) },
  { code: "vi", name: "الفيتنامية", native: "Tiếng Việt", flag: "🇻🇳", speakers: "85M", words: makeWords(["Xin chào", "مرحباً"], ["Cảm ơn", "شكراً"], ["Tạm biệt", "مع السلامة"], ["Vâng", "نعم"], ["Không", "لا"]) },
  { code: "sw", name: "السواحيلية", native: "Kiswahili", flag: "🇰🇪", speakers: "83M", words: makeWords(["Habari", "مرحباً"], ["Asante", "شكراً"], ["Kwaheri", "مع السلامة"], ["Ndiyo", "نعم"], ["Hapana", "لا"]) },
  { code: "tl", name: "التاغالوغية", native: "Tagalog", flag: "🇵🇭", speakers: "83M", words: makeWords(["Kumusta", "مرحباً"], ["Salamat", "شكراً"], ["Paalam", "مع السلامة"], ["Oo", "نعم"], ["Hindi", "لا"]) },
  { code: "ko", name: "الكورية", native: "한국어", flag: "🇰🇷", speakers: "82M", words: makeWords(["안녕하세요", "مرحباً"], ["감사합니다", "شكراً"], ["안녕히 가세요", "مع السلامة"], ["네", "نعم"], ["아니요", "لا"]) },
  { code: "fa", name: "الفارسية", native: "فارسی", flag: "🇮🇷", speakers: "79M", words: makeWords(["سلام", "مرحباً"], ["ممنون", "شكراً"], ["خداحافظ", "مع السلامة"], ["بله", "نعم"], ["نه", "لا"]) },
  { code: "it", name: "الإيطالية", native: "Italiano", flag: "🇮🇹", speakers: "68M", words: makeWords(["Ciao", "مرحباً"], ["Grazie", "شكراً"], ["Arrivederci", "مع السلامة"], ["Sì", "نعم"], ["No", "لا"]) },
  { code: "th", name: "التايلاندية", native: "ไทย", flag: "🇹🇭", speakers: "61M", words: makeWords(["สวัสดี", "مرحباً"], ["ขอบคุณ", "شكراً"], ["ลาก่อน", "مع السلامة"], ["ใช่", "نعم"], ["ไม่", "لا"]) },
  { code: "pl", name: "البولندية", native: "Polski", flag: "🇵🇱", speakers: "45M", words: makeWords(["Cześć", "مرحباً"], ["Dziękuję", "شكراً"], ["Do widzenia", "مع السلامة"], ["Tak", "نعم"], ["Nie", "لا"]) },
  { code: "uk", name: "الأوكرانية", native: "Українська", flag: "🇺🇦", speakers: "41M", words: makeWords(["Привіт", "مرحباً"], ["Дякую", "شكراً"], ["До побачення", "مع السلامة"], ["Так", "نعم"], ["Ні", "لا"]) },
  { code: "ro", name: "الرومانية", native: "Română", flag: "🇷🇴", speakers: "26M", words: makeWords(["Salut", "مرحباً"], ["Mulțumesc", "شكراً"], ["La revedere", "مع السلامة"], ["Da", "نعم"], ["Nu", "لا"]) },
  { code: "nl", name: "الهولندية", native: "Nederlands", flag: "🇳🇱", speakers: "25M", words: makeWords(["Hallo", "مرحباً"], ["Dank je", "شكراً"], ["Tot ziens", "مع السلامة"], ["Ja", "نعم"], ["Nee", "لا"]) },
  { code: "sv", name: "السويدية", native: "Svenska", flag: "🇸🇪", speakers: "13M", words: makeWords(["Hej", "مرحباً"], ["Tack", "شكراً"], ["Hej då", "مع السلامة"], ["Ja", "نعم"], ["Nej", "لا"]) },
  { code: "el", name: "اليونانية", native: "Ελληνικά", flag: "🇬🇷", speakers: "13M", words: makeWords(["Γεια σας", "مرحباً"], ["Ευχαριστώ", "شكراً"], ["Αντίο", "مع السلامة"], ["Ναι", "نعم"], ["Όχι", "لا"]) },
  { code: "ms", name: "الملايوية", native: "Bahasa Melayu", flag: "🇲🇾", speakers: "290M", words: makeWords(["Hai", "مرحباً"], ["Terima kasih", "شكراً"], ["Selamat tinggal", "مع السلامة"], ["Ya", "نعم"], ["Tidak", "لا"]) },
  { code: "ps", name: "البشتوية", native: "پښتو", flag: "🇦🇫", speakers: "60M", words: makeWords(["سلام", "مرحباً"], ["مننه", "شكراً"], ["په مخه دې ښه", "مع السلامة"], ["هو", "نعم"], ["نه", "لا"]) },
  { code: "am", name: "الأمهرية", native: "አማርኛ", flag: "🇪🇹", speakers: "57M", words: makeWords(["ሰላም", "مرحباً"], ["አመሰግናለሁ", "شكراً"], ["ደህና ሁን", "مع السلامة"], ["አዎ", "نعم"], ["አይ", "لا"]) },
  { code: "uz", name: "الأوزبكية", native: "Oʻzbekcha", flag: "🇺🇿", speakers: "35M", words: makeWords(["Salom", "مرحباً"], ["Rahmat", "شكراً"], ["Xayr", "مع السلامة"], ["Ha", "نعم"], ["Yoʻq", "لا"]) },
  { code: "az", name: "الأذربيجانية", native: "Azərbaycan dili", flag: "🇦🇿", speakers: "24M", words: makeWords(["Salam", "مرحباً"], ["Sağ olun", "شكراً"], ["Xudahafiz", "مع السلامة"], ["Bəli", "نعم"], ["Xeyr", "لا"]) },
  { code: "kk", name: "الكازاخية", native: "Қазақша", flag: "🇰🇿", speakers: "16M", words: makeWords(["Сәлем", "مرحباً"], ["Рақмет", "شكراً"], ["Сау болыңыз", "مع السلامة"], ["Иә", "نعم"], ["Жоқ", "لا"]) },
  { code: "hu", name: "المجرية", native: "Magyar", flag: "🇭🇺", speakers: "13M", words: makeWords(["Szia", "مرحباً"], ["Köszönöm", "شكراً"], ["Viszlát", "مع السلامة"], ["Igen", "نعم"], ["Nem", "لا"]) },
  { code: "cs", name: "التشيكية", native: "Čeština", flag: "🇨🇿", speakers: "11M", words: makeWords(["Ahoj", "مرحباً"], ["Děkuji", "شكراً"], ["Na shledanou", "مع السلامة"], ["Ano", "نعم"], ["Ne", "لا"]) },
  { code: "da", name: "الدنماركية", native: "Dansk", flag: "🇩🇰", speakers: "6M", words: makeWords(["Hej", "مرحباً"], ["Tak", "شكراً"], ["Farvel", "مع السلامة"], ["Ja", "نعم"], ["Nej", "لا"]) },
  { code: "no", name: "النرويجية", native: "Norsk", flag: "🇳🇴", speakers: "5.5M", words: makeWords(["Hei", "مرحباً"], ["Takk", "شكراً"], ["Ha det", "مع السلامة"], ["Ja", "نعم"], ["Nei", "لا"]) },
  { code: "fi", name: "الفنلندية", native: "Suomi", flag: "🇫🇮", speakers: "5.5M", words: makeWords(["Hei", "مرحباً"], ["Kiitos", "شكراً"], ["Näkemiin", "مع السلامة"], ["Kyllä", "نعم"], ["Ei", "لا"]) },
  { code: "ne", name: "النيبالية", native: "नेपाली", flag: "🇳🇵", speakers: "32M", words: makeWords(["नमस्ते", "مرحباً"], ["धन्यवाद", "شكراً"], ["फेरि भेटौंला", "مع السلامة"], ["हो", "نعم"], ["होइन", "لا"]) },
  { code: "zu", name: "الزولو", native: "isiZulu", flag: "🇿🇦", speakers: "27M", words: makeWords(["Sawubona", "مرحباً"], ["Ngiyabonga", "شكراً"], ["Hamba kahle", "مع السلامة"], ["Yebo", "نعم"], ["Cha", "لا"]) },
  { code: "so", name: "الصومالية", native: "Soomaali", flag: "🇸🇴", speakers: "24M", words: makeWords(["Salaan", "مرحباً"], ["Mahadsanid", "شكراً"], ["Nabadgelyo", "مع السلامة"], ["Haa", "نعم"], ["Maya", "لا"]) },
  { code: "af", name: "الأفريكانية", native: "Afrikaans", flag: "🇿🇦", speakers: "18M", words: makeWords(["Hallo", "مرحباً"], ["Dankie", "شكراً"], ["Totsiens", "مع السلامة"], ["Ja", "نعم"], ["Nee", "لا"]) },
  { code: "sr", name: "الصربية", native: "Српски", flag: "🇷🇸", speakers: "12M", words: makeWords(["Здраво", "مرحباً"], ["Хвала", "شكراً"], ["Довиђења", "مع السلامة"], ["Да", "نعم"], ["Не", "لا"]) },
  { code: "bg", name: "البلغارية", native: "Български", flag: "🇧🇬", speakers: "8M", words: makeWords(["Здравей", "مرحباً"], ["Благодаря", "شكراً"], ["Довиждане", "مع السلامة"], ["Да", "نعم"], ["Не", "لا"]) },
  { code: "sq", name: "الألبانية", native: "Shqip", flag: "🇦🇱", speakers: "7.5M", words: makeWords(["Përshëndetje", "مرحباً"], ["Faleminderit", "شكراً"], ["Mirupafshim", "مع السلامة"], ["Po", "نعم"], ["Jo", "لا"]) },
  { code: "sk", name: "السلوفاكية", native: "Slovenčina", flag: "🇸🇰", speakers: "5.4M", words: makeWords(["Ahoj", "مرحباً"], ["Ďakujem", "شكراً"], ["Dovidenia", "مع السلامة"], ["Áno", "نعم"], ["Nie", "لا"]) },
  { code: "ka", name: "الجورجية", native: "ქართული", flag: "🇬🇪", speakers: "4M", words: makeWords(["გამარჯობა", "مرحباً"], ["მადლობა", "شكراً"], ["ნახვამდის", "مع السلامة"], ["კი", "نعم"], ["არა", "لا"]) },
  { code: "gu", name: "الغوجاراتية", native: "ગુજરાતી", flag: "🇮🇳", speakers: "62M", words: makeWords(["નમસ્તે", "مرحباً"], ["આભાર", "شكراً"], ["આવજો", "مع السلامة"], ["હા", "نعم"], ["ના", "لا"]) },
  { code: "kn", name: "الكنادية", native: "ಕನ್ನಡ", flag: "🇮🇳", speakers: "59M", words: makeWords(["ನಮಸ್ಕಾರ", "مرحباً"], ["ಧನ್ಯವಾದಗಳು", "شكراً"], ["ಹೋಗಿ ಬರುತ್ತೇನೆ", "مع السلامة"], ["ಹೌದು", "نعم"], ["ಇಲ್ಲ", "لا"]) },
  { code: "my", name: "البورمية", native: "မြန်မာစာ", flag: "🇲🇲", speakers: "43M", words: makeWords(["မင်္ဂလာပါ", "مرحباً"], ["ကျေးဇူးတင်ပါတယ်", "شكراً"], ["သွားတော့မယ်", "مع السلامة"], ["ဟုတ်ကဲ့", "نعم"], ["မဟုတ်ဘူး", "لا"]) },
  { code: "ml", name: "الماليالامية", native: "മലയാളം", flag: "🇮🇳", speakers: "38M", words: makeWords(["നമസ്കാരം", "مرحباً"], ["നന്ദി", "شكراً"], ["വിട", "مع السلامة"], ["അതെ", "نعم"], ["അല്ല", "لا"]) },
  { code: "km", name: "الخميرية", native: "ភាសាខ្មែរ", flag: "🇰🇭", speakers: "18M", words: makeWords(["សួស្តី", "مرحباً"], ["អរគុណ", "شكراً"], ["លាហើយ", "مع السلامة"], ["បាទ", "نعم"], ["ទេ", "لا"]) },
  { code: "si", name: "السنهالية", native: "සිංහල", flag: "🇱🇰", speakers: "17M", words: makeWords(["ආයුබෝවන්", "مرحباً"], ["ස්තූතියි", "شكراً"], ["ගිහින් එන්නම්", "مع السلامة"], ["ඔව්", "نعم"], ["නැහැ", "لا"]) },
  { code: "hr", name: "الكرواتية", native: "Hrvatski", flag: "🇭🇷", speakers: "5.5M", words: makeWords(["Bok", "مرحباً"], ["Hvala", "شكراً"], ["Doviđenja", "مع السلامة"], ["Da", "نعم"], ["Ne", "لا"]) },
];

export const AVAILABLE_LANGS = [
  "en",
  "en-gb",
  "fa",
  "ja",
  "zh",
  "ko",
  "fr",
  "es",
  "ru",
  "de",
  "tr",
  "it",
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
];
export const isLangAvailable = (code: string) => AVAILABLE_LANGS.includes(code);
export const getLangInfo = (code: string): LanguageItem =>
  LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];

const RTL_TARGET_BASES = new Set(["ar", "fa", "ur", "ps"]);

export function getTargetTextDir(lang: string): "rtl" | "ltr" {
  const base = lang.trim().toLowerCase().split("-")[0] || "en";
  return RTL_TARGET_BASES.has(base) ? "rtl" : "ltr";
}

const displayNamesCache = new Map<string, Intl.DisplayNames | null>();
function getIntlLangDisplayNames(uiLang: string): Intl.DisplayNames | null {
  if (displayNamesCache.has(uiLang)) return displayNamesCache.get(uiLang) ?? null;
  try {
    const dn = new Intl.DisplayNames([uiLang, "en"], { type: "language" });
    displayNamesCache.set(uiLang, dn);
    return dn;
  } catch {
    displayNamesCache.set(uiLang, null);
    return null;
  }
}

export function getLocalizedLangName(code: string, uiLang = "ar"): string {
  const cleanUi = normalizeUiLangCode(uiLang || "ar");
  const info = getLangInfo(code);
  if (cleanUi === "ar") return info.name;

  if (cleanUi === "en" || cleanUi.startsWith("en-")) {
    const enMap: Record<string, string> = {
      en: "English (US)",
      "en-gb": "British English",
      zh: "Chinese",
      hi: "Hindi",
      es: "Spanish",
      fr: "French",
      ar: "Arabic",
      bn: "Bengali",
      pt: "Portuguese",
      ru: "Russian",
      ur: "Urdu",
      id: "Indonesian",
      de: "German",
      ja: "Japanese",
      pcm: "Nigerian Pidgin",
      mr: "Marathi",
      te: "Telugu",
      tr: "Turkish",
      ta: "Tamil",
      yue: "Cantonese",
      vi: "Vietnamese",
      sw: "Swahili",
      tl: "Tagalog",
      ko: "Korean",
      fa: "Persian",
      it: "Italian",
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
      ne: "Nepali",
      zu: "Zulu",
      so: "Somali",
      af: "Afrikaans",
      sr: "Serbian",
      bg: "Bulgarian",
      sq: "Albanian",
      sk: "Slovak",
      ka: "Georgian",
      gu: "Gujarati",
      kn: "Kannada",
      my: "Burmese",
      ml: "Malayalam",
      km: "Khmer",
      si: "Sinhala",
      hr: "Croatian",
    };
    return enMap[code] ?? info.native;
  }

  const dn = getIntlLangDisplayNames(cleanUi);
  if (dn) {
    try {
      const lookupCode = code === "en-gb" ? "en-GB" : code === "pcm" ? "pcm" : code;
      const localized = dn.of(lookupCode);
      if (localized && localized.toLowerCase() !== lookupCode.toLowerCase()) {
        return localized;
      }
    } catch {
      // ignore
    }
  }
  return info.native;
}

export function scopedStorageKey(baseKey: string, lang = "en"): string {
  const clean = (lang || "en").trim();
  return clean === "en" ? baseKey : `${baseKey}::${clean}`;
}

export function normalizeSpeechLangKey(lang?: string): string {
  const norm = (lang || "en").trim().toLowerCase().replace(/_/g, "-");
  if (norm === "en-gb" || norm === "en-uk") return "en-gb";
  return norm.split("-")[0] || "en";
}

export const SPEECH_LOCALE: Record<string, string> = {
  en: "en-US", "en-gb": "en-GB", zh: "zh-CN", hi: "hi-IN", es: "es-ES", fr: "fr-FR",
  ar: "ar-SA", bn: "bn-BD", pt: "pt-BR", ru: "ru-RU", ur: "ur-PK",
  id: "id-ID", de: "de-DE", ja: "ja-JP", pcm: "en-NG", mr: "mr-IN",
  te: "te-IN", tr: "tr-TR", ta: "ta-IN", yue: "zh-HK", vi: "vi-VN",
  sw: "sw-KE", tl: "fil-PH", ko: "ko-KR", fa: "fa-IR", it: "it-IT",
  nl: "nl-NL", sv: "sv-SE", pl: "pl-PL", el: "el-GR", uk: "uk-UA",
  ro: "ro-RO", th: "th-TH", ms: "ms-MY", no: "nb-NO", da: "da-DK",
  fi: "fi-FI", cs: "cs-CZ", hu: "hu-HU", az: "az-AZ", uz: "uz-UZ",
  kk: "kk-KZ", ps: "ps-AF", am: "am-ET", ne: "ne-NP", zu: "zu-ZA",
  so: "so-SO", af: "af-ZA", sr: "sr-RS", bg: "bg-BG", sq: "sq-AL",
  sk: "sk-SK", ka: "ka-GE", gu: "gu-IN", kn: "kn-IN", my: "my-MM",
  ml: "ml-IN", km: "km-KH", si: "si-LK", hr: "hr-HR",
};

export type TtsVoiceId = "m1" | "m2" | "m3" | "f1" | "f2" | "f3";

export interface AiVoiceProfile {
  id: TtsVoiceId;
  name: string;
  gender: "male" | "female";
  genderLabel: "ولد" | "بنت";
  tag: string;
}

export const AI_VOICES: AiVoiceProfile[] = [
  { id: "m1", name: "آدم", gender: "male", genderLabel: "ولد", tag: "قوي وواضح" },
  { id: "m2", name: "كريم", gender: "male", genderLabel: "ولد", tag: "دافئ وعميق" },
  { id: "m3", name: "طارق", gender: "male", genderLabel: "ولد", tag: "حيوي ونقي" },
  { id: "f1", name: "سارة", gender: "female", genderLabel: "بنت", tag: "نبرة واضحة" },
  { id: "f2", name: "نور", gender: "female", genderLabel: "بنت", tag: "هادئة وسلسة" },
  { id: "f3", name: "لينا", gender: "female", genderLabel: "بنت", tag: "مشرقة وواضحة" },
];

export function isValidTtsVoiceId(raw: unknown): raw is TtsVoiceId {
  return typeof raw === "string" && AI_VOICES.some((v) => v.id === raw);
}

export function getAiVoiceInfo(id?: string): AiVoiceProfile {
  return AI_VOICES.find((v) => v.id === id) ?? AI_VOICES[0];
}

const AI_VOICES_I18N: Record<
  TtsVoiceId,
  Record<string, { name: string; genderLabel: string; tag: string }>
> = {
  m1: {
    en: { name: "Adam", genderLabel: "Male", tag: "Strong & clear" },
    de: { name: "Adam", genderLabel: "Mann", tag: "Klar & ausgewogen" },
    ja: { name: "アダム", genderLabel: "男性", tag: "明瞭で落ち着いた声" },
    ko: { name: "아담", genderLabel: "남성", tag: "또렷하고 균형 잡힘" },
    fr: { name: "Adam", genderLabel: "Homme", tag: "Clair et équilibré" },
    es: { name: "Adam", genderLabel: "Hombre", tag: "Claro y equilibrado" },
    zh: { name: "亚当", genderLabel: "男声", tag: "清晰稳重" },
    tr: { name: "Adam", genderLabel: "Erkek", tag: "Net ve dengeli" },
    ru: { name: "Адам", genderLabel: "Мужской", tag: "Четкий и ровный" },
  },
  m2: {
    en: { name: "Karim", genderLabel: "Male", tag: "Warm & deep" },
    de: { name: "Karim", genderLabel: "Mann", tag: "Warm & tief" },
    ja: { name: "カリム", genderLabel: "男性", tag: "温かく深みのある声" },
    ko: { name: "카림", genderLabel: "남성", tag: "따뜻하고 깊은 톤" },
    fr: { name: "Karim", genderLabel: "Homme", tag: "Chaleureux et grave" },
    es: { name: "Karim", genderLabel: "Hombre", tag: "Cálido y profundo" },
    zh: { name: "卡里姆", genderLabel: "男声", tag: "温暖浑厚" },
    tr: { name: "Kerim", genderLabel: "Erkek", tag: "Sıcak ve derin" },
    ru: { name: "Карим", genderLabel: "Мужской", tag: "Тёплый и глубокий" },
  },
  m3: {
    en: { name: "Tariq", genderLabel: "Male", tag: "Lively & crisp" },
    de: { name: "Tariq", genderLabel: "Mann", tag: "Lebhaft & klar" },
    ja: { name: "タリク", genderLabel: "男性", tag: "活気があり澄んだ声" },
    ko: { name: "타리크", genderLabel: "남성", tag: "생기 있고 맑은 톤" },
    fr: { name: "Tariq", genderLabel: "Homme", tag: "Vif et net" },
    es: { name: "Tariq", genderLabel: "Hombre", tag: "Vivo y nítido" },
    zh: { name: "塔里克", genderLabel: "男声", tag: "明快纯净" },
    tr: { name: "Tarık", genderLabel: "Erkek", tag: "Canlı ve berrak" },
    ru: { name: "Тарик", genderLabel: "Мужской", tag: "Бодрый и чистый" },
  },
  f1: {
    en: { name: "Sarah", genderLabel: "Female", tag: "Crisp articulation" },
    de: { name: "Sarah", genderLabel: "Frau", tag: "Klare Aussprache" },
    ja: { name: "サラ", genderLabel: "女性", tag: "はっきりした発音" },
    ko: { name: "사라", genderLabel: "여성", tag: "선명한 발음" },
    fr: { name: "Sarah", genderLabel: "Femme", tag: "Voix claire" },
    es: { name: "Sarah", genderLabel: "Mujer", tag: "Tono claro" },
    zh: { name: "莎拉", genderLabel: "女声", tag: "发音清晰" },
    tr: { name: "Sara", genderLabel: "Kadın", tag: "Net telaffuz" },
    ru: { name: "Сара", genderLabel: "Женский", tag: "Чёткая дикция" },
  },
  f2: {
    en: { name: "Noor", genderLabel: "Female", tag: "Calm & smooth" },
    de: { name: "Noor", genderLabel: "Frau", tag: "Ruhig & fließend" },
    ja: { name: "ヌール", genderLabel: "女性", tag: "穏やかで滑らか" },
    ko: { name: "누르", genderLabel: "여성", tag: "차분하고 부드러움" },
    fr: { name: "Noor", genderLabel: "Femme", tag: "Calme et fluide" },
    es: { name: "Noor", genderLabel: "Mujer", tag: "Suave y tranquila" },
    zh: { name: "努尔", genderLabel: "女声", tag: "温柔流畅" },
    tr: { name: "Nur", genderLabel: "Kadın", tag: "Sakin ve akıcı" },
    ru: { name: "Нур", genderLabel: "Женский", tag: "Спокойный и мягкий" },
  },
  f3: {
    en: { name: "Lina", genderLabel: "Female", tag: "Bright & clear" },
    de: { name: "Lina", genderLabel: "Frau", tag: "Hell & verständlich" },
    ja: { name: "リナ", genderLabel: "女性", tag: "明るく聞きやすい" },
    ko: { name: "리나", genderLabel: "여성", tag: "밝고 또렷함" },
    fr: { name: "Lina", genderLabel: "Femme", tag: "Lumineuse et claire" },
    es: { name: "Lina", genderLabel: "Mujer", tag: "Alegre y clara" },
    zh: { name: "莉娜", genderLabel: "女声", tag: "明亮清晰" },
    tr: { name: "Lina", genderLabel: "Kadın", tag: "Parlak ve anlaşılır" },
    ru: { name: "Лина", genderLabel: "Женский", tag: "Яркий и ясный" },
  },
};

export function getLocalizedAiVoiceInfo(id?: string, uiLang = "ar"): AiVoiceProfile {
  const base = getAiVoiceInfo(id);
  const cleanUi = normalizeUiLangCode(uiLang || "ar");
  if (cleanUi === "ar") return base;
  const baseCode = cleanUi.split("-")[0];
  const tbl = AI_VOICES_I18N[base.id];
  const entry = tbl[cleanUi] ?? tbl[baseCode] ?? tbl.en;
  return {
    ...base,
    name: entry.name,
    genderLabel: entry.genderLabel as "ولد" | "بنت",
    tag: entry.tag,
  };
}

const STARTER_MEANINGS_I18N: Record<string, Record<string, string>> = {
  "مرحباً": { en: "Hello", de: "Hallo", ja: "こんにちは", ko: "안녕하세요", fr: "Bonjour", es: "Hola", zh: "你好", tr: "Merhaba", ru: "Привет", it: "Ciao", pt: "Olá", fa: "سلام", ur: "سلام", hi: "नमस्ते", id: "Halo" },
  "شكراً": { en: "Thank you", de: "Danke", ja: "ありがとう", ko: "감사합니다", fr: "Merci", es: "Gracias", zh: "谢谢", tr: "Teşekkürler", ru: "Спасибо", it: "Grazie", pt: "Obrigado", fa: "ممنون", ur: "شکریہ", hi: "धन्यवाद", id: "Terima kasih" },
  "مع السلامة": { en: "Goodbye", de: "Tschüss", ja: "さようなら", ko: "안녕히 가세요", fr: "Au revoir", es: "Adiós", zh: "再见", tr: "Hoşça kal", ru: "Пока", it: "Arrivederci", pt: "Tchau", fa: "خداحافظ", ur: "خدا حافظ", hi: "अलविदा", id: "Selamat tinggal" },
  "نعم": { en: "Yes", de: "Ja", ja: "はい", ko: "네", fr: "Oui", es: "Sí", zh: "是", tr: "Evet", ru: "Да", it: "Sì", pt: "Sim", fa: "بله", ur: "جی ہاں", hi: "हाँ", id: "Ya" },
  "لا": { en: "No", de: "Nein", ja: "いいえ", ko: "아니요", fr: "Non", es: "No", zh: "不是", tr: "Hayır", ru: "Нет", it: "No", pt: "Não", fa: "نه", ur: "نہیں", hi: "नहीं", id: "Tidak" },
  "لون / شقة": { en: "Colour / Flat", de: "Farbe / Wohnung", ja: "色 / アパート", ko: "색깔 / 아파트", fr: "Couleur / Appartement", es: "Color / Piso", zh: "颜色 / 公寓", tr: "Renk / Daire", ru: "Цвет / Квартира", it: "Colore / Appartamento", pt: "Cor / Apartamento" },
  "رائع": { en: "Brilliant", de: "Großartig", ja: "素晴らしい", ko: "훌륭한", fr: "Brillant", es: "Genial", zh: "太棒了", tr: "Harika", ru: "Блестяще", it: "Brillante", pt: "Brilhante" },
  "طابور": { en: "Queue", de: "Warteschlange", ja: "行列", ko: "대기열", fr: "File d'attente", es: "Cola / Fila", zh: "排队", tr: "Sıra", ru: "Очередь", it: "Coda", pt: "Fila" },
  Hello: { de: "Hallo", ja: "こんにちは", ko: "안녕하세요", fr: "Bonjour", es: "Hola", zh: "你好", tr: "Merhaba", ru: "Привет", it: "Ciao", pt: "Olá", fa: "سلام", ar: "مرحباً" },
  "Thank you": { de: "Danke", ja: "ありがとう", ko: "감사합니다", fr: "Merci", es: "Gracias", zh: "谢谢", tr: "Teşekkürler", ru: "Спасибо", it: "Grazie", pt: "Obrigado", fa: "ممنون", ar: "شكراً" },
  Goodbye: { de: "Auf Wiedersehen", ja: "さようなら", ko: "안녕히 가세요", fr: "Au revoir", es: "Adiós", zh: "再见", tr: "Hoşça kal", ru: "Пока", it: "Arrivederci", pt: "Tchau", fa: "خداحافظ", ar: "مع السلامة" },
  Yes: { de: "Ja", ja: "はい", ko: "네", fr: "Oui", es: "Sí", zh: "是", tr: "Evet", ru: "Да", it: "Sì", pt: "Sim", fa: "بله", ar: "نعم" },
  No: { de: "Nein", ja: "いいえ", ko: "아니요", fr: "Non", es: "No", zh: "不是", tr: "Hayır", ru: "Нет", it: "No", pt: "Não", fa: "نه", ar: "لا" },
};

export function getLocalizedStarterMeaning(rawMeaning: string, uiLang = "ar"): string {
  const cleanUi = normalizeUiLangCode(uiLang || "ar");
  if (cleanUi === "ar") return rawMeaning;
  const baseCode = cleanUi.split("-")[0];
  const entry = STARTER_MEANINGS_I18N[rawMeaning.trim()];
  if (!entry) return rawMeaning;
  return entry[cleanUi] ?? entry[baseCode] ?? entry.en ?? rawMeaning;
}

export function getActiveTtsVoiceId(): TtsVoiceId {
  return readPrefs().ttsVoice;
}

function resolveRequestedVoiceId(voice?: TtsVoiceId | "a" | "b"): TtsVoiceId {
  if (isValidTtsVoiceId(voice)) return voice;
  const active = getActiveTtsVoiceId();
  if (voice === "b") {
    return active.startsWith("f") ? "m1" : "f1";
  }
  return active;
}

const ttsBlobCache = new Map<string, string>();
const ttsAudioBufferCache = new Map<string, AudioBuffer>();
const ttsPendingFetch = new Map<string, Promise<string>>();
let sharedAudioCtx: AudioContext | null = null;
let activeTtsAudio: HTMLAudioElement | null = null;
let activePlaybackHandle: DecodedSpeechHandle | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeSequenceTimer: ReturnType<typeof setTimeout> | null = null;
let activeSpeakToken = 0;

export interface DecodedSpeechHandle {
  stop: () => void;
  setPlaybackRate: (rate: number) => void;
  getDuration: () => number;
  getCurrentTime: () => number;
  isEnded: () => boolean;
}

export interface SpeechPlaybackState {
  activeKey: string | null;
  isPlaying: boolean;
  lastKey: string | null;
  lastText: string;
  lastLang: string;
  lastRate: number;
}

const speechState: SpeechPlaybackState = {
  activeKey: null,
  isPlaying: false,
  lastKey: null,
  lastText: "",
  lastLang: "en",
  lastRate: 0.9,
};

const speechListeners = new Set<() => void>();
function emitSpeechState() {
  for (const listener of speechListeners) listener();
}

export function getSpeechPlaybackState(): SpeechPlaybackState {
  return { ...speechState };
}

export function useSpeechPlayback() {
  const [state, setState] = useState<SpeechPlaybackState>(() => getSpeechPlaybackState());

  useEffect(() => {
    const sync = () => setState(getSpeechPlaybackState());
    speechListeners.add(sync);
    return () => {
      speechListeners.delete(sync);
    };
  }, []);

  return {
    ...state,
    stop: stopAllSpeech,
    replay: replaySpeech,
  };
}

if (typeof window !== "undefined" && window.speechSynthesis) {
  window.speechSynthesis.getVoices();
}

const MALE_VOICE_PRIORITY = [
  "christopher",
  "eric",
  "brian",
  "ryan",
  "andrew",
  "guy",
  "keita",
  "ichiro",
  "otoya",
  "takumi",
  "yunxi",
  "yunjian",
  "yunyang",
  "kangkang",
  "injoon",
  "bongjin",
  "hyunsu",
  "henri",
  "alain",
  "paul",
  "nicolas",
  "alvaro",
  "jorge",
  "pablo",
  "dmitry",
  "yuri",
  "conrad",
  "killian",
  "stefan",
  "ahmet",
  "tolga",
  "diego",
  "cosimo",
  "luca",
  "farid",
  "reza",
  "daniel",
  "arthur",
  "oliver",
  "mark",
  "david",
  "matthew",
  "alex",
  "aaron",
  "antonio",
  "duarte",
  "madhur",
  "asad",
  "ardi",
  "pradeep",
  "namminh",
  "rafiki",
  "angelo",
  "maarten",
  "mattias",
  "marek",
  "nestoras",
  "ostap",
  "emil",
  "niwat",
  "osman",
  "finn",
  "jeppe",
  "harri",
  "antonin",
  "tamas",
  "babek",
  "sardor",
  "daulet",
  "gulnawaz",
  "ameha",
  "valluvar",
  "manohar",
  "mohan",
  "sagar",
  "themba",
  "muuse",
  "willem",
  "nicholas",
  "borislav",
  "ilir",
  "lukas",
  "giorgi",
  "hamed",
  "abeo",
  "wanlung",
  "niranjan",
  "gagan",
  "thiha",
  "midhun",
  "piseth",
  "sameera",
  "srecko",
  "google uk english male",
  "male",
  "natural",
];

const AVOID_VOICE_HINTS = [
  "espeak",
  "samantha",
  "victoria",
  "zira",
  "hazel",
  "karen",
  "tessa",
  "susan",
  "nanami",
  "kyoko",
  "haruka",
  "xiaoxiao",
  "sunhi",
  "denise",
  "hortense",
  "elvira",
  "helena",
  "monica",
  "svetlana",
  "katja",
  "hedda",
  "emel",
  "elsa",
  "alice",
  "female",
];

const FEMALE_VOICE_PRIORITY = [
  "ava",
  "emma",
  "jenny",
  "aria",
  "sonia",
  "libby",
  "maisie",
  "vivienne",
  "denise",
  "eloise",
  "elvira",
  "ximena",
  "dalia",
  "tanja",
  "ingrid",
  "elsa",
  "isabella",
  "nanami",
  "xiaoxiao",
  "xiaoyi",
  "sunhi",
  "svetlana",
  "emel",
  "dilara",
  "francisca",
  "swara",
  "uzma",
  "gadis",
  "nabanita",
  "hoaimy",
  "zuri",
  "blessica",
  "colette",
  "sofie",
  "zofia",
  "athina",
  "polina",
  "alina",
  "premwadee",
  "yasmin",
  "pernille",
  "christel",
  "noora",
  "vlasta",
  "noemi",
  "banu",
  "madina",
  "aigul",
  "latifa",
  "mekdes",
  "pallavi",
  "aarohi",
  "shruti",
  "hemkala",
  "thando",
  "ubax",
  "adri",
  "sophie",
  "kalina",
  "anila",
  "viktoria",
  "eka",
  "zariyah",
  "ezinne",
  "hiumaan",
  "hiugaai",
  "dhwani",
  "sapna",
  "nilar",
  "sobhana",
  "sreymom",
  "thilini",
  "gabrijela",
  "samantha",
  "victoria",
  "female",
  "natural",
];

export function pickBestSpeechVoice(
  voices: SpeechSynthesisVoice[],
  langPrefix: string,
  gender: "male" | "female" = "male",
): SpeechSynthesisVoice | undefined {
  const targetNorm = langPrefix.replace("_", "-").toLowerCase();
  const basePrefix = targetNorm.split("-")[0];
  const candidates = voices.filter((v) =>
    v.lang.replace("_", "-").toLowerCase().startsWith(basePrefix),
  );
  if (!candidates.length) return undefined;

  if (gender === "female") {
    let best = candidates[0];
    let bestScore = -Infinity;
    for (const v of candidates) {
      const vLocale = v.lang.replace("_", "-").toLowerCase();
      const name = v.name.toLowerCase();
      let score = 0;
      if (name.includes("natural") || name.includes("online") || name.includes("neural")) {
        score += 30;
      }
      if (targetNorm === "en-gb") {
        if (vLocale === "en-gb") score += 65;
        else if (vLocale === "en-us") score -= 25;
      } else if (vLocale.startsWith(basePrefix)) {
        score += 35;
      }
      for (let i = 0; i < FEMALE_VOICE_PRIORITY.length; i++) {
        if (name.includes(FEMALE_VOICE_PRIORITY[i])) {
          score += 45 - i;
          break;
        }
      }
      for (const mHint of MALE_VOICE_PRIORITY) {
        if (mHint !== "natural" && name.includes(mHint)) score -= 25;
      }
      if (name.includes("espeak")) score -= 40;
      if (score > bestScore) {
        bestScore = score;
        best = v;
      }
    }
    return best;
  }

  return pickBestMaleSpeechVoice(voices, langPrefix);
}

export function pickBestMaleSpeechVoice(
  voices: SpeechSynthesisVoice[],
  langPrefix: string,
): SpeechSynthesisVoice | undefined {
  const targetNorm = langPrefix.replace("_", "-").toLowerCase();
  const basePrefix = targetNorm.split("-")[0];
  const candidates = voices.filter((v) =>
    v.lang.replace("_", "-").toLowerCase().startsWith(basePrefix),
  );
  if (!candidates.length) return undefined;

  const wantsBritish = targetNorm === "en-gb";
  const wantsJapanese = basePrefix === "ja";
  const wantsPersian = basePrefix === "fa";
  const wantsChinese = basePrefix === "zh";
  const wantsKorean = basePrefix === "ko";
  const wantsFrench = basePrefix === "fr";
  const wantsSpanish = basePrefix === "es";
  const wantsRussian = basePrefix === "ru";
  const wantsGerman = basePrefix === "de";
  const wantsTurkish = basePrefix === "tr";
  const wantsItalian = basePrefix === "it";
  let best = candidates[0];
  let bestScore = -Infinity;
  for (const v of candidates) {
    const vLocale = v.lang.replace("_", "-").toLowerCase();
    const name = v.name.toLowerCase();
    let score = 0;
    if (
      name.includes("natural") ||
      name.includes("neural") ||
      name.includes("enhanced") ||
      name.includes("premium") ||
      name.includes("online")
    ) {
      score += 45;
    } else if (name.includes("google") || name.includes("microsoft") || name.includes("samantha") || name.includes("daniel")) {
      score += 22;
    }
    if (wantsBritish) {
      if (vLocale === "en-gb") score += 65;
      else if (vLocale === "en-us") score -= 25;
      if (
        name.includes("uk") ||
        name.includes("british") ||
        name.includes("ryan") ||
        name.includes("thomas") ||
        name.includes("oliver") ||
        name.includes("arthur") ||
        name.includes("george") ||
        name.includes("daniel")
      ) {
        score += 35;
      }
    } else if (wantsJapanese) {
      if (vLocale === "ja-jp") score += 50;
      if (name.includes("keita") || name.includes("ichiro") || name.includes("otoya") || name.includes("takumi")) {
        score += 40;
      }
    } else if (wantsPersian) {
      if (vLocale === "fa-ir") score += 50;
      if (name.includes("farid") || name.includes("reza") || name.includes("ali")) {
        score += 40;
      }
    } else if (wantsChinese) {
      if (vLocale === "zh-cn") score += 50;
      if (name.includes("yunxi") || name.includes("yunjian") || name.includes("yunyang") || name.includes("kangkang")) {
        score += 40;
      }
    } else if (wantsKorean) {
      if (vLocale === "ko-kr") score += 50;
      if (name.includes("injoon") || name.includes("bongjin") || name.includes("hyunsu")) {
        score += 40;
      }
    } else if (wantsFrench) {
      if (vLocale === "fr-fr") score += 50;
      if (name.includes("henri") || name.includes("alain") || name.includes("paul") || name.includes("thomas") || name.includes("nicolas")) {
        score += 40;
      }
    } else if (wantsSpanish) {
      if (vLocale === "es-es") score += 50;
      if (name.includes("alvaro") || name.includes("jorge") || name.includes("pablo") || name.includes("diego")) {
        score += 40;
      }
    } else if (wantsRussian) {
      if (vLocale === "ru-ru") score += 50;
      if (name.includes("dmitry") || name.includes("yuri") || name.includes("pavel")) {
        score += 40;
      }
    } else if (wantsGerman) {
      if (vLocale === "de-de") score += 50;
      if (name.includes("conrad") || name.includes("killian") || name.includes("stefan") || name.includes("florian")) {
        score += 40;
      }
    } else if (wantsTurkish) {
      if (vLocale === "tr-tr") score += 50;
      if (name.includes("ahmet") || name.includes("tolga") || name.includes("mehmet")) {
        score += 40;
      }
    } else if (wantsItalian) {
      if (vLocale === "it-it") score += 50;
      if (name.includes("diego") || name.includes("cosimo") || name.includes("luca") || name.includes("benigno")) {
        score += 40;
      }
    } else {
      if (vLocale === "en-us") score += 16;
      if (vLocale === "en-gb") score += 4;
    }
    for (let i = 0; i < MALE_VOICE_PRIORITY.length; i++) {
      if (name.includes(MALE_VOICE_PRIORITY[i])) {
        score += 40 - i;
        break;
      }
    }
    for (const bad of AVOID_VOICE_HINTS) {
      if (name.includes(bad)) score -= 25;
    }
    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }
  return best;
}

export function stopAllSpeech() {
  activeSpeakToken++;
  if (activeSequenceTimer !== null) {
    clearTimeout(activeSequenceTimer);
    activeSequenceTimer = null;
  }
  if (activePlaybackHandle) {
    const h = activePlaybackHandle;
    activePlaybackHandle = null;
    try {
      h.stop();
    } catch {
      // ignore
    }
  }
  if (activeTtsAudio) {
    const audio = activeTtsAudio;
    activeTtsAudio = null;
    audio.onplay = null;
    audio.onended = null;
    audio.onerror = null;
    try {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    } catch {
      // ignore
    }
  }
  if (activeUtterance) {
    activeUtterance.onstart = null;
    activeUtterance.onend = null;
    activeUtterance.onerror = null;
    activeUtterance = null;
  }
  if (typeof window !== "undefined" && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  if (speechState.isPlaying || speechState.activeKey !== null) {
    speechState.isPlaying = false;
    speechState.activeKey = null;
    emitSpeechState();
  }
}

function getSharedAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (sharedAudioCtx && sharedAudioCtx.state !== "closed") return sharedAudioCtx;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    sharedAudioCtx = new Ctor();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function unlockSharedAudioCtx(): void {
  const ctx = getSharedAudioCtx();
  if (ctx && ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }
}

const CANONICAL_TTS_ORIGIN =
  "https://ais-pre-ax3ywggljgrispzvkt7if6-328205364334.europe-west1.run.app";

function isStaticTtsHost(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname.toLowerCase();
  return /(^|\.)github\.io$/.test(host);
}

function padDecodedBufferSilence(ctx: AudioContext, buf: AudioBuffer): AudioBuffer {
  const sr = buf.sampleRate;
  const chCount = buf.numberOfChannels;
  const checkHead = Math.min(buf.length, Math.floor(sr * 0.08));
  let headPeak = 0;
  for (let ch = 0; ch < chCount; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < checkHead; i++) {
      const v = Math.abs(data[i]);
      if (v > headPeak) headPeak = v;
    }
  }
  const checkTailStart = Math.max(0, buf.length - Math.floor(sr * 0.08));
  let tailPeak = 0;
  for (let ch = 0; ch < chCount; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = checkTailStart; i < buf.length; i++) {
      const v = Math.abs(data[i]);
      if (v > tailPeak) tailPeak = v;
    }
  }
  const padHead = headPeak < 0.004 ? 0 : Math.floor(sr * 0.12);
  const padTail = tailPeak < 0.004 ? 0 : Math.floor(sr * 0.12);
  if (padHead === 0 && padTail === 0) return buf;
  const out = ctx.createBuffer(chCount, padHead + buf.length + padTail, sr);
  for (let ch = 0; ch < chCount; ch++) {
    out.getChannelData(ch).set(buf.getChannelData(ch), padHead);
  }
  return out;
}

export async function playDecodedSpeechUrl(
  blobUrl: string,
  opts: {
    playbackRate?: number;
    onPlay?: () => void;
    onEnded?: () => void;
    onError?: () => void;
  } = {},
): Promise<DecodedSpeechHandle> {
  let rate = opts.playbackRate ?? 1.0;
  const ctx = getSharedAudioCtx();
  if (ctx) {
    try {
      if (ctx.state === "suspended") {
        await ctx.resume();
      }
      let buffer = ttsAudioBufferCache.get(blobUrl);
      if (!buffer) {
        const resp = await fetch(blobUrl);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const rawBytes = await resp.arrayBuffer();
        const decoded = await ctx.decodeAudioData(rawBytes.slice(0));
        buffer = padDecodedBufferSilence(ctx, decoded);
        if (ttsAudioBufferCache.size >= 240) {
          const oldestKey = ttsAudioBufferCache.keys().next().value;
          if (oldestKey) ttsAudioBufferCache.delete(oldestKey);
        }
        ttsAudioBufferCache.set(blobUrl, buffer);
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      source.connect(ctx.destination);

      let stopped = false;
      let ended = false;
      let rateOffsetSec = 0;
      const startCtxTime = ctx.currentTime + 0.003;
      let lastRateChangeCtxTime = startCtxTime;

      const handle: DecodedSpeechHandle = {
        stop: () => {
          if (stopped) return;
          stopped = true;
          ended = true;
          source.onended = null;
          try {
            source.stop();
          } catch {
            // ignore
          }
          try {
            source.disconnect();
          } catch {
            // ignore
          }
        },
        setPlaybackRate: (nextRate: number) => {
          const now = ctx.currentTime;
          if (now > lastRateChangeCtxTime) {
            rateOffsetSec += (now - lastRateChangeCtxTime) * rate;
            lastRateChangeCtxTime = now;
          }
          rate = nextRate;
          try {
            source.playbackRate.value = nextRate;
          } catch {
            // ignore
          }
        },
        getDuration: () => buffer!.duration,
        getCurrentTime: () => {
          if (ended) return buffer!.duration;
          const now = ctx.currentTime;
          if (now <= startCtxTime) return 0;
          const elapsed = rateOffsetSec + Math.max(0, now - lastRateChangeCtxTime) * rate;
          return Math.min(buffer!.duration, elapsed);
        },
        isEnded: () => ended || stopped,
      };

      source.onended = () => {
        ended = true;
        try {
          source.disconnect();
        } catch {
          // ignore
        }
        if (!stopped) {
          opts.onEnded?.();
        }
      };

      source.start(startCtxTime);
      opts.onPlay?.();
      return handle;
    } catch {
      // Fall back to HTMLAudioElement below if Web Audio decoding fails
    }
  }

  const audio = new Audio(blobUrl);
  audio.playbackRate = rate;
  activeTtsAudio = audio;
  let stopped = false;
  const handle: DecodedSpeechHandle = {
    stop: () => {
      if (stopped) return;
      stopped = true;
      audio.onplay = null;
      audio.onended = null;
      audio.onerror = null;
      try {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      } catch {
        // ignore
      }
      if (activeTtsAudio === audio) activeTtsAudio = null;
    },
    setPlaybackRate: (nextRate: number) => {
      audio.playbackRate = nextRate;
    },
    getDuration: () => (Number.isFinite(audio.duration) ? audio.duration : 0),
    getCurrentTime: () => audio.currentTime || 0,
    isEnded: () => stopped || audio.ended,
  };
  audio.onplay = () => {
    if (!stopped) opts.onPlay?.();
  };
  audio.onended = () => {
    if (activeTtsAudio === audio) activeTtsAudio = null;
    if (!stopped) opts.onEnded?.();
  };
  audio.onerror = () => {
    if (activeTtsAudio === audio) activeTtsAudio = null;
    if (!stopped) opts.onError?.();
  };
  await audio.play();
  return handle;
}

async function fetchAudioBlobFromEndpoint(url: string, timeoutMs: number): Promise<Blob> {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeoutId = controller ? window.setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, {
      signal: controller?.signal,
      cache: "force-cache",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (ct && !ct.startsWith("audio/") && !ct.includes("octet-stream")) {
      throw new Error(`Invalid TTS content-type: ${ct}`);
    }
    const blob = await res.blob();
    if (!blob.size || (blob.type && !blob.type.toLowerCase().startsWith("audio/") && blob.type !== "application/octet-stream")) {
      throw new Error("Empty or invalid audio blob");
    }
    return blob;
  } finally {
    if (timeoutId !== null) window.clearTimeout(timeoutId);
  }
}

const NON_LATIN_SPEECH_LANGS = new Set([
  "zh", "yue", "ja", "ko", "ru", "uk", "bg", "sr", "mk", "be",
  "ar", "fa", "ur", "ps", "he", "el",
  "hi", "bn", "ta", "te", "mr", "gu", "kn", "ml", "pa", "si", "ne",
  "th", "lo", "my", "km", "ka", "hy", "am",
]);

const NATIVE_SCRIPT_CHAR_RE =
  /[\u0370-\u03FF\u0400-\u052F\u0590-\u06FF\u0900-\u0DFF\u0E00-\u0EFF\u1000-\u109F\u1100-\u11FF\u1200-\u137F\u1780-\u17FF\u3040-\u30FF\u3130-\u318F\u3400-\u9FFF\uAC00-\uD7AF]/g;

/**
 * Prevent a non-Latin TTS voice (e.g. Chinese, Japanese, Arabic, Russian) from
 * reading raw English text with a foreign accent. If the requested voice language
 * uses a non-Latin script and the text is predominantly Latin/English letters,
 * route playback to "en-US".
 */
export function resolveEffectiveSpeechLang(text: string, requestedLang: string): string {
  const normKey = normalizeSpeechLangKey(requestedLang);
  if (!NON_LATIN_SPEECH_LANGS.has(normKey)) return requestedLang;
  const clean = (text || "").trim();
  if (!clean) return requestedLang;
  const latinMatches = clean.match(/[A-Za-z]/g);
  const latinCount = latinMatches ? latinMatches.length : 0;
  if (latinCount < 3) return requestedLang;
  const nativeMatches = clean.match(NATIVE_SCRIPT_CHAR_RE);
  const nativeCount = nativeMatches ? nativeMatches.length : 0;
  if (nativeCount === 0 || (latinCount >= 6 && nativeCount / (latinCount + nativeCount) < 0.15)) {
    return "en-US";
  }
  return requestedLang;
}

export async function fetchNeuralTtsBlobUrl(
  text: string,
  lang: string,
  rate = 0.9,
  voice?: TtsVoiceId | "a" | "b",
  style: "default" | "podcast" = "default",
): Promise<string> {
  const maxLen = style === "podcast" ? 900 : 600;
  const clean = text.trim().slice(0, maxLen);
  const effectiveLang = resolveEffectiveSpeechLang(clean, lang);
  const langKey = normalizeSpeechLangKey(effectiveLang);
  const slowBucket =
    rate <= 0.68 ? "vslow" : rate <= 0.8 ? "slow" : rate >= 1.12 ? "fast" : "norm";
  const voiceId = resolveRequestedVoiceId(voice);
  const key = `v7|${langKey}|${slowBucket}|${voiceId}|${style}|${clean}`;

  const cached = ttsBlobCache.get(key);
  if (cached) return cached;

  const existing = ttsPendingFetch.get(key);
  if (existing) return existing;

  const job = (async () => {
    const qs = new URLSearchParams({
      text: clean,
      lang: langKey,
      rate: String(rate),
      voice: voiceId,
      v: "7",
    });
    if (style === "podcast") qs.set("style", "podcast");
    const queryStr = qs.toString();

    const localTimeoutMs = style === "podcast" ? 14000 : 4500;
    const remoteTimeoutMs = style === "podcast" ? 16000 : 5500;

    let blob: Blob;
    if (isStaticTtsHost()) {
      blob = await fetchAudioBlobFromEndpoint(
        `${CANONICAL_TTS_ORIGIN}/api/tts?${queryStr}`,
        remoteTimeoutMs,
      );
    } else {
      try {
        blob = await fetchAudioBlobFromEndpoint(`/api/tts?${queryStr}`, localTimeoutMs);
      } catch (localErr) {
        if (
          typeof window !== "undefined" &&
          window.location.origin !== CANONICAL_TTS_ORIGIN
        ) {
          blob = await fetchAudioBlobFromEndpoint(
            `${CANONICAL_TTS_ORIGIN}/api/tts?${queryStr}`,
            remoteTimeoutMs,
          );
        } else {
          throw localErr;
        }
      }
    }

    const url = URL.createObjectURL(blob);
    if (ttsBlobCache.size >= 350) {
      const oldest = ttsBlobCache.keys().next().value;
      if (oldest) {
        const oldUrl = ttsBlobCache.get(oldest);
        ttsBlobCache.delete(oldest);
        ttsAudioBufferCache.delete(oldest);
        if (oldUrl) {
          ttsAudioBufferCache.delete(oldUrl);
          URL.revokeObjectURL(oldUrl);
        }
      }
    }
    ttsBlobCache.set(key, url);
    return url;
  })();

  ttsPendingFetch.set(key, job);
  try {
    return await job;
  } finally {
    ttsPendingFetch.delete(key);
  }
}

function splitSpeechChunks(text: string, maxLen = 460): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const sentences = clean.split(/(?<=[.!?…؟。！？])\s*/);
  const chunks: string[] = [];
  let buf = "";

  for (const s of sentences) {
    if (s.length > maxLen) {
      if (buf) {
        chunks.push(buf);
        buf = "";
      }
      const words = s.split(" ");
      let wBuf = "";
      for (const w of words) {
        if ((wBuf + " " + w).trim().length > maxLen) {
          if (wBuf) chunks.push(wBuf);
          wBuf = w;
        } else {
          wBuf = (wBuf ? wBuf + " " : "") + w;
        }
      }
      if (wBuf) chunks.push(wBuf);
      continue;
    }

    if ((buf + " " + s).trim().length > maxLen) {
      if (buf) chunks.push(buf);
      buf = s;
    } else {
      buf = (buf ? buf + " " : "") + s;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

function buildTtsCacheKey(
  text: string,
  lang: string,
  rate = 0.9,
  voice?: TtsVoiceId | "a" | "b",
  style: "default" | "podcast" = "default",
): string {
  const maxLen = style === "podcast" ? 900 : 600;
  const clean = text.trim().slice(0, maxLen);
  const effectiveLang = resolveEffectiveSpeechLang(clean, lang);
  const langKey = normalizeSpeechLangKey(effectiveLang);
  const slowBucket =
    rate <= 0.68 ? "vslow" : rate <= 0.8 ? "slow" : rate >= 1.12 ? "fast" : "norm";
  const voiceId = resolveRequestedVoiceId(voice);
  return `v7|${langKey}|${slowBucket}|${voiceId}|${style}|${clean}`;
}

// Pre-warm local browser speech voices immediately so the very first tap speaks with zero delay.
if (typeof window !== "undefined" && window.speechSynthesis) {
  try {
    void window.speechSynthesis.getVoices();
    if (typeof window.speechSynthesis.addEventListener === "function") {
      window.speechSynthesis.addEventListener("voiceschanged", () => {
        try {
          void window.speechSynthesis.getVoices();
        } catch {
          // ignore
        }
      }, { once: true });
    }
  } catch {
    // ignore
  }
}

function speakWithBrowserFallback(
  text: string,
  lang: string,
  rate: number,
  myToken: number,
) {
  if (typeof window === "undefined" || !window.speechSynthesis) {
    if (activeSpeakToken === myToken) {
      speechState.isPlaying = false;
      speechState.activeKey = null;
      emitSpeechState();
    }
    return;
  }

  const synth = window.speechSynthesis;
  const wasActive = synth.speaking || synth.pending;
  if (wasActive) {
    try {
      synth.cancel();
    } catch {
      // ignore
    }
  }

  const cleanText = text.replace(/\s*\/\s*/g, ", ").trim();
  if (!cleanText) return;
  const wordCount = cleanText.split(/\s+/).length;
  const spokenText =
    wordCount <= 3 && !/[.!?؟。！？;:]$/.test(cleanText)
      ? `${cleanText}.`
      : cleanText;

  const dispatchUtterance = () => {
    if (activeSpeakToken !== myToken) return;
    const utt = new SpeechSynthesisUtterance(spokenText);
    activeUtterance = utt;
    const effectiveLang = resolveEffectiveSpeechLang(spokenText, lang);
    const langKey = normalizeSpeechLangKey(effectiveLang);
    const voiceInfo = getAiVoiceInfo(getActiveTtsVoiceId());
    utt.lang = SPEECH_LOCALE[langKey] ?? SPEECH_LOCALE[effectiveLang] ?? "en-US";
    const voice = pickBestSpeechVoice(
      synth.getVoices(),
      utt.lang,
      voiceInfo.gender,
    );
    if (voice) utt.voice = voice;
    utt.pitch = voiceInfo.gender === "female" ? 1.03 : 0.96;
    const baseRate = wordCount <= 2 ? Math.min(rate, 0.92) : Math.min(rate, 0.98);
    utt.rate = Math.max(0.76, Math.min(1.18, baseRate));
    utt.onend = () => {
      if (activeUtterance === utt) activeUtterance = null;
      if (activeSpeakToken === myToken) {
        speechState.isPlaying = false;
        speechState.activeKey = null;
        emitSpeechState();
      }
    };
    utt.onerror = () => {
      if (activeUtterance === utt) activeUtterance = null;
      if (activeSpeakToken === myToken) {
        speechState.isPlaying = false;
        speechState.activeKey = null;
        emitSpeechState();
      }
    };
    try {
      if (synth.paused) synth.resume();
    } catch {
      // ignore
    }
    synth.speak(utt);
  };

  if (synth.getVoices().length === 0 && typeof synth.addEventListener === "function") {
    let settled = false;
    const finishWait = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener("voiceschanged", finishWait);
      dispatchUtterance();
    };
    synth.addEventListener("voiceschanged", finishWait, { once: true });
    window.setTimeout(finishWait, 80);
    return;
  }

  if (wasActive) {
    // Minimal yield after cancel() prevents Android Chromium/Brave from clipping the first syllable
    window.setTimeout(dispatchUtterance, 12);
  } else {
    dispatchUtterance();
  }
}

function computeCleanPlaybackRate(rate: number): number {
  if (rate <= 0.55) return 0.78;
  if (rate >= 1.15) return Math.min(1.4, rate);
  return 1.0;
}

export function prefetchSpeech(
  text: string,
  lang: string,
  rate = 1.0,
  voice?: TtsVoiceId | "a" | "b",
  style: "default" | "podcast" = "default",
) {
  if (typeof window === "undefined") return;
  const clean = text.trim();
  if (!clean) return;
  const chunks = splitSpeechChunks(clean);
  if (chunks[0]) {
    void fetchNeuralTtsBlobUrl(chunks[0], lang, rate, voice, style).catch(() => {});
  }
}

export function speak(
  text: string,
  lang: string,
  rate = 0.9,
  key?: string,
  opts?: { voice?: TtsVoiceId | "a" | "b"; style?: "default" | "podcast" },
) {
  if (typeof window === "undefined") return;
  const clean = text.trim();
  if (!clean) return;

  window.dispatchEvent(new CustomEvent("nearfa-learning-pulse", { detail: { kind: "speech" } }));
  unlockSharedAudioCtx();
  stopAllSpeech();
  const myToken = activeSpeakToken;
  const itemKey = key ?? clean.slice(0, 120);

  speechState.activeKey = itemKey;
  speechState.isPlaying = true;
  speechState.lastKey = itemKey;
  speechState.lastText = clean;
  speechState.lastLang = lang;
  speechState.lastRate = rate;
  emitSpeechState();

  const chunks = splitSpeechChunks(clean);
  const voiceOpt = opts?.voice;
  const styleOpt = opts?.style ?? "default";

  const playChunk = async (idx: number) => {
    if (activeSpeakToken !== myToken) return;
    if (idx >= chunks.length) {
      speechState.isPlaying = false;
      speechState.activeKey = null;
      emitSpeechState();
      return;
    }

    if (idx + 1 < chunks.length) {
      void fetchNeuralTtsBlobUrl(chunks[idx + 1], lang, rate, voiceOpt, styleOpt).catch(() => {});
    }

    const chunkText = chunks[idx];
    const cacheKey = buildTtsCacheKey(chunkText, lang, rate, voiceOpt, styleOpt);
    const cachedBlobUrl = ttsBlobCache.get(cacheKey);
    const neuralPromise = cachedBlobUrl
      ? Promise.resolve(cachedBlobUrl)
      : fetchNeuralTtsBlobUrl(chunkText, lang, rate, voiceOpt, styleOpt);

    // Zero-delay fast start: play cached neural audio immediately; otherwise give the server
    // a very tight window (180ms for letters/words, 450ms for sentences) before speaking
    // instantaneously via pre-warmed local synthesis while caching neural audio in background.
    let blobUrl: string | null = cachedBlobUrl ?? null;
    if (!blobUrl) {
      const fastWaitMs = chunkText.length <= 45 ? 180 : 450;
      blobUrl = await Promise.race([
        neuralPromise.catch(() => null),
        new Promise<null>((resolve) => window.setTimeout(() => resolve(null), fastWaitMs)),
      ]);
      // Keep caching silently in the background if it didn't beat the fast-start timer
      if (!blobUrl) {
        void neuralPromise.catch(() => {});
      }
    }

    if (activeSpeakToken !== myToken) return;

    if (!blobUrl) {
      speakWithBrowserFallback(chunks.slice(idx).join(" "), lang, rate, myToken);
      return;
    }

    try {
      const handle = await playDecodedSpeechUrl(blobUrl, {
        playbackRate: computeCleanPlaybackRate(rate),
        onEnded: () => {
          if (activePlaybackHandle === handle) activePlaybackHandle = null;
          if (activeSpeakToken === myToken) {
            void playChunk(idx + 1);
          }
        },
        onError: () => {
          if (activePlaybackHandle === handle) activePlaybackHandle = null;
          if (activeSpeakToken === myToken) {
            speakWithBrowserFallback(chunks.slice(idx).join(" "), lang, rate, myToken);
          }
        },
      });
      if (activeSpeakToken !== myToken) {
        handle.stop();
        return;
      }
      activePlaybackHandle = handle;
    } catch {
      if (activeSpeakToken === myToken) {
        speakWithBrowserFallback(chunks.slice(idx).join(" "), lang, rate, myToken);
      }
    }
  };

  void playChunk(0);
}

export function replaySpeech(text?: string, lang?: string, rate?: number, key?: string) {
  const targetText = (text ?? speechState.lastText).trim();
  if (!targetText) return;
  speak(
    targetText,
    lang ?? speechState.lastLang,
    rate ?? speechState.lastRate,
    key ?? speechState.lastKey ?? undefined,
  );
}

export function speakSequence(
  items: { key: string; text: string }[],
  lang = "en",
  rate = 0.88,
  opts?: { voice?: TtsVoiceId | "a" | "b"; pauseMs?: number },
) {
  if (typeof window === "undefined") return;
  const cleanItems = items
    .map((item) => ({ key: item.key, text: item.text.trim() }))
    .filter((item) => item.text.length > 0);
  if (!cleanItems.length) return;

  window.dispatchEvent(new CustomEvent("nearfa-learning-pulse", { detail: { kind: "speech" } }));
  unlockSharedAudioCtx();
  stopAllSpeech();
  const myToken = activeSpeakToken;
  const voiceOpt = opts?.voice;
  const pauseMs = opts?.pauseMs ?? 320;

  const playNext = async (idx: number) => {
    if (activeSpeakToken !== myToken) return;
    if (idx >= cleanItems.length) {
      speechState.isPlaying = false;
      speechState.activeKey = null;
      emitSpeechState();
      return;
    }

    const curr = cleanItems[idx];
    speechState.activeKey = curr.key;
    speechState.isPlaying = true;
    speechState.lastKey = curr.key;
    speechState.lastText = curr.text;
    speechState.lastLang = lang;
    speechState.lastRate = rate;
    emitSpeechState();

    if (idx + 1 < cleanItems.length) {
      void fetchNeuralTtsBlobUrl(cleanItems[idx + 1].text, lang, rate, voiceOpt).catch(() => {});
    }

    const finishItem = () => {
      if (activeSpeakToken !== myToken) return;
      if (activeSequenceTimer !== null) clearTimeout(activeSequenceTimer);
      activeSequenceTimer = setTimeout(() => {
        activeSequenceTimer = null;
        if (activeSpeakToken === myToken) {
          void playNext(idx + 1);
        }
      }, pauseMs);
    };

    try {
      const blobUrl = await fetchNeuralTtsBlobUrl(curr.text, lang, rate, voiceOpt);
      if (activeSpeakToken !== myToken) return;

      const handle = await playDecodedSpeechUrl(blobUrl, {
        playbackRate: computeCleanPlaybackRate(rate),
        onEnded: () => {
          if (activePlaybackHandle === handle) activePlaybackHandle = null;
          finishItem();
        },
        onError: () => {
          if (activePlaybackHandle === handle) activePlaybackHandle = null;
          finishItem();
        },
      });
      if (activeSpeakToken !== myToken) {
        handle.stop();
        return;
      }
      activePlaybackHandle = handle;
    } catch {
      if (activeSpeakToken === myToken && typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(curr.text);
        activeUtterance = utt;
        const effectiveLang = resolveEffectiveSpeechLang(curr.text, lang);
        const langKey = normalizeSpeechLangKey(effectiveLang);
        const voiceInfo = getAiVoiceInfo(getActiveTtsVoiceId());
        utt.lang = SPEECH_LOCALE[langKey] ?? SPEECH_LOCALE[effectiveLang] ?? "en-US";
        const voice = pickBestSpeechVoice(
          window.speechSynthesis.getVoices(),
          utt.lang,
          voiceInfo.gender,
        );
        if (voice) utt.voice = voice;
        utt.pitch = voiceInfo.gender === "female" ? 1.04 : 0.94;
        utt.rate = rate;
        utt.onend = () => {
          if (activeUtterance === utt) activeUtterance = null;
          finishItem();
        };
        utt.onerror = () => {
          if (activeUtterance === utt) activeUtterance = null;
          finishItem();
        };
        window.speechSynthesis.speak(utt);
      } else {
        finishItem();
      }
    }
  };

  void playNext(0);
}

export type DeviceMode = "phone" | "tablet";
export type DeviceKind = "phone" | "ipad" | "tablet" | "laptop";
export type DevicePreference = "auto" | DeviceKind;
export type PathLayoutMode = "rows" | "winding";

export interface Prefs {
  learning: string[];
  active: string;
  uiLang: string;
  dailyGoal: number;
  sound: boolean;
  reminders: boolean;
  haptics: boolean;
  level: string;
  deviceMode: DeviceMode;
  devicePreference: DevicePreference;
  deviceKind: DeviceKind;
  pathLayout: PathLayoutMode;
  ttsVoice: TtsVoiceId;
}

export function detectDeviceKind(): DeviceKind {
  if (typeof window === "undefined" || typeof navigator === "undefined") return "phone";
  const ua = navigator.userAgent || "";
  const width = window.innerWidth || 0;
  const maxTouch = navigator.maxTouchPoints || 0;
  const platform = navigator.platform || "";

  if (/iPad/i.test(ua) || (platform === "MacIntel" && maxTouch > 1)) {
    return "ipad";
  }
  if (/iPhone|iPod|Windows Phone|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return "phone";
  }
  if (/Android/i.test(ua)) {
    return /Mobile/i.test(ua) && width < 768 ? "phone" : "tablet";
  }
  if (/Tablet|PlayBook|Silk/i.test(ua)) {
    return "tablet";
  }
  if (width >= 1024) {
    return "laptop";
  }
  if (width >= 640) {
    return maxTouch > 1 ? "tablet" : "laptop";
  }
  return "phone";
}

export function getDeviceKindLabelAr(kind: DeviceKind): string {
  switch (kind) {
    case "phone":
      return "تلفون";
    case "ipad":
      return "آيباد";
    case "tablet":
      return "تابلت";
    case "laptop":
      return "لابتوب";
  }
}

export function resolveDeviceMode(kind: DeviceKind): DeviceMode {
  return kind === "phone" ? "phone" : "tablet";
}

const DEFAULT_PREFS: Prefs = {
  learning: ["en"],
  active: "en",
  uiLang: "ar",
  dailyGoal: 10,
  sound: true,
  reminders: true,
  haptics: true,
  level: "مبتدئ",
  deviceMode: "phone",
  devicePreference: "auto",
  deviceKind: "phone",
  pathLayout: "winding",
  ttsVoice: "m1",
};

const PREFS_KEY = "lugha-prefs";
const PREFS_EVENT = "lugha-prefs-change";

export function applyDeviceModeAttribute(mode: DeviceMode, kind?: DeviceKind) {
  if (typeof document !== "undefined") {
    document.documentElement.dataset.device = mode === "tablet" ? "tablet" : "phone";
    if (kind) {
      document.documentElement.dataset.deviceKind = kind;
    }
  }
}

export function applyUiLangAttributes(uiLang: string) {
  if (typeof document !== "undefined") {
    const clean = normalizeUiLangCode(uiLang);
    document.documentElement.lang = clean;
    document.documentElement.dir = isRtlUiLang(clean) ? "rtl" : "ltr";
    document.documentElement.dataset.uiLang = clean;
  }
}

function isDevicePreference(v: unknown): v is DevicePreference {
  return v === "auto" || v === "phone" || v === "ipad" || v === "tablet" || v === "laptop";
}

function sanitizePrefs(p: Prefs): Prefs {
  const filtered = p.learning.filter(isLangAvailable);
  const learning = filtered.length ? filtered : [...AVAILABLE_LANGS];
  const devicePreference: DevicePreference = isDevicePreference(p.devicePreference)
    ? p.devicePreference
    : "auto";
  const detected = detectDeviceKind();
  const deviceKind: DeviceKind = devicePreference === "auto" ? detected : devicePreference;
  const deviceMode: DeviceMode = resolveDeviceMode(deviceKind);
  return {
    ...p,
    learning,
    active: isLangAvailable(p.active) ? p.active : learning[0],
    uiLang: normalizeUiLangCode(p.uiLang),
    devicePreference,
    deviceKind,
    deviceMode,
    pathLayout: p.pathLayout === "winding" ? "winding" : "rows",
    ttsVoice: isValidTtsVoiceId(p.ttsVoice) ? p.ttsVoice : "m1",
  };
}

function readPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    return sanitizePrefs(raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS);
  } catch {
    return sanitizePrefs(DEFAULT_PREFS);
  }
}

export function getCurrentUiLang(): string {
  return readPrefs().uiLang || "ar";
}

export function usePrefs(): [Prefs, (patch: Partial<Prefs>) => void, boolean] {
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const syncLatest = () => {
      const latest = readPrefs();
      setPrefsState(latest);
      applyDeviceModeAttribute(latest.deviceMode, latest.deviceKind);
      applyUiLangAttributes(latest.uiLang);
    };
    syncLatest();
    setReady(true);

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const onResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        const current = readPrefs();
        if (current.devicePreference === "auto") {
          setPrefsState((prev) => {
            if (prev.deviceKind === current.deviceKind && prev.deviceMode === current.deviceMode) {
              return prev;
            }
            applyDeviceModeAttribute(current.deviceMode, current.deviceKind);
            return current;
          });
        }
      }, 180);
    };

    window.addEventListener(PREFS_EVENT, syncLatest);
    window.addEventListener("storage", syncLatest);
    window.addEventListener("resize", onResize);
    return () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      window.removeEventListener(PREFS_EVENT, syncLatest);
      window.removeEventListener("storage", syncLatest);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const updatePrefs = (patch: Partial<Prefs>) => {
    const merged: Prefs = { ...readPrefs(), ...patch };
    if (patch.deviceMode !== undefined && patch.devicePreference === undefined) {
      merged.devicePreference = patch.deviceMode === "tablet" ? "tablet" : "phone";
    }
    const next = sanitizePrefs(merged);
    if (patch.active && !next.learning.includes(patch.active)) {
      next.learning = [...next.learning, patch.active];
    }
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      if (
        patch.uiLang !== undefined ||
        patch.ttsVoice !== undefined ||
        patch.pathLayout !== undefined
      ) {
        localStorage.setItem("nearfa-profile-updated-at", String(Date.now()));
      }
    } catch {
      // ignore storage errors
    }
    applyDeviceModeAttribute(next.deviceMode, next.deviceKind);
    applyUiLangAttributes(next.uiLang);
    setPrefsState(next);
    window.dispatchEvent(new Event(PREFS_EVENT));
  };

  return [prefs, updatePrefs, ready];
}
