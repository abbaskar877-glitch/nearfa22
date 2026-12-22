import type { LanguagePronunciationCurriculum } from "./types";
import { resolveGrammarLanguage } from "../grammar/registry";

const cache = new Map<string, LanguagePronunciationCurriculum>();

export async function loadLanguagePronunciation(
  code: string,
): Promise<LanguagePronunciationCurriculum> {
  const safeCode = resolveGrammarLanguage(code);
  const hit = cache.get(safeCode);
  if (hit) return hit;

  const base = import.meta.env.BASE_URL || "/";
  const url = `${base}pronunciation/${encodeURIComponent(safeCode)}.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to load pronunciation curriculum for ${safeCode}`);
  }
  const merged = (await res.json()) as LanguagePronunciationCurriculum;
  cache.set(safeCode, merged);
  return merged;
}
