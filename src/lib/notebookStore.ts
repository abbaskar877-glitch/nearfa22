import { useEffect, useState } from "react";

export interface NotebookEntry {
  id: string;
  word: string;
  meaningAr: string;
  pron?: string;
  exampleEn?: string;
  noteAr?: string;
  lang: string;
  sourceLabel?: string;
  sourceUrl?: string;
  mastered: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface NotebookDraft {
  word: string;
  meaningAr: string;
  pron?: string;
  exampleEn?: string;
  noteAr?: string;
  lang?: string;
  sourceLabel?: string;
  sourceUrl?: string;
}

const STORAGE_KEY = "nearfa-notebook-v1";
const SYNC_EVENT = "nearfa-notebook-sync";

function normalizeKey(word: string, lang: string): string {
  return `${lang}:${word.trim().toLowerCase().replace(/\s+/g, " ")}`;
}

export function loadNotebookEntries(): NotebookEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is NotebookEntry =>
        Boolean(item) &&
        typeof item.id === "string" &&
        typeof item.word === "string" &&
        typeof item.meaningAr === "string",
    );
  } catch {
    return [];
  }
}

function saveNotebookEntries(entries: NotebookEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function isWordInNotebook(word: string, lang = "en"): boolean {
  const id = normalizeKey(word, lang);
  return loadNotebookEntries().some((item) => item.id === id);
}

export function saveWordToNotebook(draft: NotebookDraft): { entry: NotebookEntry; added: boolean } {
  const lang = draft.lang || "en";
  const cleanWord = draft.word.trim();
  const cleanMeaning = draft.meaningAr.trim();
  const id = normalizeKey(cleanWord, lang);
  const now = Date.now();
  const list = loadNotebookEntries();
  const idx = list.findIndex((item) => item.id === id);

  if (idx >= 0) {
    const prev = list[idx];
    const updated: NotebookEntry = {
      ...prev,
      word: cleanWord || prev.word,
      meaningAr: cleanMeaning || prev.meaningAr,
      pron: draft.pron ?? prev.pron,
      exampleEn: draft.exampleEn ?? prev.exampleEn,
      noteAr: draft.noteAr !== undefined ? draft.noteAr : prev.noteAr,
      sourceLabel: draft.sourceLabel ?? prev.sourceLabel,
      sourceUrl: draft.sourceUrl ?? prev.sourceUrl,
      updatedAt: now,
    };
    const next = [...list];
    next[idx] = updated;
    saveNotebookEntries(next);
    return { entry: updated, added: false };
  }

  const created: NotebookEntry = {
    id,
    word: cleanWord,
    meaningAr: cleanMeaning || "—",
    pron: draft.pron?.trim() || undefined,
    exampleEn: draft.exampleEn?.trim() || undefined,
    noteAr: draft.noteAr?.trim() || undefined,
    lang,
    sourceLabel: draft.sourceLabel,
    sourceUrl: draft.sourceUrl,
    mastered: false,
    createdAt: now,
    updatedAt: now,
  };
  saveNotebookEntries([created, ...list]);
  return { entry: created, added: true };
}

export function toggleWordInNotebook(draft: NotebookDraft): { saved: boolean } {
  const lang = draft.lang || "en";
  const id = normalizeKey(draft.word, lang);
  const list = loadNotebookEntries();
  if (list.some((item) => item.id === id)) {
    saveNotebookEntries(list.filter((item) => item.id !== id));
    return { saved: false };
  }
  saveWordToNotebook(draft);
  return { saved: true };
}

export function toggleNotebookMastered(id: string): void {
  const list = loadNotebookEntries();
  saveNotebookEntries(
    list.map((item) =>
      item.id === id ? { ...item, mastered: !item.mastered, updatedAt: Date.now() } : item,
    ),
  );
}

export function updateNotebookNote(id: string, noteAr: string): void {
  const list = loadNotebookEntries();
  saveNotebookEntries(
    list.map((item) =>
      item.id === id
        ? { ...item, noteAr: noteAr.trim() || undefined, updatedAt: Date.now() }
        : item,
    ),
  );
}

export function removeNotebookEntry(id: string): void {
  const list = loadNotebookEntries();
  saveNotebookEntries(list.filter((item) => item.id !== id));
}

export function useNotebookEntries(langFilter?: string): NotebookEntry[] {
  const [entries, setEntries] = useState<NotebookEntry[]>(() => loadNotebookEntries());

  useEffect(() => {
    const sync = () => setEntries(loadNotebookEntries());
    sync();
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (!langFilter) return entries;
  return entries.filter((e) => e.lang === langFilter);
}
