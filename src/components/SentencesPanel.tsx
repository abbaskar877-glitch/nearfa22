import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Check, LoaderCircle, Plus, Square, Trash2, Volume2, Wand2, X } from "lucide-react";
import { MarkDifficultButton } from "./MarkDifficultButton";
import { Button } from "./ui/button";
import {
  CustomVocabComposer,
  HighlightedText,
  VocabSearchHeader,
} from "./VocabWordRow";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { useCustomVocab } from "../lib/customVocab";
import { openDevPosterStudio } from "../lib/devPosterBridge";
import { useLearnedItems } from "../lib/niCompanion";
import { playAudio, stopAllSpeech, usePrefs, useSpeechPlayback } from "../lib/prefs";
import { sentencesQuery, wordLookupQuery } from "../lib/queries";
import {
  parseSearchQuery,
  precomputeSearchFields,
  scoreSearchCandidate,
} from "../lib/smartSearch";
import { cn } from "../lib/utils";

const NON_WORD_TRIM_RE = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;
function cleanClickableSentenceWord(raw: string): string {
  return raw.replace(NON_WORD_TRIM_RE, "").trim();
}

function InteractiveSentenceWords({
  text,
  lang,
  selectedWord,
  onWordClick,
}: {
  text: string;
  lang: string;
  selectedWord: string | null;
  onWordClick: (word: string, context: string) => void;
}) {
  const tokens = useMemo(() => text.split(/(\s+)/), [text]);
  const isRtl = lang === "ar" || lang === "fa" || lang === "ur" || lang === "ps";

  return (
    <span dir={isRtl ? "rtl" : "ltr"} className="inline">
      {tokens.map((tok, idx) => {
        if (!tok || /^\s+$/.test(tok)) return <span key={idx}>{tok}</span>;
        const clean = cleanClickableSentenceWord(tok);
        if (!clean) return <span key={idx}>{tok}</span>;
        const isSelected = selectedWord !== null && clean.toLowerCase() === selectedWord.toLowerCase();
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onWordClick(clean, text)}
            className={cn(
              "inline rounded px-0.5 transition hover:bg-primary/15 hover:text-primary active:scale-95",
              isSelected && "bg-primary/20 text-primary underline decoration-primary/60 underline-offset-4",
            )}
          >
            {tok}
          </button>
        );
      })}
    </span>
  );
}

const LEVEL_CODES = ["A1", "A2", "B1", "B2", "C1", "C2"];

interface SentencesPanelProps {
  search?: string;
  onSearchChange?: (val: string) => void;
  level?: number;
  onLevelChange?: (lvl: number) => void;
  showAttribution?: boolean;
  showSavedToggle?: boolean;
  onTotalCountChange?: (count: number) => void;
}

