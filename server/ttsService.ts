import { GoogleGenAI } from "@google/genai";
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";

export interface TtsAudioResult {
  buffer: Buffer;
  contentType: string;
}

export type TtsVoiceId = "m1" | "m2" | "m3" | "f1" | "f2" | "f3";
export type TtsVoiceInput = TtsVoiceId | "a" | "b";

interface EdgeVoiceSpec {
  voice: string;
  pitch: string;
}

const VALID_VOICE_IDS = new Set<string>(["m1", "m2", "m3", "f1", "f2", "f3"]);

export function normalizeTtsVoiceId(raw?: string): TtsVoiceId {
  const clean = (raw ?? "").trim().toLowerCase();
  if (VALID_VOICE_IDS.has(clean)) return clean as TtsVoiceId;
  if (clean === "b") return "f1";
  return "m1";
}

const VOICE_MAP_BY_LANG: Record<string, Record<TtsVoiceId, EdgeVoiceSpec>> = {
  en: {
    m1: { voice: "en-US-AndrewMultilingualNeural", pitch: "+0Hz" },
    m2: { voice: "en-US-BrianMultilingualNeural", pitch: "+0Hz" },
    m3: { voice: "en-US-ChristopherNeural", pitch: "+0Hz" },
    f1: { voice: "en-US-AvaMultilingualNeural", pitch: "+0Hz" },
    f2: { voice: "en-US-AriaNeural", pitch: "+0Hz" },
    f3: { voice: "en-US-JennyNeural", pitch: "+0Hz" },
  },
  "en-gb": {
    m1: { voice: "en-GB-OliverNeural", pitch: "+0Hz" },
    m2: { voice: "en-GB-RyanNeural", pitch: "+0Hz" },
    m3: { voice: "en-GB-ThomasNeural", pitch: "+0Hz" },
    f1: { voice: "en-GB-SoniaNeural", pitch: "+0Hz" },
    f2: { voice: "en-GB-LibbyNeural", pitch: "+0Hz" },
    f3: { voice: "en-GB-MaisieNeural", pitch: "+0Hz" },
  },
  es: {
    m1: { voice: "es-ES-AlvaroNeural", pitch: "+0Hz" },
    m2: { voice: "es-MX-JorgeNeural", pitch: "+0Hz" },
    m3: { voice: "es-AR-TomasNeural", pitch: "+0Hz" },
    f1: { voice: "es-ES-ElviraNeural", pitch: "+0Hz" },
    f2: { voice: "es-ES-XimenaNeural", pitch: "+0Hz" },
    f3: { voice: "es-MX-DaliaNeural", pitch: "+0Hz" },
  },
  fr: {
    m1: { voice: "fr-FR-HenriNeural", pitch: "+0Hz" },
    m2: { voice: "fr-FR-YvesNeural", pitch: "+0Hz" },
    m3: { voice: "fr-CA-AntoineNeural", pitch: "+0Hz" },
    f1: { voice: "fr-FR-DeniseNeural", pitch: "+0Hz" },
    f2: { voice: "fr-FR-EloiseNeural", pitch: "+0Hz" },
    f3: { voice: "fr-FR-VivienneMultilingualNeural", pitch: "+0Hz" },
  },
  de: {
    m1: { voice: "de-DE-ChristophNeural", pitch: "+0Hz" },
    m2: { voice: "de-DE-ConradNeural", pitch: "+0Hz" },
    m3: { voice: "de-AT-JonasNeural", pitch: "+0Hz" },
    f1: { voice: "de-DE-KatjaNeural", pitch: "+0Hz" },
    f2: { voice: "de-DE-TanjaNeural", pitch: "+0Hz" },
    f3: { voice: "de-AT-IngridNeural", pitch: "+0Hz" },
  },
  it: {
    m1: { voice: "it-IT-DiegoNeural", pitch: "+0Hz" },
    m2: { voice: "it-IT-GiuseppeMultilingualNeural", pitch: "+0Hz" },
    m3: { voice: "it-IT-DiegoNeural", pitch: "+0Hz" },
    f1: { voice: "it-IT-ElsaNeural", pitch: "+0Hz" },
    f2: { voice: "it-IT-IsabellaNeural", pitch: "+0Hz" },
    f3: { voice: "it-IT-ElsaNeural", pitch: "+0Hz" },
  },
  zh: {
    m1: { voice: "zh-CN-YunjianNeural", pitch: "+0Hz" },
    m2: { voice: "zh-CN-YunxiNeural", pitch: "+0Hz" },
    m3: { voice: "zh-CN-YunyangNeural", pitch: "+0Hz" },
    f1: { voice: "zh-CN-XiaoxiaoNeural", pitch: "+0Hz" },
    f2: { voice: "zh-CN-XiaoyiNeural", pitch: "+0Hz" },
    f3: { voice: "zh-CN-XiaoxiaoNeural", pitch: "+0Hz" },
  },
  ko: {
    m1: { voice: "ko-KR-HyunsuMultilingualNeural", pitch: "+0Hz" },
    m2: { voice: "ko-KR-InJoonNeural", pitch: "+0Hz" },
    m3: { voice: "ko-KR-HyunsuMultilingualNeural", pitch: "+0Hz" },
    f1: { voice: "ko-KR-SunHiNeural", pitch: "+0Hz" },
    f2: { voice: "ko-KR-SunHiNeural", pitch: "+0Hz" },
    f3: { voice: "ko-KR-SunHiNeural", pitch: "+0Hz" },
  },
  ja: {
    m1: { voice: "ja-JP-KeitaNeural", pitch: "+0Hz" },
    m2: { voice: "ja-JP-KeitaNeural", pitch: "+0Hz" },
    m3: { voice: "ja-JP-KeitaNeural", pitch: "+0Hz" },
    f1: { voice: "ja-JP-NanamiNeural", pitch: "+0Hz" },
    f2: { voice: "ja-JP-NanamiNeural", pitch: "+0Hz" },
    f3: { voice: "ja-JP-NanamiNeural", pitch: "+0Hz" },
  },
  ru: {
    m1: { voice: "ru-RU-DmitryNeural", pitch: "+0Hz" },
    m2: { voice: "ru-RU-DmitryNeural", pitch: "+0Hz" },
    m3: { voice: "ru-RU-DmitryNeural", pitch: "+0Hz" },
    f1: { voice: "ru-RU-SvetlanaNeural", pitch: "+0Hz" },
    f2: { voice: "ru-RU-SvetlanaNeural", pitch: "+0Hz" },
    f3: { voice: "ru-RU-SvetlanaNeural", pitch: "+0Hz" },
  },
  tr: {
    m1: { voice: "tr-TR-AhmetNeural", pitch: "+0Hz" },
    m2: { voice: "tr-TR-AhmetNeural", pitch: "+0Hz" },
    m3: { voice: "tr-TR-AhmetNeural", pitch: "+0Hz" },
    f1: { voice: "tr-TR-EmelNeural", pitch: "+0Hz" },
    f2: { voice: "tr-TR-EmelNeural", pitch: "+0Hz" },
    f3: { voice: "tr-TR-EmelNeural", pitch: "+0Hz" },
  },
  fa: {
    m1: { voice: "fa-IR-FaridNeural", pitch: "+0Hz" },
    m2: { voice: "fa-IR-FaridNeural", pitch: "+0Hz" },
    m3: { voice: "fa-IR-FaridNeural", pitch: "+0Hz" },
    f1: { voice: "fa-IR-DilaraNeural", pitch: "+0Hz" },
    f2: { voice: "fa-IR-DilaraNeural", pitch: "+0Hz" },
    f3: { voice: "fa-IR-DilaraNeural", pitch: "+0Hz" },
  },
  ar: {
    m1: { voice: "ar-SA-HamedNeural", pitch: "+0Hz" },
    m2: { voice: "ar-EG-ShakirNeural", pitch: "+0Hz" },
    m3: { voice: "ar-AE-HamdanNeural", pitch: "+0Hz" },
    f1: { voice: "ar-SA-ZariyahNeural", pitch: "+0Hz" },
    f2: { voice: "ar-EG-SalmaNeural", pitch: "+0Hz" },
    f3: { voice: "ar-AE-FatimaNeural", pitch: "+0Hz" },
  },
  pt: {
    m1: { voice: "pt-BR-AntonioNeural", pitch: "+0Hz" },
    m2: { voice: "pt-PT-DuarteNeural", pitch: "+0Hz" },
    m3: { voice: "pt-BR-AntonioNeural", pitch: "+0Hz" },
    f1: { voice: "pt-BR-FranciscaNeural", pitch: "+0Hz" },
    f2: { voice: "pt-PT-RaquelNeural", pitch: "+0Hz" },
    f3: { voice: "pt-BR-FranciscaNeural", pitch: "+0Hz" },
  },
  hi: {
    m1: { voice: "hi-IN-MadhurNeural", pitch: "+0Hz" },
    m2: { voice: "hi-IN-MadhurNeural", pitch: "+0Hz" },
    m3: { voice: "hi-IN-MadhurNeural", pitch: "+0Hz" },
    f1: { voice: "hi-IN-SwaraNeural", pitch: "+0Hz" },
    f2: { voice: "hi-IN-SwaraNeural", pitch: "+0Hz" },
    f3: { voice: "hi-IN-SwaraNeural", pitch: "+0Hz" },
  },
  ur: {
    m1: { voice: "ur-PK-AsadNeural", pitch: "+0Hz" },
    m2: { voice: "ur-PK-AsadNeural", pitch: "+0Hz" },
    m3: { voice: "ur-PK-AsadNeural", pitch: "+0Hz" },
    f1: { voice: "ur-PK-UzmaNeural", pitch: "+0Hz" },
    f2: { voice: "ur-PK-UzmaNeural", pitch: "+0Hz" },
    f3: { voice: "ur-PK-UzmaNeural", pitch: "+0Hz" },
  },
  id: {
    m1: { voice: "id-ID-ArdiNeural", pitch: "+0Hz" },
    m2: { voice: "id-ID-ArdiNeural", pitch: "+0Hz" },
    m3: { voice: "id-ID-ArdiNeural", pitch: "+0Hz" },
    f1: { voice: "id-ID-GadisNeural", pitch: "+0Hz" },
    f2: { voice: "id-ID-GadisNeural", pitch: "+0Hz" },
    f3: { voice: "id-ID-GadisNeural", pitch: "+0Hz" },
  },
  bn: {
    m1: { voice: "bn-BD-PradeepNeural", pitch: "+0Hz" },
    m2: { voice: "bn-BD-PradeepNeural", pitch: "+0Hz" },
    m3: { voice: "bn-BD-PradeepNeural", pitch: "+0Hz" },
    f1: { voice: "bn-BD-NabanitaNeural", pitch: "+0Hz" },
    f2: { voice: "bn-BD-NabanitaNeural", pitch: "+0Hz" },
    f3: { voice: "bn-BD-NabanitaNeural", pitch: "+0Hz" },
  },
  vi: {
    m1: { voice: "vi-VN-NamMinhNeural", pitch: "+0Hz" },
    m2: { voice: "vi-VN-NamMinhNeural", pitch: "+0Hz" },
    m3: { voice: "vi-VN-NamMinhNeural", pitch: "+0Hz" },
    f1: { voice: "vi-VN-HoaiMyNeural", pitch: "+0Hz" },
    f2: { voice: "vi-VN-HoaiMyNeural", pitch: "+0Hz" },
    f3: { voice: "vi-VN-HoaiMyNeural", pitch: "+0Hz" },
  },
  sw: {
    m1: { voice: "sw-KE-RafikiNeural", pitch: "+0Hz" },
    m2: { voice: "sw-KE-RafikiNeural", pitch: "+0Hz" },
    m3: { voice: "sw-KE-RafikiNeural", pitch: "+0Hz" },
    f1: { voice: "sw-KE-ZuriNeural", pitch: "+0Hz" },
    f2: { voice: "sw-KE-ZuriNeural", pitch: "+0Hz" },
    f3: { voice: "sw-KE-ZuriNeural", pitch: "+0Hz" },
  },
  tl: {
    m1: { voice: "fil-PH-AngeloNeural", pitch: "+0Hz" },
    m2: { voice: "fil-PH-AngeloNeural", pitch: "+0Hz" },
    m3: { voice: "fil-PH-AngeloNeural", pitch: "+0Hz" },
    f1: { voice: "fil-PH-BlessicaNeural", pitch: "+0Hz" },
    f2: { voice: "fil-PH-BlessicaNeural", pitch: "+0Hz" },
    f3: { voice: "fil-PH-BlessicaNeural", pitch: "+0Hz" },
  },
  nl: {
    m1: { voice: "nl-NL-MaartenNeural", pitch: "+0Hz" },
    m2: { voice: "nl-NL-MaartenNeural", pitch: "+0Hz" },
    m3: { voice: "nl-NL-MaartenNeural", pitch: "+0Hz" },
    f1: { voice: "nl-NL-ColetteNeural", pitch: "+0Hz" },
    f2: { voice: "nl-NL-FennaNeural", pitch: "+0Hz" },
    f3: { voice: "nl-NL-ColetteNeural", pitch: "+0Hz" },
  },
  sv: {
    m1: { voice: "sv-SE-MattiasNeural", pitch: "+0Hz" },
    m2: { voice: "sv-SE-MattiasNeural", pitch: "+0Hz" },
    m3: { voice: "sv-SE-MattiasNeural", pitch: "+0Hz" },
    f1: { voice: "sv-SE-SofieNeural", pitch: "+0Hz" },
    f2: { voice: "sv-SE-HilleviNeural", pitch: "+0Hz" },
    f3: { voice: "sv-SE-SofieNeural", pitch: "+0Hz" },
  },
  pl: {
    m1: { voice: "pl-PL-MarekNeural", pitch: "+0Hz" },
    m2: { voice: "pl-PL-MarekNeural", pitch: "+0Hz" },
    m3: { voice: "pl-PL-MarekNeural", pitch: "+0Hz" },
    f1: { voice: "pl-PL-ZofiaNeural", pitch: "+0Hz" },
    f2: { voice: "pl-PL-AgnieszkaNeural", pitch: "+0Hz" },
    f3: { voice: "pl-PL-ZofiaNeural", pitch: "+0Hz" },
  },
  el: {
    m1: { voice: "el-GR-NestorasNeural", pitch: "+0Hz" },
    m2: { voice: "el-GR-NestorasNeural", pitch: "+0Hz" },
    m3: { voice: "el-GR-NestorasNeural", pitch: "+0Hz" },
    f1: { voice: "el-GR-AthinaNeural", pitch: "+0Hz" },
    f2: { voice: "el-GR-AthinaNeural", pitch: "+0Hz" },
    f3: { voice: "el-GR-AthinaNeural", pitch: "+0Hz" },
  },
  uk: {
    m1: { voice: "uk-UA-OstapNeural", pitch: "+0Hz" },
    m2: { voice: "uk-UA-OstapNeural", pitch: "+0Hz" },
    m3: { voice: "uk-UA-OstapNeural", pitch: "+0Hz" },
    f1: { voice: "uk-UA-PolinaNeural", pitch: "+0Hz" },
    f2: { voice: "uk-UA-PolinaNeural", pitch: "+0Hz" },
    f3: { voice: "uk-UA-PolinaNeural", pitch: "+0Hz" },
  },
  ro: {
    m1: { voice: "ro-RO-EmilNeural", pitch: "+0Hz" },
    m2: { voice: "ro-RO-EmilNeural", pitch: "+0Hz" },
    m3: { voice: "ro-RO-EmilNeural", pitch: "+0Hz" },
    f1: { voice: "ro-RO-AlinaNeural", pitch: "+0Hz" },
    f2: { voice: "ro-RO-AlinaNeural", pitch: "+0Hz" },
    f3: { voice: "ro-RO-AlinaNeural", pitch: "+0Hz" },
  },
  th: {
    m1: { voice: "th-TH-NiwatNeural", pitch: "+0Hz" },
    m2: { voice: "th-TH-NiwatNeural", pitch: "+0Hz" },
    m3: { voice: "th-TH-NiwatNeural", pitch: "+0Hz" },
    f1: { voice: "th-TH-PremwadeeNeural", pitch: "+0Hz" },
    f2: { voice: "th-TH-AcharaNeural", pitch: "+0Hz" },
    f3: { voice: "th-TH-PremwadeeNeural", pitch: "+0Hz" },
  },
  ms: {
    m1: { voice: "ms-MY-OsmanNeural", pitch: "+0Hz" },
    m2: { voice: "ms-MY-OsmanNeural", pitch: "+0Hz" },
    m3: { voice: "ms-MY-OsmanNeural", pitch: "+0Hz" },
    f1: { voice: "ms-MY-YasminNeural", pitch: "+0Hz" },
    f2: { voice: "ms-MY-YasminNeural", pitch: "+0Hz" },
    f3: { voice: "ms-MY-YasminNeural", pitch: "+0Hz" },
  },
  no: {
    m1: { voice: "nb-NO-FinnNeural", pitch: "+0Hz" },
    m2: { voice: "nb-NO-FinnNeural", pitch: "+0Hz" },
    m3: { voice: "nb-NO-FinnNeural", pitch: "+0Hz" },
    f1: { voice: "nb-NO-PernilleNeural", pitch: "+0Hz" },
    f2: { voice: "nb-NO-PernilleNeural", pitch: "+0Hz" },
    f3: { voice: "nb-NO-PernilleNeural", pitch: "+0Hz" },
  },
  da: {
    m1: { voice: "da-DK-JeppeNeural", pitch: "+0Hz" },
    m2: { voice: "da-DK-JeppeNeural", pitch: "+0Hz" },
    m3: { voice: "da-DK-JeppeNeural", pitch: "+0Hz" },
    f1: { voice: "da-DK-ChristelNeural", pitch: "+0Hz" },
    f2: { voice: "da-DK-ChristelNeural", pitch: "+0Hz" },
    f3: { voice: "da-DK-ChristelNeural", pitch: "+0Hz" },
  },
  fi: {
    m1: { voice: "fi-FI-HarriNeural", pitch: "+0Hz" },
    m2: { voice: "fi-FI-HarriNeural", pitch: "+0Hz" },
    m3: { voice: "fi-FI-HarriNeural", pitch: "+0Hz" },
    f1: { voice: "fi-FI-NooraNeural", pitch: "+0Hz" },
    f2: { voice: "fi-FI-NooraNeural", pitch: "+0Hz" },
    f3: { voice: "fi-FI-NooraNeural", pitch: "+0Hz" },
  },
  cs: {
    m1: { voice: "cs-CZ-AntoninNeural", pitch: "+0Hz" },
    m2: { voice: "cs-CZ-AntoninNeural", pitch: "+0Hz" },
    m3: { voice: "cs-CZ-AntoninNeural", pitch: "+0Hz" },
    f1: { voice: "cs-CZ-VlastaNeural", pitch: "+0Hz" },
    f2: { voice: "cs-CZ-VlastaNeural", pitch: "+0Hz" },
    f3: { voice: "cs-CZ-VlastaNeural", pitch: "+0Hz" },
  },
  hu: {
    m1: { voice: "hu-HU-TamasNeural", pitch: "+0Hz" },
    m2: { voice: "hu-HU-TamasNeural", pitch: "+0Hz" },
    m3: { voice: "hu-HU-TamasNeural", pitch: "+0Hz" },
    f1: { voice: "hu-HU-NoemiNeural", pitch: "+0Hz" },
    f2: { voice: "hu-HU-NoemiNeural", pitch: "+0Hz" },
    f3: { voice: "hu-HU-NoemiNeural", pitch: "+0Hz" },
  },
  az: {
    m1: { voice: "az-AZ-BabekNeural", pitch: "+0Hz" },
    m2: { voice: "az-AZ-BabekNeural", pitch: "+0Hz" },
    m3: { voice: "az-AZ-BabekNeural", pitch: "+0Hz" },
    f1: { voice: "az-AZ-BanuNeural", pitch: "+0Hz" },
    f2: { voice: "az-AZ-BanuNeural", pitch: "+0Hz" },
    f3: { voice: "az-AZ-BanuNeural", pitch: "+0Hz" },
  },
  uz: {
    m1: { voice: "uz-UZ-SardorNeural", pitch: "+0Hz" },
    m2: { voice: "uz-UZ-SardorNeural", pitch: "+0Hz" },
    m3: { voice: "uz-UZ-SardorNeural", pitch: "+0Hz" },
    f1: { voice: "uz-UZ-MadinaNeural", pitch: "+0Hz" },
    f2: { voice: "uz-UZ-MadinaNeural", pitch: "+0Hz" },
    f3: { voice: "uz-UZ-MadinaNeural", pitch: "+0Hz" },
  },
  kk: {
    m1: { voice: "kk-KZ-DauletNeural", pitch: "+0Hz" },
    m2: { voice: "kk-KZ-DauletNeural", pitch: "+0Hz" },
    m3: { voice: "kk-KZ-DauletNeural", pitch: "+0Hz" },
    f1: { voice: "kk-KZ-AigulNeural", pitch: "+0Hz" },
    f2: { voice: "kk-KZ-AigulNeural", pitch: "+0Hz" },
    f3: { voice: "kk-KZ-AigulNeural", pitch: "+0Hz" },
  },
  ps: {
    m1: { voice: "ps-AF-GulNawazNeural", pitch: "+0Hz" },
    m2: { voice: "ps-AF-GulNawazNeural", pitch: "+0Hz" },
    m3: { voice: "ps-AF-GulNawazNeural", pitch: "+0Hz" },
    f1: { voice: "ps-AF-LatifaNeural", pitch: "+0Hz" },
    f2: { voice: "ps-AF-LatifaNeural", pitch: "+0Hz" },
    f3: { voice: "ps-AF-LatifaNeural", pitch: "+0Hz" },
  },
  am: {
    m1: { voice: "am-ET-AmehaNeural", pitch: "+0Hz" },
    m2: { voice: "am-ET-AmehaNeural", pitch: "+0Hz" },
    m3: { voice: "am-ET-AmehaNeural", pitch: "+0Hz" },
    f1: { voice: "am-ET-MekdesNeural", pitch: "+0Hz" },
    f2: { voice: "am-ET-MekdesNeural", pitch: "+0Hz" },
    f3: { voice: "am-ET-MekdesNeural", pitch: "+0Hz" },
  },
  ta: {
    m1: { voice: "ta-IN-ValluvarNeural", pitch: "+0Hz" },
    m2: { voice: "ta-IN-ValluvarNeural", pitch: "+0Hz" },
    m3: { voice: "ta-IN-ValluvarNeural", pitch: "+0Hz" },
    f1: { voice: "ta-IN-PallaviNeural", pitch: "+0Hz" },
    f2: { voice: "ta-IN-PallaviNeural", pitch: "+0Hz" },
    f3: { voice: "ta-IN-PallaviNeural", pitch: "+0Hz" },
  },
  mr: {
    m1: { voice: "mr-IN-ManoharNeural", pitch: "+0Hz" },
    m2: { voice: "mr-IN-ManoharNeural", pitch: "+0Hz" },
    m3: { voice: "mr-IN-ManoharNeural", pitch: "+0Hz" },
    f1: { voice: "mr-IN-AarohiNeural", pitch: "+0Hz" },
    f2: { voice: "mr-IN-AarohiNeural", pitch: "+0Hz" },
    f3: { voice: "mr-IN-AarohiNeural", pitch: "+0Hz" },
  },
  te: {
    m1: { voice: "te-IN-MohanNeural", pitch: "+0Hz" },
    m2: { voice: "te-IN-MohanNeural", pitch: "+0Hz" },
    m3: { voice: "te-IN-MohanNeural", pitch: "+0Hz" },
    f1: { voice: "te-IN-ShrutiNeural", pitch: "+0Hz" },
    f2: { voice: "te-IN-ShrutiNeural", pitch: "+0Hz" },
    f3: { voice: "te-IN-ShrutiNeural", pitch: "+0Hz" },
  },
  ne: {
    m1: { voice: "ne-NP-SagarNeural", pitch: "+0Hz" },
    m2: { voice: "ne-NP-SagarNeural", pitch: "+0Hz" },
    m3: { voice: "ne-NP-SagarNeural", pitch: "+0Hz" },
    f1: { voice: "ne-NP-HemkalaNeural", pitch: "+0Hz" },
    f2: { voice: "ne-NP-HemkalaNeural", pitch: "+0Hz" },
    f3: { voice: "ne-NP-HemkalaNeural", pitch: "+0Hz" },
  },
  zu: {
    m1: { voice: "zu-ZA-ThembaNeural", pitch: "+0Hz" },
    m2: { voice: "zu-ZA-ThembaNeural", pitch: "+0Hz" },
    m3: { voice: "zu-ZA-ThembaNeural", pitch: "+0Hz" },
    f1: { voice: "zu-ZA-ThandoNeural", pitch: "+0Hz" },
    f2: { voice: "zu-ZA-ThandoNeural", pitch: "+0Hz" },
    f3: { voice: "zu-ZA-ThandoNeural", pitch: "+0Hz" },
  },
  so: {
    m1: { voice: "so-SO-MuuseNeural", pitch: "+0Hz" },
    m2: { voice: "so-SO-MuuseNeural", pitch: "+0Hz" },
    m3: { voice: "so-SO-MuuseNeural", pitch: "+0Hz" },
    f1: { voice: "so-SO-UbaxNeural", pitch: "+0Hz" },
    f2: { voice: "so-SO-UbaxNeural", pitch: "+0Hz" },
    f3: { voice: "so-SO-UbaxNeural", pitch: "+0Hz" },
  },
  af: {
    m1: { voice: "af-ZA-WillemNeural", pitch: "+0Hz" },
    m2: { voice: "af-ZA-WillemNeural", pitch: "+0Hz" },
    m3: { voice: "af-ZA-WillemNeural", pitch: "+0Hz" },
    f1: { voice: "af-ZA-AdriNeural", pitch: "+0Hz" },
    f2: { voice: "af-ZA-AdriNeural", pitch: "+0Hz" },
    f3: { voice: "af-ZA-AdriNeural", pitch: "+0Hz" },
  },
  sr: {
    m1: { voice: "sr-RS-NicholasNeural", pitch: "+0Hz" },
    m2: { voice: "sr-RS-NicholasNeural", pitch: "+0Hz" },
    m3: { voice: "sr-RS-NicholasNeural", pitch: "+0Hz" },
    f1: { voice: "sr-RS-SophieNeural", pitch: "+0Hz" },
    f2: { voice: "sr-RS-SophieNeural", pitch: "+0Hz" },
    f3: { voice: "sr-RS-SophieNeural", pitch: "+0Hz" },
  },
  bg: {
    m1: { voice: "bg-BG-BorislavNeural", pitch: "+0Hz" },
    m2: { voice: "bg-BG-BorislavNeural", pitch: "+0Hz" },
    m3: { voice: "bg-BG-BorislavNeural", pitch: "+0Hz" },
    f1: { voice: "bg-BG-KalinaNeural", pitch: "+0Hz" },
    f2: { voice: "bg-BG-KalinaNeural", pitch: "+0Hz" },
    f3: { voice: "bg-BG-KalinaNeural", pitch: "+0Hz" },
  },
  sq: {
    m1: { voice: "sq-AL-IlirNeural", pitch: "+0Hz" },
    m2: { voice: "sq-AL-IlirNeural", pitch: "+0Hz" },
    m3: { voice: "sq-AL-IlirNeural", pitch: "+0Hz" },
    f1: { voice: "sq-AL-AnilaNeural", pitch: "+0Hz" },
    f2: { voice: "sq-AL-AnilaNeural", pitch: "+0Hz" },
    f3: { voice: "sq-AL-AnilaNeural", pitch: "+0Hz" },
  },
  sk: {
    m1: { voice: "sk-SK-LukasNeural", pitch: "+0Hz" },
    m2: { voice: "sk-SK-LukasNeural", pitch: "+0Hz" },
    m3: { voice: "sk-SK-LukasNeural", pitch: "+0Hz" },
    f1: { voice: "sk-SK-ViktoriaNeural", pitch: "+0Hz" },
    f2: { voice: "sk-SK-ViktoriaNeural", pitch: "+0Hz" },
    f3: { voice: "sk-SK-ViktoriaNeural", pitch: "+0Hz" },
  },
  ka: {
    m1: { voice: "ka-GE-GiorgiNeural", pitch: "+0Hz" },
    m2: { voice: "ka-GE-GiorgiNeural", pitch: "+0Hz" },
    m3: { voice: "ka-GE-GiorgiNeural", pitch: "+0Hz" },
    f1: { voice: "ka-GE-EkaNeural", pitch: "+0Hz" },
    f2: { voice: "ka-GE-EkaNeural", pitch: "+0Hz" },
    f3: { voice: "ka-GE-EkaNeural", pitch: "+0Hz" },
  },
  pcm: {
    m1: { voice: "en-NG-AbeoNeural", pitch: "+0Hz" },
    m2: { voice: "en-NG-AbeoNeural", pitch: "+0Hz" },
    m3: { voice: "en-NG-AbeoNeural", pitch: "+0Hz" },
    f1: { voice: "en-NG-EzinneNeural", pitch: "+0Hz" },
    f2: { voice: "en-NG-EzinneNeural", pitch: "+0Hz" },
    f3: { voice: "en-NG-EzinneNeural", pitch: "+0Hz" },
  },
  yue: {
    m1: { voice: "zh-HK-WanLungNeural", pitch: "+0Hz" },
    m2: { voice: "zh-HK-WanLungNeural", pitch: "+0Hz" },
    m3: { voice: "zh-HK-WanLungNeural", pitch: "+0Hz" },
    f1: { voice: "zh-HK-HiuMaanNeural", pitch: "+0Hz" },
    f2: { voice: "zh-HK-HiuGaaiNeural", pitch: "+0Hz" },
    f3: { voice: "zh-HK-HiuMaanNeural", pitch: "+0Hz" },
  },
  gu: {
    m1: { voice: "gu-IN-NiranjanNeural", pitch: "+0Hz" },
    m2: { voice: "gu-IN-NiranjanNeural", pitch: "+0Hz" },
    m3: { voice: "gu-IN-NiranjanNeural", pitch: "+0Hz" },
    f1: { voice: "gu-IN-DhwaniNeural", pitch: "+0Hz" },
    f2: { voice: "gu-IN-DhwaniNeural", pitch: "+0Hz" },
    f3: { voice: "gu-IN-DhwaniNeural", pitch: "+0Hz" },
  },
  kn: {
    m1: { voice: "kn-IN-GaganNeural", pitch: "+0Hz" },
    m2: { voice: "kn-IN-GaganNeural", pitch: "+0Hz" },
    m3: { voice: "kn-IN-GaganNeural", pitch: "+0Hz" },
    f1: { voice: "kn-IN-SapnaNeural", pitch: "+0Hz" },
    f2: { voice: "kn-IN-SapnaNeural", pitch: "+0Hz" },
    f3: { voice: "kn-IN-SapnaNeural", pitch: "+0Hz" },
  },
  my: {
    m1: { voice: "my-MM-ThihaNeural", pitch: "+0Hz" },
    m2: { voice: "my-MM-ThihaNeural", pitch: "+0Hz" },
    m3: { voice: "my-MM-ThihaNeural", pitch: "+0Hz" },
    f1: { voice: "my-MM-NilarNeural", pitch: "+0Hz" },
    f2: { voice: "my-MM-NilarNeural", pitch: "+0Hz" },
    f3: { voice: "my-MM-NilarNeural", pitch: "+0Hz" },
  },
  ml: {
    m1: { voice: "ml-IN-MidhunNeural", pitch: "+0Hz" },
    m2: { voice: "ml-IN-MidhunNeural", pitch: "+0Hz" },
    m3: { voice: "ml-IN-MidhunNeural", pitch: "+0Hz" },
    f1: { voice: "ml-IN-SobhanaNeural", pitch: "+0Hz" },
    f2: { voice: "ml-IN-SobhanaNeural", pitch: "+0Hz" },
    f3: { voice: "ml-IN-SobhanaNeural", pitch: "+0Hz" },
  },
  km: {
    m1: { voice: "km-KH-PisethNeural", pitch: "+0Hz" },
    m2: { voice: "km-KH-PisethNeural", pitch: "+0Hz" },
    m3: { voice: "km-KH-PisethNeural", pitch: "+0Hz" },
    f1: { voice: "km-KH-SreymomNeural", pitch: "+0Hz" },
    f2: { voice: "km-KH-SreymomNeural", pitch: "+0Hz" },
    f3: { voice: "km-KH-SreymomNeural", pitch: "+0Hz" },
  },
  si: {
    m1: { voice: "si-LK-SameeraNeural", pitch: "+0Hz" },
    m2: { voice: "si-LK-SameeraNeural", pitch: "+0Hz" },
    m3: { voice: "si-LK-SameeraNeural", pitch: "+0Hz" },
    f1: { voice: "si-LK-ThiliniNeural", pitch: "+0Hz" },
    f2: { voice: "si-LK-ThiliniNeural", pitch: "+0Hz" },
    f3: { voice: "si-LK-ThiliniNeural", pitch: "+0Hz" },
  },
  hr: {
    m1: { voice: "hr-HR-SreckoNeural", pitch: "+0Hz" },
    m2: { voice: "hr-HR-SreckoNeural", pitch: "+0Hz" },
    m3: { voice: "hr-HR-SreckoNeural", pitch: "+0Hz" },
    f1: { voice: "hr-HR-GabrijelaNeural", pitch: "+0Hz" },
    f2: { voice: "hr-HR-GabrijelaNeural", pitch: "+0Hz" },
    f3: { voice: "hr-HR-GabrijelaNeural", pitch: "+0Hz" },
  },
};

