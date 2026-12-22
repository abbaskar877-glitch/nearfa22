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
    m1: { voice: "en-US-ChristopherNeural", pitch: "-2Hz" },
    m2: { voice: "en-US-EricNeural", pitch: "-1Hz" },
    m3: { voice: "en-US-BrianMultilingualNeural", pitch: "+0Hz" },
    f1: { voice: "en-US-AriaNeural", pitch: "+0Hz" },
    f2: { voice: "en-US-MichelleNeural", pitch: "+0Hz" },
    f3: { voice: "en-US-AriaNeural", pitch: "+3Hz" },
  },
  "en-gb": {
    m1: { voice: "en-GB-RyanNeural", pitch: "-2Hz" },
    m2: { voice: "en-GB-ThomasNeural", pitch: "-1Hz" },
    m3: { voice: "en-GB-RyanNeural", pitch: "+2Hz" },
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
    m2: { voice: "fr-CA-AntoineNeural", pitch: "+0Hz" },
    m3: { voice: "fr-FR-HenriNeural", pitch: "+3Hz" },
    f1: { voice: "fr-FR-DeniseNeural", pitch: "+0Hz" },
    f2: { voice: "fr-FR-EloiseNeural", pitch: "+0Hz" },
    f3: { voice: "fr-FR-DeniseNeural", pitch: "+3Hz" },
  },
  de: {
    m1: { voice: "de-DE-ConradNeural", pitch: "+0Hz" },
    m2: { voice: "de-DE-ChristophNeural", pitch: "+0Hz" },
    m3: { voice: "de-AT-JonasNeural", pitch: "+0Hz" },
    f1: { voice: "de-DE-KatjaNeural", pitch: "+0Hz" },
    f2: { voice: "de-DE-TanjaNeural", pitch: "+0Hz" },
    f3: { voice: "de-AT-IngridNeural", pitch: "+0Hz" },
  },
  it: {
    m1: { voice: "it-IT-DiegoNeural", pitch: "+0Hz" },
    m2: { voice: "it-IT-DiegoNeural", pitch: "-3Hz" },
    m3: { voice: "it-IT-DiegoNeural", pitch: "+3Hz" },
    f1: { voice: "it-IT-ElsaNeural", pitch: "+0Hz" },
    f2: { voice: "it-IT-IsabellaNeural", pitch: "+0Hz" },
    f3: { voice: "it-IT-ElsaNeural", pitch: "+3Hz" },
  },
  zh: {
    m1: { voice: "zh-CN-YunxiNeural", pitch: "+0Hz" },
    m2: { voice: "zh-CN-YunjianNeural", pitch: "+0Hz" },
    m3: { voice: "zh-CN-YunyangNeural", pitch: "+0Hz" },
    f1: { voice: "zh-CN-XiaoxiaoNeural", pitch: "+0Hz" },
    f2: { voice: "zh-CN-XiaoyiNeural", pitch: "+0Hz" },
    f3: { voice: "zh-CN-XiaoxiaoNeural", pitch: "+4Hz" },
  },
  ko: {
    m1: { voice: "ko-KR-InJoonNeural", pitch: "+0Hz" },
    m2: { voice: "ko-KR-InJoonNeural", pitch: "-3Hz" },
    m3: { voice: "ko-KR-InJoonNeural", pitch: "+4Hz" },
    f1: { voice: "ko-KR-SunHiNeural", pitch: "+0Hz" },
    f2: { voice: "ko-KR-SunHiNeural", pitch: "-4Hz" },
    f3: { voice: "ko-KR-SunHiNeural", pitch: "+5Hz" },
  },
  ja: {
    m1: { voice: "ja-JP-KeitaNeural", pitch: "+0Hz" },
    m2: { voice: "ja-JP-KeitaNeural", pitch: "-4Hz" },
    m3: { voice: "ja-JP-KeitaNeural", pitch: "+5Hz" },
    f1: { voice: "ja-JP-NanamiNeural", pitch: "+0Hz" },
    f2: { voice: "ja-JP-NanamiNeural", pitch: "-4Hz" },
    f3: { voice: "ja-JP-NanamiNeural", pitch: "+5Hz" },
  },
  ru: {
    m1: { voice: "ru-RU-DmitryNeural", pitch: "+0Hz" },
    m2: { voice: "ru-RU-DmitryNeural", pitch: "-4Hz" },
    m3: { voice: "ru-RU-DmitryNeural", pitch: "+5Hz" },
    f1: { voice: "ru-RU-SvetlanaNeural", pitch: "+0Hz" },
    f2: { voice: "ru-RU-SvetlanaNeural", pitch: "-4Hz" },
    f3: { voice: "ru-RU-SvetlanaNeural", pitch: "+5Hz" },
  },
  tr: {
    m1: { voice: "tr-TR-AhmetNeural", pitch: "+0Hz" },
    m2: { voice: "tr-TR-AhmetNeural", pitch: "-4Hz" },
    m3: { voice: "tr-TR-AhmetNeural", pitch: "+5Hz" },
    f1: { voice: "tr-TR-EmelNeural", pitch: "+0Hz" },
    f2: { voice: "tr-TR-EmelNeural", pitch: "-4Hz" },
    f3: { voice: "tr-TR-EmelNeural", pitch: "+5Hz" },
  },
  fa: {
    m1: { voice: "fa-IR-FaridNeural", pitch: "+0Hz" },
    m2: { voice: "fa-IR-FaridNeural", pitch: "-4Hz" },
    m3: { voice: "fa-IR-FaridNeural", pitch: "+5Hz" },
    f1: { voice: "fa-IR-DilaraNeural", pitch: "+0Hz" },
    f2: { voice: "fa-IR-DilaraNeural", pitch: "-4Hz" },
    f3: { voice: "fa-IR-DilaraNeural", pitch: "+5Hz" },
  },
  ar: {
    m1: { voice: "ar-SA-HamedNeural", pitch: "+0Hz" },
    m2: { voice: "ar-SA-HamedNeural", pitch: "-4Hz" },
    m3: { voice: "ar-SA-HamedNeural", pitch: "+5Hz" },
    f1: { voice: "ar-SA-ZariyahNeural", pitch: "+0Hz" },
    f2: { voice: "ar-SA-ZariyahNeural", pitch: "-4Hz" },
    f3: { voice: "ar-SA-ZariyahNeural", pitch: "+5Hz" },
  },
  pt: {
    m1: { voice: "pt-BR-AntonioNeural", pitch: "+0Hz" },
    m2: { voice: "pt-BR-AntonioNeural", pitch: "-4Hz" },
    m3: { voice: "pt-BR-AntonioNeural", pitch: "+5Hz" },
    f1: { voice: "pt-BR-FranciscaNeural", pitch: "+0Hz" },
    f2: { voice: "pt-BR-FranciscaNeural", pitch: "-4Hz" },
    f3: { voice: "pt-BR-FranciscaNeural", pitch: "+5Hz" },
  },
  hi: {
    m1: { voice: "hi-IN-MadhurNeural", pitch: "+0Hz" },
    m2: { voice: "hi-IN-MadhurNeural", pitch: "-4Hz" },
    m3: { voice: "hi-IN-MadhurNeural", pitch: "+5Hz" },
    f1: { voice: "hi-IN-SwaraNeural", pitch: "+0Hz" },
    f2: { voice: "hi-IN-SwaraNeural", pitch: "-4Hz" },
    f3: { voice: "hi-IN-SwaraNeural", pitch: "+5Hz" },
  },
  ur: {
    m1: { voice: "ur-PK-AsadNeural", pitch: "+0Hz" },
    m2: { voice: "ur-PK-AsadNeural", pitch: "-4Hz" },
    m3: { voice: "ur-PK-AsadNeural", pitch: "+5Hz" },
    f1: { voice: "ur-PK-UzmaNeural", pitch: "+0Hz" },
    f2: { voice: "ur-PK-UzmaNeural", pitch: "-4Hz" },
    f3: { voice: "ur-PK-UzmaNeural", pitch: "+5Hz" },
  },
  id: {
    m1: { voice: "id-ID-ArdiNeural", pitch: "+0Hz" },
    m2: { voice: "id-ID-ArdiNeural", pitch: "-4Hz" },
    m3: { voice: "id-ID-ArdiNeural", pitch: "+5Hz" },
    f1: { voice: "id-ID-GadisNeural", pitch: "+0Hz" },
    f2: { voice: "id-ID-GadisNeural", pitch: "-4Hz" },
    f3: { voice: "id-ID-GadisNeural", pitch: "+5Hz" },
  },
  bn: {
    m1: { voice: "bn-BD-PradeepNeural", pitch: "+0Hz" },
    m2: { voice: "bn-BD-PradeepNeural", pitch: "-4Hz" },
    m3: { voice: "bn-BD-PradeepNeural", pitch: "+5Hz" },
    f1: { voice: "bn-BD-NabanitaNeural", pitch: "+0Hz" },
    f2: { voice: "bn-BD-NabanitaNeural", pitch: "-4Hz" },
    f3: { voice: "bn-BD-NabanitaNeural", pitch: "+5Hz" },
  },
  vi: {
    m1: { voice: "vi-VN-NamMinhNeural", pitch: "+0Hz" },
    m2: { voice: "vi-VN-NamMinhNeural", pitch: "-4Hz" },
    m3: { voice: "vi-VN-NamMinhNeural", pitch: "+5Hz" },
    f1: { voice: "vi-VN-HoaiMyNeural", pitch: "+0Hz" },
    f2: { voice: "vi-VN-HoaiMyNeural", pitch: "-4Hz" },
    f3: { voice: "vi-VN-HoaiMyNeural", pitch: "+5Hz" },
  },
  sw: {
    m1: { voice: "sw-KE-RafikiNeural", pitch: "+0Hz" },
    m2: { voice: "sw-KE-RafikiNeural", pitch: "-4Hz" },
    m3: { voice: "sw-KE-RafikiNeural", pitch: "+5Hz" },
    f1: { voice: "sw-KE-ZuriNeural", pitch: "+0Hz" },
    f2: { voice: "sw-KE-ZuriNeural", pitch: "-4Hz" },
    f3: { voice: "sw-KE-ZuriNeural", pitch: "+5Hz" },
  },
  tl: {
    m1: { voice: "fil-PH-AngeloNeural", pitch: "+0Hz" },
    m2: { voice: "fil-PH-AngeloNeural", pitch: "-4Hz" },
    m3: { voice: "fil-PH-AngeloNeural", pitch: "+5Hz" },
    f1: { voice: "fil-PH-BlessicaNeural", pitch: "+0Hz" },
    f2: { voice: "fil-PH-BlessicaNeural", pitch: "-4Hz" },
    f3: { voice: "fil-PH-BlessicaNeural", pitch: "+5Hz" },
  },
  nl: {
    m1: { voice: "nl-NL-MaartenNeural", pitch: "+0Hz" },
    m2: { voice: "nl-NL-MaartenNeural", pitch: "-4Hz" },
    m3: { voice: "nl-NL-MaartenNeural", pitch: "+5Hz" },
    f1: { voice: "nl-NL-ColetteNeural", pitch: "+0Hz" },
    f2: { voice: "nl-NL-FennaNeural", pitch: "+0Hz" },
    f3: { voice: "nl-NL-ColetteNeural", pitch: "+4Hz" },
  },
  sv: {
    m1: { voice: "sv-SE-MattiasNeural", pitch: "+0Hz" },
    m2: { voice: "sv-SE-MattiasNeural", pitch: "-4Hz" },
    m3: { voice: "sv-SE-MattiasNeural", pitch: "+5Hz" },
    f1: { voice: "sv-SE-SofieNeural", pitch: "+0Hz" },
    f2: { voice: "sv-SE-HilleviNeural", pitch: "+0Hz" },
    f3: { voice: "sv-SE-SofieNeural", pitch: "+4Hz" },
  },
  pl: {
    m1: { voice: "pl-PL-MarekNeural", pitch: "+0Hz" },
    m2: { voice: "pl-PL-MarekNeural", pitch: "-4Hz" },
    m3: { voice: "pl-PL-MarekNeural", pitch: "+5Hz" },
    f1: { voice: "pl-PL-ZofiaNeural", pitch: "+0Hz" },
    f2: { voice: "pl-PL-AgnieszkaNeural", pitch: "+0Hz" },
    f3: { voice: "pl-PL-ZofiaNeural", pitch: "+4Hz" },
  },
  el: {
    m1: { voice: "el-GR-NestorasNeural", pitch: "+0Hz" },
    m2: { voice: "el-GR-NestorasNeural", pitch: "-4Hz" },
    m3: { voice: "el-GR-NestorasNeural", pitch: "+5Hz" },
    f1: { voice: "el-GR-AthinaNeural", pitch: "+0Hz" },
    f2: { voice: "el-GR-AthinaNeural", pitch: "-4Hz" },
    f3: { voice: "el-GR-AthinaNeural", pitch: "+5Hz" },
  },
  uk: {
    m1: { voice: "uk-UA-OstapNeural", pitch: "+0Hz" },
    m2: { voice: "uk-UA-OstapNeural", pitch: "-4Hz" },
    m3: { voice: "uk-UA-OstapNeural", pitch: "+5Hz" },
    f1: { voice: "uk-UA-PolinaNeural", pitch: "+0Hz" },
    f2: { voice: "uk-UA-PolinaNeural", pitch: "-4Hz" },
    f3: { voice: "uk-UA-PolinaNeural", pitch: "+5Hz" },
  },
  ro: {
    m1: { voice: "ro-RO-EmilNeural", pitch: "+0Hz" },
    m2: { voice: "ro-RO-EmilNeural", pitch: "-4Hz" },
    m3: { voice: "ro-RO-EmilNeural", pitch: "+5Hz" },
    f1: { voice: "ro-RO-AlinaNeural", pitch: "+0Hz" },
    f2: { voice: "ro-RO-AlinaNeural", pitch: "-4Hz" },
    f3: { voice: "ro-RO-AlinaNeural", pitch: "+5Hz" },
  },
  th: {
    m1: { voice: "th-TH-NiwatNeural", pitch: "+0Hz" },
    m2: { voice: "th-TH-NiwatNeural", pitch: "-4Hz" },
    m3: { voice: "th-TH-NiwatNeural", pitch: "+5Hz" },
    f1: { voice: "th-TH-PremwadeeNeural", pitch: "+0Hz" },
    f2: { voice: "th-TH-AcharaNeural", pitch: "+0Hz" },
    f3: { voice: "th-TH-PremwadeeNeural", pitch: "+4Hz" },
  },
  ms: {
    m1: { voice: "ms-MY-OsmanNeural", pitch: "+0Hz" },
    m2: { voice: "ms-MY-OsmanNeural", pitch: "-4Hz" },
    m3: { voice: "ms-MY-OsmanNeural", pitch: "+5Hz" },
    f1: { voice: "ms-MY-YasminNeural", pitch: "+0Hz" },
    f2: { voice: "ms-MY-YasminNeural", pitch: "-4Hz" },
    f3: { voice: "ms-MY-YasminNeural", pitch: "+5Hz" },
  },
  no: {
    m1: { voice: "nb-NO-FinnNeural", pitch: "+0Hz" },
    m2: { voice: "nb-NO-FinnNeural", pitch: "-4Hz" },
    m3: { voice: "nb-NO-FinnNeural", pitch: "+5Hz" },
    f1: { voice: "nb-NO-PernilleNeural", pitch: "+0Hz" },
    f2: { voice: "nb-NO-PernilleNeural", pitch: "-4Hz" },
    f3: { voice: "nb-NO-PernilleNeural", pitch: "+5Hz" },
  },
  da: {
    m1: { voice: "da-DK-JeppeNeural", pitch: "+0Hz" },
    m2: { voice: "da-DK-JeppeNeural", pitch: "-4Hz" },
    m3: { voice: "da-DK-JeppeNeural", pitch: "+5Hz" },
    f1: { voice: "da-DK-ChristelNeural", pitch: "+0Hz" },
    f2: { voice: "da-DK-ChristelNeural", pitch: "-4Hz" },
    f3: { voice: "da-DK-ChristelNeural", pitch: "+5Hz" },
  },
  fi: {
    m1: { voice: "fi-FI-HarriNeural", pitch: "+0Hz" },
    m2: { voice: "fi-FI-HarriNeural", pitch: "-4Hz" },
    m3: { voice: "fi-FI-HarriNeural", pitch: "+5Hz" },
    f1: { voice: "fi-FI-NooraNeural", pitch: "+0Hz" },
    f2: { voice: "fi-FI-NooraNeural", pitch: "-4Hz" },
    f3: { voice: "fi-FI-NooraNeural", pitch: "+5Hz" },
  },
  cs: {
    m1: { voice: "cs-CZ-AntoninNeural", pitch: "+0Hz" },
    m2: { voice: "cs-CZ-AntoninNeural", pitch: "-4Hz" },
    m3: { voice: "cs-CZ-AntoninNeural", pitch: "+5Hz" },
    f1: { voice: "cs-CZ-VlastaNeural", pitch: "+0Hz" },
    f2: { voice: "cs-CZ-VlastaNeural", pitch: "-4Hz" },
    f3: { voice: "cs-CZ-VlastaNeural", pitch: "+5Hz" },
  },
  hu: {
    m1: { voice: "hu-HU-TamasNeural", pitch: "+0Hz" },
    m2: { voice: "hu-HU-TamasNeural", pitch: "-4Hz" },
    m3: { voice: "hu-HU-TamasNeural", pitch: "+5Hz" },
    f1: { voice: "hu-HU-NoemiNeural", pitch: "+0Hz" },
    f2: { voice: "hu-HU-NoemiNeural", pitch: "-4Hz" },
    f3: { voice: "hu-HU-NoemiNeural", pitch: "+5Hz" },
  },
  az: {
    m1: { voice: "az-AZ-BabekNeural", pitch: "+0Hz" },
    m2: { voice: "az-AZ-BabekNeural", pitch: "-4Hz" },
    m3: { voice: "az-AZ-BabekNeural", pitch: "+5Hz" },
    f1: { voice: "az-AZ-BanuNeural", pitch: "+0Hz" },
    f2: { voice: "az-AZ-BanuNeural", pitch: "-4Hz" },
    f3: { voice: "az-AZ-BanuNeural", pitch: "+5Hz" },
  },
  uz: {
    m1: { voice: "uz-UZ-SardorNeural", pitch: "+0Hz" },
    m2: { voice: "uz-UZ-SardorNeural", pitch: "-4Hz" },
    m3: { voice: "uz-UZ-SardorNeural", pitch: "+5Hz" },
    f1: { voice: "uz-UZ-MadinaNeural", pitch: "+0Hz" },
    f2: { voice: "uz-UZ-MadinaNeural", pitch: "-4Hz" },
    f3: { voice: "uz-UZ-MadinaNeural", pitch: "+5Hz" },
  },
  kk: {
    m1: { voice: "kk-KZ-DauletNeural", pitch: "+0Hz" },
    m2: { voice: "kk-KZ-DauletNeural", pitch: "-4Hz" },
    m3: { voice: "kk-KZ-DauletNeural", pitch: "+5Hz" },
    f1: { voice: "kk-KZ-AigulNeural", pitch: "+0Hz" },
    f2: { voice: "kk-KZ-AigulNeural", pitch: "-4Hz" },
    f3: { voice: "kk-KZ-AigulNeural", pitch: "+5Hz" },
  },
  ps: {
    m1: { voice: "ps-AF-GulNawazNeural", pitch: "+0Hz" },
    m2: { voice: "ps-AF-GulNawazNeural", pitch: "-4Hz" },
    m3: { voice: "ps-AF-GulNawazNeural", pitch: "+5Hz" },
    f1: { voice: "ps-AF-LatifaNeural", pitch: "+0Hz" },
    f2: { voice: "ps-AF-LatifaNeural", pitch: "-4Hz" },
    f3: { voice: "ps-AF-LatifaNeural", pitch: "+5Hz" },
  },
  am: {
    m1: { voice: "am-ET-AmehaNeural", pitch: "+0Hz" },
    m2: { voice: "am-ET-AmehaNeural", pitch: "-4Hz" },
    m3: { voice: "am-ET-AmehaNeural", pitch: "+5Hz" },
    f1: { voice: "am-ET-MekdesNeural", pitch: "+0Hz" },
    f2: { voice: "am-ET-MekdesNeural", pitch: "-4Hz" },
    f3: { voice: "am-ET-MekdesNeural", pitch: "+5Hz" },
  },
  ta: {
    m1: { voice: "ta-IN-ValluvarNeural", pitch: "+0Hz" },
    m2: { voice: "ta-IN-ValluvarNeural", pitch: "-4Hz" },
    m3: { voice: "ta-IN-ValluvarNeural", pitch: "+5Hz" },
    f1: { voice: "ta-IN-PallaviNeural", pitch: "+0Hz" },
    f2: { voice: "ta-IN-PallaviNeural", pitch: "-4Hz" },
    f3: { voice: "ta-IN-PallaviNeural", pitch: "+5Hz" },
  },
  mr: {
    m1: { voice: "mr-IN-ManoharNeural", pitch: "+0Hz" },
    m2: { voice: "mr-IN-ManoharNeural", pitch: "-4Hz" },
    m3: { voice: "mr-IN-ManoharNeural", pitch: "+5Hz" },
    f1: { voice: "mr-IN-AarohiNeural", pitch: "+0Hz" },
    f2: { voice: "mr-IN-AarohiNeural", pitch: "-4Hz" },
    f3: { voice: "mr-IN-AarohiNeural", pitch: "+5Hz" },
  },
  te: {
    m1: { voice: "te-IN-MohanNeural", pitch: "+0Hz" },
    m2: { voice: "te-IN-MohanNeural", pitch: "-4Hz" },
    m3: { voice: "te-IN-MohanNeural", pitch: "+5Hz" },
    f1: { voice: "te-IN-ShrutiNeural", pitch: "+0Hz" },
    f2: { voice: "te-IN-ShrutiNeural", pitch: "-4Hz" },
    f3: { voice: "te-IN-ShrutiNeural", pitch: "+5Hz" },
  },
  ne: {
    m1: { voice: "ne-NP-SagarNeural", pitch: "+0Hz" },
    m2: { voice: "ne-NP-SagarNeural", pitch: "-4Hz" },
    m3: { voice: "ne-NP-SagarNeural", pitch: "+5Hz" },
    f1: { voice: "ne-NP-HemkalaNeural", pitch: "+0Hz" },
    f2: { voice: "ne-NP-HemkalaNeural", pitch: "-4Hz" },
    f3: { voice: "ne-NP-HemkalaNeural", pitch: "+5Hz" },
  },
  zu: {
    m1: { voice: "zu-ZA-ThembaNeural", pitch: "+0Hz" },
    m2: { voice: "zu-ZA-ThembaNeural", pitch: "-4Hz" },
    m3: { voice: "zu-ZA-ThembaNeural", pitch: "+5Hz" },
    f1: { voice: "zu-ZA-ThandoNeural", pitch: "+0Hz" },
    f2: { voice: "zu-ZA-ThandoNeural", pitch: "-4Hz" },
    f3: { voice: "zu-ZA-ThandoNeural", pitch: "+5Hz" },
  },
  so: {
    m1: { voice: "so-SO-MuuseNeural", pitch: "+0Hz" },
    m2: { voice: "so-SO-MuuseNeural", pitch: "-4Hz" },
    m3: { voice: "so-SO-MuuseNeural", pitch: "+5Hz" },
    f1: { voice: "so-SO-UbaxNeural", pitch: "+0Hz" },
    f2: { voice: "so-SO-UbaxNeural", pitch: "-4Hz" },
    f3: { voice: "so-SO-UbaxNeural", pitch: "+5Hz" },
  },
  af: {
    m1: { voice: "af-ZA-WillemNeural", pitch: "+0Hz" },
    m2: { voice: "af-ZA-WillemNeural", pitch: "-4Hz" },
    m3: { voice: "af-ZA-WillemNeural", pitch: "+5Hz" },
    f1: { voice: "af-ZA-AdriNeural", pitch: "+0Hz" },
    f2: { voice: "af-ZA-AdriNeural", pitch: "-4Hz" },
    f3: { voice: "af-ZA-AdriNeural", pitch: "+5Hz" },
  },
  sr: {
    m1: { voice: "sr-RS-NicholasNeural", pitch: "+0Hz" },
    m2: { voice: "sr-RS-NicholasNeural", pitch: "-4Hz" },
    m3: { voice: "sr-RS-NicholasNeural", pitch: "+5Hz" },
    f1: { voice: "sr-RS-SophieNeural", pitch: "+0Hz" },
    f2: { voice: "sr-RS-SophieNeural", pitch: "-4Hz" },
    f3: { voice: "sr-RS-SophieNeural", pitch: "+5Hz" },
  },
  bg: {
    m1: { voice: "bg-BG-BorislavNeural", pitch: "+0Hz" },
    m2: { voice: "bg-BG-BorislavNeural", pitch: "-4Hz" },
    m3: { voice: "bg-BG-BorislavNeural", pitch: "+5Hz" },
    f1: { voice: "bg-BG-KalinaNeural", pitch: "+0Hz" },
    f2: { voice: "bg-BG-KalinaNeural", pitch: "-4Hz" },
    f3: { voice: "bg-BG-KalinaNeural", pitch: "+5Hz" },
  },
  sq: {
    m1: { voice: "sq-AL-IlirNeural", pitch: "+0Hz" },
    m2: { voice: "sq-AL-IlirNeural", pitch: "-4Hz" },
    m3: { voice: "sq-AL-IlirNeural", pitch: "+5Hz" },
    f1: { voice: "sq-AL-AnilaNeural", pitch: "+0Hz" },
    f2: { voice: "sq-AL-AnilaNeural", pitch: "-4Hz" },
    f3: { voice: "sq-AL-AnilaNeural", pitch: "+5Hz" },
  },
  sk: {
    m1: { voice: "sk-SK-LukasNeural", pitch: "+0Hz" },
    m2: { voice: "sk-SK-LukasNeural", pitch: "-4Hz" },
    m3: { voice: "sk-SK-LukasNeural", pitch: "+5Hz" },
    f1: { voice: "sk-SK-ViktoriaNeural", pitch: "+0Hz" },
    f2: { voice: "sk-SK-ViktoriaNeural", pitch: "-4Hz" },
    f3: { voice: "sk-SK-ViktoriaNeural", pitch: "+5Hz" },
  },
  ka: {
    m1: { voice: "ka-GE-GiorgiNeural", pitch: "+0Hz" },
    m2: { voice: "ka-GE-GiorgiNeural", pitch: "-4Hz" },
    m3: { voice: "ka-GE-GiorgiNeural", pitch: "+5Hz" },
    f1: { voice: "ka-GE-EkaNeural", pitch: "+0Hz" },
    f2: { voice: "ka-GE-EkaNeural", pitch: "-4Hz" },
    f3: { voice: "ka-GE-EkaNeural", pitch: "+5Hz" },
  },
  pcm: {
    m1: { voice: "en-NG-AbeoNeural", pitch: "+0Hz" },
    m2: { voice: "en-NG-AbeoNeural", pitch: "-4Hz" },
    m3: { voice: "en-NG-AbeoNeural", pitch: "+5Hz" },
    f1: { voice: "en-NG-EzinneNeural", pitch: "+0Hz" },
    f2: { voice: "en-NG-EzinneNeural", pitch: "-4Hz" },
    f3: { voice: "en-NG-EzinneNeural", pitch: "+5Hz" },
  },
  yue: {
    m1: { voice: "zh-HK-WanLungNeural", pitch: "+0Hz" },
    m2: { voice: "zh-HK-WanLungNeural", pitch: "-4Hz" },
    m3: { voice: "zh-HK-WanLungNeural", pitch: "+5Hz" },
    f1: { voice: "zh-HK-HiuMaanNeural", pitch: "+0Hz" },
    f2: { voice: "zh-HK-HiuGaaiNeural", pitch: "+0Hz" },
    f3: { voice: "zh-HK-HiuMaanNeural", pitch: "+4Hz" },
  },
  gu: {
    m1: { voice: "gu-IN-NiranjanNeural", pitch: "+0Hz" },
    m2: { voice: "gu-IN-NiranjanNeural", pitch: "-4Hz" },
    m3: { voice: "gu-IN-NiranjanNeural", pitch: "+5Hz" },
    f1: { voice: "gu-IN-DhwaniNeural", pitch: "+0Hz" },
    f2: { voice: "gu-IN-DhwaniNeural", pitch: "-4Hz" },
    f3: { voice: "gu-IN-DhwaniNeural", pitch: "+5Hz" },
  },
  kn: {
    m1: { voice: "kn-IN-GaganNeural", pitch: "+0Hz" },
    m2: { voice: "kn-IN-GaganNeural", pitch: "-4Hz" },
    m3: { voice: "kn-IN-GaganNeural", pitch: "+5Hz" },
    f1: { voice: "kn-IN-SapnaNeural", pitch: "+0Hz" },
    f2: { voice: "kn-IN-SapnaNeural", pitch: "-4Hz" },
    f3: { voice: "kn-IN-SapnaNeural", pitch: "+5Hz" },
  },
  my: {
    m1: { voice: "my-MM-ThihaNeural", pitch: "+0Hz" },
    m2: { voice: "my-MM-ThihaNeural", pitch: "-4Hz" },
    m3: { voice: "my-MM-ThihaNeural", pitch: "+5Hz" },
    f1: { voice: "my-MM-NilarNeural", pitch: "+0Hz" },
    f2: { voice: "my-MM-NilarNeural", pitch: "-4Hz" },
    f3: { voice: "my-MM-NilarNeural", pitch: "+5Hz" },
  },
  ml: {
    m1: { voice: "ml-IN-MidhunNeural", pitch: "+0Hz" },
    m2: { voice: "ml-IN-MidhunNeural", pitch: "-4Hz" },
    m3: { voice: "ml-IN-MidhunNeural", pitch: "+5Hz" },
    f1: { voice: "ml-IN-SobhanaNeural", pitch: "+0Hz" },
    f2: { voice: "ml-IN-SobhanaNeural", pitch: "-4Hz" },
    f3: { voice: "ml-IN-SobhanaNeural", pitch: "+5Hz" },
  },
  km: {
    m1: { voice: "km-KH-PisethNeural", pitch: "+0Hz" },
    m2: { voice: "km-KH-PisethNeural", pitch: "-4Hz" },
    m3: { voice: "km-KH-PisethNeural", pitch: "+5Hz" },
    f1: { voice: "km-KH-SreymomNeural", pitch: "+0Hz" },
    f2: { voice: "km-KH-SreymomNeural", pitch: "-4Hz" },
    f3: { voice: "km-KH-SreymomNeural", pitch: "+5Hz" },
  },
  si: {
    m1: { voice: "si-LK-SameeraNeural", pitch: "+0Hz" },
    m2: { voice: "si-LK-SameeraNeural", pitch: "-4Hz" },
    m3: { voice: "si-LK-SameeraNeural", pitch: "+5Hz" },
    f1: { voice: "si-LK-ThiliniNeural", pitch: "+0Hz" },
    f2: { voice: "si-LK-ThiliniNeural", pitch: "-4Hz" },
    f3: { voice: "si-LK-ThiliniNeural", pitch: "+5Hz" },
  },
  hr: {
    m1: { voice: "hr-HR-SreckoNeural", pitch: "+0Hz" },
    m2: { voice: "hr-HR-SreckoNeural", pitch: "-4Hz" },
    m3: { voice: "hr-HR-SreckoNeural", pitch: "+5Hz" },
    f1: { voice: "hr-HR-GabrijelaNeural", pitch: "+0Hz" },
    f2: { voice: "hr-HR-GabrijelaNeural", pitch: "-4Hz" },
    f3: { voice: "hr-HR-GabrijelaNeural", pitch: "+5Hz" },
  },
};

