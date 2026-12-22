import { useCallback, useEffect, useMemo, useState } from "react";

export type CustomVocabKind = "word" | "sentence";

export interface CustomVocabItem {
  id: string;
  kind: CustomVocabKind;
  lang: string;
  target: string;
  meaning: string;
  pron?: string;
  level: number;
  createdAt: number;
}

const STORAGE_KEY = "nearfa-custom-vocab-v1";
const SYNC_EVENT = "nearfa-custom-vocab-sync";

export function loadAllCustomVocab(): CustomVocabItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomVocabItem =>
        Boolean(item) &&
        typeof item.id === "string" &&
        (item.kind === "word" || item.kind === "sentence") &&
        typeof item.lang === "string" &&
        typeof item.target === "string" &&
        typeof item.meaning === "string",
    );
  } catch {
    return [];
  }
}

function saveAllCustomVocab(items: CustomVocabItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // ignore quota errors
  }
}

export function addCustomVocabItem(input: {
  kind: CustomVocabKind;
  lang: string;
  target: string;
  meaning: string;
  pron?: string;
  level?: number;
}): CustomVocabItem | null {
  const target = input.target.trim();
  const meaning = input.meaning.trim();
  if (!target || !meaning) return null;

  const lang = (input.lang || "en").trim() || "en";
  const level =
    typeof input.level === "number" && input.level >= 0 && input.level <= 5
      ? Math.floor(input.level)
      : 0;
  const pron = input.pron?.trim() || undefined;
  const now = Date.now();
  const id = `${input.kind === "sentence" ? "cs" : "cw"}_${now}_${Math.random().toString(36).slice(2, 7)}`;

  const created: CustomVocabItem = {
    id,
    kind: input.kind,
    lang,
    target,
    meaning,
    pron,
    level,
    createdAt: now,
  };

  const existing = loadAllCustomVocab();
  saveAllCustomVocab([created, ...existing]);
  return created;
}

export function removeCustomVocabItem(id: string) {
  const existing = loadAllCustomVocab();
  saveAllCustomVocab(existing.filter((item) => item.id !== id));
}

export function useCustomVocab(lang: string) {
  const [all, setAll] = useState<CustomVocabItem[]>(() => loadAllCustomVocab());

  useEffect(() => {
    const sync = () => setAll(loadAllCustomVocab());
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const scoped = useMemo(
    () => all.filter((item) => (item.lang || "en") === (lang || "en")),
    [all, lang],
  );

  const customWords = useMemo(
    () => scoped.filter((item) => item.kind === "word"),
    [scoped],
  );

  const customSentences = useMemo(
    () => scoped.filter((item) => item.kind === "sentence"),
    [scoped],
  );

  const addItem = useCallback(
    (input: {
      kind: CustomVocabKind;
      target: string;
      meaning: string;
      pron?: string;
      level?: number;
    }) => addCustomVocabItem({ ...input, lang }),
    [lang],
  );

  const removeItem = useCallback((id: string) => removeCustomVocabItem(id), []);

  return {
    customItems: scoped,
    customWords,
    customSentences,
    addItem,
    removeItem,
  };
}
