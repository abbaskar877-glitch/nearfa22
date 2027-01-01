import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AudioLines,
  ChevronsRight,
  Download,
  Film,
  Info,
  LoaderCircle,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Settings,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  CartoonAction,
  CartoonCharacter,
  CartoonSceneId,
  CartoonSeekRequest,
  CartoonVideoPlayerState,
  CartoonVideoSegment,
  CartoonWordToken,
  formatDurationClock,
  loadMusicIsolationPref,
  RealCartoonCue,
  RealCartoonEpisodeSummary,
  saveMusicIsolationPref,
} from "../lib/cartoons";
import { localizeClientPhonetic } from "../lib/latinPhoneticRules";
import {
  fetchNeuralTtsBlobUrl,
  getCurrentUiLang,
  playAudio,
  stopAllSpeech,
  unlockAudioPlayback,
} from "../lib/prefs";
import { createVocalIsolatorGraph, VocalIsolatorGraph } from "../lib/vocalIsolator";
import { cn } from "../lib/utils";
import teacherNaThumbImg from "../assets/images/teacher_na_v2_base_1798823146834.jpg";
import { CartoonTheaterSvg, CartoonThumbnailSvg } from "./CartoonSceneArt";
import {
  DevVideoExportPopover,
  type DevVideoExportConfig,
} from "./DevVideoExportPopover";
import { TeacherNaChalkboardModal } from "./TeacherNaChalkboardModal";

const TEACHER_NA_AUTO_STORAGE_KEY = "nearfa-teacher-na-auto-v1";

function loadTeacherNaAutoPref(): boolean {
  try {
    const raw = localStorage.getItem(TEACHER_NA_AUTO_STORAGE_KEY);
    if (raw === "0") return false;
    return true;
  } catch {
    return true;
  }
}

function saveTeacherNaAutoPref(enabled: boolean) {
  try {
    localStorage.setItem(TEACHER_NA_AUTO_STORAGE_KEY, enabled ? "1" : "0");
  } catch {
    // ignore
  }
}

export interface RealCartoonVideoPlayerProps {
  idKey: string;
  lang?: string;
  episodeId?: string;
  proxySrcOverride?: string;
  titleAr: string;
  seriesAr: string;
  videoUrl: string;
  posterUrl: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  segments?: CartoonVideoSegment[];
  lines: RealCartoonCue[];
  hasSynthesizedLines?: boolean;
  nativeAudioMatchesLang?: boolean;
  mode?: "video" | "animated";
  scene?: CartoonSceneId;
  palette?: [string, string, string];
  characters?: {
    a: CartoonCharacter;
    b: CartoonCharacter;
  };
  seekRequest?: CartoonSeekRequest | null;
  showTranslation: boolean;
  showPronunciation: boolean;
  autoAdvance: boolean;
  initialAutoPlay?: boolean;
  onToggleTranslation: () => void;
  onTogglePronunciation: () => void;
  onToggleAutoAdvance: () => void;
  onEnded?: () => void;
  onRequestNextScene?: () => void;
  onStateChange?: (state: CartoonVideoPlayerState) => void;
  emptyDialogueNode?: ReactNode;
  devExportConfig?: DevVideoExportConfig;
}

