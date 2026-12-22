export type RegionGroup = "arab" | "foreign";

export interface CountryInfo {
  code: string;
  nameAr: string;
  flag: string;
  group: RegionGroup;
}

export const ARAB_COUNTRY_CODES = new Set<string>([
  "IQ",
  "SA",
  "EG",
  "AE",
  "JO",
  "KW",
  "QA",
  "BH",
  "OM",
  "LB",
  "SY",
  "PS",
  "YE",
  "MA",
  "DZ",
  "TN",
  "LY",
  "SD",
  "MR",
  "SO",
  "DJ",
  "KM",
]);

export const COUNTRY_CATALOG: Record<string, CountryInfo> = {
  // Arab League Countries (22)
  IQ: { code: "IQ", nameAr: "العراق", flag: "🇮🇶", group: "arab" },
  SA: { code: "SA", nameAr: "السعودية", flag: "🇸🇦", group: "arab" },
  EG: { code: "EG", nameAr: "مصر", flag: "🇪🇬", group: "arab" },
  AE: { code: "AE", nameAr: "الإمارات", flag: "🇦🇪", group: "arab" },
  JO: { code: "JO", nameAr: "الأردن", flag: "🇯🇴", group: "arab" },
  KW: { code: "KW", nameAr: "الكويت", flag: "🇰🇼", group: "arab" },
  QA: { code: "QA", nameAr: "قطر", flag: "🇶🇦", group: "arab" },
  BH: { code: "BH", nameAr: "البحرين", flag: "🇧🇭", group: "arab" },
  OM: { code: "OM", nameAr: "عُمان", flag: "🇴🇲", group: "arab" },
  LB: { code: "LB", nameAr: "لبنان", flag: "🇱🇧", group: "arab" },
  SY: { code: "SY", nameAr: "سوريا", flag: "🇸🇾", group: "arab" },
  PS: { code: "PS", nameAr: "فلسطين", flag: "🇵🇸", group: "arab" },
  YE: { code: "YE", nameAr: "اليمن", flag: "🇾🇪", group: "arab" },
  MA: { code: "MA", nameAr: "المغرب", flag: "🇲🇦", group: "arab" },
  DZ: { code: "DZ", nameAr: "الجزائر", flag: "🇩🇿", group: "arab" },
  TN: { code: "TN", nameAr: "تونس", flag: "🇹🇳", group: "arab" },
  LY: { code: "LY", nameAr: "ليبيا", flag: "🇱🇾", group: "arab" },
  SD: { code: "SD", nameAr: "السودان", flag: "🇸🇩", group: "arab" },
  MR: { code: "MR", nameAr: "موريتانيا", flag: "🇲🇷", group: "arab" },
  SO: { code: "SO", nameAr: "الصومال", flag: "🇸🇴", group: "arab" },
  DJ: { code: "DJ", nameAr: "جيبوتي", flag: "🇩🇯", group: "arab" },
  KM: { code: "KM", nameAr: "جزر القمر", flag: "🇰🇲", group: "arab" },

  // Major International / Foreign Countries
  US: { code: "US", nameAr: "أمريكا", flag: "🇺🇸", group: "foreign" },
  GB: { code: "GB", nameAr: "بريطانيا", flag: "🇬🇧", group: "foreign" },
  CA: { code: "CA", nameAr: "كندا", flag: "🇨🇦", group: "foreign" },
  AU: { code: "AU", nameAr: "أستراليا", flag: "🇦🇺", group: "foreign" },
  DE: { code: "DE", nameAr: "ألمانيا", flag: "🇩🇪", group: "foreign" },
  FR: { code: "FR", nameAr: "فرنسا", flag: "🇫🇷", group: "foreign" },
  ES: { code: "ES", nameAr: "إسبانيا", flag: "🇪🇸", group: "foreign" },
  IT: { code: "IT", nameAr: "إيطاليا", flag: "🇮🇹", group: "foreign" },
  NL: { code: "NL", nameAr: "هولندا", flag: "🇳🇱", group: "foreign" },
  BE: { code: "BE", nameAr: "بلجيكا", flag: "🇧🇪", group: "foreign" },
  SE: { code: "SE", nameAr: "السويد", flag: "🇸🇪", group: "foreign" },
  NO: { code: "NO", nameAr: "النرويج", flag: "🇳🇴", group: "foreign" },
  DK: { code: "DK", nameAr: "الدنمارك", flag: "🇩🇰", group: "foreign" },
  FI: { code: "FI", nameAr: "فنلندا", flag: "🇫🇮", group: "foreign" },
  CH: { code: "CH", nameAr: "سويسرا", flag: "🇨🇭", group: "foreign" },
  AT: { code: "AT", nameAr: "النمسا", flag: "🇦🇹", group: "foreign" },
  PL: { code: "PL", nameAr: "بولندا", flag: "🇵🇱", group: "foreign" },
  UA: { code: "UA", nameAr: "أوكرانيا", flag: "🇺🇦", group: "foreign" },
  PT: { code: "PT", nameAr: "البرتغال", flag: "🇵🇹", group: "foreign" },
  GR: { code: "GR", nameAr: "اليونان", flag: "🇬🇷", group: "foreign" },
  RO: { code: "RO", nameAr: "رومانيا", flag: "🇷🇴", group: "foreign" },
  TR: { code: "TR", nameAr: "تركيا", flag: "🇹🇷", group: "foreign" },
  IR: { code: "IR", nameAr: "إيران", flag: "🇮🇷", group: "foreign" },
  RU: { code: "RU", nameAr: "روسيا", flag: "🇷🇺", group: "foreign" },
  IN: { code: "IN", nameAr: "الهند", flag: "🇮🇳", group: "foreign" },
  PK: { code: "PK", nameAr: "باكستان", flag: "🇵🇰", group: "foreign" },
  BD: { code: "BD", nameAr: "بنغلاديش", flag: "🇧🇩", group: "foreign" },
  AF: { code: "AF", nameAr: "أفغانستان", flag: "🇦🇫", group: "foreign" },
  ID: { code: "ID", nameAr: "إندونيسيا", flag: "🇮🇩", group: "foreign" },
  MY: { code: "MY", nameAr: "ماليزيا", flag: "🇲🇾", group: "foreign" },
  PH: { code: "PH", nameAr: "الفلبين", flag: "🇵🇭", group: "foreign" },
  TH: { code: "TH", nameAr: "تايلاند", flag: "🇹🇭", group: "foreign" },
  VN: { code: "VN", nameAr: "فيتنام", flag: "🇻🇳", group: "foreign" },
  CN: { code: "CN", nameAr: "الصين", flag: "🇨🇳", group: "foreign" },
  JP: { code: "JP", nameAr: "اليابان", flag: "🇯🇵", group: "foreign" },
  KR: { code: "KR", nameAr: "كوريا الجنوبية", flag: "🇰🇷", group: "foreign" },
  BR: { code: "BR", nameAr: "البرازيل", flag: "🇧🇷", group: "foreign" },
  MX: { code: "MX", nameAr: "المكسيك", flag: "🇲🇽", group: "foreign" },
  AR: { code: "AR", nameAr: "الأرجنتين", flag: "🇦🇷", group: "foreign" },
  CO: { code: "CO", nameAr: "كولومبيا", flag: "🇨🇴", group: "foreign" },
  ZA: { code: "ZA", nameAr: "جنوب أفريقيا", flag: "🇿🇦", group: "foreign" },
  NG: { code: "NG", nameAr: "نيجيريا", flag: "🇳🇬", group: "foreign" },
  KE: { code: "KE", nameAr: "كينيا", flag: "🇰🇪", group: "foreign" },
  NZ: { code: "NZ", nameAr: "نيوزيلندا", flag: "🇳🇿", group: "foreign" },
  IE: { code: "IE", nameAr: "أيرلندا", flag: "🇮🇪", group: "foreign" },
};

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  "Asia/Baghdad": "IQ",
  "Asia/Riyadh": "SA",
  "Africa/Cairo": "EG",
  "Asia/Dubai": "AE",
  "Asia/Amman": "JO",
  "Asia/Kuwait": "KW",
  "Asia/Qatar": "QA",
  "Asia/Bahrain": "BH",
  "Asia/Muscat": "OM",
  "Asia/Beirut": "LB",
  "Asia/Damascus": "SY",
  "Asia/Hebron": "PS",
  "Asia/Gaza": "PS",
  "Asia/Aden": "YE",
  "Africa/Casablanca": "MA",
  "Africa/Algiers": "DZ",
  "Africa/Tunis": "TN",
  "Africa/Tripoli": "LY",
  "Africa/Khartoum": "SD",
  "Africa/Nouakchott": "MR",
  "Africa/Mogadishu": "SO",
  "Africa/Djibouti": "DJ",
  "Indian/Comoro": "KM",
  "Europe/Istanbul": "TR",
  "Asia/Istanbul": "TR",
  "Asia/Tehran": "IR",
  "Europe/London": "GB",
  "Europe/Berlin": "DE",
  "Europe/Paris": "FR",
  "Europe/Madrid": "ES",
  "Europe/Rome": "IT",
  "Europe/Amsterdam": "NL",
  "Europe/Brussels": "BE",
  "Europe/Stockholm": "SE",
  "Europe/Oslo": "NO",
  "Europe/Copenhagen": "DK",
  "Europe/Helsinki": "FI",
  "Europe/Zurich": "CH",
  "Europe/Vienna": "AT",
  "Europe/Warsaw": "PL",
  "Europe/Kyiv": "UA",
  "Europe/Kiev": "UA",
  "Europe/Lisbon": "PT",
  "Europe/Athens": "GR",
  "Europe/Bucharest": "RO",
  "Europe/Moscow": "RU",
  "Europe/Dublin": "IE",
  "America/New_York": "US",
  "America/Chicago": "US",
  "America/Denver": "US",
  "America/Los_Angeles": "US",
  "America/Phoenix": "US",
  "America/Detroit": "US",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "America/Montreal": "CA",
  "America/Mexico_City": "MX",
  "America/Sao_Paulo": "BR",
  "America/Argentina/Buenos_Aires": "AR",
  "America/Bogota": "CO",
  "Asia/Kolkata": "IN",
  "Asia/Calcutta": "IN",
  "Asia/Karachi": "PK",
  "Asia/Dhaka": "BD",
  "Asia/Kabul": "AF",
  "Asia/Jakarta": "ID",
  "Asia/Kuala_Lumpur": "MY",
  "Asia/Manila": "PH",
  "Asia/Bangkok": "TH",
  "Asia/Ho_Chi_Minh": "VN",
  "Asia/Shanghai": "CN",
  "Asia/Tokyo": "JP",
  "Asia/Seoul": "KR",
  "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU",
  "Pacific/Auckland": "NZ",
  "Africa/Johannesburg": "ZA",
  "Africa/Lagos": "NG",
  "Africa/Nairobi": "KE",
};

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