export function SentencesPanel({
  search: controlledSearch,
  onSearchChange,
  level: controlledLevel,
  onLevelChange,
  showAttribution = true,
  showSavedToggle = false,
  onTotalCountChange,
}: SentencesPanelProps) {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const [prefs] = usePrefs();
  const isTablet = prefs.deviceMode === "tablet";
  const uiLang = prefs.uiLang || "ar";
  const speech = useSpeechPlayback();
  const { learnedSet, toggleLearned } = useLearnedItems(prefs.active);
  const { customSentences, addItem, removeItem } = useCustomVocab(prefs.active);

  const [internalSearch, setInternalSearch] = useState("");
  const [internalLevel, setInternalLevel] = useState(-1);

  const search = controlledSearch !== undefined ? controlledSearch : internalSearch;
  const setSearch = (val: string) => {
    if (onSearchChange) onSearchChange(val);
    else setInternalSearch(val);
    setPage(0);
  };

  const level = controlledLevel !== undefined ? controlledLevel : internalLevel;
  const setLevel = (lvl: number) => {
    if (onLevelChange) onLevelChange(lvl);
    else setInternalLevel(lvl);
    setPage(0);
  };

  const [savedOnly, setSavedOnly] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [accumulatedItems, setAccumulatedItems] = useState<
    Array<{ id: number; text: string; meaning: string; pron: string; level: number }>
  >([]);
  const filterKeyRef = useRef<string>("");
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [selectedWord, setSelectedWord] = useState<{
    word: string;
    context: string;
    lang: string;
  } | null>(null);
  const deferredSearch = useDeferredValue(search);

  const wordLookup = useQuery({
    ...wordLookupQuery(
      selectedWord?.lang ?? (prefs.active === "ar" ? "en" : prefs.active),
      selectedWord?.word ?? "",
      selectedWord?.context ?? "",
    ),
    enabled: Boolean(selectedWord?.word),
  });

  const handleSentenceWordClick = (word: string, context: string, targetLang: string) => {
    const clean = cleanClickableSentenceWord(word);
    if (!clean) return;
    setSelectedWord({ word: clean, context, lang: targetLang });
    playAudio(clean, {
      lang: targetLang,
      key: `sent-word-${targetLang}-${clean}`,
    });
  };

  const filterKey = `${prefs.active}::${uiLang}::${level}::${deferredSearch.trim()}`;

  useEffect(() => {
    setPage(0);
    setAccumulatedItems([]);
    filterKeyRef.current = filterKey;
  }, [filterKey]);

  const query = useQuery({
    ...sentencesQuery(level, deferredSearch, page, prefs.active, "relevance", "smart", uiLang),
    placeholderData: keepPreviousData,
  });

  const data = query.data ?? {
    items: [],
    total: 0,
    count: 15000,
    levels: [8774, 2000, 2000, 1883, 256, 87],
  };

  useEffect(() => {
    const pageItems = query.data?.items;
    if (!pageItems || filterKeyRef.current !== filterKey) return;
    if (query.isPlaceholderData) return;
    setAccumulatedItems((prev) => {
      if (page === 0) return pageItems;
      const seen = new Set(prev.map((it) => it.id));
      const merged = [...prev];
      for (const it of pageItems) {
        if (!seen.has(it.id)) {
          seen.add(it.id);
          merged.push(it);
        }
      }
      return merged;
    });
  }, [query.data, query.isPlaceholderData, page, filterKey]);

  useEffect(() => {
    if (query.data?.count && onTotalCountChange) {
      onTotalCountChange(query.data.count + customSentences.length);
    }
  }, [query.data?.count, customSentences.length, onTotalCountChange]);

  const parsedSearch = useMemo(() => parseSearchQuery(deferredSearch), [deferredSearch]);

  const filteredCustomSentences = useMemo(() => {
    const hasQuery = Boolean(parsedSearch.raw);
    return customSentences.filter((item) => {
      if (level >= 0 && item.level !== level) return false;
      if (savedOnly && !learnedSet.has(`cs:${item.id}`)) return false;
      if (!hasQuery) return true;
      const fields = precomputeSearchFields({
        target: item.target,
        meaning: item.meaning,
        pron: item.pron ?? "",
        levelCode: LEVEL_CODES[item.level] ?? "A1",
      });
      return scoreSearchCandidate(fields, parsedSearch, { fuzzy: true }).score > 0;
    });
  }, [customSentences, level, savedOnly, learnedSet, parsedSearch]);

  const sourceItems = accumulatedItems.length > 0 ? accumulatedItems : data.items;

  const visibleItems = useMemo(() => {
    if (!savedOnly) return sourceItems;
    return sourceItems.filter((item) => learnedSet.has(`s:${item.id}`));
  }, [sourceItems, savedOnly, learnedSet]);

  const totalPages = Math.ceil(data.total / 12);
  const hasMore = page + 1 < totalPages;
  const busy = query.isFetching || deferredSearch !== search;
  const displayedTotal = data.total + filteredCustomSentences.length;

  useEffect(() => {
    if (!hasMore || query.isFetching) return;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setPage((p) => p + 1);
        }
      },
      { rootMargin: "650px 0px" },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [hasMore, query.isFetching, visibleItems.length]);

  return (
    <>
      <VocabSearchHeader
        search={search}
        onSearchChange={setSearch}
        placeholder="ابحث بالجملة، المعنى، أو النطق…"
        level={level}
        onLevelChange={setLevel}
        countText={`${displayedTotal.toLocaleString("en")} جملة`}
        busy={busy}
        actionSlot={
          <div className="flex items-center gap-1.5">
            {showSavedToggle && (
              <button
                type="button"
                aria-pressed={savedOnly}
                onClick={() => setSavedOnly((v) => !v)}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition whitespace-nowrap",
                  savedOnly
                    ? "border-success/50 bg-success/15 text-success"
                    : "border-border bg-card text-foreground hover:bg-muted/60",
                )}
              >
                <Check className="size-3" />
                <span>المحفوظة</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              aria-expanded={composerOpen}
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition whitespace-nowrap",
                composerOpen
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border bg-card text-foreground hover:bg-muted/60",
              )}
            >
              <Plus className="size-3.5" />
              <span>إضافة جملة</span>
            </button>
          </div>
        }
      />

      {composerOpen && (
        <CustomVocabComposer
          kind="sentence"
          defaultLevel={level >= 0 ? level : 0}
          onAdd={addItem}
          onClose={() => setComposerOpen(false)}
        />
      )}

      {query.isError && (
        <p role="alert" className="py-3 text-sm">
          تعذر تحميل الجمل.{" "}
          <Button variant="link" onClick={() => query.refetch()}>
            إعادة المحاولة
          </Button>
        </p>
      )}

      {query.isPending && !query.data ? (
        <p className="py-12 text-center text-sm text-muted-foreground">جارِ التحميل…</p>
      ) : (
        <ul
          aria-label="قائمة الجمل"
          className={
            isTablet
              ? "mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2"
              : "mt-1 divide-y divide-border border-y border-border"
          }
        >
          {filteredCustomSentences.map((item) => {
            const learnedKey = `cs:${item.id}`;
            const learned = learnedSet.has(learnedKey);
            const speechKey = `custom-sent-${item.id}`;
            const isSpeakingThis = speech.isPlaying && speech.activeKey === speechKey;
            const levelCode = LEVEL_CODES[item.level] ?? "A1";

            return (
              <li
                key={item.id}
                className={cn(
                  "flex flex-col gap-2 py-4 [content-visibility:auto] [contain-intrinsic-size:112px]",
                  isTablet && "surface rounded-2xl px-4",
                  learned && "bg-success/[0.04]",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="font-semibold text-primary">مضافة</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-display" dir="ltr">
                      {levelCode}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {isDev && (
                      <button
                        type="button"
                        onClick={() =>
                          openDevPosterStudio({
                            text: item.target,
                            meaning: item.meaning,
                            pronunciation: item.pron,
                            lang: prefs.active === "ar" ? "en" : prefs.active,
                          })
                        }
                        aria-label="تعديل وسحب الجملة كصورة"
                        title="تعديل وسحب كصورة"
                        className="grid size-9 shrink-0 place-items-center rounded-full border border-[#9E6E46]/35 bg-[#F3E6CE] text-[#6E4427] transition hover:bg-[#E7D4B3] active:scale-90"
                      >
                        <Wand2 className="size-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      aria-label="حذف الجملة المضافة"
                      title="حذف الجملة"
                      className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground transition hover:text-destructive active:scale-90"
                    >
                      <Trash2 className="size-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        toggleLearned(learnedKey, item.target.split(" ").slice(0, 3).join(" "), {
                          kind: "sentence",
                          target: item.target,
                          meaning: item.meaning,
                          pron: item.pron,
                          level: item.level,
                        })
                      }
                      aria-label={learned ? "محفوظة — اضغط للإلغاء" : "حفظ الجملة"}
                      aria-pressed={learned}
                      title="حفظ الجملة"
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-full border transition active:scale-90",
                        learned
                          ? "border-success/60 bg-success/15 text-success"
                          : "border-border bg-card text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <Check className="size-4" strokeWidth={2.4} />
                    </button>

                    <MarkDifficultButton
                      size="sm"
                      item={{
                        kind: "sentence",
                        target: item.target,
                        meaningAr: item.meaning,
                        pron: item.pron,
                        lang: prefs.active === "ar" ? "en" : prefs.active,
                        sourceType: "sentence",
                        sourceLabelAr: `جملة مضافة (${levelCode})`,
                        sourceUrl: "/words?tab=sentences",
                      }}
                    />

                    <button
                      type="button"
                      aria-label="استمع للجملة"
                      onClick={() =>
                        isSpeakingThis
                          ? stopAllSpeech()
                          : playAudio(item.target, { lang: prefs.active, rate: 0.9, key: speechKey })
                      }
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-full transition active:scale-90",
                        isSpeakingThis
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground",
                      )}
                    >
                      {isSpeakingThis ? (
                        <Square className="size-3.5" />
                      ) : (
                        <Volume2 className="size-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="min-w-0 space-y-1">
                  <p dir="auto" className="break-words text-[15.5px] font-semibold leading-relaxed text-foreground">
                    {deferredSearch.trim() ? (
                      <HighlightedText text={item.target} query={deferredSearch} />
                    ) : (
                      <InteractiveSentenceWords
                        text={item.target}
                        lang={prefs.active === "ar" ? "en" : prefs.active}
                        selectedWord={selectedWord?.context === item.target ? selectedWord.word : null}
                        onWordClick={(w, ctx) =>
                          handleSentenceWordClick(w, ctx, prefs.active === "ar" ? "en" : prefs.active)
                        }
                      />
                    )}
                  </p>
                  {item.pron && (
                    <p dir="auto" className="break-words text-xs leading-relaxed text-muted-foreground">
                      <HighlightedText text={item.pron} query={deferredSearch} />
                    </p>
                  )}
                  <p
                    dir="auto"
                    onClick={
                      isDev
                        ? () =>
                            openDevPosterStudio({
                              text: item.target,
                              meaning: item.meaning,
                              pronunciation: item.pron,
                              lang: prefs.active === "ar" ? "en" : prefs.active,
                            })
                        : undefined
                    }
                    title={isDev ? "اضغط لتعديل الجملة وسحبها كصورة" : undefined}
                    className={cn(
                      "break-words text-[13px] leading-relaxed text-foreground/85",
                      isDev && "cursor-pointer hover:text-primary hover:underline decoration-primary/40 underline-offset-4",
                    )}
                  >
                    <HighlightedText text={item.meaning} query={deferredSearch} />
                  </p>
                </div>
              </li>
            );
          })}

          {visibleItems.map((item) => {
            const display = prefs.active === "ar" ? item.meaning : item.text;
            const pron = prefs.active !== "ar" ? item.pron : null;
            const learned = learnedSet.has(`s:${item.id}`);
            const speechKey = `sent-${item.id}`;
            const isSpeakingThis = speech.isPlaying && speech.activeKey === speechKey;
            const levelCode = LEVEL_CODES[item.level] ?? "A1";

            return (
              <li
                key={`${prefs.active}-${item.id}`}
                className={cn(
                  "flex flex-col gap-2 py-4 [content-visibility:auto] [contain-intrinsic-size:112px]",
                  isTablet && "surface rounded-2xl px-4",
                  learned && "bg-success/[0.04]",
                )}
              >
                {/* Top row: level/id on start + compact action buttons on end */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="font-display tabular-nums">{item.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-display" dir="ltr">
                      {levelCode}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {isDev && display && (
                      <button
                        type="button"
                        onClick={() =>
                          openDevPosterStudio({
                            text: display,
                            meaning: prefs.active === "ar" ? item.text : item.meaning,
                            pronunciation: pron ?? undefined,
                            lang: prefs.active === "ar" ? "en" : prefs.active,
                          })
                        }
                        aria-label={`تعديل وسحب الجملة ${item.id} كصورة`}
                        title="تعديل وسحب كصورة"
                        className="grid size-9 shrink-0 place-items-center rounded-full border border-[#9E6E46]/35 bg-[#F3E6CE] text-[#6E4427] transition hover:bg-[#E7D4B3] active:scale-90"
                      >
                        <Wand2 className="size-3.5" />
                      </button>
                    )}
                    {display && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            toggleLearned(
                              `s:${item.id}`,
                              display.split(" ").slice(0, 3).join(" "),
                              {
                                kind: "sentence",
                                target: display,
                                meaning: prefs.active === "ar" ? item.text : item.meaning,
                                pron: pron ?? undefined,
                                level: item.level,
                              },
                            )
                          }
                          aria-label={learned ? "محفوظة — اضغط للإلغاء" : "حفظ الجملة"}
                          aria-pressed={learned}
                          title={learned ? "محفوظة" : "حفظ الجملة"}
                          className={cn(
                            "grid size-9 shrink-0 place-items-center rounded-full border transition active:scale-90",
                            learned
                              ? "border-success/60 bg-success/15 text-success"
                              : "border-border bg-card text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <Check className="size-4" strokeWidth={2.4} />
                        </button>
                        <MarkDifficultButton
                          size="sm"
                          item={{
                            kind: "sentence",
                            target: display,
                            meaningAr: item.meaning,
                            pron: pron ?? undefined,
                            lang: prefs.active === "ar" ? "en" : prefs.active,
                            sourceType: "sentence",
                            sourceLabelAr: `الجمل (${levelCode})`,
                            sourceUrl: "/words?tab=sentences",
                          }}
                        />
                      </>
                    )}
                    <button
                      type="button"
                      title="استمع للجملة"
                      aria-label={`استمع للجملة ${item.id}`}
                      disabled={!display}
                      onClick={() =>
                        display &&
                        (isSpeakingThis
                          ? stopAllSpeech()
                          : playAudio(display, { lang: prefs.active, rate: 0.9, key: speechKey }))
                      }
                      className={cn(
                        "grid size-9 shrink-0 place-items-center rounded-full transition active:scale-90 disabled:opacity-40",
                        isSpeakingThis
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-foreground",
                      )}
                    >
                      {isSpeakingThis ? (
                        <Square className="size-3.5" />
                      ) : (
                        <Volume2 className="size-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Full-width sentence, pronunciation, and meaning */}
                <div className="min-w-0 space-y-1">
                  <p dir="auto" className="break-words text-[15.5px] font-semibold leading-relaxed text-foreground">
                    {deferredSearch.trim() || !display ? (
                      <HighlightedText text={display} query={deferredSearch} />
                    ) : (
                      <InteractiveSentenceWords
                        text={display}
                        lang={prefs.active === "ar" ? "en" : prefs.active}
                        selectedWord={selectedWord?.context === display ? selectedWord.word : null}
                        onWordClick={(w, ctx) =>
                          handleSentenceWordClick(w, ctx, prefs.active === "ar" ? "en" : prefs.active)
                        }
                      />
                    )}
                  </p>
                  {pron && (
                    <p dir="auto" className="break-words text-xs leading-relaxed text-muted-foreground">
                      <HighlightedText text={pron} query={deferredSearch} />
                    </p>
                  )}
                  {prefs.active !== "ar" && (
                    <p
                      dir="auto"
                      onClick={
                        isDev && display
                          ? () =>
                              openDevPosterStudio({
                                text: display,
                                meaning: item.meaning,
                                pronunciation: pron ?? undefined,
                                lang: prefs.active,
                              })
                          : undefined
                      }
                      title={isDev ? "اضغط لتعديل الجملة وسحبها كصورة" : undefined}
                      className={cn(
                        "break-words text-[13px] leading-relaxed text-foreground/85",
                        isDev && "cursor-pointer hover:text-primary hover:underline decoration-primary/40 underline-offset-4",
                      )}
                    >
                      <HighlightedText text={item.meaning} query={deferredSearch} />
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {!query.isPending && visibleItems.length === 0 && filteredCustomSentences.length === 0 && (
        <div className="py-10 text-center text-sm text-muted-foreground">
          <p>ماكو جمل مطابقة لخيارات البحث الحالية</p>
          {(search || level >= 0 || savedOnly) && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setLevel(-1);
                setSavedOnly(false);
              }}
              className="mt-2 font-semibold text-primary underline"
            >
              إعادة ضبط الفلاتر
            </button>
          )}
        </div>
      )}

      {hasMore && (
        <div
          ref={sentinelRef}
          aria-live="polite"
          className="flex h-12 items-center justify-center gap-2 text-xs text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin text-primary/70" />
          <span>جارٍ تحميل المزيد…</span>
        </div>
      )}

      {showAttribution && (
        <details className="mt-8 text-[11px] leading-relaxed text-muted-foreground">
          <summary className="cursor-pointer">مصدر الجمل</summary>
          <p className="mt-2">
            الجمل وترجماتها العربية من مساهمي Tatoeba بترخيص CC BY 2.0 FR. التصنيف والنطق
            العربي تقريبيان، والترجمات للغات الأخرى مولّدة آلياً.
          </p>
          <a
            className="underline"
            href="/sentence-attributions.txt"
            target="_blank"
            rel="noreferrer"
          >
            نَسب الجمل ومعلومات الترخيص
          </a>
        </details>
      )}

      {selectedWord && (
        <div
          role="dialog"
          aria-label={`معنى ونطق كلمة ${selectedWord.word}`}
          className="fixed inset-x-0 bottom-20 z-50 mx-auto max-w-lg px-4 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="surface animate-rise rounded-2xl border border-primary/35 bg-card/95 p-4 shadow-2xl backdrop-blur-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <h2 dir="auto" className="truncate font-display text-lg font-bold text-foreground">
                    {selectedWord.word}
                  </h2>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      const wordKey = `sent-word-${selectedWord.lang}-${selectedWord.word}`;
                      if (speech.isPlaying && speech.activeKey === wordKey) {
                        stopAllSpeech();
                      } else {
                        playAudio(selectedWord.word, { lang: selectedWord.lang, key: wordKey });
                      }
                    }}
                    className="h-7 gap-1 rounded-lg px-2 text-[11px]"
                  >
                    {speech.isPlaying &&
                    speech.activeKey === `sent-word-${selectedWord.lang}-${selectedWord.word}` ? (
                      <>
                        <Square className="size-3" />
                        <span>إيقاف</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="size-3.5" />
                        <span>استمع</span>
                      </>
                    )}
                  </Button>
                </div>

                {wordLookup.isPending ? (
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <LoaderCircle className="size-3.5 animate-spin" />
                    <span>جارِ جلب المعنى والنطق…</span>
                  </p>
                ) : wordLookup.isError ? (
                  <p className="mt-2 text-xs text-destructive">تعذر جلب تفاصيل الكلمة</p>
                ) : wordLookup.data ? (
                  <div className="mt-2.5 space-y-1.5 text-sm">
                    <p>
                      <span className="text-xs font-semibold text-muted-foreground">المعنى: </span>
                      <span className="font-semibold text-foreground">{wordLookup.data.meaning}</span>
                    </p>
                    {wordLookup.data.pron && (
                      <p>
                        <span className="text-xs font-semibold text-muted-foreground">النطق: </span>
                        <span dir="auto" className="text-foreground/90">
                          {wordLookup.data.pron}
                        </span>
                      </p>
                    )}
                  </div>
                ) : null}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {isDev && (
                  <button
                    type="button"
                    title="تعديل وسحب الكلمة كصورة"
                    aria-label="تعديل وسحب الكلمة كصورة"
                    onClick={() =>
                      openDevPosterStudio({
                        text: selectedWord.word,
                        meaning: wordLookup.data?.meaning ?? "",
                        pronunciation: wordLookup.data?.pron,
                        lang: selectedWord.lang,
                        focusWord: selectedWord.word,
                      })
                    }
                    className="grid size-8 place-items-center rounded-full border border-[#9E6E46]/35 bg-[#F3E6CE] text-[#6E4427] transition hover:bg-[#E7D4B3] active:scale-95"
                  >
                    <Wand2 className="size-3.5" />
                  </button>
                )}
                {wordLookup.data && (
                  <MarkDifficultButton
                    size="sm"
                    item={{
                      kind: "word",
                      target: selectedWord.word,
                      meaningAr: wordLookup.data.meaning,
                      pron: wordLookup.data.pron,
                      lang: selectedWord.lang,
                      sourceType: "sentence",
                      sourceLabelAr: "الجمل",
                      sourceUrl: "/words?tab=sentences",
                    }}
                  />
                )}
                <button
                  type="button"
                  aria-label="إغلاق بطاقة الكلمة"
                  onClick={() => setSelectedWord(null)}
                  className="grid size-8 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