export function RealCartoonThumbnail({
  episode,
  className,
}: {
  episode: Pick<
    RealCartoonEpisodeSummary,
    | "posterUrl"
    | "seriesAr"
    | "title"
    | "partCount"
    | "totalClipDurationSec"
    | "mode"
    | "scene"
    | "palette"
    | "characters"
  >;
  className?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const useAnimatedThumb =
    (episode.mode === "animated" || !episode.posterUrl) &&
    Boolean(episode.scene && episode.palette && episode.characters);

  return (
    <div
      className={cn(
        "relative aspect-video shrink-0 overflow-hidden rounded-xl border border-border/60 bg-muted/80",
        className,
      )}
    >
      {useAnimatedThumb && episode.scene && episode.palette && episode.characters ? (
        <CartoonThumbnailSvg
          scene={episode.scene}
          palette={episode.palette}
          characters={episode.characters}
          className="transition duration-300 group-hover:scale-105"
        />
      ) : !imgFailed && episode.posterUrl ? (
        <img
          src={episode.posterUrl}
          alt={episode.title}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 bg-muted p-1.5 text-center">
          <Film className="size-4 text-primary/70" />
          <span className="line-clamp-1 text-[10px] font-medium text-muted-foreground">
            {episode.seriesAr}
          </span>
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span className="grid size-7 place-items-center rounded-full bg-primary/95 text-primary-foreground shadow">
          <Play className="size-3 translate-x-[-0.5px] fill-current" />
        </span>
      </span>
      <span
        dir="ltr"
        className="font-display pointer-events-none absolute bottom-1 left-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] font-semibold tabular-nums text-white"
      >
        {formatDurationClock(episode.totalClipDurationSec)}
      </span>
    </div>
  );
}

function segmentCueFallbackTokens(text: string, lang: string): CartoonWordToken[] {
  const baseLangNorm = (lang ?? "").trim().toLowerCase().split("-")[0];
  const isSegTarget =
    baseLangNorm === "ja" ||
    baseLangNorm === "zh" ||
    baseLangNorm === "yue" ||
    baseLangNorm === "th";
  if (isSegTarget && typeof Intl !== "undefined" && "Segmenter" in Intl) {
    try {
      const Seg = Intl.Segmenter as unknown as new (
        locale: string,
        opts: { granularity: string },
      ) => { segment(s: string): Iterable<{ segment: string; isWordLike?: boolean }> };
      const segLocale =
        baseLangNorm === "zh" || baseLangNorm === "yue"
          ? "zh-CN"
          : baseLangNorm === "th"
            ? "th"
            : "ja";
      let order = 0;
      const out: CartoonWordToken[] = [];
      for (const s of new Seg(segLocale, { granularity: "word" }).segment(text)) {
        const piece = s.segment.trim();
        if (!piece) continue;
        if (!s.isWordLike && out.length > 0) {
          out[out.length - 1].text += piece;
          continue;
        }
        out.push({
          text: piece,
          clean: piece,
          gloss: "",
          wordOrder: s.isWordLike ? order++ : null,
        });
      }
      if (order > 0) return out;
    } catch {
      // fall through
    }
  }
  let order = 0;
  return text
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => ({
      text: part,
      clean: part.replace(/^[\s"'“”‘’«»()[\]{}¡¿.,!?;:…؟。！？،؛]+|[\s"'“”‘’«»()[\]{}¡¿.,!?;:…؟。！？،؛]+$/g, ""),
      gloss: "",
      wordOrder: order++,
    }));
}

function getLineTokens(line: RealCartoonCue, lang: string): CartoonWordToken[] {
  if (Array.isArray(line.tokens) && line.tokens.length > 0) {
    return line.tokens;
  }
  return segmentCueFallbackTokens(line.en, lang);
}

const DEFAULT_CHARACTERS: { a: CartoonCharacter; b: CartoonCharacter } = {
  a: {
    nameEn: "Alex",
    nameAr: "الشخصية ١",
    shirt: "#2563eb",
    hair: "#1e293b",
    skin: "#f5cba7",
    pitch: 0.94,
    kind: "human",
  },
  b: {
    nameEn: "Maya",
    nameAr: "الشخصية ٢",
    shirt: "#e11d48",
    hair: "#451a03",
    skin: "#fde8d7",
    pitch: 1.16,
    kind: "human",
  },
};

const RTL_TARGET_LANGS = new Set(["ar", "fa", "ur", "ps", "ckb", "sd", "ug", "he"]);

function isTargetRtl(lang: string): boolean {
  const base = (lang || "").trim().toLowerCase().split("-")[0];
  return RTL_TARGET_LANGS.has(base);
}

function virtualToRaw(
  vSec: number,
  segs: CartoonVideoSegment[],
): { segIdx: number; rawSec: number; seg: CartoonVideoSegment } {
  const clamped = Math.max(0, vSec);
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (clamped <= s.virtualEnd || i === segs.length - 1) {
      const offset = Math.max(0, Math.min(s.duration, clamped - s.virtualStart));
      return { segIdx: i, rawSec: s.origStartSec + offset, seg: s };
    }
  }
  const first = segs[0];
  return { segIdx: 0, rawSec: first.origStartSec, seg: first };
}

interface DialogueStackProps {
  lines: RealCartoonCue[];
  lang: string;
  activeLineIndex: number;
  activeWordIndex: number;
  isPlaying: boolean;
  showWordGlosses: boolean;
  showTranslation: boolean;
  showPronunciation: boolean;
  selectedWordInfo: { lineIdx: number; tokenIdx: number; token: CartoonWordToken } | null;
  onSelectLine: (lineIdx: number) => void;
  onTapWord: (lineIdx: number, tokenIdx: number, token: CartoonWordToken, speaker?: "a" | "b") => void;
  emptyDialogueNode?: ReactNode;
}

const AUTO_TRANS_CACHE_KEY = "nearfa-cartoon-autotrans-v1";
const autoTransMemoryCache = new Map<string, string>();
let autoTransCacheLoaded = false;

function loadAutoTransCache() {
  if (autoTransCacheLoaded) return;
  autoTransCacheLoaded = true;
  try {
    const raw = localStorage.getItem(AUTO_TRANS_CACHE_KEY);
    if (!raw) return;
    const obj = JSON.parse(raw) as Record<string, string>;
    if (obj && typeof obj === "object") {
      for (const [k, v] of Object.entries(obj)) {
        if (typeof v === "string" && v.trim()) {
          autoTransMemoryCache.set(k, v);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
}

function saveAutoTransCache() {
  try {
    const entries = Array.from(autoTransMemoryCache.entries()).slice(-300);
    localStorage.setItem(AUTO_TRANS_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore storage errors
  }
}

function needsAutoTranslation(sourceText: string, existingTrans: string | undefined, targetLang: string): boolean {
  const src = sourceText.trim();
  if (!src) return false;
  const ex = (existingTrans ?? "").trim();
  if (!ex) return true;
  if (ex.toLowerCase() === src.toLowerCase()) return true;
  if (targetLang.startsWith("ar") && !/[\u0600-\u06FF]/.test(ex) && /[a-zA-Z]{2,}/.test(ex)) {
    return true;
  }
  return false;
}

async function fetchAutoTranslationsBatch(
  texts: string[],
  targetLang: string,
): Promise<Array<string | null>> {
  const tl = (targetLang || "ar").split("-")[0] || "ar";
  loadAutoTransCache();
  const results: Array<string | null> = new Array(texts.length).fill(null);
  const missingIdx: number[] = [];
  const missingTexts: string[] = [];

  for (let i = 0; i < texts.length; i += 1) {
    const clean = texts[i].trim();
    if (!clean) continue;
    const hit = autoTransMemoryCache.get(`${tl}::${clean}`);
    if (hit) {
      results[i] = hit;
    } else {
      missingIdx.push(i);
      missingTexts.push(clean);
    }
  }
  if (missingTexts.length === 0) return results;

  // Primary: clients5 multi-q POST returns exact 1:1 array without rate-limiting like gtx
  try {
    const params = new URLSearchParams();
    for (const t of missingTexts) params.append("q", t);
    const res = await fetch(
      `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=${encodeURIComponent(tl)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: params,
        signal: AbortSignal.timeout(8000),
      },
    );
    if (res.ok) {
      const data = (await res.json()) as unknown;
      if (Array.isArray(data) && data.length === missingTexts.length) {
        for (let j = 0; j < missingTexts.length; j += 1) {
          const item = data[j];
          const translated = (
            typeof item === "string"
              ? item
              : Array.isArray(item) && typeof item[0] === "string"
                ? item[0]
                : ""
          ).trim();
          if (translated) {
            results[missingIdx[j]] = translated;
            autoTransMemoryCache.set(`${tl}::${missingTexts[j]}`, translated);
          }
        }
        saveAutoTransCache();
        return results;
      }
    }
  } catch {
    // fall through to single fallback
  }

  // Secondary fallback: newline-joined gtx request
  try {
    const joined = missingTexts.map((t) => t.replace(/\r?\n/g, " ")).join("\n");
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(tl)}&dt=t&q=${encodeURIComponent(joined)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(7000) });
    if (res.ok) {
      const data = (await res.json()) as unknown;
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const full = (data[0] as unknown[])
          .map((part) => (Array.isArray(part) && typeof part[0] === "string" ? part[0] : ""))
          .join("");
        const split = full.split(/\r?\n/);
        if (split.length === missingTexts.length) {
          for (let j = 0; j < missingTexts.length; j += 1) {
            const translated = (split[j] ?? "").trim();
            if (translated) {
              results[missingIdx[j]] = translated;
              autoTransMemoryCache.set(`${tl}::${missingTexts[j]}`, translated);
            }
          }
          saveAutoTransCache();
        }
      }
    }
  } catch {
    // ignore network failure
  }
  return results;
}

function InterlinearDialogueStack({
  lines,
  lang,
  activeLineIndex,
  activeWordIndex,
  isPlaying,
  showWordGlosses,
  showTranslation,
  showPronunciation,
  selectedWordInfo,
  onSelectLine,
  onTapWord,
  emptyDialogueNode,
}: DialogueStackProps) {
  const isRtlTarget = isTargetRtl(lang);
  const uiLang = (getCurrentUiLang() || "ar").split("-")[0] || "ar";
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const lineRefs = useRef<Array<HTMLDivElement | null>>([]);
  const activeWordRef = useRef<HTMLButtonElement | null>(null);
  const [autoTranslations, setAutoTranslations] = useState<Record<string, string>>({});
  const inFlightKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!showTranslation || lines.length === 0) return;
    loadAutoTransCache();
    let cancelled = false;
    const startIdx = Math.max(0, activeLineIndex - 1);
    const endIdx = Math.min(lines.length, startIdx + 20);
    const candidates: Array<{ key: string; src: string }> = [];
    const seen = new Set<string>();
    for (let i = startIdx; i < endIdx; i += 1) {
      const l = lines[i];
      const src = (l.en ?? "").trim();
      if (!needsAutoTranslation(src, l.ar, uiLang)) continue;
      const cacheKey = `${uiLang}::${src}`;
      if (seen.has(cacheKey)) continue;
      seen.add(cacheKey);
      const cached = autoTransMemoryCache.get(cacheKey);
      if (cached) {
        if (!autoTranslations[cacheKey]) {
          setAutoTranslations((prev) => (prev[cacheKey] ? prev : { ...prev, [cacheKey]: cached }));
        }
        continue;
      }
      if (!inFlightKeysRef.current.has(cacheKey)) {
        candidates.push({ key: cacheKey, src });
      }
    }
    if (candidates.length === 0) return;
    candidates.forEach((c) => inFlightKeysRef.current.add(c.key));
    void (async () => {
      const batch = candidates.slice(0, 20);
      const translatedList = await fetchAutoTranslationsBatch(
        batch.map((c) => c.src),
        uiLang,
      );
      const updates: Record<string, string> = {};
      batch.forEach((c, idx) => {
        inFlightKeysRef.current.delete(c.key);
        const t = translatedList[idx];
        if (t) updates[c.key] = t;
      });
      if (!cancelled && Object.keys(updates).length > 0) {
        setAutoTranslations((prev) => ({ ...prev, ...updates }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeLineIndex, autoTranslations, lines, showTranslation, uiLang]);

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [lines]);

  useEffect(() => {
    if (activeLineIndex < 0 || !isPlaying) return;
    const container = scrollContainerRef.current;
    const row = lineRefs.current[activeLineIndex];
    if (!container || !row) return;
    if (activeLineIndex === 0) {
      if (container.scrollTop > 2) {
        container.scrollTo({ top: 0, behavior: "smooth" });
      }
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    const targetTop = Math.max(0, container.scrollTop + (rowRect.top - containerRect.top) - 4);
    if (Math.abs(container.scrollTop - targetTop) > 2) {
      container.scrollTo({
        top: targetTop,
        behavior: "smooth",
      });
    }
  }, [activeLineIndex, isPlaying]);

  useEffect(() => {
    if (!isPlaying || activeWordIndex < 0) return;
    const container = scrollContainerRef.current;
    const wordEl = activeWordRef.current;
    if (!container || !wordEl) return;
    const cRect = container.getBoundingClientRect();
    const wRect = wordEl.getBoundingClientRect();
    if (wRect.bottom > cRect.bottom - 16) {
      const targetTop = Math.max(0, container.scrollTop + (wRect.bottom - cRect.bottom) + 20);
      container.scrollTo({ top: targetTop, behavior: "smooth" });
    }
  }, [activeLineIndex, activeWordIndex, isPlaying]);

  if (lines.length === 0) {
    if (emptyDialogueNode) {
      return <>{emptyDialogueNode}</>;
    }
    return (
      <div className="px-5 py-10 text-center text-sm text-muted-foreground">
        فيديو كرتوني بالصوت الأصلي — استمع للحوار وتابع الأحداث.
      </div>
    );
  }

  return (
    <div
      ref={scrollContainerRef}
      className="no-scrollbar relative max-h-[470px] space-y-1 overflow-y-auto px-2 pb-72 pt-1 sm:max-h-[540px] sm:px-4 sm:pt-2"
    >
      {lines.map((line, lineIdx) => {
        const isCurrentLine = lineIdx === activeLineIndex;
        const tokens = getLineTokens(line, lang);
        const srcText = (line.en ?? "").trim();
        const cacheKey = `${uiLang}::${srcText}`;
        const resolvedTranslation = !needsAutoTranslation(srcText, line.ar, uiLang)
          ? (line.ar ?? "").trim()
          : (autoTranslations[cacheKey] || autoTransMemoryCache.get(cacheKey) || (line.ar ?? "").trim());

        return (
          <div
            key={`${lineIdx}-${line.startSec}`}
            ref={(el) => {
              lineRefs.current[lineIdx] = el;
            }}
            onClick={() => onSelectLine(lineIdx)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelectLine(lineIdx);
              }
            }}
            className={cn(
              "group relative cursor-pointer rounded-2xl border px-3.5 py-2.5 transition-colors duration-200 sm:px-4 sm:py-3",
              isCurrentLine
                ? "border-primary/25 bg-card shadow-xs"
                : "border-transparent hover:bg-muted/60",
            )}
          >
            {/* Word-by-word interlinear row */}
            <div
              dir={isRtlTarget ? "rtl" : "ltr"}
              className="flex flex-wrap items-start gap-x-1.5 gap-y-1.5"
            >
              {tokens.map((token, tIdx) => {
                const isLiveSpokenWord =
                  isCurrentLine &&
                  isPlaying &&
                  token.wordOrder !== null &&
                  token.wordOrder === activeWordIndex;
                const isPausedCurrentWord =
                  isCurrentLine &&
                  !isPlaying &&
                  selectedWordInfo === null &&
                  token.wordOrder === 0;
                const isSelectedWord =
                  selectedWordInfo?.lineIdx === lineIdx && selectedWordInfo?.tokenIdx === tIdx;

                const isHighlighted = isLiveSpokenWord || isSelectedWord || isPausedCurrentWord;
                const showGlossText = showWordGlosses && Boolean(token.gloss);

                return (
                  <button
                    key={`${lineIdx}-tok-${tIdx}`}
                    ref={isLiveSpokenWord ? activeWordRef : undefined}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTapWord(lineIdx, tIdx, token, line.speaker);
                    }}
                    className={cn(
                      "inline-flex min-h-[44px] flex-col items-center justify-start rounded-lg px-1.5 py-0.5 text-center transition-colors duration-150 active:scale-95",
                      isLiveSpokenWord
                        ? "border-[1.5px] border-primary bg-primary/20 shadow-xs ring-2 ring-primary/35"
                        : isHighlighted
                          ? "border-[1.5px] border-primary bg-primary/12"
                          : token.isPhrase
                            ? "border border-border bg-muted/70 px-2 hover:bg-muted"
                            : "border-[1.5px] border-transparent hover:bg-muted/70",
                    )}
                  >
                    <span
                      data-no-ui-translate="true"
                      className={cn(
                        "text-[18px] font-bold leading-snug tracking-tight sm:text-[20px]",
                        isCurrentLine ? "text-foreground" : "text-foreground/88",
                      )}
                    >
                      {token.text}
                    </span>

                    {showPronunciation && (() => {
                      const uiBase = (uiLang || "ar").split("-")[0].toLowerCase();
                      const arabicScriptUi = ["ar", "fa", "ur", "ps", "ku"].includes(uiBase);
                      const rawTokPron = (token.pron ?? "").trim();
                      const cleanTokPron =
                        !rawTokPron ||
                        (!arabicScriptUi && /[\u0600-\u06FF]/.test(rawTokPron))
                          ? localizeClientPhonetic("", token.clean || token.text, lang, { uiLang: uiBase })
                          : rawTokPron;
                      if (
                        !cleanTokPron ||
                        cleanTokPron === token.text.trim() ||
                        cleanTokPron === (token.clean ?? "").trim() ||
                        /[\u3040-\u30FF\u4E00-\u9FFF]/.test(cleanTokPron)
                      ) {
                        return null;
                      }
                      return (
                        <span
                          dir="auto"
                          data-no-ui-translate="true"
                          className={cn(
                            "mt-0.5 text-[10px] font-semibold leading-none tracking-tight",
                            isHighlighted ? "text-primary" : "text-primary/80",
                          )}
                        >
                          {cleanTokPron}
                        </span>
                      );
                    })()}

                    {showGlossText && (
                      <span
                        dir="auto"
                        className={cn(
                          "mt-0.5 text-[11.5px] font-normal leading-tight sm:text-[12px]",
                          isHighlighted ? "text-primary font-medium" : "text-muted-foreground",
                        )}
                      >
                        {token.gloss}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Localized Phonetic Pronunciation Line (with instant client fallback) */}
            {showPronunciation && (() => {
              const uiBase = (uiLang || "ar").split("-")[0].toLowerCase();
              const arabicScriptUi = ["ar", "fa", "ur", "ps", "ku"].includes(uiBase);
              const rawLinePron = (line.pron ?? "").trim();
              const resolvedPron =
                rawLinePron && (arabicScriptUi || !/[\u0600-\u06FF]/.test(rawLinePron))
                  ? rawLinePron
                  : localizeClientPhonetic("", srcText, lang, { uiLang: uiBase });
              if (!resolvedPron) return null;
              return (
                <p
                  dir="auto"
                  data-no-ui-translate="true"
                  className={cn(
                    "mt-1.5 text-[11.5px] font-medium leading-relaxed text-primary",
                    isRtlTarget ? "text-right" : "text-left",
                  )}
                >
                  {resolvedPron}
                </p>
              );
            })()}

            {/* Full Natural Sentence Translation */}
            {showTranslation && resolvedTranslation && (
              <p
                dir="auto"
                className={cn(
                  "mt-1.5 text-[13.5px] font-medium leading-relaxed sm:text-[14px]",
                  isCurrentLine ? "text-foreground/85" : "text-muted-foreground",
                )}
              >
                {resolvedTranslation}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

interface BottomBarProps {
  relTime: number;
  durationSec: number;
  isPlaying: boolean;
  isBuffering: boolean;
  isFinished: boolean;
  speed: 0.75 | 1 | 1.25;
  loopMode: "off" | "scene";
  audioEnabled: boolean;
  showWordGlosses: boolean;
  showTranslation: boolean;
  showPronunciation: boolean;
  autoAdvance: boolean;
  ttsVoiceMode: boolean;
  canToggleTtsVoice: boolean;
  musicIsolation?: boolean;
  showMusicIsolation?: boolean;
  selectedWordInfo: { lineIdx: number; tokenIdx: number; token: CartoonWordToken } | null;
  onSeekSlider: (val: number) => void;
  onTogglePlay: () => void;
  onCycleSpeed: () => void;
  onToggleLoop: () => void;
  onSkipNext: () => void;
  onToggleAudio: () => void;
  onToggleWordGlosses: () => void;
  onToggleTranslation: () => void;
  onTogglePronunciation: () => void;
  onToggleAutoAdvance: () => void;
  onToggleTtsVoice: () => void;
  onToggleMusicIsolation?: () => void;
  devExportOpen?: boolean;
  onToggleDevExport?: () => void;
  devExportPopover?: ReactNode;
  teacherNaAuto?: boolean;
  onToggleTeacherNaAuto?: () => void;
  onOpenTeacherNaNow?: () => void;
}

function CinemaControlBar({
  relTime,
  durationSec,
  isPlaying,
  isBuffering,
  isFinished,
  speed,
  loopMode,
  audioEnabled,
  showWordGlosses,
  showTranslation,
  showPronunciation,
  autoAdvance,
  ttsVoiceMode,
  canToggleTtsVoice,
  musicIsolation,
  showMusicIsolation,
  selectedWordInfo,
  onSeekSlider,
  onTogglePlay,
  onCycleSpeed,
  onToggleLoop,
  onSkipNext,
  onToggleAudio,
  onToggleWordGlosses,
  onToggleTranslation,
  onTogglePronunciation,
  onToggleAutoAdvance,
  onToggleTtsVoice,
  onToggleMusicIsolation,
  devExportOpen,
  onToggleDevExport,
  devExportPopover,
  teacherNaAuto,
  onToggleTeacherNaAuto,
  onOpenTeacherNaNow,
}: BottomBarProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);
  const safeMax = Math.max(1, durationSec);
  const progressPct = Math.max(0, Math.min(100, (relTime / safeMax) * 100));

  useEffect(() => {
    if (!settingsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [settingsOpen]);

  return (
    <div
      ref={barRef}
      className="relative z-20 border-b border-border bg-card/95 px-2.5 py-2 backdrop-blur-md sm:px-4"
    >
      {/* Tapped word phonetic preview strip */}
      {selectedWordInfo && (
        <div
          dir="auto"
          className="mb-1.5 flex items-center justify-between gap-2 rounded-lg border border-primary/25 bg-primary/10 px-2.5 py-1 text-[11px] text-foreground"
        >
          <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span dir="auto" data-no-ui-translate="true" className="font-bold text-foreground">{selectedWordInfo.token.text}</span>
            {selectedWordInfo.token.pron &&
              !/[\u3040-\u30FF\u4E00-\u9FFF]/.test(selectedWordInfo.token.pron) && (
                <span dir="auto" data-no-ui-translate="true" className="text-[10.5px] font-semibold text-primary">
                  [{selectedWordInfo.token.pron}]
                </span>
              )}
            {selectedWordInfo.token.gloss && (
              <span dir="auto" className="text-[10.5px] text-muted-foreground">
                · {selectedWordInfo.token.gloss}
              </span>
            )}
          </div>
          <Volume2 className="size-3 shrink-0 text-primary" />
        </div>
      )}

      {/* Compact Scrubber Row + Time directly below video */}
      <div className="flex items-center gap-2.5" dir="ltr">
        <div className="relative flex h-4 flex-1 items-center">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-75"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span
            className="pointer-events-none absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary shadow-sm ring-2 ring-background"
            style={{ left: `${progressPct}%` }}
          />
          <input
            type="range"
            aria-label="شريط تقدم الفيديو"
            min={0}
            max={safeMax}
            step={0.1}
            value={Math.min(safeMax, Math.max(0, relTime))}
            onChange={(e) => onSeekSlider(Number(e.target.value))}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>
        <span className="font-display shrink-0 text-[10.5px] font-medium tabular-nums text-muted-foreground sm:text-[11px]">
          {formatDurationClock(relTime)} / {formatDurationClock(durationSec)}
        </span>
      </div>

      {/* Compact Controls Row */}
      <div className="mt-1.5 flex items-center justify-between gap-1.5" dir="ltr">
        <div className="flex items-center gap-1.5">
          {/* Play / Pause */}
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={
              isPlaying || isBuffering
                ? "إيقاف"
                : isFinished
                  ? "إعادة تشغيل"
                  : "تشغيل"
            }
            className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-xs transition hover:bg-primary/90 active:scale-95"
          >
            {isBuffering ? (
              <LoaderCircle className="size-3.5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="size-3.5 fill-current" />
            ) : isFinished ? (
              <RotateCcw className="size-3.5" />
            ) : (
              <Play className="size-3.5 translate-x-[0.5px] fill-current" />
            )}
          </button>

          {/* Speed Toggle (1x / 0.75x / 1.25x) */}
          <button
            type="button"
            onClick={onCycleSpeed}
            aria-label="سرعة التشغيل"
            className="font-display inline-flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full border border-border bg-background px-2.5 text-[11px] font-semibold tabular-nums text-foreground transition hover:bg-muted active:scale-95"
          >
            {speed}×
          </button>

          {/* Repeat / Loop Toggle */}
          <button
            type="button"
            onClick={onToggleLoop}
            aria-pressed={loopMode === "scene"}
            aria-label="تكرار الفيديو"
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[11px] font-semibold transition active:scale-95",
              loopMode === "scene"
                ? "border-primary/45 bg-primary/12 text-primary"
                : "border-border bg-background text-foreground/85 hover:bg-muted",
            )}
          >
            <Repeat className="size-3" />
            <span className="font-display tabular-nums">1×</span>
          </button>

          {/* Skip Next Line / Clip */}
          <button
            type="button"
            onClick={onSkipNext}
            aria-label="الجملة التالية"
            className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-background text-foreground transition hover:bg-muted active:scale-95"
          >
            <ChevronsRight className="size-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Info / Pronunciation Toggle */}
          <button
            type="button"
            onClick={onTogglePronunciation}
            aria-pressed={showPronunciation}
            aria-label="إظهار أو إخفاء طريقة النطق"
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full border transition active:scale-95",
              showPronunciation
                ? "border-primary/45 bg-primary/12 text-primary"
                : "border-border bg-background text-foreground/85 hover:bg-muted",
            )}
          >
            <Info className="size-3.5" />
          </button>

          {/* Developer-Only Clip + Subtitles Exporter */}
          {onToggleDevExport && (
            <button
              type="button"
              onClick={() => {
                setSettingsOpen(false);
                onToggleDevExport();
              }}
              aria-expanded={Boolean(devExportOpen)}
              aria-label="سحب مقطع فيديو مع الترجمة (للمطوّر)"
              title="سحب مقطع فيديو مع الترجمة"
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full border transition active:scale-95",
                devExportOpen
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20",
              )}
            >
              <Download className="size-3.5" />
            </button>
          )}

          {/* Settings Gear */}
          <button
            type="button"
            onClick={() => setSettingsOpen((o) => !o)}
            aria-expanded={settingsOpen}
            aria-label="إعدادات العرض والصوت"
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full border transition active:scale-95",
              settingsOpen
                ? "border-primary/45 bg-primary/12 text-primary"
                : "border-border bg-background text-foreground/85 hover:bg-muted",
            )}
          >
            <Settings className="size-3.5" />
          </button>
        </div>
      </div>

      {/* Teacher Na Anime Chalkboard Row (toggleable ON/OFF + instant trigger) */}
      {onToggleTeacherNaAuto && onOpenTeacherNaNow && (
        <div
          dir="rtl"
          className="mt-2 flex items-center justify-between gap-2 border-t border-border/60 pt-2"
        >
          <div className="flex min-w-0 items-center gap-2">
            <img
              src={teacherNaThumbImg}
              alt="الأستاذة نا"
              referrerPolicy="no-referrer"
              className="size-7 shrink-0 rounded-lg border border-primary/30 object-cover object-top"
            />
            <div className="min-w-0">
              <p className="truncate text-[11px] font-bold text-foreground">
                الأستاذة نا (شرح فيديو كل 30 ثانية)
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenTeacherNaNow}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-primary/35 bg-primary/10 px-2.5 text-[11px] font-bold text-primary transition hover:bg-primary/20 whitespace-nowrap"
            >
              اشرحي الآن
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(teacherNaAuto)}
              onClick={onToggleTeacherNaAuto}
              className={cn(
                "inline-flex h-8 items-center rounded-lg border px-2.5 text-[11px] font-bold transition whitespace-nowrap",
                teacherNaAuto
                  ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                  : "border-border bg-muted/60 text-muted-foreground hover:text-foreground",
              )}
            >
              {teacherNaAuto ? "مفعّلة" : "ملغية"}
            </button>
          </div>
        </div>
      )}

      {/* Developer-Only Video Export Popover */}
      {devExportOpen && devExportPopover}

      {/* Floating Settings Popover opening cleanly over dialogue area */}
      {settingsOpen && (
        <div
          dir="rtl"
          className="absolute inset-x-2 top-full z-30 mt-1.5 grid grid-cols-1 gap-1.5 rounded-2xl border border-border bg-popover p-2.5 text-xs text-popover-foreground shadow-xl sm:inset-x-4 sm:grid-cols-2"
        >
          <button
            type="button"
            onClick={onToggleWordGlosses}
            className={cn(
              "flex min-h-[40px] items-center justify-between rounded-xl px-3 py-1.5 text-right transition",
              showWordGlosses ? "bg-primary/14 text-primary" : "bg-muted/70 text-muted-foreground",
            )}
          >
            <span>معنى كل كلمة تحتها</span>
            <span className="font-semibold">{showWordGlosses ? "مفعّل" : "مخفي"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTranslation}
            className={cn(
              "flex min-h-[40px] items-center justify-between rounded-xl px-3 py-1.5 text-right transition",
              showTranslation ? "bg-primary/14 text-primary" : "bg-muted/70 text-muted-foreground",
            )}
          >
            <span>ترجمة الجملة الكاملة</span>
            <span className="font-semibold">{showTranslation ? "مفعّل" : "مخفي"}</span>
          </button>

          <button
            type="button"
            onClick={onTogglePronunciation}
            className={cn(
              "flex min-h-[40px] items-center justify-between rounded-xl px-3 py-1.5 text-right transition",
              showPronunciation ? "bg-primary/14 text-primary" : "bg-muted/70 text-muted-foreground",
            )}
          >
            <span>كتابة النطق الصوتي</span>
            <span className="font-semibold">{showPronunciation ? "مفعّل" : "مخفي"}</span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            className={cn(
              "flex min-h-[40px] items-center justify-between rounded-xl px-3 py-1.5 text-right transition",
              audioEnabled ? "bg-muted/70 text-foreground" : "bg-destructive/12 text-destructive",
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              {audioEnabled ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
              الصوت
            </span>
            <span className="font-semibold">{audioEnabled ? "مفعّل" : "مكتوم"}</span>
          </button>

          {canToggleTtsVoice && (
            <button
              type="button"
              onClick={onToggleTtsVoice}
              className={cn(
                "flex min-h-[40px] items-center justify-between rounded-xl px-3 py-1.5 text-right transition",
                ttsVoiceMode ? "bg-primary/14 text-primary" : "bg-muted/70 text-muted-foreground",
              )}
            >
              <span>نطق واضح باللغة المختارة</span>
              <span className="font-semibold">{ttsVoiceMode ? "مفعّل" : "أصلي"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleAutoAdvance}
            className={cn(
              "flex min-h-[40px] items-center justify-between rounded-xl px-3 py-1.5 text-right transition",
              autoAdvance ? "bg-primary/14 text-primary" : "bg-muted/70 text-muted-foreground",
            )}
          >
            <span>المقطع التالي تلقائياً</span>
            <span className="font-semibold">{autoAdvance ? "مفعّل" : "يدوي"}</span>
          </button>

          {showMusicIsolation && onToggleMusicIsolation && (
            <button
              type="button"
              onClick={onToggleMusicIsolation}
              className={cn(
                "flex min-h-[40px] items-center justify-between rounded-xl px-3 py-1.5 text-right transition sm:col-span-2",
                musicIsolation ? "bg-primary/14 text-primary" : "bg-muted/70 text-muted-foreground",
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                <AudioLines className="size-3.5" />
                عزل الموسيقى الفائق والتركيز على الحوار
              </span>
              <span className="font-semibold">{musicIsolation ? "مفعّل" : "متوقف"}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function AnimatedCartoonVideoPlayer({
  idKey,
  lang = "fr",
  startSec,
  endSec,
  durationSec,
  lines,
  scene = "paris-bistro",
  palette = ["#fde68a", "#2563eb", "#1e1b4b"],
  characters = DEFAULT_CHARACTERS,
  seekRequest,
  showTranslation,
  showPronunciation,
  autoAdvance,
  initialAutoPlay = false,
  onToggleTranslation,
  onTogglePronunciation,
  onToggleAutoAdvance,
  onEnded,
  onRequestNextScene,
  onStateChange,
}: RealCartoonVideoPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [absTime, setAbsTime] = useState(startSec);
  const [speed, setSpeed] = useState<0.75 | 1 | 1.25>(1);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [loopMode, setLoopMode] = useState<"off" | "scene">("off");
  const [showWordGlosses, setShowWordGlosses] = useState(true);
  const [isFinished, setIsFinished] = useState(false);
  const [selectedWordInfo, setSelectedWordInfo] = useState<{
    lineIdx: number;
    tokenIdx: number;
    token: CartoonWordToken;
  } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const wordAudioRef = useRef<HTMLAudioElement | null>(null);
  const runTokenRef = useRef(0);
  const wantPlayRef = useRef(false);
  const speedRef = useRef(speed);
  const audioEnabledRef = useRef(audioEnabled);
  const loopModeRef = useRef(loopMode);
  const prevPartKeyRef = useRef(idKey);
  const lastSeekNonceRef = useRef<number | null>(null);
  const onEndedRef = useRef(onEnded);
  const onStateChangeRef = useRef(onStateChange);
  const lastEmittedRef = useRef<CartoonVideoPlayerState>({
    activeLineIndex: 0,
    activeWordIndex: -1,
    isPlaying: false,
  });

  speedRef.current = speed;
  audioEnabledRef.current = audioEnabled;
  loopModeRef.current = loopMode;
  onEndedRef.current = onEnded;
  onStateChangeRef.current = onStateChange;

  const isRtlTarget = isTargetRtl(lang);

  const activeLineIndex = useMemo(() => {
    if (!lines.length) return 0;
    const exact = lines.findIndex(
      (line) => absTime >= line.startSec && absTime < line.endSec,
    );
    if (exact !== -1) return exact;
    const upcoming = lines.findIndex((line) => line.startSec > absTime);
    if (upcoming > 0) return upcoming - 1;
    if (upcoming === 0) return 0;
    return lines.length - 1;
  }, [absTime, lines]);

  const activeLine = lines[activeLineIndex] ?? lines[0];
  const activeWordWeights = useMemo(() => {
    if (!activeLine) return { list: [] as number[], total: 0 };
    const tokens = getLineTokens(activeLine, lang);
    const list: number[] = [];
    let total = 0;
    for (const t of tokens) {
      if (t.wordOrder === null) continue;
      const letters = (t.clean || t.text).replace(/[^\p{L}\p{N}]/gu, "").length;
      const pause = /[.!?…؟。！？]["'”’)]*$/.test(t.text)
        ? 2.2
        : /[,;:،؛、]["'”’)]*$/.test(t.text)
          ? 1.1
          : 0;
      const w = Math.max(1.2, 1.0 + letters * 0.48 + pause);
      list.push(w);
      total += w;
    }
    return { list, total };
  }, [activeLine, lang]);

  const activeWordIndex = useMemo(() => {
    if (!activeLine || !isPlaying || activeWordWeights.list.length === 0) return -1;
    if (absTime < activeLine.startSec || absTime > activeLine.endSec) return -1;
    const span = Math.max(0.35, activeLine.endSec - activeLine.startSec);
    const ratio = Math.max(0, Math.min(0.999, (absTime - activeLine.startSec) / span));
    const target = ratio * activeWordWeights.total;
    let acc = 0;
    for (let k = 0; k < activeWordWeights.list.length; k++) {
      acc += activeWordWeights.list[k];
      if (target <= acc) return k;
    }
    return activeWordWeights.list.length - 1;
  }, [activeLine, activeWordWeights, absTime, isPlaying]);

  useEffect(() => {
    const prev = lastEmittedRef.current;
    if (
      prev.activeLineIndex === activeLineIndex &&
      prev.activeWordIndex === activeWordIndex &&
      prev.isPlaying === isPlaying
    ) {
      return;
    }
    const nextState: CartoonVideoPlayerState = {
      activeLineIndex,
      activeWordIndex,
      isPlaying,
    };
    lastEmittedRef.current = nextState;
    onStateChangeRef.current?.(nextState);
  }, [activeLineIndex, activeWordIndex, isPlaying]);

  const stopAudioNow = useCallback(() => {
    runTokenRef.current += 1;
    wantPlayRef.current = false;
    audioRef.current = null;
    stopAllSpeech();
    setIsPlaying(false);
    setIsBuffering(false);
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = !audioEnabled;
    }
  }, [audioEnabled]);

  const runSequenceFrom = useCallback(
    async (startLineIdx: number) => {
      if (!lines.length) return;
      runTokenRef.current += 1;
      const myToken = runTokenRef.current;
      wantPlayRef.current = true;
      setIsFinished(false);
      setIsPlaying(true);
      setSelectedWordInfo(null);

      let cursor = Math.max(0, startLineIdx);
      while (cursor < lines.length) {
        for (let i = cursor; i < lines.length; i++) {
          if (runTokenRef.current !== myToken || !wantPlayRef.current) return;
          const cue = lines[i];
          const voiceSlot: "a" | "b" = cue.speaker === "b" ? "b" : "a";
          setAbsTime(cue.startSec);

          const nextCue = lines[i + 1];
          if (nextCue) {
            void fetchNeuralTtsBlobUrl(
              nextCue.en,
              lang,
              0.92,
              nextCue.speaker === "b" ? "b" : "a",
            ).catch(() => {});
          }

          setIsBuffering(true);
          const cueSpan = Math.max(0.8, cue.endSec - cue.startSec);

          await new Promise<void>((resolve) => {
            let settled = false;
            let rafId = 0;
            let fallbackStartMs: number | null = null;
            const finish = () => {
              if (settled) return;
              settled = true;
              cancelAnimationFrame(rafId);
              audioRef.current = null;
              resolve();
            };

            const updateProgress = () => {
              if (settled || runTokenRef.current !== myToken || !wantPlayRef.current) {
                finish();
                return;
              }
              const audio = audioRef.current;
              let ratio = 0;
              if (audio && !audio.ended) {
                const dur =
                  Number.isFinite(audio.duration) && audio.duration > 0.2
                    ? audio.duration
                    : cueSpan;
                if (audio.currentTime > 0.01) {
                  ratio = Math.max(0, Math.min(0.995, audio.currentTime / dur));
                } else if (fallbackStartMs !== null) {
                  const elapsed = (performance.now() - fallbackStartMs) / 1000;
                  ratio = Math.max(0, Math.min(0.995, elapsed / Math.max(0.45, cueSpan / speedRef.current)));
                }
              } else if (fallbackStartMs !== null) {
                const elapsed = (performance.now() - fallbackStartMs) / 1000;
                ratio = Math.max(0, Math.min(0.995, elapsed / Math.max(0.45, cueSpan / speedRef.current)));
              }
              setAbsTime(cue.startSec + ratio * cueSpan);
              rafId = requestAnimationFrame(updateProgress);
            };

            playAudio(cue.en, {
              lang,
              rate: speedRef.current,
              exactRate: true,
              voice: voiceSlot,
              key: `cartoon-cue-${idKey}-${i}`,
              onStart: () => {
                if (runTokenRef.current !== myToken) {
                  finish();
                  return;
                }
                setIsBuffering(false);
                if (fallbackStartMs === null) {
                  fallbackStartMs = performance.now();
                }
                if (!rafId) {
                  rafId = requestAnimationFrame(updateProgress);
                }
              },
              onElement: (audio) => {
                if (runTokenRef.current !== myToken || !wantPlayRef.current) {
                  finish();
                  return;
                }
                audio.muted = !audioEnabledRef.current;
                audioRef.current = audio;
                if (fallbackStartMs === null) {
                  fallbackStartMs = performance.now();
                }
                if (!rafId) {
                  rafId = requestAnimationFrame(updateProgress);
                }
              },
              onEnd: () => {
                if (runTokenRef.current === myToken) {
                  setAbsTime(cue.endSec);
                }
                finish();
              },
              onError: () => {
                setIsBuffering(false);
                finish();
              },
            });
          });
        }

        if (runTokenRef.current !== myToken || !wantPlayRef.current) return;
        if (loopModeRef.current === "scene") {
          cursor = 0;
          continue;
        }
        break;
      }

      if (runTokenRef.current !== myToken) return;
      wantPlayRef.current = false;
      setIsPlaying(false);
      setIsBuffering(false);
      setIsFinished(true);
      setAbsTime(endSec);
      onEndedRef.current?.();
    },
    [endSec, lang, lines],
  );

  const autoPlayTriggeredKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (prevPartKeyRef.current !== idKey) {
      const shouldContinue = (wantPlayRef.current && autoAdvance) || initialAutoPlay;
      stopAudioNow();
      prevPartKeyRef.current = idKey;
      setAbsTime(startSec);
      setIsFinished(false);
      setSelectedWordInfo(null);
      if (shouldContinue) {
        autoPlayTriggeredKeyRef.current = idKey;
        void runSequenceFrom(0);
      }
    } else if (initialAutoPlay && autoPlayTriggeredKeyRef.current !== idKey) {
      autoPlayTriggeredKeyRef.current = idKey;
      void runSequenceFrom(0);
    }
  }, [autoAdvance, idKey, initialAutoPlay, runSequenceFrom, startSec, stopAudioNow]);

  useEffect(() => {
    return () => {
      stopAudioNow();
      if (wordAudioRef.current) {
        try {
          wordAudioRef.current.pause();
        } catch {
          // ignore
        }
      }
    };
  }, [stopAudioNow]);

  useEffect(() => {
    if (!seekRequest || seekRequest.nonce === lastSeekNonceRef.current) return;
    lastSeekNonceRef.current = seekRequest.nonce;
    const foundExact = lines.findIndex(
      (l) => seekRequest.timeSec >= l.startSec && seekRequest.timeSec < l.endSec,
    );
    const resolvedIdx =
      foundExact >= 0
        ? foundExact
        : Math.max(0, lines.findIndex((l) => l.startSec >= seekRequest.timeSec));
    stopAudioNow();
    setAbsTime(lines[resolvedIdx]?.startSec ?? startSec);
    if (seekRequest.autoPlay) {
      void runSequenceFrom(resolvedIdx);
    }
  }, [lines, runSequenceFrom, seekRequest, startSec, stopAudioNow]);

  const togglePlay = () => {
    if (isPlaying || isBuffering) {
      stopAudioNow();
      return;
    }
    unlockAudioPlayback();
    const startIdx = isFinished || absTime >= endSec - 0.15 ? 0 : activeLineIndex;
    void runSequenceFrom(startIdx);
  };

  const handleSliderSeek = (relVal: number) => {
    const targetAbs = Math.max(startSec, Math.min(endSec, startSec + relVal));
    const idx = Math.max(
      0,
      lines.findIndex((l) => targetAbs >= l.startSec && targetAbs <= l.endSec),
    );
    const wasPlaying = isPlaying;
    stopAudioNow();
    setAbsTime(targetAbs);
    setIsFinished(false);
    if (wasPlaying) {
      void runSequenceFrom(idx);
    }
  };

  const handleSkipNext = () => {
    if (activeLineIndex + 1 < lines.length) {
      const nextIdx = activeLineIndex + 1;
      stopAudioNow();
      setAbsTime(lines[nextIdx].startSec);
      void runSequenceFrom(nextIdx);
      return;
    }
    if (onRequestNextScene) {
      stopAudioNow();
      onRequestNextScene();
    }
  };

  const handleTapWord = useCallback(
    async (lineIdx: number, tokenIdx: number, token: CartoonWordToken, speaker?: "a" | "b") => {
      setSelectedWordInfo({ lineIdx, tokenIdx, token });
      const wordText = (token.clean || token.text).trim();
      if (!wordText || !audioEnabledRef.current) return;
      if (wordAudioRef.current) {
        try {
          wordAudioRef.current.pause();
        } catch {
          // ignore
        }
      }
      playAudio(wordText, { lang, key: `cartoon-word-${lineIdx}-${tokenIdx}` });
    },
    [lang],
  );

  const cycleSpeed = () => {
    setSpeed((prev) => (prev === 1 ? 1.25 : prev === 1.25 ? 0.75 : 1));
  };

  const relTime = Math.max(0, Math.min(durationSec, absTime - startSec));
  const activeSpeaker: "a" | "b" = activeLine?.speaker === "b" ? "b" : "a";
  const activeAction: CartoonAction = activeLine?.action ?? "talk";

  return (
    <div className="overflow-hidden border border-border bg-card text-foreground sm:rounded-2xl sm:shadow-lg">
      {/* Top: Pure 16:9 Cartoon Stage */}
      <div
        onClick={togglePlay}
        className="relative aspect-video w-full cursor-pointer overflow-hidden bg-slate-950"
      >
        <CartoonTheaterSvg
          scene={scene}
          palette={palette}
          characters={characters}
          activeSpeaker={activeSpeaker}
          activeAction={activeAction}
          isPlaying={isPlaying && !isBuffering}
          isRtlTarget={isRtlTarget}
        />

        {isBuffering && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
            <LoaderCircle className="size-8 animate-spin text-white drop-shadow" />
          </div>
        )}

        {!isPlaying && !isBuffering && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              togglePlay();
            }}
            aria-label={isFinished ? "إعادة تشغيل الفيديو" : "تشغيل الفيديو"}
            className="absolute inset-0 flex items-center justify-center bg-black/20 transition hover:bg-black/30"
          >
            <span className="grid size-13 place-items-center rounded-full bg-black/65 text-white ring-1 ring-white/25 backdrop-blur-xs transition hover:scale-105 active:scale-95 sm:size-15">
              {isFinished ? (
                <RotateCcw className="size-5.5" />
              ) : (
                <Play className="size-5.5 translate-x-[1px] fill-current" />
              )}
            </span>
          </button>
        )}
      </div>

      {/* Directly Below Video: Compact Scrubber + Media Controls */}
      <CinemaControlBar
        relTime={relTime}
        durationSec={durationSec}
        isPlaying={isPlaying}
        isBuffering={isBuffering}
        isFinished={isFinished}
        speed={speed}
        loopMode={loopMode}
        audioEnabled={audioEnabled}
        showWordGlosses={showWordGlosses}
        showTranslation={showTranslation}
        showPronunciation={showPronunciation}
        autoAdvance={autoAdvance}
        ttsVoiceMode={true}
        canToggleTtsVoice={false}
        selectedWordInfo={selectedWordInfo}
        onSeekSlider={handleSliderSeek}
        onTogglePlay={togglePlay}
        onCycleSpeed={cycleSpeed}
        onToggleLoop={() => setLoopMode((m) => (m === "scene" ? "off" : "scene"))}
        onSkipNext={handleSkipNext}
        onToggleAudio={() => setAudioEnabled((v) => !v)}
        onToggleWordGlosses={() => setShowWordGlosses((v) => !v)}
        onToggleTranslation={onToggleTranslation}
        onTogglePronunciation={onTogglePronunciation}
        onToggleAutoAdvance={onToggleAutoAdvance}
        onToggleTtsVoice={() => {}}
      />

      {/* Below Controls: Interactive Stacked Interlinear Dialogue (scrolls completed lines UP) */}
      <div className="bg-background">
        <InterlinearDialogueStack
          lines={lines}
          lang={lang}
          activeLineIndex={activeLineIndex}
          activeWordIndex={activeWordIndex}
          isPlaying={isPlaying}
          showWordGlosses={showWordGlosses}
          showTranslation={showTranslation}
          showPronunciation={showPronunciation}
          selectedWordInfo={selectedWordInfo}
          onSelectLine={(lineIdx) => {
            stopAudioNow();
            setAbsTime(lines[lineIdx]?.startSec ?? startSec);
            void runSequenceFrom(lineIdx);
          }}
          onTapWord={handleTapWord}
        />
      </div>
    </div>
  );
}

export function RealCartoonVideoPlayer(props: RealCartoonVideoPlayerProps) {
  if (props.mode === "animated" || !props.videoUrl) {
    return <AnimatedCartoonVideoPlayer {...props} />;
  }
  return <VideoCartoonPlayerImpl {...props} />;
}

function VideoCartoonPlayerImpl({
  idKey,
  lang = "en",
  episodeId,
  proxySrcOverride,
  titleAr,
  videoUrl,
  posterUrl,
  startSec,
  endSec,
  durationSec,
  segments,
  lines,
  hasSynthesizedLines = false,
  nativeAudioMatchesLang = true,
  scene = "paris-bistro",
  palette = ["#bae6fd", "#2563eb", "#0f172a"],
  characters = DEFAULT_CHARACTERS,
  seekRequest,
  showTranslation,
  showPronunciation,
  autoAdvance,
  initialAutoPlay = false,
  onToggleTranslation,
  onTogglePronunciation,
  onToggleAutoAdvance,
  onEnded,
  onRequestNextScene,
  onStateChange,
  emptyDialogueNode,
  devExportConfig,
}: RealCartoonVideoPlayerProps) {
  const [devExportOpen, setDevExportOpen] = useState(false);
  const [teacherNaAuto, setTeacherNaAuto] = useState<boolean>(() => loadTeacherNaAutoPref());
  const [teacherNaModal, setTeacherNaModal] = useState<{
    open: boolean;
    winStart: number;
    winEnd: number;
  }>({ open: false, winStart: 0, winEnd: 90 });
  const teacherNaBucketsRef = useRef<Set<number>>(new Set());
  const effectiveSegments = useMemo<CartoonVideoSegment[]>(() => {
    if (Array.isArray(segments) && segments.length > 0) return segments;
    const span = Math.max(0.5, endSec - startSec);
    return [
      {
        segIdx: 0,
        origStartSec: startSec,
        origEndSec: endSec,
        virtualStart: 0,
        virtualEnd: span,
        duration: span,
      },
    ];
  }, [segments, startSec, endSec]);

  const initialRawStart = effectiveSegments[0]?.origStartSec ?? startSec;

  const defaultTtsMode = !nativeAudioMatchesLang || hasSynthesizedLines;
  const [ttsVoiceMode, setTtsVoiceMode] = useState<boolean>(defaultTtsMode);
  const [videoFailedFallback, setVideoFailedFallback] = useState(false);

  useEffect(() => {
    setTtsVoiceMode(!nativeAudioMatchesLang || hasSynthesizedLines);
    setVideoFailedFallback(false);
  }, [episodeId, idKey, nativeAudioMatchesLang, hasSynthesizedLines]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const wordAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsRunTokenRef = useRef(0);
  const ttsWantPlayRef = useRef(false);
  const activeSegIdxRef = useRef(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [useDirectUrl, setUseDirectUrl] = useState(
    () => typeof window !== "undefined" && /(^|\.)github\.io$/i.test(window.location.hostname),
  );
  const [absTime, setAbsTime] = useState(0);
  const [speed, setSpeed] = useState<0.75 | 1 | 1.25>(1);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [loopMode, setLoopMode] = useState<"off" | "scene">("off");
  const [showWordGlosses, setShowWordGlosses] = useState(true);
  const [musicIsolation, setMusicIsolation] = useState<boolean>(() =>
    loadMusicIsolationPref(),
  );
  const [videoResetSeq, setVideoResetSeq] = useState(0);
  const [selectedWordInfo, setSelectedWordInfo] = useState<{
    lineIdx: number;
    tokenIdx: number;
    token: CartoonWordToken;
  } | null>(null);

  const isolatorGraphRef = useRef<VocalIsolatorGraph | null>(null);
  const audioGraphFailedRef = useRef(false);
  const attachedGraphToVideoRef = useRef(false);

  const pendingSeekRef = useRef<number | null>(initialRawStart);
  const wantPlayRef = useRef(false);
  const playAttemptIdRef = useRef(0);
  const prevEpisodeKeyRef = useRef(episodeId ?? videoUrl);
  const prevPartKeyRef = useRef(idKey);
  const hasEndedRef = useRef(false);
  const playbackStartedAtRef = useRef(0);
  const lastHandledSeekNonceRef = useRef<number | null>(null);
  const speedRef = useRef(speed);
  const audioEnabledRef = useRef(audioEnabled);
  const loopModeRef = useRef(loopMode);
  const onEndedRef = useRef(onEnded);
  const onStateChangeRef = useRef(onStateChange);
  const lastEmittedRef = useRef<CartoonVideoPlayerState>({
    activeLineIndex: 0,
    activeWordIndex: -1,
    isPlaying: false,
  });

  speedRef.current = speed;
  audioEnabledRef.current = audioEnabled;
  loopModeRef.current = loopMode;
  onEndedRef.current = onEnded;
  onStateChangeRef.current = onStateChange;

  const isRtlTarget = isTargetRtl(lang);

  const proxySrc = proxySrcOverride
    ? proxySrcOverride
    : episodeId
      ? `/api/real-cartoons/${encodeURIComponent(episodeId)}/stream${lang && lang !== "en" ? `?lang=${encodeURIComponent(lang)}` : ""}`
      : videoUrl;
  const streamSrc = useDirectUrl ? videoUrl : proxySrc;
  const isCrossOriginStream = useMemo(() => {
    if (!streamSrc || typeof window === "undefined") return false;
    try {
      return new URL(streamSrc, window.location.href).origin !== window.location.origin;
    } catch {
      return false;
    }
  }, [streamSrc]);

  // --- Shared Line / Word Calculation ---
  const activeLineIndex = useMemo(() => {
    if (!lines.length) return 0;
    const exact = lines.findIndex(
      (line) => absTime >= line.startSec && absTime < line.endSec,
    );
    if (exact !== -1) return exact;
    const upcoming = lines.findIndex((line) => line.startSec > absTime);
    if (upcoming > 0) return upcoming - 1;
    if (upcoming === 0) return 0;
    return lines.length - 1;
  }, [absTime, lines]);

  const activeLine = lines[activeLineIndex] ?? lines[0];

  const isSpeakingNow = useMemo(() => {
    if (!lines.length || hasSynthesizedLines || !activeLine) return false;
    return absTime >= activeLine.startSec - 0.12 && absTime <= activeLine.endSec + 0.2;
  }, [absTime, activeLine, hasSynthesizedLines, lines.length]);

  const activeWordWeights = useMemo(() => {
    if (!activeLine) return { list: [] as number[], total: 0 };
    const tokens = getLineTokens(activeLine, lang);
    const list: number[] = [];
    let total = 0;
    for (const t of tokens) {
      if (t.wordOrder === null) continue;
      const letters = (t.clean || t.text).replace(/[^\p{L}\p{N}]/gu, "").length;
      const pause = /[.!?…؟。！？]["'”’)]*$/.test(t.text)
        ? 2.2
        : /[,;:،؛、]["'”’)]*$/.test(t.text)
          ? 1.1
          : 0;
      const w = Math.max(1.2, 1.0 + letters * 0.48 + pause);
      list.push(w);
      total += w;
    }
    return { list, total };
  }, [activeLine, lang]);

  const activeWordIndex = useMemo(() => {
    if (!isSpeakingNow || !activeLine || !isPlaying || activeWordWeights.list.length === 0) return -1;
    if (absTime < activeLine.startSec || absTime > activeLine.endSec) return -1;
    const span = Math.max(0.35, activeLine.endSec - activeLine.startSec);
    const ratio = Math.max(
      0,
      Math.min(0.999, (absTime - activeLine.startSec) / span),
    );
    const target = ratio * activeWordWeights.total;
    let acc = 0;
    for (let k = 0; k < activeWordWeights.list.length; k++) {
      acc += activeWordWeights.list[k];
      if (target <= acc) return k;
    }
    return activeWordWeights.list.length - 1;
  }, [activeLine, activeWordWeights, absTime, isPlaying, isSpeakingNow]);

  const currentSecInt = Math.max(0, Math.floor(absTime));

  useEffect(() => {
    const prev = lastEmittedRef.current;
    if (
      prev.activeLineIndex === activeLineIndex &&
      prev.activeWordIndex === activeWordIndex &&
      prev.isPlaying === isPlaying &&
      prev.currentTimeSec === currentSecInt
    ) {
      return;
    }
    const nextState: CartoonVideoPlayerState = {
      activeLineIndex,
      activeWordIndex,
      isPlaying,
      currentTimeSec: currentSecInt,
    };
    lastEmittedRef.current = nextState;
    onStateChangeRef.current?.(nextState);
  }, [activeLineIndex, activeWordIndex, currentSecInt, isPlaying]);

  // --- Stop TTS Audio Helper ---
  const stopTtsSequence = useCallback(() => {
    ttsRunTokenRef.current += 1;
    ttsWantPlayRef.current = false;
    ttsAudioRef.current = null;
    stopAllSpeech();
  }, []);

  // --- TTS Voiceover Sequencer (plays target-lang Neural TTS synced with muted visual video/stage) ---
  const runTtsDubFrom = useCallback(
    async (startLineIdx: number) => {
      if (!lines.length) return;
      stopTtsSequence();
      ttsRunTokenRef.current += 1;
      const myToken = ttsRunTokenRef.current;
      ttsWantPlayRef.current = true;
      setIsPlaying(true);
      setSelectedWordInfo(null);

      // Start visual <video> muted in sync if available
      const v = videoRef.current;
      if (v && !videoFailedFallback) {
        v.muted = true;
        v.playbackRate = speedRef.current;
        const mappedStart = virtualToRaw(
          lines[startLineIdx]?.startSec ?? 0,
          effectiveSegments,
        );
        activeSegIdxRef.current = mappedStart.segIdx;
        if (v.readyState >= 1) {
          try {
            v.currentTime = mappedStart.rawSec;
          } catch {
            // ignore
          }
        }
        void v.play().catch(() => {});
      }

      let cursor = Math.max(0, startLineIdx);
      while (cursor < lines.length) {
        for (let i = cursor; i < lines.length; i++) {
          if (ttsRunTokenRef.current !== myToken || !ttsWantPlayRef.current) return;
          const cue = lines[i];
          const voiceSlot: "a" | "b" = cue.speaker === "b" ? "b" : "a";
          setAbsTime(cue.startSec);

          const mappedCue = virtualToRaw(cue.startSec, effectiveSegments);
          activeSegIdxRef.current = mappedCue.segIdx;
          if (v && !videoFailedFallback && v.readyState >= 1 && Math.abs(v.currentTime - mappedCue.rawSec) > 1.2) {
            try {
              v.currentTime = mappedCue.rawSec;
            } catch {
              // ignore
            }
          }

          const nextCue = lines[i + 1];
          if (nextCue) {
            void fetchNeuralTtsBlobUrl(
              nextCue.en,
              lang,
              0.92,
              nextCue.speaker === "b" ? "b" : "a",
            ).catch(() => {});
          }

          setIsBuffering(true);
          const cueSpan = Math.max(0.8, cue.endSec - cue.startSec);

          await new Promise<void>((resolve) => {
            let settled = false;
            let rafId = 0;
            let fallbackStartMs: number | null = null;
            const finish = () => {
              if (settled) return;
              settled = true;
              cancelAnimationFrame(rafId);
              ttsAudioRef.current = null;
              resolve();
            };

            const updateProgress = () => {
              if (settled || ttsRunTokenRef.current !== myToken || !ttsWantPlayRef.current) {
                finish();
                return;
              }
              const audio = ttsAudioRef.current;
              let ratio = 0;
              if (audio && !audio.ended) {
                const dur =
                  Number.isFinite(audio.duration) && audio.duration > 0.2
                    ? audio.duration
                    : cueSpan;
                if (audio.currentTime > 0.01) {
                  ratio = Math.max(0, Math.min(0.995, audio.currentTime / dur));
                } else if (fallbackStartMs !== null) {
                  const elapsed = (performance.now() - fallbackStartMs) / 1000;
                  ratio = Math.max(0, Math.min(0.995, elapsed / Math.max(0.45, cueSpan / speedRef.current)));
                }
              } else if (fallbackStartMs !== null) {
                const elapsed = (performance.now() - fallbackStartMs) / 1000;
                ratio = Math.max(0, Math.min(0.995, elapsed / Math.max(0.45, cueSpan / speedRef.current)));
              }
              setAbsTime(cue.startSec + ratio * cueSpan);
              rafId = requestAnimationFrame(updateProgress);
            };

            playAudio(cue.en, {
              lang,
              rate: speedRef.current,
              exactRate: true,
              voice: voiceSlot,
              key: `cartoon-dub-${idKey}-${i}`,
              onStart: () => {
                if (ttsRunTokenRef.current !== myToken) {
                  finish();
                  return;
                }
                setIsBuffering(false);
                if (fallbackStartMs === null) {
                  fallbackStartMs = performance.now();
                }
                if (!rafId) {
                  rafId = requestAnimationFrame(updateProgress);
                }
              },
              onElement: (audio) => {
                if (ttsRunTokenRef.current !== myToken || !ttsWantPlayRef.current) {
                  finish();
                  return;
                }
                audio.muted = !audioEnabledRef.current;
                ttsAudioRef.current = audio;
                if (fallbackStartMs === null) {
                  fallbackStartMs = performance.now();
                }
                if (!rafId) {
                  rafId = requestAnimationFrame(updateProgress);
                }
              },
              onEnd: () => {
                if (ttsRunTokenRef.current === myToken) {
                  setAbsTime(cue.endSec);
                }
                finish();
              },
              onError: () => {
                setIsBuffering(false);
                finish();
              },
            });
          });
        }

        if (ttsRunTokenRef.current !== myToken || !ttsWantPlayRef.current) return;
        if (loopModeRef.current === "scene") {
          cursor = 0;
          continue;
        }
        break;
      }

      if (ttsRunTokenRef.current !== myToken) return;
      ttsWantPlayRef.current = false;
      if (v && !v.paused) {
        try {
          v.pause();
        } catch {
          // ignore
        }
      }
      setIsPlaying(false);
      setIsBuffering(false);
      setAbsTime(durationSec);
      onEndedRef.current?.();
    },
    [durationSec, effectiveSegments, lang, lines, stopTtsSequence, videoFailedFallback],
  );

  // --- Web Audio Isolator for native video audio (same-origin streams only to avoid CORS silence) ---
  const ensureAudioGraph = useCallback(
    (enabled: boolean) => {
      if (!enabled || audioGraphFailedRef.current || useDirectUrl || isCrossOriginStream || ttsVoiceMode) {
        if (isCrossOriginStream && attachedGraphToVideoRef.current) {
          isolatorGraphRef.current?.destroy();
          isolatorGraphRef.current = null;
          attachedGraphToVideoRef.current = false;
        } else {
          isolatorGraphRef.current?.setEnabled(false);
        }
        return;
      }
      const v = videoRef.current;
      if (!v) return;
      if (isolatorGraphRef.current) {
        isolatorGraphRef.current.resume();
        isolatorGraphRef.current.setEnabled(true);
        return;
      }
      const graph = createVocalIsolatorGraph(v, true);
      if (graph) {
        isolatorGraphRef.current = graph;
        attachedGraphToVideoRef.current = true;
      } else {
        audioGraphFailedRef.current = true;
      }
    },
    [isCrossOriginStream, ttsVoiceMode, useDirectUrl],
  );

  useEffect(() => {
    return () => {
      stopTtsSequence();
      isolatorGraphRef.current?.destroy();
      isolatorGraphRef.current = null;
      attachedGraphToVideoRef.current = false;
      if (wordAudioRef.current) {
        try {
          wordAudioRef.current.pause();
        } catch {
          // ignore
        }
      }
    };
  }, [stopTtsSequence, videoResetSeq]);

  useEffect(() => {
    if (!musicIsolation || ttsVoiceMode) {
      isolatorGraphRef.current?.setEnabled(false);
    }
  }, [musicIsolation, ttsVoiceMode]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
    if (ttsAudioRef.current) {
      ttsAudioRef.current.playbackRate = speed;
    }
  }, [speed]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = 1;
      videoRef.current.muted = ttsVoiceMode ? true : !audioEnabled;
    }
    if (ttsAudioRef.current) {
      ttsAudioRef.current.muted = !audioEnabled;
    }
  }, [audioEnabled, ttsVoiceMode, videoResetSeq]);

  const attemptPlayNow = useCallback(
    async (v: HTMLVideoElement) => {
      if (!wantPlayRef.current || ttsVoiceMode) return;
      const attemptId = ++playAttemptIdRef.current;
      playbackStartedAtRef.current = Date.now();
      v.playbackRate = speed;
      v.volume = 1;
      v.muted = !audioEnabled;
      ensureAudioGraph(musicIsolation);
      try {
        if (pendingSeekRef.current !== null && v.readyState >= 1) {
          try {
            if (Math.abs(v.currentTime - pendingSeekRef.current) > 0.15) {
              v.currentTime = pendingSeekRef.current;
            }
          } catch {
            // ignore
          }
          pendingSeekRef.current = null;
        }
        if (v.paused) {
          await v.play();
        }
        if (playAttemptIdRef.current !== attemptId || !wantPlayRef.current) return;
        playbackStartedAtRef.current = Date.now();
        setIsPlaying(true);
        setIsBuffering(false);
      } catch {
        if (playAttemptIdRef.current === attemptId) {
          wantPlayRef.current = false;
          setIsPlaying(false);
          setIsBuffering(false);
        }
      }
    },
    [audioEnabled, ensureAudioGraph, musicIsolation, speed, ttsVoiceMode],
  );

  const seekAndPlay = useCallback(
    async (targetVirtualSec: number, autoPlay: boolean) => {
      const clampedVirtual = Math.max(0, Math.min(durationSec, targetVirtualSec));
      if (ttsVoiceMode) {
        stopTtsSequence();
        setAbsTime(clampedVirtual);
        if (autoPlay) {
          const foundIdx = lines.findIndex(
            (l) => clampedVirtual >= l.startSec && clampedVirtual < l.endSec,
          );
          const resolvedIdx =
            foundIdx >= 0
              ? foundIdx
              : Math.max(0, lines.findIndex((l) => l.startSec >= clampedVirtual));
          void runTtsDubFrom(resolvedIdx);
        }
        return;
      }

      const mapped = virtualToRaw(clampedVirtual, effectiveSegments);
      activeSegIdxRef.current = mapped.segIdx;

      const v = videoRef.current;
      playAttemptIdRef.current += 1;
      playbackStartedAtRef.current = Date.now();
      hasEndedRef.current = false;
      setAbsTime(clampedVirtual);
      pendingSeekRef.current = mapped.rawSec;
      wantPlayRef.current = autoPlay;

      if (!v) return;
      if (autoPlay) {
        ensureAudioGraph(musicIsolation);
        setIsBuffering(true);
        v.volume = 1;
        v.muted = !audioEnabled;
      }

      if (v.getAttribute("src") !== streamSrc) {
        v.src = streamSrc;
        v.preload = "auto";
        v.load();
      }

      if (v.readyState >= 1) {
        try {
          if (Math.abs(v.currentTime - mapped.rawSec) > 0.15) {
            v.currentTime = mapped.rawSec;
          }
          pendingSeekRef.current = null;
        } catch {
          // ignore
        }
        if (autoPlay) {
          await attemptPlayNow(v);
        } else {
          if (!v.paused) v.pause();
          setIsPlaying(false);
          setIsBuffering(false);
        }
      } else if (autoPlay) {
        const attemptId = playAttemptIdRef.current;
        v.playbackRate = speed;
        v.volume = 1;
        v.muted = !audioEnabled;
        ensureAudioGraph(musicIsolation);
        v.play()
          .then(() => {
            if (playAttemptIdRef.current !== attemptId || !wantPlayRef.current) return;
            v.volume = 1;
            v.muted = !audioEnabled;
            playbackStartedAtRef.current = Date.now();
            setIsPlaying(true);
            setIsBuffering(false);
          })
          .catch(() => {
            if (playAttemptIdRef.current === attemptId) {
              wantPlayRef.current = false;
              setIsPlaying(false);
              setIsBuffering(false);
            }
          });
      }
    },
    [
      attemptPlayNow,
      audioEnabled,
      durationSec,
      effectiveSegments,
      ensureAudioGraph,
      lines,
      musicIsolation,
      runTtsDubFrom,
      stopTtsSequence,
      streamSrc,
      ttsVoiceMode,
    ],
  );

  const initialAutoTriggeredRef = useRef<string | null>(null);

  // Sync episode transitions
  useEffect(() => {
    const episodeKey = episodeId ?? videoUrl;
    const v = videoRef.current;
    const firstRaw = effectiveSegments[0]?.origStartSec ?? startSec;

    if (prevEpisodeKeyRef.current !== episodeKey || prevPartKeyRef.current !== idKey) {
      prevEpisodeKeyRef.current = episodeKey;
      prevPartKeyRef.current = idKey;
      activeSegIdxRef.current = 0;
      hasEndedRef.current = false;
      wantPlayRef.current = false;
      playAttemptIdRef.current += 1;
      pendingSeekRef.current = firstRaw;
      stopTtsSequence();
      setIsPlaying(false);
      setIsBuffering(false);
      setUseDirectUrl(false);
      setAbsTime(0);
      setSelectedWordInfo(null);
      if (v) {
        v.pause();
        if (v.getAttribute("src") !== proxySrc) {
          v.src = proxySrc;
          v.preload = "auto";
        }
      }
      if (initialAutoPlay) {
        initialAutoTriggeredRef.current = idKey;
        void seekAndPlay(0, true);
      }
    } else if (initialAutoPlay && initialAutoTriggeredRef.current !== idKey) {
      initialAutoTriggeredRef.current = idKey;
      void seekAndPlay(0, true);
    }
  }, [
    effectiveSegments,
    episodeId,
    idKey,
    initialAutoPlay,
    proxySrc,
    seekAndPlay,
    startSec,
    stopTtsSequence,
    videoUrl,
  ]);

  // Attach initial video src without redundant reload churn
  useEffect(() => {
    const v = videoRef.current;
    if (!v || videoFailedFallback) return;
    if (v.getAttribute("src") !== streamSrc) {
      v.src = streamSrc;
      v.preload = "auto";
    }
  }, [streamSrc, videoFailedFallback, videoResetSeq]);

  // Fast-fail watchdog: if proxy takes >5.5s to deliver metadata while user is waiting to play, try direct CDN URL
  useEffect(() => {
    if (!isBuffering || useDirectUrl || ttsVoiceMode || videoFailedFallback || proxySrc === videoUrl) {
      return;
    }
    const timer = window.setTimeout(() => {
      const v = videoRef.current;
      if (!v || !wantPlayRef.current) return;
      if (v.readyState < 2) {
        if (pendingSeekRef.current === null) {
          pendingSeekRef.current = virtualToRaw(absTime, effectiveSegments).rawSec;
        }
        setUseDirectUrl(true);
      }
    }, 5500);
    return () => window.clearTimeout(timer);
  }, [absTime, effectiveSegments, isBuffering, proxySrc, ttsVoiceMode, useDirectUrl, videoFailedFallback, videoUrl]);

  useEffect(() => {
    if (!seekRequest || seekRequest.nonce === lastHandledSeekNonceRef.current) return;
    lastHandledSeekNonceRef.current = seekRequest.nonce;
    void seekAndPlay(seekRequest.timeSec, seekRequest.autoPlay);
  }, [seekRequest, seekAndPlay]);

  // Native video RAF ticker (maps multi-segment MP4 timeline seamlessly to 0..durationSec)
  useEffect(() => {
    if (!isPlaying || ttsVoiceMode) return;
    let rafId = 0;

    const tick = () => {
      const v = videoRef.current;
      if (v && !v.paused && !v.seeking && !v.ended) {
        const seg = effectiveSegments[activeSegIdxRef.current] ?? effectiveSegments[0];
        const curRaw = v.currentTime;
        const now = Date.now();
        const canCheckEnd =
          wantPlayRef.current &&
          !v.seeking &&
          pendingSeekRef.current === null &&
          seg.origEndSec > seg.origStartSec &&
          now - playbackStartedAtRef.current > 600;

        if (canCheckEnd && curRaw >= seg.origEndSec - 0.06 && !hasEndedRef.current) {
          if (activeSegIdxRef.current + 1 < effectiveSegments.length) {
            const nextIdx = activeSegIdxRef.current + 1;
            const nextSeg = effectiveSegments[nextIdx];
            activeSegIdxRef.current = nextIdx;
            playbackStartedAtRef.current = Date.now();
            try {
              v.currentTime = nextSeg.origStartSec;
            } catch {
              // ignore
            }
            setAbsTime(nextSeg.virtualStart);
            rafId = requestAnimationFrame(tick);
            return;
          }

          if (loopModeRef.current === "scene") {
            const firstSeg = effectiveSegments[0];
            activeSegIdxRef.current = 0;
            playbackStartedAtRef.current = Date.now();
            try {
              v.currentTime = firstSeg.origStartSec;
            } catch {
              // ignore
            }
            setAbsTime(0);
          } else {
            hasEndedRef.current = true;
            wantPlayRef.current = false;
            playAttemptIdRef.current += 1;
            v.pause();
            setAbsTime(durationSec);
            setIsPlaying(false);
            setIsBuffering(false);
            onEndedRef.current?.();
            return;
          }
        }

        const liveVirtual =
          seg.virtualStart +
          Math.max(0, Math.min(seg.duration, curRaw - seg.origStartSec));
        setAbsTime((prev) =>
          Math.abs(liveVirtual - prev) >= 0.025
            ? Math.max(0, Math.min(durationSec, liveVirtual))
            : prev,
        );
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, ttsVoiceMode, effectiveSegments, durationSec]);

  const pausePlayback = useCallback(() => {
    stopTtsSequence();
    const v = videoRef.current;
    wantPlayRef.current = false;
    playAttemptIdRef.current += 1;
    pendingSeekRef.current = null;
    if (v) {
      try {
        v.pause();
      } catch {
        // ignore
      }
      if (!ttsVoiceMode && v.readyState >= 1 && Number.isFinite(v.currentTime)) {
        const seg = effectiveSegments[activeSegIdxRef.current] ?? effectiveSegments[0];
        const vPos =
          seg.virtualStart + Math.max(0, Math.min(seg.duration, v.currentTime - seg.origStartSec));
        setAbsTime(Math.max(0, Math.min(durationSec, vPos)));
      }
    }
    setIsPlaying(false);
    setIsBuffering(false);
  }, [durationSec, effectiveSegments, stopTtsSequence, ttsVoiceMode]);

  const togglePlay = () => {
    if (ttsVoiceMode) {
      if (isPlaying || isBuffering || ttsWantPlayRef.current) {
        pausePlayback();
      } else {
        unlockAudioPlayback();
        const startIdx = absTime >= durationSec - 0.2 ? 0 : activeLineIndex;
        void runTtsDubFrom(startIdx);
      }
      return;
    }

    const v = videoRef.current;
    if (!v) return;
    if (isPlaying || !v.paused || wantPlayRef.current) {
      pausePlayback();
      return;
    }
    unlockAudioPlayback();
    v.volume = 1;
    v.muted = !audioEnabled;
    ensureAudioGraph(musicIsolation);
    const startFrom = absTime >= durationSec - 0.2 ? 0 : absTime;
    void seekAndPlay(startFrom, true);
  };

  const handleToggleMusicIsolation = () => {
    const next = !musicIsolation;
    setMusicIsolation(next);
    saveMusicIsolationPref(next);
    if (next) {
      ensureAudioGraph(true);
    } else if (isolatorGraphRef.current) {
      // Instant smooth crossfade back to original stereo audio (no video reload!)
      isolatorGraphRef.current.resume();
      isolatorGraphRef.current.setEnabled(false);
    }
  };

  const handleSliderSeek = (relVal: number) => {
    const targetVirtual = Math.max(0, Math.min(durationSec, relVal));
    hasEndedRef.current = false;
    setAbsTime(targetVirtual);
    if (ttsVoiceMode) {
      const idx = Math.max(
        0,
        lines.findIndex((l) => targetVirtual >= l.startSec && targetVirtual <= l.endSec),
      );
      const wasPlaying = isPlaying;
      pausePlayback();
      setAbsTime(targetVirtual);
      if (wasPlaying) void runTtsDubFrom(idx);
      return;
    }
    const mapped = virtualToRaw(targetVirtual, effectiveSegments);
    activeSegIdxRef.current = mapped.segIdx;
    pendingSeekRef.current = mapped.rawSec;
    const v = videoRef.current;
    if (v && v.readyState >= 1) {
      try {
        v.currentTime = mapped.rawSec;
        pendingSeekRef.current = null;
      } catch {
        // ignore
      }
    }
  };

  const handleSkipNext = () => {
    if (activeLineIndex + 1 < lines.length) {
      void seekAndPlay(lines[activeLineIndex + 1].startSec, true);
      return;
    }
    if (onRequestNextScene) {
      pausePlayback();
      onRequestNextScene();
    }
  };

  const handleTapWord = useCallback(
    async (lineIdx: number, tokenIdx: number, token: CartoonWordToken, speaker?: "a" | "b") => {
      setSelectedWordInfo({ lineIdx, tokenIdx, token });
      const wordText = (token.clean || token.text).trim();
      if (!wordText || !audioEnabledRef.current) return;
      if (wordAudioRef.current) {
        try {
          wordAudioRef.current.pause();
        } catch {
          // ignore
        }
      }
      playAudio(wordText, { lang, key: `cartoon-word-${lineIdx}-${tokenIdx}` });
    },
    [lang],
  );

  const cycleSpeed = () => {
    setSpeed((prev) => (prev === 1 ? 1.25 : prev === 1.25 ? 0.75 : 1));
  };

  const handleToggleTtsVoice = () => {
    const next = !ttsVoiceMode;
    pausePlayback();
    setTtsVoiceMode(next);
  };

  const relTime = Math.max(0, Math.min(durationSec, absTime));

  useEffect(() => {
    teacherNaBucketsRef.current.clear();
    setTeacherNaModal({ open: false, winStart: 0, winEnd: 30 });
  }, [episodeId, idKey]);

  // Automatic 30-second Teacher Na Video Checkpoint when enabled
  useEffect(() => {
    if (!teacherNaAuto || !isPlaying || teacherNaModal.open) return;
    if (relTime < 29.5) return;
    const bucket = Math.floor(relTime / 30);
    if (bucket < 1) return;
    if (relTime - bucket * 30 > 4.0) return;
    if (teacherNaBucketsRef.current.has(bucket)) return;

    teacherNaBucketsRef.current.add(bucket);
    pausePlayback();
    setTeacherNaModal({
      open: true,
      winStart: Math.max(0, relTime - 30),
      winEnd: relTime,
    });
  }, [isPlaying, pausePlayback, relTime, teacherNaAuto, teacherNaModal.open]);

  const handleToggleTeacherNaAuto = useCallback(() => {
    setTeacherNaAuto((prev) => {
      const next = !prev;
      saveTeacherNaAutoPref(next);
      return next;
    });
  }, []);

  const handleOpenTeacherNaNow = useCallback(() => {
    pausePlayback();
    const wEnd = Math.max(relTime, Math.min(durationSec, 30));
    const wStart = Math.max(0, relTime - 30);
    setTeacherNaModal({
      open: true,
      winStart: relTime < 8 ? 0 : wStart,
      winEnd: relTime < 8 ? wEnd : relTime,
    });
  }, [durationSec, pausePlayback, relTime]);

  const teacherNaWindowLines = useMemo(() => {
    const matched = lines.filter(
      (l) => l.en?.trim() && l.endSec >= teacherNaModal.winStart && l.startSec <= teacherNaModal.winEnd,
    );
    if (matched.length >= 2) return matched;
    return lines.filter((l) => l.en?.trim()).slice(0, 14);
  }, [lines, teacherNaModal.winEnd, teacherNaModal.winStart]);

  const isFinished =
    !isPlaying &&
    (videoRef.current?.ended || absTime >= durationSec - 0.15);
  const activeSpeaker: "a" | "b" = activeLine?.speaker === "b" ? "b" : "a";
  const activeAction: CartoonAction = activeLine?.action ?? "talk";

  return (
    <div className="overflow-hidden border border-border bg-card text-foreground sm:rounded-2xl sm:shadow-lg">
      {/* Top: Pure 16:9 Cartoon Video Stage */}
      <div className="relative aspect-video w-full overflow-hidden bg-black">
        {videoFailedFallback ? (
          <div onClick={togglePlay} className="h-full w-full cursor-pointer">
            <CartoonTheaterSvg
              scene={scene}
              palette={palette}
              characters={characters}
              activeSpeaker={activeSpeaker}
              activeAction={activeAction}
              isPlaying={isPlaying && !isBuffering}
              isRtlTarget={isRtlTarget}
            />
          </div>
        ) : (
          <>
            {posterUrl && (
              <img
                src={posterUrl}
                alt={titleAr}
                referrerPolicy="no-referrer"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-70"
              />
            )}

            <video
              key={`${videoResetSeq}-${isCrossOriginStream ? "xo" : "so"}`}
              ref={videoRef}
              poster={posterUrl}
              preload="auto"
              playsInline
              crossOrigin={useDirectUrl || isCrossOriginStream ? undefined : "anonymous"}
              muted={ttsVoiceMode || !audioEnabled}
              // @ts-expect-error referrerPolicy is valid on HTMLMediaElement in Chromium
              referrerPolicy="no-referrer"
              onClick={togglePlay}
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                v.volume = 1;
                v.muted = ttsVoiceMode ? true : !audioEnabled;
                const target = pendingSeekRef.current ?? initialRawStart;
                if (Math.abs(v.currentTime - target) > 0.35) {
                  try {
                    v.currentTime = target;
                  } catch {
                    // ignore
                  }
                }
                pendingSeekRef.current = null;
                if (!ttsVoiceMode && wantPlayRef.current && v.paused) {
                  void attemptPlayNow(v);
                }
              }}
              onCanPlay={(e) => {
                const v = e.currentTarget;
                v.volume = 1;
                v.muted = ttsVoiceMode ? true : !audioEnabled;
                if (!ttsVoiceMode) setIsBuffering(false);
                if (pendingSeekRef.current !== null) {
                  try {
                    v.currentTime = pendingSeekRef.current;
                    pendingSeekRef.current = null;
                  } catch {
                    // ignore
                  }
                }
                if (!ttsVoiceMode && wantPlayRef.current && v.paused) {
                  void attemptPlayNow(v);
                }
              }}
              onWaiting={() => {
                if (!ttsVoiceMode && wantPlayRef.current) setIsBuffering(true);
              }}
              onPlay={(e) => {
                e.currentTarget.volume = 1;
                e.currentTarget.muted = ttsVoiceMode ? true : !audioEnabled;
                if (!ttsVoiceMode && musicIsolation && !useDirectUrl && !isCrossOriginStream) {
                  isolatorGraphRef.current?.resume();
                }
              }}
              onPlaying={(e) => {
                if (ttsVoiceMode) return;
                if (!wantPlayRef.current && e.currentTarget.paused) return;
                e.currentTarget.volume = 1;
                e.currentTarget.muted = !audioEnabled;
                if (musicIsolation && !useDirectUrl && !isCrossOriginStream) {
                  isolatorGraphRef.current?.resume();
                }
                playbackStartedAtRef.current = Date.now();
                setIsBuffering(false);
                setIsPlaying(true);
              }}
              onPause={(e) => {
                if (ttsVoiceMode) return;
                const v = e.currentTarget;
                if (v.seeking || pendingSeekRef.current !== null) return;
                wantPlayRef.current = false;
                setIsPlaying(false);
                setIsBuffering(false);
                if (Number.isFinite(v.currentTime)) {
                  const seg = effectiveSegments[activeSegIdxRef.current] ?? effectiveSegments[0];
                  const vPos =
                    seg.virtualStart + Math.max(0, Math.min(seg.duration, v.currentTime - seg.origStartSec));
                  setAbsTime(Math.max(0, Math.min(durationSec, vPos)));
                }
              }}
              onSeeked={(e) => {
                if (ttsVoiceMode) return;
                setIsBuffering(false);
                const cur = e.currentTarget.currentTime;
                const seg = effectiveSegments[activeSegIdxRef.current] ?? effectiveSegments[0];
                const vPos =
                  seg.virtualStart + Math.max(0, Math.min(seg.duration, cur - seg.origStartSec));
                setAbsTime(Math.max(0, Math.min(durationSec, vPos)));
                if (wantPlayRef.current && e.currentTarget.paused) {
                  void attemptPlayNow(e.currentTarget);
                }
              }}
              onEnded={() => {
                if (ttsVoiceMode) return;
                wantPlayRef.current = false;
                setIsPlaying(false);
                setIsBuffering(false);
                if (!hasEndedRef.current) {
                  hasEndedRef.current = true;
                  onEndedRef.current?.();
                }
              }}
              onError={() => {
                if (!videoRef.current?.hasAttribute("src")) return;
                if (!useDirectUrl && proxySrc !== videoUrl) {
                  if (pendingSeekRef.current === null) {
                    pendingSeekRef.current = virtualToRaw(absTime, effectiveSegments).rawSec;
                  }
                  setUseDirectUrl(true);
                  if (attachedGraphToVideoRef.current) {
                    isolatorGraphRef.current?.destroy();
                    isolatorGraphRef.current = null;
                    attachedGraphToVideoRef.current = false;
                    setVideoResetSeq((n) => n + 1);
                  }
                } else {
                  setVideoFailedFallback(true);
                  setTtsVoiceMode(true);
                  setIsBuffering(false);
                }
              }}
              className="relative h-full w-full cursor-pointer bg-black object-contain"
            />
          </>
        )}

        {/* Buffering Spinner */}
        {isBuffering && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35">
            <LoaderCircle className="size-8 animate-spin text-white" />
          </div>
        )}

        {/* Center Play Trigger */}
        {!isPlaying && !isBuffering && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isFinished ? "إعادة تشغيل الفيديو" : "تشغيل الفيديو"}
            className="absolute inset-0 flex items-center justify-center bg-black/20 transition hover:bg-black/30"
          >
            <span className="grid size-13 place-items-center rounded-full bg-black/65 text-white ring-1 ring-white/25 backdrop-blur-xs transition hover:scale-105 active:scale-95 sm:size-15">
              {isFinished ? (
                <RotateCcw className="size-5.5" />
              ) : (
                <Play className="size-5.5 translate-x-[1px] fill-current" />
              )}
            </span>
          </button>
        )}

        {/* Live Bilingual On-Video Subtitle Overlay (strictly synced to actual speech) */}
        {isSpeakingNow && activeLine && (activeLine.en || activeLine.ar) && (
          <div className="pointer-events-none absolute inset-x-2 bottom-2 z-10 flex justify-center sm:inset-x-4 sm:bottom-3">
            <div className="max-w-[94%] rounded-xl bg-black/72 px-3 py-1.5 text-center text-white shadow-md backdrop-blur-xs">
              {activeLine.en && (
                <p
                  dir={isRtlTarget ? "rtl" : "ltr"}
                  data-no-ui-translate="true"
                  className="text-[12px] font-bold leading-snug sm:text-[13.5px]"
                >
                  {activeLine.en}
                </p>
              )}
              {showTranslation && activeLine.ar && (
                <p dir="auto" className="mt-0.5 text-[11px] font-medium leading-tight text-amber-200 sm:text-[12px]">
                  {activeLine.ar}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Directly Below Video: Compact Scrubber + Media Controls */}
      <CinemaControlBar
        relTime={relTime}
        durationSec={durationSec}
        isPlaying={isPlaying}
        isBuffering={isBuffering}
        isFinished={isFinished}
        speed={speed}
        loopMode={loopMode}
        audioEnabled={audioEnabled}
        showWordGlosses={showWordGlosses}
        showTranslation={showTranslation}
        showPronunciation={showPronunciation}
        autoAdvance={autoAdvance}
        ttsVoiceMode={ttsVoiceMode}
        canToggleTtsVoice={!videoFailedFallback}
        musicIsolation={musicIsolation && !isCrossOriginStream}
        showMusicIsolation={!ttsVoiceMode && !videoFailedFallback && !isCrossOriginStream}
        selectedWordInfo={selectedWordInfo}
        onSeekSlider={handleSliderSeek}
        onTogglePlay={togglePlay}
        onCycleSpeed={cycleSpeed}
        onToggleLoop={() => setLoopMode((m) => (m === "scene" ? "off" : "scene"))}
        onSkipNext={handleSkipNext}
        onToggleAudio={() => {
          setAudioEnabled((prev) => {
            const next = !prev;
            if (videoRef.current) {
              videoRef.current.volume = 1;
              videoRef.current.muted = ttsVoiceMode ? true : !next;
            }
            if (next) {
              unlockAudioPlayback();
              if (!isCrossOriginStream && !useDirectUrl) {
                isolatorGraphRef.current?.resume();
              }
            }
            return next;
          });
        }}
        onToggleWordGlosses={() => setShowWordGlosses((v) => !v)}
        onToggleTranslation={onToggleTranslation}
        onTogglePronunciation={onTogglePronunciation}
        onToggleAutoAdvance={onToggleAutoAdvance}
        onToggleTtsVoice={handleToggleTtsVoice}
        onToggleMusicIsolation={handleToggleMusicIsolation}
        teacherNaAuto={teacherNaAuto}
        onToggleTeacherNaAuto={handleToggleTeacherNaAuto}
        onOpenTeacherNaNow={handleOpenTeacherNaNow}
        devExportOpen={devExportOpen}
        onToggleDevExport={
          devExportConfig ? () => setDevExportOpen((open) => !open) : undefined
        }
        devExportPopover={
          devExportConfig ? (
            <DevVideoExportPopover
              config={devExportConfig}
              currentVirtualTime={relTime}
              totalDurationSec={durationSec}
              segments={effectiveSegments}
              lines={lines}
              showTranslation={showTranslation}
              showPronunciation={showPronunciation}
              uiLang={getCurrentUiLang()}
              onClose={() => setDevExportOpen(false)}
            />
          ) : undefined
        }
      />

      {/* Below Controls: Interactive Stacked Interlinear Dialogue (scrolls completed lines UP) */}
      <div className="bg-background">
        <InterlinearDialogueStack
          lines={lines}
          lang={lang}
          activeLineIndex={isSpeakingNow ? activeLineIndex : -1}
          activeWordIndex={activeWordIndex}
          isPlaying={isPlaying}
          showWordGlosses={showWordGlosses}
          showTranslation={showTranslation}
          showPronunciation={showPronunciation}
          selectedWordInfo={selectedWordInfo}
          onSelectLine={(lineIdx) => {
            void seekAndPlay(lines[lineIdx]?.startSec ?? 0, true);
          }}
          onTapWord={handleTapWord}
          emptyDialogueNode={emptyDialogueNode}
        />
      </div>

      {/* Teacher Na Anime Chalkboard Classroom Overlay */}
      <TeacherNaChalkboardModal
        open={teacherNaModal.open}
        title={titleAr}
        lang={lang}
        uiLang={getCurrentUiLang()}
        windowStartSec={teacherNaModal.winStart}
        windowEndSec={teacherNaModal.winEnd}
        windowLines={teacherNaWindowLines}
        autoEnabled={teacherNaAuto}
        onToggleAuto={handleToggleTeacherNaAuto}
        onResumeVideo={() => {
          setTeacherNaModal((m) => ({ ...m, open: false }));
          void seekAndPlay(relTime, true);
        }}
        onCloseOnly={() => setTeacherNaModal((m) => ({ ...m, open: false }))}
      />
    </div>
  );
}