const BCP47_BY_LANG: Record<string, string> = {
  en: "en-US", "en-gb": "en-GB", es: "es-ES", fr: "fr-FR", de: "de-DE", it: "it-IT",
  zh: "zh-CN", ko: "ko-KR", ja: "ja-JP", ru: "ru-RU", tr: "tr-TR", fa: "fa-IR",
  ar: "ar-SA", pt: "pt-BR", hi: "hi-IN", ur: "ur-PK", id: "id-ID", bn: "bn-BD",
  vi: "vi-VN", sw: "sw-KE", tl: "fil-PH", nl: "nl-NL", sv: "sv-SE", pl: "pl-PL",
  el: "el-GR", uk: "uk-UA", ro: "ro-RO", th: "th-TH", ms: "ms-MY", no: "nb-NO",
  da: "da-DK", fi: "fi-FI", cs: "cs-CZ", hu: "hu-HU", az: "az-AZ", uz: "uz-UZ",
  kk: "kk-KZ", ps: "ps-AF", am: "am-ET", ta: "ta-IN", mr: "mr-IN", te: "te-IN",
  ne: "ne-NP", zu: "zu-ZA", so: "so-SO", af: "af-ZA", sr: "sr-RS", bg: "bg-BG",
  sq: "sq-AL", sk: "sk-SK", ka: "ka-GE", pcm: "en-NG", yue: "zh-HK", gu: "gu-IN",
  kn: "kn-IN", my: "my-MM", ml: "ml-IN", km: "km-KH", si: "si-LK", hr: "hr-HR",
};