function countryCodeToFlag(code: string): string {
  const clean = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) return "🌍";
  const base = 0x1f1e6;
  return String.fromCodePoint(
    base + clean.charCodeAt(0) - 65,
    base + clean.charCodeAt(1) - 65,
  );
}

export function normalizeCountryCode(raw?: string | null): string | undefined {
  if (!raw || typeof raw !== "string") return undefined;
  const clean = raw.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) return undefined;
  if (clean === "ZZ" || clean === "XX" || clean === "T1") return undefined;
  return clean;
}

export function getCountryInfo(code?: string | null): CountryInfo | null {
  const clean = normalizeCountryCode(code);
  if (!clean) return null;
  if (COUNTRY_CATALOG[clean]) return COUNTRY_CATALOG[clean];

  let nameAr = clean;
  try {
    if (typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function") {
      const dn = new Intl.DisplayNames(["ar"], { type: "region" });
      const resolved = dn.of(clean);
      if (resolved) nameAr = resolved;
    }
  } catch {
    // keep ISO code
  }

  return {
    code: clean,
    nameAr,
    flag: countryCodeToFlag(clean),
    group: ARAB_COUNTRY_CODES.has(clean) ? "arab" : "foreign",
  };
}

/**
 * Zero-network browser country detection using TimeZone + navigator.language.
 */
