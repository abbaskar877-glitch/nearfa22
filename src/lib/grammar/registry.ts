import type { LanguageGrammarCurriculum } from "./types";

export interface GrammarLanguageMeta {
  code: string;
  nameAr: string;
  nativeName: string;
  flag: string;
  dir: "ltr" | "rtl";
}

export const GRAMMAR_LANGUAGES: GrammarLanguageMeta[] = [
  { code: "en", nameAr: "الإنجليزية (الأمريكية)", nativeName: "English", flag: "🇺🇸", dir: "ltr" },
  { code: "en-gb", nameAr: "اللهجة البريطانية", nativeName: "British English", flag: "🇬🇧", dir: "ltr" },
  { code: "zh", nameAr: "الصينية", nativeName: "中文", flag: "🇨🇳", dir: "ltr" },
  { code: "hi", nameAr: "الهندية", nativeName: "हिन्दी", flag: "🇮🇳", dir: "ltr" },
  { code: "es", nameAr: "الإسبانية", nativeName: "Español", flag: "🇪🇸", dir: "ltr" },
  { code: "fr", nameAr: "الفرنسية", nativeName: "Français", flag: "🇫🇷", dir: "ltr" },
  { code: "ar", nameAr: "العربية", nativeName: "العربية", flag: "🇸🇦", dir: "rtl" },
  { code: "bn", nameAr: "البنغالية", nativeName: "বাংলা", flag: "🇧🇩", dir: "ltr" },
  { code: "pt", nameAr: "البرتغالية", nativeName: "Português", flag: "🇧🇷", dir: "ltr" },
  { code: "ru", nameAr: "الروسية", nativeName: "Русский", flag: "🇷🇺", dir: "ltr" },
  { code: "ur", nameAr: "الأردية", nativeName: "اردو", flag: "🇵🇰", dir: "rtl" },
  { code: "id", nameAr: "الإندونيسية", nativeName: "Bahasa Indonesia", flag: "🇮🇩", dir: "ltr" },
  { code: "de", nameAr: "الألمانية", nativeName: "Deutsch", flag: "🇩🇪", dir: "ltr" },
  { code: "ja", nameAr: "اليابانية", nativeName: "日本語", flag: "🇯🇵", dir: "ltr" },
  { code: "pcm", nameAr: "البيدجن النيجيرية", nativeName: "Naijá", flag: "🇳🇬", dir: "ltr" },
  { code: "mr", nameAr: "الماراثية", nativeName: "मराठी", flag: "🇮🇳", dir: "ltr" },
  { code: "te", nameAr: "التيلوغوية", nativeName: "తెలుగు", flag: "🇮🇳", dir: "ltr" },
  { code: "tr", nameAr: "التركية", nativeName: "Türkçe", flag: "🇹🇷", dir: "ltr" },
  { code: "ta", nameAr: "التاميلية", nativeName: "தமிழ்", flag: "🇮🇳", dir: "ltr" },
  { code: "yue", nameAr: "الكانتونية", nativeName: "粵語", flag: "🇭🇰", dir: "ltr" },
  { code: "vi", nameAr: "الفيتنامية", nativeName: "Tiếng Việt", flag: "🇻🇳", dir: "ltr" },
  { code: "sw", nameAr: "السواحيلية", nativeName: "Kiswahili", flag: "🇰🇪", dir: "ltr" },
  { code: "tl", nameAr: "التاغالوغية", nativeName: "Tagalog", flag: "🇵🇭", dir: "ltr" },
  { code: "ko", nameAr: "الكورية", nativeName: "한국어", flag: "🇰🇷", dir: "ltr" },
  { code: "fa", nameAr: "الفارسية", nativeName: "فارسی", flag: "🇮🇷", dir: "rtl" },
  { code: "it", nameAr: "الإيطالية", nativeName: "Italiano", flag: "🇮🇹", dir: "ltr" },
  { code: "th", nameAr: "التايلاندية", nativeName: "ไทย", flag: "🇹🇭", dir: "ltr" },
  { code: "pl", nameAr: "البولندية", nativeName: "Polski", flag: "🇵🇱", dir: "ltr" },
  { code: "uk", nameAr: "الأوكرانية", nativeName: "Українська", flag: "🇺🇦", dir: "ltr" },
  { code: "ro", nameAr: "الرومانية", nativeName: "Română", flag: "🇷🇴", dir: "ltr" },
  { code: "nl", nameAr: "الهولندية", nativeName: "Nederlands", flag: "🇳🇱", dir: "ltr" },
  { code: "sv", nameAr: "السويدية", nativeName: "Svenska", flag: "🇸🇪", dir: "ltr" },
  { code: "el", nameAr: "اليونانية", nativeName: "Ελληνικά", flag: "🇬🇷", dir: "ltr" },
  { code: "ms", nameAr: "الملايوية", nativeName: "Bahasa Melayu", flag: "🇲🇾", dir: "ltr" },
  { code: "ps", nameAr: "البشتوية", nativeName: "پښتو", flag: "🇦🇫", dir: "rtl" },
  { code: "am", nameAr: "الأمهرية", nativeName: "አማርኛ", flag: "🇪🇹", dir: "ltr" },
  { code: "uz", nameAr: "الأوزبكية", nativeName: "Oʻzbekcha", flag: "🇺🇿", dir: "ltr" },
  { code: "az", nameAr: "الأذربيجانية", nativeName: "Azərbaycan dili", flag: "🇦🇿", dir: "ltr" },
  { code: "kk", nameAr: "الكازاخية", nativeName: "Қазақша", flag: "🇰🇿", dir: "ltr" },
  { code: "hu", nameAr: "المجرية", nativeName: "Magyar", flag: "🇭🇺", dir: "ltr" },
  { code: "cs", nameAr: "التشيكية", nativeName: "Čeština", flag: "🇨🇿", dir: "ltr" },
  { code: "da", nameAr: "الدنماركية", nativeName: "Dansk", flag: "🇩🇰", dir: "ltr" },
  { code: "no", nameAr: "النرويجية", nativeName: "Norsk", flag: "🇳🇴", dir: "ltr" },
  { code: "fi", nameAr: "الفنلندية", nativeName: "Suomi", flag: "🇫🇮", dir: "ltr" },
  { code: "ne", nameAr: "النيبالية", nativeName: "नेपाली", flag: "🇳🇵", dir: "ltr" },
  { code: "zu", nameAr: "الزولو", nativeName: "isiZulu", flag: "🇿🇦", dir: "ltr" },
  { code: "so", nameAr: "الصومالية", nativeName: "Soomaali", flag: "🇸🇴", dir: "ltr" },
  { code: "af", nameAr: "الأفريكانية", nativeName: "Afrikaans", flag: "🇿🇦", dir: "ltr" },
  { code: "sr", nameAr: "الصربية", nativeName: "Српски", flag: "🇷🇸", dir: "ltr" },
  { code: "bg", nameAr: "البلغارية", nativeName: "Български", flag: "🇧🇬", dir: "ltr" },
  { code: "sq", nameAr: "الألبانية", nativeName: "Shqip", flag: "🇦🇱", dir: "ltr" },
  { code: "sk", nameAr: "السلوفاكية", nativeName: "Slovenčina", flag: "🇸🇰", dir: "ltr" },
  { code: "ka", nameAr: "الجورجية", nativeName: "ქართული", flag: "🇬🇪", dir: "ltr" },
  { code: "gu", nameAr: "الغوجاراتية", nativeName: "ગુજરાતી", flag: "🇮🇳", dir: "ltr" },
  { code: "kn", nameAr: "الكنادية", nativeName: "ಕನ್ನಡ", flag: "🇮🇳", dir: "ltr" },
  { code: "my", nameAr: "البورمية", nativeName: "မြန်မာစာ", flag: "🇲🇲", dir: "ltr" },
  { code: "ml", nameAr: "الماليالامية", nativeName: "മലയാളം", flag: "🇮🇳", dir: "ltr" },
  { code: "km", nameAr: "الخميرية", nativeName: "ភាសាខ្មែរ", flag: "🇰🇭", dir: "ltr" },
  { code: "si", nameAr: "السنهالية", nativeName: "සිංහල", flag: "🇱🇰", dir: "ltr" },
  { code: "hr", nameAr: "الكرواتية", nativeName: "Hrvatski", flag: "🇭🇷", dir: "ltr" },
];

export function isGrammarLanguageSupported(code: string): boolean {
  return GRAMMAR_LANGUAGES.some((l) => l.code === code);
}

export function resolveGrammarLanguage(code: string): string {
  return isGrammarLanguageSupported(code) ? code : "en";
}

const cache = new Map<string, LanguageGrammarCurriculum>();

export async function loadLanguageGrammar(code: string): Promise<LanguageGrammarCurriculum> {
  const safeCode = resolveGrammarLanguage(code);
  const hit = cache.get(safeCode);
  if (hit) return hit;

  const base = import.meta.env.BASE_URL || "/";
  const url = `${base}grammar/${encodeURIComponent(safeCode)}.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load grammar curriculum for ${safeCode}`);
  }
  const merged = (await res.json()) as LanguageGrammarCurriculum;
  cache.set(safeCode, merged);
  return merged;
}