function normalizeTtsLang(rawLang?: string): string {
  const lower = (rawLang ?? "en").trim().toLowerCase().replace(/_/g, "-");
  if (lower === "en-gb" || lower === "en-uk") return "en-gb";
  return lower.split("-")[0] || "en";
}

const MAX_CACHE_ENTRIES = 4000;
const audioCache = new Map<string, TtsAudioResult>();
const inFlightRequests = new Map<string, Promise<TtsAudioResult>>();

let audioAiClient: GoogleGenAI | null = null;
let geminiCooldownUntil = 0;
let activeGeminiSynthCount = 0;
const MAX_CONCURRENT_GEMINI_TTS = 4;

function getAudioAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") return null;
  if (!audioAiClient) {
    audioAiClient = new GoogleGenAI({
      apiKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return audioAiClient;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function preprocessPodcastSpeechText(text: string): string {
  return text
    .replace(/\be\.g\./gi, "for example")
    .replace(/\bi\.e\./gi, "that is")
    .replace(/\betc\./gi, "and so on")
    .replace(/\s*—\s*/g, ", ")
    .replace(/\s+--\s+/g, ", ")
    .replace(/\(([^)]+)\)/g, ", $1,")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function setCachedAudio(key: string, result: TtsAudioResult) {
  if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey !== undefined) {
      audioCache.delete(oldestKey);
    }
  }
  audioCache.set(key, result);
}

/**
 * Pads a RIFF WAV buffer with clean digital silence at the start & end so
 * audio hardware wake-up or browser playback NEVER clips opening or closing letters.
 */
function padWavSilence(wavBuf: Buffer, leadMs = 120, tailMs = 150): Buffer {
  if (wavBuf.length < 44 || wavBuf.toString("ascii", 0, 4) !== "RIFF" || wavBuf.toString("ascii", 8, 12) !== "WAVE") {
    return wavBuf;
  }
  let pos = 12;
  let sampleRate = 24000;
  let channels = 1;
  let bitsPerSample = 16;
  let dataOffset = -1;
  let dataSize = 0;

  while (pos + 8 <= wavBuf.length) {
    const id = wavBuf.toString("ascii", pos, pos + 4);
    const size = wavBuf.readUInt32LE(pos + 4);
    if (id === "fmt " && pos + 24 <= wavBuf.length) {
      channels = wavBuf.readUInt16LE(pos + 10) || 1;
      sampleRate = wavBuf.readUInt32LE(pos + 12) || 24000;
      bitsPerSample = wavBuf.readUInt16LE(pos + 22) || 16;
    } else if (id === "data") {
      dataOffset = pos + 8;
      dataSize = Math.min(size, wavBuf.length - dataOffset);
      break;
    }
    pos += 8 + size + (size % 2);
  }

  if (dataOffset < 0 || dataSize <= 0) return wavBuf;

  const bytesPerSample = Math.max(1, Math.floor(bitsPerSample / 8)) * channels;
  const leadBytes = Math.round((sampleRate * leadMs) / 1000) * bytesPerSample;
  const tailBytes = Math.round((sampleRate * tailMs) / 1000) * bytesPerSample;
  const header = Buffer.from(wavBuf.subarray(0, dataOffset));
  const pcmData = wavBuf.subarray(dataOffset, dataOffset + dataSize);
  const leadPad = Buffer.alloc(leadBytes);
  const tailPad = Buffer.alloc(tailBytes);

  const newDataSize = leadBytes + pcmData.length + tailBytes;
  const out = Buffer.concat([header, leadPad, pcmData, tailPad]);
  out.writeUInt32LE(out.length - 8, 4);
  out.writeUInt32LE(newDataSize, dataOffset - 4);
  return out;
}

type StandbyEdgeEntry = {
  voiceName: string;
  tts: MsEdgeTTS;
  createdAt: number;
  idleTimer: ReturnType<typeof setTimeout> | null;
};

const MAX_STANDBY_VOICES = 10;
const STANDBY_TTL_MS = 40_000;
const standbyPool = new Map<string, StandbyEdgeEntry>();
const standbyWarming = new Set<string>();

function closeStandbyEntry(entry: StandbyEdgeEntry) {
  if (entry.idleTimer) {
    clearTimeout(entry.idleTimer);
    entry.idleTimer = null;
  }
  try {
    entry.tts.close();
  } catch {
    // ignore
  }
}

async function runSingleEdgeTurn(
  tts: MsEdgeTTS,
  text: string,
  ratePercent: string,
  pitch: string,
): Promise<TtsAudioResult> {
  const { audioStream } = tts.toStream(escapeXml(text), {
    rate: ratePercent,
    pitch,
  });
  const chunks: Buffer[] = [];
  await new Promise<void>((resolve, reject) => {
    audioStream.on("data", (chunk: Buffer) => chunks.push(chunk));
    audioStream.on("end", () => resolve());
    audioStream.on("error", (err: Error) => reject(err));
  });
  const buffer = Buffer.concat(chunks);
  if (buffer.length === 0) {
    throw new Error("Empty TTS stream");
  }
  return { buffer, contentType: "audio/mpeg" };
}

async function connectFreshEdge(voiceName: string): Promise<MsEdgeTTS> {
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 4500,
    synthesisTimeoutMs: 11500,
  });
  await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3);
  return tts;
}