export function detectBrowserCountryCode(): string | undefined {
  try {
    if (typeof Intl !== "undefined" && typeof Intl.DateTimeFormat === "function") {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz && TIMEZONE_TO_COUNTRY[tz]) {
        return TIMEZONE_TO_COUNTRY[tz];
      }
    }
  } catch {
    // ignore
  }

  try {
    const langs =
      typeof navigator !== "undefined"
        ? [navigator.language, ...(navigator.languages ?? [])]
        : [];
    for (const loc of langs) {
      if (!loc || typeof loc !== "string") continue;
      const parts = loc.split(/[-_]/);
      if (parts.length >= 2) {
        const region = normalizeCountryCode(parts[parts.length - 1]);
        if (region) return region;
      }
    }
  } catch {
    // ignore
  }

  return undefined;
}

export function classifySupportThreadRegion(thread: {
  userCountry?: string;
  userName?: string;
  lastMessagePreview?: string;
}): {
  code: string;
  nameAr: string;
  flag: string;
  group: RegionGroup;
  isExactCountry: boolean;
} {
  const exact = getCountryInfo(thread.userCountry);
  if (exact) {
    return {
      code: exact.code,
      nameAr: exact.nameAr,
      flag: exact.flag,
      group: exact.group,
      isExactCountry: true,
    };
  }

  // Fallback for legacy threads sent before country tracking: infer Arab vs Foreign from message/name script
  const sample = `${thread.lastMessagePreview ?? ""} ${thread.userName ?? ""}`;
  if (ARABIC_SCRIPT_RE.test(sample)) {
    return {
      code: "ARAB_OTHER",
      nameAr: "عربي (غير محدد)",
      flag: "🌍",
      group: "arab",
      isExactCountry: false,
    };
  }

  return {
    code: "INTL_OTHER",
    nameAr: "دولي (غير محدد)",
    flag: "🌐",
    group: "foreign",
    isExactCountry: false,
  };
}

