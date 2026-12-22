import type { LanguageSpeakingCurriculum } from "./types";
import { GRAMMAR_LANGUAGES, resolveGrammarLanguage } from "../grammar/registry";

export const SPEAKING_LANGUAGES = GRAMMAR_LANGUAGES;

const cache = new Map<string, LanguageSpeakingCurriculum>();

export async function loadLanguageSpeaking(
  code: string,
): Promise<LanguageSpeakingCurriculum> {
  const safeCode = resolveGrammarLanguage(code);
  const hit = cache.get(safeCode);
  if (hit) return hit;

  let loaded: LanguageSpeakingCurriculum;
  switch (safeCode) {
    case "en":
    case "en-gb":
    case "fr":
    case "es":
    case "de":
    case "it":
    case "pt":
    case "ar":
    case "ru":
    case "tr":
    case "fa":
    case "ja":
    case "ko":
    case "zh":
      loaded = (await import("./coreGlobal")).CORE_SPEAKING_CURRICULA[safeCode];
      break;
    case "nl":
    case "sv":
    case "da":
    case "no":
    case "fi":
    case "af":
    case "ro":
    case "el":
    case "sq":
      loaded = (await import("./europeanNordic")).EUROPEAN_NORDIC_SPEAKING_CURRICULA[safeCode];
      break;
    case "pl":
    case "uk":
    case "cs":
    case "sk":
    case "hu":
    case "sr":
    case "bg":
    case "hr":
    case "ka":
      loaded = (await import("./slavicCaucasus")).SLAVIC_CAUCASUS_SPEAKING_CURRICULA[safeCode];
      break;
    case "hi":
    case "ur":
    case "bn":
    case "mr":
    case "te":
    case "ta":
    case "gu":
    case "kn":
    case "ml":
    case "ne":
    case "si":
    case "ps":
      loaded = (await import("./southAsian")).SOUTH_ASIAN_SPEAKING_CURRICULA[safeCode];
      break;
    case "id":
    case "ms":
    case "vi":
    case "th":
    case "tl":
    case "my":
    case "km":
    case "yue":
      loaded = (await import("./seAsianCantonese")).SE_ASIAN_CANTONESE_SPEAKING[safeCode];
      break;
    case "uz":
    case "az":
    case "kk":
    case "am":
    case "sw":
    case "zu":
    case "so":
    case "pcm":
      loaded = (await import("./turkicAfrican")).TURKIC_AFRICAN_SPEAKING[safeCode];
      break;
    default:
      loaded = (await import("./coreGlobal")).CORE_SPEAKING_CURRICULA.en;
  }

  cache.set(safeCode, loaded);
  return loaded;
}