function prewarmEdgeStandby(voiceName: string): void {
  if (standbyPool.has(voiceName) || standbyWarming.has(voiceName)) return;
  if (standbyPool.size >= MAX_STANDBY_VOICES) {
    const oldestKey = standbyPool.keys().next().value;
    if (oldestKey) {
      const old = standbyPool.get(oldestKey);
      standbyPool.delete(oldestKey);
      if (old) closeStandbyEntry(old);
    }
  }
  standbyWarming.add(voiceName);
  void connectFreshEdge(voiceName)
    .then((tts) => {
      standbyWarming.delete(voiceName);
      if (standbyPool.has(voiceName)) {
        try {
          tts.close();
        } catch {
          // ignore
        }
        return;
      }
      const entry: StandbyEdgeEntry = {
        voiceName,
        tts,
        createdAt: Date.now(),
        idleTimer: setTimeout(() => {
          const cur = standbyPool.get(voiceName);
          if (cur === entry) {
            standbyPool.delete(voiceName);
            closeStandbyEntry(entry);
          }
        }, STANDBY_TTL_MS),
      };
      entry.idleTimer?.unref?.();
      standbyPool.set(voiceName, entry);
    })
    .catch(() => {
      standbyWarming.delete(voiceName);
    });
}

async function synthesizeWithEdge(
  text: string,
  voiceName: string,
  ratePercent: string,
  pitch = "+0Hz",
): Promise<TtsAudioResult> {
  const standby = standbyPool.get(voiceName);
  if (standby) {
    standbyPool.delete(voiceName);
    if (standby.idleTimer) {
      clearTimeout(standby.idleTimer);
      standby.idleTimer = null;
    }
    try {
      const result = await runSingleEdgeTurn(standby.tts, text, ratePercent, pitch);
      try {
        standby.tts.close();
      } catch {
        // ignore
      }
      prewarmEdgeStandby(voiceName);
      return result;
    } catch {
      try {
        standby.tts.close();
      } catch {
        // ignore
      }
      // Fall through cleanly to a fresh connection below
    }
  }

  const fresh = await connectFreshEdge(voiceName);
  try {
    const result = await runSingleEdgeTurn(fresh, text, ratePercent, pitch);
    prewarmEdgeStandby(voiceName);
    return result;
  } finally {
    try {
      fresh.close();
    } catch {
      // ignore
    }
  }
}