export interface SpeakerLanguageClassification {
  group: RegionGroup;
  langCode: string;
  langNameAr: string;
}

const PERSIAN_URDU_CHARS_RE = /[پچژگٹڈڑںے]/;
const CYRILLIC_RE = /[\u0400-\u04FF]/;
const JAPANESE_RE = /[\u3040-\u30FF]/;
const KOREAN_RE = /[\uAC00-\uD7AF]/;
const CHINESE_RE = /[\u4E00-\u9FFF]/;
const DEVANAGARI_RE = /[\u0900-\u097F]/;
const TURKISH_RE = /[ğĞşŞıİ]|\b(merhaba|selam|teşekkür|yardım|sorun|lütfen)\b/i;
const FRENCH_RE = /[éèêëàâùûçœæ]|\b(bonjour|merci|salut|problème|aide|svp)\b/i;
const SPANISH_RE = /[ñÑ¿¡]|\b(hola|gracias|ayuda|problema|por favor)\b/i;
const GERMAN_RE = /[äöüßÄÖÜ]|\b(hallo|danke|hilfe|bitte|problem)\b/i;
const LATIN_RE = /[a-zA-Z]{2,}/;

const COUNTRY_DEFAULT_LANG: Record<string, { code: string; nameAr: string }> = {
  TR: { code: "tr", nameAr: "التركية" },
  FR: { code: "fr", nameAr: "الفرنسية" },
  DE: { code: "de", nameAr: "الألمانية" },
  AT: { code: "de", nameAr: "الألمانية" },
  CH: { code: "de", nameAr: "الألمانية" },
  ES: { code: "es", nameAr: "الإسبانية" },
  MX: { code: "es", nameAr: "الإسبانية" },
  AR: { code: "es", nameAr: "الإسبانية" },
  CO: { code: "es", nameAr: "الإسبانية" },
  IT: { code: "it", nameAr: "الإيطالية" },
  RU: { code: "ru", nameAr: "الروسية" },
  UA: { code: "uk", nameAr: "الأوكرانية" },
  IR: { code: "fa", nameAr: "الفارسية" },
  PK: { code: "ur", nameAr: "الأردية" },
  IN: { code: "hi", nameAr: "الهندية" },
  CN: { code: "zh", nameAr: "الصينية" },
  JP: { code: "ja", nameAr: "اليابانية" },
  KR: { code: "ko", nameAr: "الكورية" },
  BR: { code: "pt", nameAr: "البرتغالية" },
  PT: { code: "pt", nameAr: "البرتغالية" },
  ID: { code: "id", nameAr: "الإندونيسية" },
  MY: { code: "ms", nameAr: "الملايوية" },
};