function normalizeTtsLang(rawLang?: string): string {
  const lower = (rawLang ?? "en").trim().toLowerCase().replace(/_/g, "-");
  if (lower === "en-gb" || lower === "en-uk") return "en-gb";
  return lower.split("-")[0] || "en";
}

const MAX_CACHE_ENTRIES = 1500;
const audioCache = new Map<string, TtsAudioResult>();
const inFlightRequests = new Map<string, Promise<TtsAudioResult>>();

let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") return null;
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return geminiClient;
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

async function synthesizeWithEdge(
  text: string,
  voiceName: string,
  ratePercent: string,
  pitch = "+0Hz",
): Promise<TtsAudioResult> {
  const tts = new MsEdgeTTS({
    connectionTimeoutMs: 6500,
    synthesisTimeoutMs: 12000,
  });
  try {
    await tts.setMetadata(
      voiceName,
      OUTPUT_FORMAT.AUDIO_24KHZ_96KBITRATE_MONO_MP3,
    );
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
  } finally {
    tts.close();
  }
}

async function synthesizeWithGemini(
  text: string,
  slow: boolean,
  langCode: string,
  voiceId: TtsVoiceId,
  podcastStyle = false,
): Promise<TtsAudioResult | null> {
  const ai = getGeminiClient();
  if (!ai) return null;

  const isBritish = langCode === "en-gb";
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
    "en-gb": "British English (RP)",
  };
  const langLabel = langMap[langCode] ?? "English";
  const isFemale = voiceId.startsWith("f");
  const genderWord = isFemale ? "female" : "male";
  const style = podcastStyle
    ? `Warm, engaging, natural ${genderWord} ${langLabel} podcast host speaking conversationally with authentic intonation and human pacing`
    : slow
      ? `Crystal-clear, crisp, unhurried ${genderWord} ${langLabel} studio voice articulating every syllable cleanly`
      : `Crystal-clear, bright, articulate ${genderWord} ${langLabel} studio speaker with natural high-definition pronunciation`;

  const geminiVoiceById: Record<TtsVoiceId, string> = {
    m1: isBritish ? "Puck" : "Charon",
    m2: "Fenrir",
    m3: "Puck",
    f1: "Kore",
    f2: "Zephyr",
    f3: "Aoede",
  };

  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash-lite-tts",
    contents: [
      {
        role: "user",
        parts: [
          {
            text,
            speechMetadata: { style },
          },
        ],
      },
    ],
    config: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: geminiVoiceById[voiceId] ?? "Charon",
          },
        },
      },
    },
  });

  const base64Audio =
    response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) return null;
  return {
    buffer: Buffer.from(base64Audio, "base64"),
    contentType: "audio/wav",
  };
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
  const slow = speedTier === "vslow" || speedTier === "slow";
  const normalizedWords = cleanText.split(/\s+/).filter(Boolean);
  const isShortWordItem =
    !podcastMode &&
    normalizedWords.length <= 3 &&
    cleanText.length <= 36 &&
    !/[.!?؟。！？;:]/.test(cleanText);

  // Isolated words & short phrases need deliberate dictionary articulation so
  // neural voices pronounce the full word cleanly instead of rushing/clipping consonants.
  const ratePercent = isShortWordItem
    ? speedTier === "vslow"
      ? "-24%"
      : speedTier === "slow"
        ? "-16%"
        : speedTier === "fast"
          ? "+2%"
          : "-10%"
    : speedTier === "vslow"
      ? "-18%"
      : speedTier === "slow"
        ? "-10%"
        : speedTier === "fast"
          ? "+8%"
          : "-2%";
  const cacheKey = `v5|${langCode}|${voiceId}|${speedTier}|${isShortWordItem ? "w" : "s"}|${podcastMode ? "pod" : "def"}|${cleanText}`;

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

    try {
      const result = await synthesizeWithEdge(
        ttsInputText,
        primarySpec.voice,
        ratePercent,
        primarySpec.pitch,
      );
      setCachedAudio(cacheKey, result);
      return result;
    } catch {
      const sameGenderFallback =
        voiceId === "m1"
          ? langVoices.m2
          : voiceId === "m2"
            ? langVoices.m1
            : voiceId === "f1"
              ? langVoices.f2
              : langVoices.f1;
      const oppositeDefault = voiceId.startsWith("f") ? langVoices.m1 : langVoices.f1;
      const clearEnglishMaleFallbacks =
        langCode === "en" || langCode === "en-gb"
          ? ["en-US-ChristopherNeural", "en-US-EricNeural", "en-US-BrianMultilingualNeural", "en-GB-RyanNeural"]
          : [];
      const cleanNativeFallback = voiceId.startsWith("f")
        ? "en-US-AriaNeural"
        : "en-US-ChristopherNeural";
      const candidates = Array.from(
        new Set(
          [
            sameGenderFallback.voice !== primarySpec.voice ? sameGenderFallback.voice : null,
            ...clearEnglishMaleFallbacks,
            oppositeDefault.voice !== primarySpec.voice ? oppositeDefault.voice : null,
            cleanNativeFallback,
          ].filter((v): v is string => Boolean(v)),
        ),
      );

      for (const fallbackVoice of candidates) {
        try {
          const backup = await synthesizeWithEdge(
            ttsInputText,
            fallbackVoice,
            ratePercent,
            "+0Hz",
          );
          setCachedAudio(cacheKey, backup);
          return backup;
        } catch {
          // try next free Edge voice fallback
        }
      }
    }

    // Never fall back to paid Gemini TTS here so word/sentence reading consumes zero AI credits
    throw new Error("Free Edge TTS synthesis unavailable");
  })();

  inFlightRequests.set(cacheKey, job);
  try {
    return await job;
  } finally {
    inFlightRequests.delete(cacheKey);
  }
}