async function synthesizeWithGemini(
  text: string,
  speedTier: "vslow" | "slow" | "norm" | "fast",
  isShortWordItem: boolean,
  langCode: string,
  voiceId: TtsVoiceId,
  podcastStyle = false,
): Promise<TtsAudioResult | null> {
  const ai = getAudioAiClient();
  if (!ai) return null;
  if (Date.now() < geminiCooldownUntil) return null;
  if (activeGeminiSynthCount >= MAX_CONCURRENT_GEMINI_TTS) return null;

  const isFemale = voiceId.startsWith("f");
  const genderWord = isFemale ? "female" : "male";
  const bcp47 = BCP47_BY_LANG[langCode] ?? "en-US";
  const langMap: Record<string, string> = {
    fa: "Persian (Farsi)",
    ja: "Japanese",
    zh: "Mandarin Chinese",
    ko: "Korean",
    fr: "French",
    es: "Spanish",
    ru: "Russian",
    de: "German",
    tr: "Turkish",
    it: "Italian",
    ar: "Arabic",
    pt: "Portuguese",
    hi: "Hindi",
    ur: "Urdu",
    id: "Indonesian",
    bn: "Bengali",
    vi: "Vietnamese",
    sw: "Swahili",
    tl: "Tagalog",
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
    pcm: "Nigerian Pidgin",
    yue: "Cantonese",
    gu: "Gujarati",
    kn: "Kannada",
    my: "Burmese",
    ml: "Malayalam",
    km: "Khmer",
    si: "Sinhala",
    hr: "Croatian",
    "en-gb": "British English",
  };
  const langLabel = langMap[langCode] ?? "English";
  const style = podcastStyle
    ? `Warm, realistic, natural ${genderWord} ${langLabel} podcast narrator speaking clearly with lifelike human intonation`
    : speedTier === "vslow" || speedTier === "slow"
      ? `Slow, crystal-clear, unhurried ${genderWord} ${langLabel} native tutor articulating every syllable and consonant cleanly without clipping`
      : isShortWordItem
        ? `Crystal-clear, natural, bright ${genderWord} ${langLabel} studio voice pronouncing the entire word distinctly with crisp initial and ending consonants`
        : `Natural, realistic, ultra-clear ${genderWord} ${langLabel} studio speaker with lifelike human cadence and sharp diction`;

  const geminiVoiceById: Record<TtsVoiceId, string> = {
    m1: "Charon",
    m2: "Fenrir",
    m3: "Puck",
    f1: "Kore",
    f2: "Zephyr",
    f3: "Aoede",
  };

  activeGeminiSynthCount++;
  try {
    const interaction = await ai.interactions.create({
      model: "gemini-3.8-flash-lite-tts",
      input: [
        {
          type: "text",
          text,
          annotations: [
            {
              type: "speech_metadata",
              style,
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: {
        speech_config: [
          {
            language: bcp47,
            voice: geminiVoiceById[voiceId] ?? "Charon",
          },
        ],
      },
      store: false,
    });

    const base64Audio = interaction.output_audio?.data;
    if (!base64Audio) return null;
    const rawWav = Buffer.from(base64Audio, "base64");
    if (rawWav.length < 64) return null;
    const paddedWav = padWavSilence(rawWav, 120, 150);
    return {
      buffer: paddedWav,
      contentType: interaction.output_audio?.mime_type || "audio/wav",
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const status = (err as { status?: number })?.status;
    if (status === 429 || /RESOURCE_EXHAUSTED|429|quota/i.test(msg)) {
      geminiCooldownUntil = Date.now() + 25_000;
    }
    return null;
  } finally {
    activeGeminiSynthCount = Math.max(0, activeGeminiSynthCount - 1);
  }
}

const GOOGLE_TTS_LANG_MAP: Record<string, string> = {
  en: "en",
  "en-gb": "en-GB",
  ar: "ar",
  ja: "ja",
  es: "es",
  fr: "fr",
  de: "de",
  tr: "tr",
  it: "it",
  pt: "pt",
  ru: "ru",
  zh: "zh-CN",
  "zh-cn": "zh-CN",
  "zh-tw": "zh-TW",
  yue: "zh-TW",
  ko: "ko",
  fa: "fa",
  hi: "hi",
  ur: "ur",
  id: "id",
  bn: "bn",
  vi: "vi",
  sw: "sw",
  tl: "tl",
  nl: "nl",
  sv: "sv",
  pl: "pl",
  el: "el",
  uk: "uk",
  ro: "ro",
  th: "th",
  ms: "ms",
  no: "no",
  da: "da",
  fi: "fi",
  cs: "cs",
  hu: "hu",
  sr: "sr",
  bg: "bg",
  sq: "sq",
  sk: "sk",
  hr: "hr",
  af: "af",
  ne: "ne",
  ta: "ta",
  mr: "mr",
  te: "te",
  gu: "gu",
  kn: "kn",
  ml: "ml",
  my: "my",
  km: "km",
  si: "si",
  pcm: "en",
};

function splitForGoogleTts(text: string, maxLen = 170): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];
  const parts = clean
    .split(/(?<=[.!?؟。！？،,;؛:])\s*/u)
    .map((s) => s.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  let buf = "";
  for (const part of parts) {
    if (part.length > maxLen) {
      if (buf) {
        chunks.push(buf);
        buf = "";
      }
      const words = part.split(/\s+/);
      let wb = "";
      for (const w of words) {
        const next = wb ? `${wb} ${w}` : w;
        if (next.length > maxLen) {
          if (wb) chunks.push(wb);
          wb = w.slice(0, maxLen);
        } else {
          wb = next;
        }
      }
      if (wb) chunks.push(wb);
      continue;
    }
    const next = buf ? `${buf} ${part}` : part;
    if (next.length > maxLen) {
      if (buf) chunks.push(buf);
      buf = part;
    } else {
      buf = next;
    }
  }
  if (buf) chunks.push(buf);
  return chunks;
}

export async function synthesizeWithGoogleTranslateTts(
  text: string,
  langCode: string,
): Promise<TtsAudioResult | null> {
  const tl = GOOGLE_TTS_LANG_MAP[langCode] ?? "en";
  const cleanKey = text.replace(/\s+/g, " ").trim().slice(0, 600);
  if (!cleanKey) return null;
  const gCacheKey = `gtts|${tl}|${cleanKey}`;
  const cached = audioCache.get(gCacheKey);
  if (cached) {
    audioCache.delete(gCacheKey);
    audioCache.set(gCacheKey, cached);
    return cached;
  }

  const inflight = inFlightRequests.get(gCacheKey);
  if (inflight) {
    try {
      return await inflight;
    } catch {
      return null;
    }
  }

  const chunks = splitForGoogleTts(cleanKey, 170);
  if (!chunks.length) return null;

  const job = (async (): Promise<TtsAudioResult> => {
    const buffers: Buffer[] = [];
    for (const chunk of chunks) {
      const endpoints = [
        `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(chunk)}`,
        `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(chunk)}`,
      ];
      let chunkBuffer: Buffer | null = null;
      for (const endpoint of endpoints) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4500);
        try {
          const resp = await fetch(endpoint, {
            headers: {
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
              Accept: "audio/mpeg,audio/*;q=0.9,*/*;q=0.8",
            },
            signal: controller.signal,
          });
          if (!resp.ok) continue;
          const arr = await resp.arrayBuffer();
          if (arr.byteLength >= 128) {
            chunkBuffer = Buffer.from(arr);
            break;
          }
        } catch {
          // try next endpoint
        } finally {
          clearTimeout(timer);
        }
      }
      if (!chunkBuffer) throw new Error("GTTS unavailable");
      buffers.push(chunkBuffer);
    }

    const result: TtsAudioResult = {
      buffer: Buffer.concat(buffers),
      contentType: "audio/mpeg",
    };
    setCachedAudio(gCacheKey, result);
    return result;
  })();

  inFlightRequests.set(gCacheKey, job);
  try {
    return await job;
  } catch {
    return null;
  } finally {
    inFlightRequests.delete(gCacheKey);
  }
}

export async function synthesizeMaleSpeech(opts: {
  text: string;
  lang?: string;
  rate?: number;
  voice?: TtsVoiceInput;
  style?: "default" | "podcast";
}): Promise<TtsAudioResult> {
  const podcastMode = opts.style === "podcast";
  const rawClean = opts.text.trim().slice(0, 900);
  const cleanText = podcastMode ? preprocessPodcastSpeechText(rawClean) : rawClean.slice(0, 600);
  if (!cleanText) {
    throw new Error("Empty text");
  }

  const langCode = normalizeTtsLang(opts.lang);
  const voiceId = normalizeTtsVoiceId(opts.voice);
  const numericRate =
    typeof opts.rate === "number" && Number.isFinite(opts.rate)
      ? opts.rate
      : podcastMode
        ? 1.0
        : 0.9;
  const speedTier =
    numericRate <= 0.68
      ? "vslow"
      : numericRate <= 0.8
        ? "slow"
        : numericRate >= 1.12
          ? "fast"
          : "norm";
  const normalizedWords = cleanText.split(/\s+/).filter(Boolean);
  const isShortWordItem =
    !podcastMode &&
    normalizedWords.length <= 3 &&
    cleanText.length <= 36 &&
    !/[.!?؟。！？;:]/.test(cleanText);

  // Clean natural rate without excessive slowdown/pitch-shift distortion
  const ratePercent = isShortWordItem
    ? speedTier === "vslow"
      ? "-22%"
      : speedTier === "slow"
        ? "-14%"
        : speedTier === "fast"
          ? "+4%"
          : "-4%"
    : speedTier === "vslow"
      ? "-16%"
      : speedTier === "slow"
        ? "-8%"
        : speedTier === "fast"
          ? "+8%"
          : "+0%";
  const cacheKey = `v7|${langCode}|${voiceId}|${speedTier}|${isShortWordItem ? "w" : "s"}|${podcastMode ? "pod" : "def"}|${cleanText}`;

  const cached = audioCache.get(cacheKey);
  if (cached) {
    audioCache.delete(cacheKey);
    audioCache.set(cacheKey, cached);
    return cached;
  }

  const pending = inFlightRequests.get(cacheKey);
  if (pending) return pending;

  const job = (async (): Promise<TtsAudioResult> => {
    const langVoices = VOICE_MAP_BY_LANG[langCode] ?? VOICE_MAP_BY_LANG.en;
    const primarySpec = langVoices[voiceId] ?? langVoices.m1;

    // Prepare clear terminal punctuation for isolated words across all languages
    // and insert brief pauses for slash-separated alternatives (e.g. "make / do").
    let ttsInputText = cleanText.replace(/\s*\/\s*/g, ", ");
    if ((langCode === "en" || langCode === "en-gb") && /^[A-Za-z]$/.test(cleanText)) {
      ttsInputText =
        langCode === "en-gb" && cleanText.toLowerCase() === "z"
          ? "Zed."
          : `${cleanText.toUpperCase()}.`;
    } else if (isShortWordItem) {
      const terminalStop =
        langCode === "ja" || langCode === "zh" || langCode === "yue" ? "。" : ".";
      ttsInputText = `${ttsInputText}${terminalStop}`;
    }

    // Helper to prevent slow WebSocket handshakes from stalling playback
    const withTimeout = <T,>(promise: Promise<T>, ms: number): Promise<T> =>
      new Promise<T>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("TTS timeout")), ms);
        promise.then(
          (val) => {
            clearTimeout(timer);
            resolve(val);
          },
          (err) => {
            clearTimeout(timer);
            reject(err);
          },
        );
      });

    const isEnglish = langCode === "en" || langCode === "en-gb";

    // 1. Short vocabulary words: keep fast Google Translate TTS ONLY for non-English languages.
    //    For English, ALWAYS prefer studio-grade Neural Edge / Gemini voices so learners never hear robotic TTS.
    if (isShortWordItem && !isEnglish) {
      const fastWordResult = await synthesizeWithGoogleTranslateTts(ttsInputText, langCode);
      if (fastWordResult) {
        setCachedAudio(cacheKey, fastWordResult);
        return fastWordResult;
      }
    }

    // 2. Neural Edge TTS (generous timeout for English to guarantee crisp studio clarity)
    const edgeTimeoutMs = isEnglish ? (podcastMode ? 10500 : 6000) : podcastMode ? 5500 : 3500;
    try {
      const result = await withTimeout(
        synthesizeWithEdge(ttsInputText, primarySpec.voice, ratePercent, primarySpec.pitch),
        edgeTimeoutMs,
      );
      setCachedAudio(cacheKey, result);
      return result;
    } catch {
      // Non-English fast fallback to Google Translate TTS
      if (!isEnglish && !isShortWordItem) {
        const googleFast = await synthesizeWithGoogleTranslateTts(ttsInputText, langCode);
        if (googleFast) {
          setCachedAudio(cacheKey, googleFast);
          return googleFast;
        }
      }

      const sameGenderFallback =
        voiceId === "m1"
          ? langVoices.m2
          : voiceId === "m2"
            ? langVoices.m1
            : voiceId === "f1"
              ? langVoices.f2
              : langVoices.f1;
      const englishCandidates = isEnglish
        ? [
            "en-US-AvaMultilingualNeural",
            "en-US-AndrewMultilingualNeural",
            "en-US-BrianMultilingualNeural",
            "en-GB-SoniaNeural",
            "en-GB-OliverNeural",
          ]
        : [];
      const fallbackList = Array.from(
        new Set(
          [
            sameGenderFallback.voice !== primarySpec.voice ? sameGenderFallback.voice : null,
            ...englishCandidates,
          ].filter((v): v is string => Boolean(v)),
        ),
      );
      const fastFallback = fallbackList[0];

      if (fastFallback) {
        try {
          const backup = await withTimeout(
            synthesizeWithEdge(ttsInputText, fastFallback, ratePercent, "+0Hz"),
            isEnglish ? 4500 : 3500,
          );
          setCachedAudio(cacheKey, backup);
          return backup;
        } catch {
          // continue to Gemini / Google fallback below
        }
      }
    }

    // 3. For English, try lifelike Gemini studio TTS BEFORE Google Translate TTS!
    if (isEnglish) {
      const geminiEn = await synthesizeWithGemini(
        ttsInputText,
        speedTier,
        isShortWordItem,
        langCode,
        voiceId,
        podcastMode,
      );
      if (geminiEn) {
        setCachedAudio(cacheKey, geminiEn);
        return geminiEn;
      }
    }

    // 4. Fallback: Google Translate TTS audio stream (if not already tried)
    const googleResult = await synthesizeWithGoogleTranslateTts(ttsInputText, langCode);
    if (googleResult) {
      setCachedAudio(cacheKey, googleResult);
      return googleResult;
    }

    // 5. Fallback: Gemini studio TTS for non-English if both Edge & Google TTS are unavailable
    if (!isEnglish) {
      const geminiResult = await synthesizeWithGemini(
        ttsInputText,
        speedTier,
        isShortWordItem,
        langCode,
        voiceId,
        podcastMode,
      );
      if (geminiResult) {
        setCachedAudio(cacheKey, geminiResult);
        return geminiResult;
      }
    }

    // 6. Final opposite-gender Edge Neural voice fallback in target language
    const oppositeDefault = voiceId.startsWith("f") ? langVoices.m1 : langVoices.f1;
    if (oppositeDefault.voice !== primarySpec.voice) {
      try {
        const lastEdge = await synthesizeWithEdge(
          ttsInputText,
          oppositeDefault.voice,
          ratePercent,
          "+0Hz",
        );
        setCachedAudio(cacheKey, lastEdge);
        return lastEdge;
      } catch {
        // fall through
      }
    }

    throw new Error("TTS synthesis unavailable");
  })();

  inFlightRequests.set(cacheKey, job);
  try {
    return await job;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}