/**
 * Classifies a support thread by the user's actual speaking language (Arabic vs Foreign)
 * without any network or AI calls.
 */
export function classifySupportSpeakerLanguage(thread: {
  lastMessagePreview?: string;
  userName?: string;
  userCountry?: string;
}): SpeakerLanguageClassification {
  const rawPreview = (thread.lastMessagePreview ?? "")
    .replace("📷 صورة مرفقة", "")
    .replace("رسالة جديدة", "")
    .trim();

  if (rawPreview) {
    if (PERSIAN_URDU_CHARS_RE.test(rawPreview) && !/[ةإأؤئ]/.test(rawPreview)) {
      return { group: "foreign", langCode: "fa", langNameAr: "الفارسية" };
    }
    if (ARABIC_SCRIPT_RE.test(rawPreview)) {
      return { group: "arab", langCode: "ar", langNameAr: "العربية" };
    }
    if (CYRILLIC_RE.test(rawPreview)) {
      return { group: "foreign", langCode: "ru", langNameAr: "الروسية" };
    }
    if (JAPANESE_RE.test(rawPreview)) {
      return { group: "foreign", langCode: "ja", langNameAr: "اليابانية" };
    }
    if (KOREAN_RE.test(rawPreview)) {
      return { group: "foreign", langCode: "ko", langNameAr: "الكورية" };
    }
    if (CHINESE_RE.test(rawPreview)) {
      return { group: "foreign", langCode: "zh", langNameAr: "الصينية" };
    }
    if (DEVANAGARI_RE.test(rawPreview)) {
      return { group: "foreign", langCode: "hi", langNameAr: "الهندية" };
    }
    if (TURKISH_RE.test(rawPreview)) {
      return { group: "foreign", langCode: "tr", langNameAr: "التركية" };
    }
    if (FRENCH_RE.test(rawPreview)) {
      return { group: "foreign", langCode: "fr", langNameAr: "الفرنسية" };
    }
    if (SPANISH_RE.test(rawPreview)) {
      return { group: "foreign", langCode: "es", langNameAr: "الإسبانية" };
    }
    if (GERMAN_RE.test(rawPreview)) {
      return { group: "foreign", langCode: "de", langNameAr: "الألمانية" };
    }
    if (LATIN_RE.test(rawPreview)) {
      return { group: "foreign", langCode: "en", langNameAr: "الإنجليزية" };
    }
  }

  // Fallback for image-only messages: check username script or country
  if (thread.userName && ARABIC_SCRIPT_RE.test(thread.userName)) {
    return { group: "arab", langCode: "ar", langNameAr: "العربية" };
  }
  const country = normalizeCountryCode(thread.userCountry);
  if (country) {
    if (ARAB_COUNTRY_CODES.has(country)) {
      return { group: "arab", langCode: "ar", langNameAr: "العربية" };
    }
    const mapped = COUNTRY_DEFAULT_LANG[country];
    if (mapped) {
      return { group: "foreign", langCode: mapped.code, langNameAr: mapped.nameAr };
    }
    return { group: "foreign", langCode: "en", langNameAr: "الإنجليزية" };
  }

  return { group: "arab", langCode: "ar", langNameAr: "العربية" };
}

