import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Headphones,
  Keyboard,
  Layers,
  Lightbulb,
  Loader2,
  Mic2,
  RotateCcw,
  Square,
  Volume2,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import {
  AI_VOICES,
  getLangInfo,
  getLocalizedAiVoiceInfo,
  getLocalizedLangName,
  prefetchSpeech,
  speak,
  speakSequence,
  stopAllSpeech,
  usePrefs,
  useSpeechPlayback,
  type TtsVoiceId,
} from "../lib/prefs";
import { addOrUpdateReviewItem } from "../lib/reviewStore";
import { cn } from "../lib/utils";

interface DictationCategoryMeta {
  id: string;
  labelAr: string;
}

interface DictationPhraseItem {
  id: string;
  cat: string;
  text: string;
  ar: string;
  pron: string;
}

interface DictationPayload {
  lang: string;
  categories: DictationCategoryMeta[];
  items: DictationPhraseItem[];
  totalAll: number;
  batch: number;
  totalBatches: number;
}

type DrillMode = "order" | "type";
type LengthFilter = "short" | "medium" | "all";

interface WordToken {
  id: string;
  label: string;
}

interface DictationScopeProgress {
  index: number;
  resumeIndex?: number;
  completed: Record<string, "correct" | "wrong">;
  streak: number;
  updatedAt: number;
}

interface DictationStore {
  mode?: DrillMode;
  scopes: Record<string, DictationScopeProgress>;
}

const PROGRESS_STORAGE_KEY = "nearfa-dictation-progress-v1";

function loadDictationStore(): DictationStore {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return { scopes: {} };
    const parsed = JSON.parse(raw) as Partial<DictationStore>;
    return {
      mode: parsed.mode === "type" ? "type" : "order",
      scopes: parsed.scopes && typeof parsed.scopes === "object" ? parsed.scopes : {},
    };
  } catch {
    return { scopes: {} };
  }
}

function saveDictationStore(store: DictationStore) {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(store));
    window.dispatchEvent(new Event("lugha-sync"));
  } catch {
    // ignore storage errors
  }
}

function getScopeProgress(store: DictationStore, scopeKey: string): DictationScopeProgress {
  return (
    store.scopes[scopeKey] ?? {
      index: 0,
      completed: {},
      streak: 0,
      updatedAt: 0,
    }
  );
}

