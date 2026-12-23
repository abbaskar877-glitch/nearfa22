import { useEffect, useState } from "react";
import { queryOptions } from "@tanstack/react-query";

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export type MovieGender = "male" | "female";
export type MovieGenre = "drama" | "action" | "comedy" | "scifi" | "animation";
export type MovieLevel = "A1" | "A2" | "B1" | "B2" | "C1";
export type MovieSourceType = "youtube" | "archive_mp4";

export interface MovieLine {
  speaker: string;
  en: string;
  ar: string;
  pron: string;
  startSec?: number;
  endSec?: number;
  noteAr?: string;
}

export interface MovieVocabItem {
  word: string;
  meaningAr: string;
  pron: string;
  exampleEn: string;
}

export interface MovieClipSummary {
  id: string;
  gender: MovieGender;
  sourceType: MovieSourceType;
  movieId: string;
  movieTitle: string;
  movieTitleAr: string;
  sceneTitle: string;
  sceneTitleAr: string;
  year: number;
  level: MovieLevel;
  genre: MovieGenre;
  genreAr: string;
  speaker: string;
  youtubeId: string;
  posterUrl?: string;
  durationLabel: string;
  sceneContextAr: string;
  lineCount: number;
  vocabCount: number;
}

export interface MovieGroupMeta {
  movieId: string;
  titleAr: string;
  titleEn: string;
  count: number;
}

export interface MoviesListResponse {
  gender: MovieGender;
  totalInGender: number;
  totalFiltered: number;
  page: number;
  pageSize: number;
  totalPages: number;
  counts: {
    male: number;
    female: number;
  };
  movieGroups: MovieGroupMeta[];
  clips: MovieClipSummary[];
}

export interface MovieClipDetail extends MovieClipSummary {
  mp4Url?: string;
  startSec?: number;
  endSec?: number;
  lines: MovieLine[];
  keyVocab: MovieVocabItem[];
  prevId: string | null;
  nextId: string | null;
  positionInGender: number;
  totalInGender: number;
}

const GENDER_KEY = "lugha-movies-gender-v1";
const PROGRESS_KEY = "lugha-movies-progress-v1";
const SYNC_EVENT = "lugha-movies-sync";

export interface MoviesProgressState {
  completedIds: string[];
  lastByGender: Partial<Record<MovieGender, string>>;
}

export function loadMovieGenderPref(): MovieGender | null {
  try {
    const raw = localStorage.getItem(GENDER_KEY);
    if (raw === "male" || raw === "female") return raw;
  } catch {
    // ignore
  }
  return null;
}

export function saveMovieGenderPref(gender: MovieGender | null): void {
  try {
    if (gender === null) {
      localStorage.removeItem(GENDER_KEY);
    } else {
      localStorage.setItem(GENDER_KEY, gender);
    }
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // ignore
  }
}

export function loadMoviesProgress(): MoviesProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { completedIds: [], lastByGender: {} };
    const parsed = JSON.parse(raw) as Partial<MoviesProgressState>;
    return {
      completedIds: Array.isArray(parsed.completedIds) ? parsed.completedIds : [],
      lastByGender:
        parsed.lastByGender && typeof parsed.lastByGender === "object"
          ? parsed.lastByGender
          : {},
    };
  } catch {
    return { completedIds: [], lastByGender: {} };
  }
}

export function markMovieClipCompleted(clipId: string): MoviesProgressState {
  const cur = loadMoviesProgress();
  if (!cur.completedIds.includes(clipId)) {
    const next: MoviesProgressState = {
      ...cur,
      completedIds: [...cur.completedIds, clipId],
    };
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(SYNC_EVENT));
    } catch {
      // ignore
    }
    return next;
  }
  return cur;
}

export function recordLastWatchedMovie(gender: MovieGender, clipId: string): void {
  const cur = loadMoviesProgress();
  if (cur.lastByGender[gender] === clipId) return;
  const next: MoviesProgressState = {
    ...cur,
    lastByGender: {
      ...cur.lastByGender,
      [gender]: clipId,
    },
  };
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // ignore
  }
}

export function useMoviesState() {
  const [gender, setGender] = useState<MovieGender | null>(() => loadMovieGenderPref());
  const [progress, setProgress] = useState<MoviesProgressState>(() => loadMoviesProgress());

  useEffect(() => {
    const sync = () => {
      setGender(loadMovieGenderPref());
      setProgress(loadMoviesProgress());
    };
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return {
    gender,
    setGender: saveMovieGenderPref,
    progress,
    markCompleted: markMovieClipCompleted,
    recordLastWatched: recordLastWatchedMovie,
  };
}

export const moviesListQuery = (params: {
  gender: MovieGender;
  movieId?: string;
  level?: string;
  genre?: string;
  search?: string;
  page?: number;
  pageSize?: number;
  uiLang?: string;
}) =>
  queryOptions({
    queryKey: [
      "movies-list",
      params.uiLang ?? "ar",
      params.gender,
      params.movieId ?? "all",
      params.level ?? "all",
      params.genre ?? "all",
      params.search ?? "",
      params.page ?? 0,
      params.pageSize ?? 24,
    ],
    queryFn: () => {
      const qs = new URLSearchParams({
        uiLang: params.uiLang ?? "ar",
        gender: params.gender,
        movieId: params.movieId ?? "all",
        level: params.level ?? "all",
        genre: params.genre ?? "all",
        search: params.search ?? "",
        page: String(params.page ?? 0),
        pageSize: String(params.pageSize ?? 24),
      });
      return fetchJson<MoviesListResponse>(`/api/movies?${qs.toString()}`);
    },
    staleTime: 5 * 60 * 1000,
  });

export const movieDetailQuery = (clipId: string, uiLang = "ar") =>
  queryOptions({
    queryKey: ["movie-detail", clipId, uiLang],
    queryFn: () =>
      fetchJson<MovieClipDetail>(
        `/api/movies/${encodeURIComponent(clipId)}?uiLang=${encodeURIComponent(uiLang)}`,
      ),
    enabled: Boolean(clipId),
    staleTime: 10 * 60 * 1000,
  });

export function getClipPosterUrl(clip: Pick<MovieClipSummary, "sourceType" | "youtubeId" | "posterUrl">): string {
  if (clip.sourceType === "youtube" && clip.youtubeId) {
    return `https://i.ytimg.com/vi/${encodeURIComponent(clip.youtubeId)}/hqdefault.jpg`;
  }
  return clip.posterUrl || "";
}

export function getMovieStreamUrl(clipId: string): string {
  return `/api/movies/${encodeURIComponent(clipId)}/stream`;
}

export function getYoutubeWatchUrl(youtubeId: string): string {
  return `https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}`;
}