async function fetchDictationBatch(lang: string, batch = 0): Promise<DictationPayload> {
  const res = await fetch(
    `/api/dictation-phrases?lang=${encodeURIComponent(lang)}&batch=${batch}`,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as DictationPayload;
}

function tokenizeSentence(text: string): string[] {
  const clean = text.trim();
  if (!clean) return [];
  const spaceParts = clean.split(/\s+/).filter(Boolean);
  if (spaceParts.length >= 2) return spaceParts;
  return Array.from(clean).filter((ch) => !/^\s+$/.test(ch));
}

function getSentenceWordCount(text: string): number {
  return tokenizeSentence(text).length;
}

function normalizeForCompare(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[.,!?;:"'()[\]{}«»¿¡،؟…—–-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[.,!?;:"'()[\]{}«»¿¡،؟…—–-]/g, "")
    .trim();
}

function deterministicTileShuffle(tokens: WordToken[], seedId: string): WordToken[] {
  if (tokens.length <= 1) return tokens;
  let hash = 2166136261;
  for (let i = 0; i < seedId.length; i += 1) {
    hash ^= seedId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const copy = [...tokens];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    const j = Math.abs(hash) % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  if (copy.every((t, i) => t.id === tokens[i].id)) {
    return [...copy.slice(1), copy[0]];
  }
  return copy;
}

function isRtlTargetLang(code: string): boolean {
  const base = code.toLowerCase().split("-")[0];
  return base === "ar" || base === "fa" || base === "ur" || base === "ps";
}

export function QuickDictationPage() {
  const [prefs, updatePrefs] = usePrefs();
  const activeLang = prefs.active || "en";
  const activeLangInfo = getLangInfo(activeLang);
  const activeLangName = getLocalizedLangName(activeLang, prefs.uiLang);
  const targetDir = isRtlTargetLang(activeLang) ? "rtl" : "ltr";
  const speech = useSpeechPlayback();

  const [store, setStore] = useState<DictationStore>(() => loadDictationStore());
  const [voiceId, setVoiceId] = useState<TtsVoiceId>(prefs.ttsVoice || "m1");
  const [mode, setMode] = useState<DrillMode>(() => loadDictationStore().mode ?? "order");
  const [lengthFilter, setLengthFilter] = useState<LengthFilter>("short");
  const [cat, setCat] = useState<string>("all");

  const [extraItems, setExtraItems] = useState<DictationPhraseItem[]>([]);
  const [showMeaning, setShowMeaning] = useState(false);
  const [revealText, setRevealText] = useState(false);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});

  // Order mode state
  const [bankTokens, setBankTokens] = useState<WordToken[]>([]);
  const [placedTokens, setPlacedTokens] = useState<WordToken[]>([]);
  const [orderStatus, setOrderStatus] = useState<"idle" | "correct" | "wrong">("idle");

  // Type mode state
  const [typedInput, setTypedInput] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [typeResult, setTypeResult] = useState<{
    isExact: boolean;
    expectedWords: string[];
    wordMatches: boolean[];
  } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const scopeKey = `${activeLang}|${lengthFilter}|${cat}`;
  const scopeProgress = useMemo(() => getScopeProgress(store, scopeKey), [store, scopeKey]);
  const [viewIndex, setViewIndex] = useState<number>(() => {
    const initial = getScopeProgress(loadDictationStore(), `${activeLang}|${lengthFilter}|${cat}`);
    return initial.resumeIndex ?? initial.index ?? 0;
  });

  useEffect(() => {
    const cur = getScopeProgress(loadDictationStore(), scopeKey);
    setViewIndex(cur.resumeIndex ?? cur.index ?? 0);
  }, [scopeKey]);

  const persistStore = useCallback((updater: (prev: DictationStore) => DictationStore) => {
    setStore((prev) => {
      const next = updater(prev);
      saveDictationStore(next);
      return next;
    });
  }, []);

  const query = useQuery({
    queryKey: ["dictation-phrases", activeLang],
    queryFn: () => fetchDictationBatch(activeLang, 0),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    setExtraItems([]);
    const data = query.data;
    if (!data || data.lang !== activeLang || data.totalBatches <= 1) return;

    let cancelled = false;
    (async () => {
      const collected: DictationPhraseItem[] = [];
      for (let b = 1; b < data.totalBatches; b += 1) {
        if (cancelled) return;
        try {
          const res = await fetchDictationBatch(activeLang, b);
          if (cancelled) return;
          collected.push(...res.items);
          setExtraItems([...collected]);
        } catch {
          break;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeLang, query.data]);

  useEffect(() => {
    return () => stopAllSpeech();
  }, []);

  const categories = query.data?.categories ?? [];
  const allItems = useMemo(() => {
    const base = query.data?.items ?? [];
    if (extraItems.length === 0) return base;
    const seen = new Set(base.map((i) => i.id));
    const merged = [...base];
    for (const item of extraItems) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
    return merged;
  }, [query.data?.items, extraItems]);

  const filteredPool = useMemo(() => {
    return allItems.filter((item) => {
      if (cat !== "all" && item.cat !== cat) return false;
      const wc = getSentenceWordCount(item.text);
      if (lengthFilter === "short") return wc >= 2 && wc <= 6;
      if (lengthFilter === "medium") return wc >= 7;
      return wc >= 2;
    });
  }, [allItems, cat, lengthFilter]);

  const effectivePool = useMemo(() => {
    if (filteredPool.length > 0) return filteredPool;
    return allItems.filter((i) => (cat === "all" ? true : i.cat === cat));
  }, [filteredPool, allItems, cat]);

  const safeIndex =
    effectivePool.length > 0
      ? Math.max(0, Math.min(viewIndex, effectivePool.length - 1))
      : 0;
  const currentPhrase = effectivePool[safeIndex];

  // Furthest unfinished sentence in current pool so user can jump back to continue anytime
  const resumeIndex = useMemo(() => {
    if (effectivePool.length === 0) return 0;
    const firstPending = effectivePool.findIndex((item) => !scopeProgress.completed[item.id]);
    return firstPending === -1 ? effectivePool.length - 1 : firstPending;
  }, [effectivePool, scopeProgress.completed]);

  const setupSentenceState = useCallback((phrase: DictationPhraseItem | undefined) => {
    setRevealText(false);
    if (!phrase) {
      setBankTokens([]);
      setPlacedTokens([]);
      setOrderStatus("idle");
      setTypedInput("");
      setShowHint(false);
      setTypeResult(null);
      return;
    }

    const rawTokens = tokenizeSentence(phrase.text);
    const indexedTokens: WordToken[] = rawTokens.map((label, idx) => ({
      id: `${phrase.id}-${idx}-${label}`,
      label,
    }));

    setBankTokens(deterministicTileShuffle(indexedTokens, phrase.id));
    setPlacedTokens([]);
    setOrderStatus("idle");
    setTypedInput("");
    setShowHint(false);
    setTypeResult(null);
  }, []);

  useEffect(() => {
    setupSentenceState(currentPhrase);
  }, [currentPhrase, setupSentenceState]);

  // Zero-latency background audio preloading
  useEffect(() => {
    if (!currentPhrase) return;
    prefetchSpeech(currentPhrase.text, activeLang, 1.0, voiceId);
    prefetchSpeech(currentPhrase.text, activeLang, 0.68, voiceId);
    const nextItem = effectivePool[safeIndex + 1];
    if (nextItem) {
      prefetchSpeech(nextItem.text, activeLang, 1.0, voiceId);
    }
  }, [currentPhrase, effectivePool, safeIndex, activeLang, voiceId]);

  const activeSpeechKey = currentPhrase ? `dictation-${currentPhrase.id}` : "";
  const isSpeakingCurrent = speech.isPlaying && speech.activeKey === activeSpeechKey;

  const handlePlayAudio = useCallback(
    (rate = 1.0, customVoice?: TtsVoiceId) => {
      if (!currentPhrase) return;
      const v = customVoice ?? voiceId;
      speak(currentPhrase.text, activeLang, rate, `dictation-${currentPhrase.id}`, {
        voice: v,
      });
    },
    [currentPhrase, activeLang, voiceId],
  );

  const handlePlayWordByWord = useCallback(() => {
    if (!currentPhrase) return;
    const tokens = tokenizeSentence(currentPhrase.text);
    if (tokens.length <= 1) {
      handlePlayAudio(0.68);
      return;
    }
    speakSequence(
      tokens.map((t) => ({
        key: `dictation-${currentPhrase.id}`,
        text: t,
      })),
      activeLang,
      0.8,
      { voice: voiceId, pauseMs: 360 },
    );
  }, [currentPhrase, activeLang, voiceId, handlePlayAudio]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && document.activeElement !== inputRef.current) {
        if (currentPhrase) {
          e.preventDefault();
          if (isSpeakingCurrent) {
            stopAllSpeech();
          } else {
            handlePlayAudio(1.0);
          }
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentPhrase, isSpeakingCurrent, handlePlayAudio]);

  const goToIndex = useCallback(
    (targetIdx: number, autoSpeak = false) => {
      if (effectivePool.length === 0) return;
      const clamped = Math.max(0, Math.min(targetIdx, effectivePool.length - 1));
      setViewIndex(clamped);
      persistStore((prev) => {
        const cur = getScopeProgress(prev, scopeKey);
        return {
          ...prev,
          scopes: {
            ...prev.scopes,
            [scopeKey]: {
              ...cur,
              index: clamped,
              resumeIndex: clamped,
              updatedAt: Date.now(),
            },
          },
        };
      });
      const targetItem = effectivePool[clamped];
      if (autoSpeak && targetItem) {
        speak(targetItem.text, activeLang, 1.0, `dictation-${targetItem.id}`, {
          voice: voiceId,
        });
      }
      if (mode === "type") {
        window.setTimeout(() => inputRef.current?.focus(), 40);
      }
    },
    [effectivePool, persistStore, scopeKey, activeLang, voiceId, mode],
  );

  const recordOutcome = useCallback(
    (phraseId: string, isCorrect: boolean) => {
      const nextResume =
        effectivePool.length > 0
          ? Math.min(effectivePool.length - 1, safeIndex + 1)
          : safeIndex;
      persistStore((prev) => {
        const cur = getScopeProgress(prev, scopeKey);
        return {
          ...prev,
          scopes: {
            ...prev.scopes,
            [scopeKey]: {
              ...cur,
              index: safeIndex,
              resumeIndex: Math.max(cur.resumeIndex ?? 0, nextResume),
              completed: {
                ...cur.completed,
                [phraseId]: isCorrect ? "correct" : "wrong",
              },
              streak: isCorrect ? cur.streak + 1 : 0,
              updatedAt: Date.now(),
            },
          },
        };
      });
    },
    [persistStore, scopeKey, effectivePool.length, safeIndex],
  );

  const handleResetProgress = () => {
    setViewIndex(0);
    persistStore((prev) => ({
      ...prev,
      scopes: {
        ...prev.scopes,
        [scopeKey]: {
          index: 0,
          resumeIndex: 0,
          completed: {},
          streak: 0,
          updatedAt: Date.now(),
        },
      },
    }));
    setupSentenceState(effectivePool[0]);
    toast.success("تمت إعادة التقدم للبداية");
  };

  const handleNext = (triggerSpeech = true) => {
    if (effectivePool.length === 0) return;
    const nextIdx = safeIndex + 1 < effectivePool.length ? safeIndex + 1 : 0;
    goToIndex(nextIdx, triggerSpeech);
  };

  const handlePrev = () => {
    if (safeIndex <= 0) return;
    goToIndex(safeIndex - 1, false);
  };

  const handleResetOrder = () => {
    if (!currentPhrase) return;
    setupSentenceState(currentPhrase);
  };

  const handlePickBankToken = (token: WordToken) => {
    if (!currentPhrase || orderStatus !== "idle") return;
    const nextPlaced = [...placedTokens, token];
    const nextBank = bankTokens.filter((t) => t.id !== token.id);
    setPlacedTokens(nextPlaced);
    setBankTokens(nextBank);

    if (nextBank.length === 0) {
      const expected = tokenizeSentence(currentPhrase.text);
      const isRight = nextPlaced.every(
        (t, idx) => normalizeWord(t.label) === normalizeWord(expected[idx] ?? ""),
      );
      setOrderStatus(isRight ? "correct" : "wrong");
      recordOutcome(currentPhrase.id, isRight);
      if (isRight) {
        speak(currentPhrase.text, activeLang, 1.0, `dictation-${currentPhrase.id}`, {
          voice: voiceId,
        });
      }
    }
  };

  const handleReturnPlacedToken = (token: WordToken) => {
    if (orderStatus !== "idle") return;
    setPlacedTokens((prev) => prev.filter((t) => t.id !== token.id));
    setBankTokens((prev) => [...prev, token]);
  };

  const handleCheckTyped = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!currentPhrase || typeResult !== null) return;
    const trimmed = typedInput.trim();
    if (!trimmed) return;

    const expectedClean = normalizeForCompare(currentPhrase.text);
    const userClean = normalizeForCompare(trimmed);

    const expectedWords = tokenizeSentence(currentPhrase.text);
    const userWords = tokenizeSentence(trimmed).map(normalizeWord);

    const wordMatches = expectedWords.map((w, idx) => {
      const target = normalizeWord(w);
      return (userWords[idx] ?? "") === target;
    });

    const isExact =
      expectedClean === userClean ||
      (expectedWords.length > 0 && wordMatches.every(Boolean) && userWords.length === expectedWords.length);

    setTypeResult({ isExact, expectedWords, wordMatches });
    recordOutcome(currentPhrase.id, isExact);
    if (isExact) {
      speak(currentPhrase.text, activeLang, 1.0, `dictation-${currentPhrase.id}`, {
        voice: voiceId,
      });
    }
  };

  const handleSaveToReview = () => {
    if (!currentPhrase) return;
    addOrUpdateReviewItem(
      {
        kind: "sentence",
        target: currentPhrase.text,
        meaningAr: currentPhrase.ar,
        pron: currentPhrase.pron,
        lang: activeLang,
        sourceType: "sentence",
        sourceLabelAr: "إملاء الجمل السريع",
        sourceUrl: "/dictation",
      },
      { asManual: true },
    );
    setSavedIds((prev) => ({ ...prev, [currentPhrase.id]: true }));
    toast.success("تم حفظ الجملة في المراجعة");
  };

  const handleCycleVoice = () => {
    const idx = AI_VOICES.findIndex((v) => v.id === voiceId);
    const next = AI_VOICES[(idx + 1) % AI_VOICES.length];
    setVoiceId(next.id);
    updatePrefs({ ttsVoice: next.id });
    if (currentPhrase) {
      handlePlayAudio(1.0, next.id);
    }
  };

  const handleSwitchMode = (nextMode: DrillMode) => {
    setMode(nextMode);
    persistStore((prev) => ({ ...prev, mode: nextMode }));
    setupSentenceState(currentPhrase);
    if (nextMode === "type") {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  };

  const hintText = useMemo(() => {
    if (!currentPhrase) return "";
    return tokenizeSentence(currentPhrase.text)
      .map((w) => (w.length <= 1 ? w : `${w[0]}${"_".repeat(Math.min(5, w.length - 1))}`))
      .join(" ");
  }, [currentPhrase]);

  const completedInPoolCount = useMemo(() => {
    let n = 0;
    for (const item of effectivePool) {
      if (scopeProgress.completed[item.id]) n += 1;
    }
    return n;
  }, [effectivePool, scopeProgress.completed]);

  const currentStatus = currentPhrase ? scopeProgress.completed[currentPhrase.id] : undefined;
  const activeVoiceInfo = getLocalizedAiVoiceInfo(voiceId, prefs.uiLang);
  const isSaved = currentPhrase ? Boolean(savedIds[currentPhrase.id]) : false;
  const progressPct =
    effectivePool.length > 0 ? Math.min(100, Math.round((completedInPoolCount / effectivePool.length) * 100)) : 0;

  return (
    <div className="mx-auto max-w-2xl px-4 pb-24 pt-4" dir="rtl">
      {/* Header Row */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            to="/"
            className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground transition hover:bg-muted"
          >
            <ChevronRight className="size-4" />
            <span>رجوع</span>
          </Link>
          <div className="min-w-0">
            <h1 className="flex items-center gap-1.5 truncate text-lg font-bold tracking-tight">
              <Headphones className="size-5 shrink-0 text-primary" />
              <span className="truncate">إملاء الجمل</span>
            </h1>
            <p className="text-xs text-muted-foreground">
              {completedInPoolCount > 0
                ? `منجز ${completedInPoolCount} من ${effectivePool.length}`
                : `${query.data?.totalAll ?? effectivePool.length} جملة`}{" "}
              · {activeLangInfo.flag} {activeLangName}
            </p>
          </div>
        </div>

        {/* Mode Switch */}
        <div className="flex shrink-0 items-center rounded-xl border border-border bg-card p-1">
          <button
            type="button"
            onClick={() => handleSwitchMode("order")}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-bold transition",
              mode === "order"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Layers className="size-3.5" />
            <span>ترتيب</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode("type")}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-bold transition",
              mode === "type"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Keyboard className="size-3.5" />
            <span>كتابة</span>
          </button>
        </div>
      </div>

      {/* Single Clean Filter Row */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
          {(
            [
              { id: "short", label: "قصيرة" },
              { id: "medium", label: "متوسطة" },
              { id: "all", label: "الكل" },
            ] as Array<{ id: LengthFilter; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLengthFilter(item.id)}
              className={cn(
                "h-8 rounded-lg px-2.5 text-xs font-semibold transition",
                lengthFilter === item.id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <select
          aria-label="الموقف"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          className="h-10 min-w-[140px] rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground outline-none focus:border-primary"
        >
          <option value="all">جميع المواقف ({effectivePool.length})</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.labelAr}
            </option>
          ))}
        </select>
      </div>

      {/* Focused Practice Card */}
      {query.isLoading ? (
        <div className="surface flex items-center justify-center gap-2 rounded-2xl p-12 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin text-primary" />
          <span>جارٍ تحضير الجمل...</span>
        </div>
      ) : !currentPhrase ? (
        <div className="surface rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold">لا توجد جمل مطابقة لهذا الاختيار.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3 h-9 rounded-xl"
            onClick={() => {
              setLengthFilter("all");
              setCat("all");
            }}
          >
            عرض الكل
          </Button>
        </div>
      ) : (
        <div className="surface rounded-2xl border border-border/80 bg-card p-4 sm:p-6">
          {/* Navigation & Utilities Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handlePrev}
                disabled={safeIndex <= 0}
                aria-label="الجملة السابقة"
                className="inline-flex h-8 items-center gap-0.5 rounded-lg border border-border bg-background px-2 font-semibold text-foreground transition hover:bg-muted disabled:opacity-35"
              >
                <ChevronRight className="size-3.5" />
                <span>السابقة</span>
              </button>

              <span className="inline-flex h-8 items-center gap-1 rounded-lg bg-muted/60 px-2.5 font-bold tabular-nums text-foreground">
                {currentStatus === "correct" && (
                  <CheckCircle2 className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                )}
                <span>
                  {safeIndex + 1} / {effectivePool.length}
                </span>
              </span>

              <button
                type="button"
                onClick={() => handleNext(false)}
                disabled={safeIndex >= effectivePool.length - 1}
                aria-label="الجملة التالية"
                className="inline-flex h-8 items-center gap-0.5 rounded-lg border border-border bg-background px-2 font-semibold text-foreground transition hover:bg-muted disabled:opacity-35"
              >
                <span>التالية</span>
                <ChevronLeft className="size-3.5" />
              </button>

              {safeIndex < resumeIndex && (
                <button
                  type="button"
                  onClick={() => goToIndex(resumeIndex, false)}
                  className="inline-flex h-8 items-center rounded-lg bg-primary/10 px-2 font-semibold text-primary transition hover:bg-primary/15"
                >
                  متابعة #{resumeIndex + 1}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleCycleVoice}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2 text-[11px] font-semibold text-foreground hover:border-primary/40"
                title="تغيير صوت المتحدث"
              >
                <Mic2 className="size-3 text-primary" />
                <span>{activeVoiceInfo.name}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowMeaning((v) => !v)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-background px-2 text-[11px] font-semibold hover:text-foreground"
              >
                {showMeaning ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
                <span>{showMeaning ? "إخفاء" : "المعنى"}</span>
              </button>

              <button
                type="button"
                onClick={handleSaveToReview}
                aria-label="حفظ في المراجعة"
                className={cn(
                  "flex size-8 items-center justify-center rounded-lg border transition",
                  isSaved
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-background hover:text-foreground",
                )}
              >
                {isSaved ? <BookmarkCheck className="size-3.5" /> : <BookmarkPlus className="size-3.5" />}
              </button>

              {(completedInPoolCount > 0 || safeIndex > 0) && (
                <button
                  type="button"
                  onClick={handleResetProgress}
                  title="إعادة التقدم من البداية"
                  aria-label="إعادة التقدم"
                  className="flex size-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Slim Saved Progress Bar */}
          <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {showMeaning && (
            <div className="mt-3 rounded-xl bg-muted/45 px-3.5 py-2 text-center text-xs font-semibold text-foreground">
              {currentPhrase.ar}
            </div>
          )}

          {/* Optional peek for already-completed sentences when reviewing back */}
          {currentStatus && revealText && orderStatus === "idle" && typeResult === null && (
            <div
              dir={targetDir}
              className="mt-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-center text-sm font-bold text-foreground"
            >
              {currentPhrase.text}
            </div>
          )}

          {/* Hero Audio Controls */}
          <div className="mt-5 flex flex-col items-center gap-2.5">
            <Button
              type="button"
              onClick={() => {
                if (isSpeakingCurrent) {
                  stopAllSpeech();
                } else {
                  handlePlayAudio(1.0);
                }
              }}
              className={cn(
                "h-12 min-w-[180px] gap-2 rounded-2xl px-6 text-sm font-bold shadow-xs transition",
                isSpeakingCurrent && "ring-2 ring-primary/35",
              )}
            >
              {isSpeakingCurrent ? (
                <>
                  <Square className="size-4 fill-current" />
                  <span>إيقاف الصوت</span>
                </>
              ) : (
                <>
                  <Volume2 className="size-5" />
                  <span>استمع للجملة</span>
                </>
              )}
            </Button>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => handlePlayAudio(0.68)}
                className="h-8 rounded-lg px-3 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                استماع بطيء
              </button>
              <span className="text-border">•</span>
              <button
                type="button"
                onClick={handlePlayWordByWord}
                className="h-8 rounded-lg px-3 text-xs font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground"
              >
                كلمة بكلمة
              </button>
              {currentStatus && orderStatus === "idle" && typeResult === null && (
                <>
                  <span className="text-border">•</span>
                  <button
                    type="button"
                    onClick={() => setRevealText((v) => !v)}
                    className="h-8 rounded-lg px-3 text-xs font-semibold text-primary transition hover:bg-primary/10"
                  >
                    {revealText ? "إخفاء النص" : "عرض الإجابة المحفوظة"}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Drill Zone */}
          {mode === "order" ? (
            <div className="mt-5 space-y-4">
              <div
                dir={targetDir}
                className={cn(
                  "flex min-h-[68px] flex-wrap items-center justify-center gap-2 rounded-2xl border p-3.5 transition",
                  orderStatus === "correct" && "border-emerald-500/60 bg-emerald-500/10",
                  orderStatus === "wrong" && "border-rose-500/60 bg-rose-500/10",
                  orderStatus === "idle" && "border-dashed border-border bg-muted/25",
                )}
              >
                {placedTokens.length === 0 ? (
                  <span className="text-xs text-muted-foreground" dir="rtl">
                    رتّب الكلمات هنا حسب ما تسمع
                  </span>
                ) : (
                  placedTokens.map((tok) => (
                    <button
                      key={tok.id}
                      type="button"
                      disabled={orderStatus !== "idle"}
                      onClick={() => handleReturnPlacedToken(tok)}
                      className="h-10 rounded-xl border border-primary/40 bg-card px-3 text-sm font-bold text-foreground transition hover:border-primary active:scale-95"
                    >
                      {tok.label}
                    </button>
                  ))
                )}
              </div>

              {bankTokens.length > 0 && (
                <div dir={targetDir} className="flex flex-wrap items-center justify-center gap-2">
                  {bankTokens.map((tok) => (
                    <button
                      key={tok.id}
                      type="button"
                      onClick={() => handlePickBankToken(tok)}
                      className="h-10 rounded-xl border border-border bg-card px-3.5 text-sm font-bold text-foreground transition hover:border-primary/60 hover:bg-muted/50 active:scale-95"
                    >
                      {tok.label}
                    </button>
                  ))}
                </div>
              )}

              {orderStatus === "idle" ? (
                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={handleResetOrder}
                    disabled={placedTokens.length === 0}
                    className="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground disabled:opacity-35"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>مسح</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNext(true)}
                    className="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
                  >
                    <span>تخطي للتالية</span>
                    <ChevronLeft className="size-3.5" />
                  </button>
                </div>
              ) : (
                <div className="space-y-3 rounded-2xl bg-muted/40 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "flex items-center gap-1.5 text-xs font-bold",
                        orderStatus === "correct"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400",
                      )}
                    >
                      {orderStatus === "correct" ? (
                        <>
                          <CheckCircle2 className="size-4" />
                          <span>ممتاز! ترتيب صحيح</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="size-4" />
                          <span>الصحيح:</span>
                        </>
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground">{currentPhrase.ar}</span>
                  </div>

                  <p className="text-sm font-bold text-foreground" dir={targetDir}>
                    {currentPhrase.text}
                  </p>

                  <div className="flex gap-2">
                    {orderStatus === "wrong" && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleResetOrder}
                        className="h-11 flex-1 rounded-xl text-sm font-bold"
                      >
                        إعادة
                      </Button>
                    )}
                    <Button
                      type="button"
                      onClick={() => handleNext(true)}
                      className="h-11 flex-1 rounded-xl text-sm font-bold"
                    >
                      الجملة التالية
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleCheckTyped} className="mt-5 space-y-3">
              {showHint && (
                <div
                  dir={targetDir}
                  className="rounded-xl bg-muted/45 px-3 py-2 text-center font-mono text-xs font-semibold tracking-wide text-muted-foreground"
                >
                  {hintText}
                </div>
              )}

              <input
                ref={inputRef}
                type="text"
                dir={targetDir}
                value={typedInput}
                disabled={typeResult !== null}
                onChange={(e) => setTypedInput(e.target.value)}
                placeholder="اكتب الجملة كما سمعتها..."
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                className="h-12 w-full rounded-xl border border-border bg-background px-4 text-base font-semibold outline-none transition focus:border-primary disabled:opacity-75"
              />

              {typeResult === null ? (
                <div className="flex items-center gap-2">
                  <Button
                    type="submit"
                    disabled={!typedInput.trim()}
                    className="h-11 flex-1 rounded-xl text-sm font-bold"
                  >
                    تحقق
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowHint((h) => !h)}
                    className="h-11 gap-1 rounded-xl px-3 text-xs font-semibold"
                  >
                    <Lightbulb className="size-3.5" />
                    <span>تلميح</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleNext(true)}
                    className="h-11 rounded-xl px-3 text-xs font-semibold"
                  >
                    تخطي
                  </Button>
                </div>
              ) : (
                <div className="space-y-3 rounded-2xl bg-muted/40 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "flex items-center gap-1.5 text-xs font-bold",
                        typeResult.isExact
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400",
                      )}
                    >
                      {typeResult.isExact ? (
                        <>
                          <CheckCircle2 className="size-4" />
                          <span>إملاء صحيح!</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="size-4" />
                          <span>الجملة الصحيحة:</span>
                        </>
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground">{currentPhrase.ar}</span>
                  </div>

                  <div dir={targetDir} className="flex flex-wrap gap-1.5">
                    {typeResult.expectedWords.map((w, idx) => {
                      const ok = typeResult.wordMatches[idx];
                      return (
                        <span
                          key={`${w}-${idx}`}
                          className={cn(
                            "rounded-lg px-2 py-1 text-sm font-bold",
                            ok
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-rose-500/15 text-rose-700 dark:text-rose-300",
                          )}
                        >
                          {w}
                        </span>
                      );
                    })}
                  </div>

                  <Button
                    type="button"
                    onClick={() => handleNext(true)}
                    className="h-11 w-full rounded-xl text-sm font-bold"
                  >
                    الجملة التالية
                  </Button>
                </div>
              )}
            </form>
          )}
        </div>
      )}
    </div>
  );
}
