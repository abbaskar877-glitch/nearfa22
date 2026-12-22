import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Check, ChevronLeft, ChevronRight, Plus, Square, Trash2, Volume2 } from "lucide-react";
import { MarkDifficultButton } from "./MarkDifficultButton";
import { Button } from "./ui/button";
import {
  CustomVocabComposer,
  HighlightedText,
  VocabSearchHeader,
} from "./VocabWordRow";
import { useCustomVocab } from "../lib/customVocab";
import { useLearnedItems } from "../lib/niCompanion";
import { speak, stopAllSpeech, usePrefs, useSpeechPlayback } from "../lib/prefs";
import { sentencesQuery } from "../lib/queries";
import {
  parseSearchQuery,
  precomputeSearchFields,
  scoreSearchCandidate,
} from "../lib/smartSearch";
import { cn } from "../lib/utils";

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
  const deferredSearch = useDeferredValue(search);

  useEffect(() => {
    setPage(0);
  }, [deferredSearch, level, prefs.active, uiLang]);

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
    if (query.data?.count && onTotalCountChange) {
      onTotalCountChange(query.data.count + customSentences.length);
    }
  }, [query.data?.count, customSentences.length, onTotalCountChange]);

  const parsedSearch = useMemo(() => parseSearchQuery(deferredSearch), [deferredSearch]);

  const filteredCustomSentences = useMemo(() => {
    if (page > 0) return [];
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
  }, [customSentences, page, level, savedOnly, learnedSet, parsedSearch]);

  const visibleItems = useMemo(() => {
    if (!savedOnly) return data.items;
    return data.items.filter((item) => learnedSet.has(`s:${item.id}`));
  }, [data.items, savedOnly, learnedSet]);

  const totalPages = Math.ceil(data.total / 12);
  const busy = query.isFetching || deferredSearch !== search;
  const displayedTotal = data.total + filteredCustomSentences.length;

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
                          : speak(item.target, prefs.active, 0.9, speechKey)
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
                    <HighlightedText text={item.target} query={deferredSearch} />
                  </p>
                  {item.pron && (
                    <p dir="auto" className="break-words text-xs leading-relaxed text-muted-foreground">
                      <HighlightedText text={item.pron} query={deferredSearch} />
                    </p>
                  )}
                  <p dir="auto" className="break-words text-[13px] leading-relaxed text-foreground/85">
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
                          : speak(display, prefs.active, 0.9, speechKey))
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
                    <HighlightedText text={display} query={deferredSearch} />
                  </p>
                  {pron && (
                    <p dir="auto" className="break-words text-xs leading-relaxed text-muted-foreground">
                      <HighlightedText text={pron} query={deferredSearch} />
                    </p>
                  )}
                  {prefs.active !== "ar" && (
                    <p dir="auto" className="break-words text-[13px] leading-relaxed text-foreground/85">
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

      {totalPages > 1 && (
        <nav aria-label="صفحات الجمل" className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={page === 0 || busy}
            onClick={() => {
              setPage((p) => Math.max(0, p - 1));
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex h-10 items-center gap-1 rounded-full border border-border bg-card px-4 text-xs font-semibold disabled:opacity-40"
          >
            <ChevronRight className="size-4" />
            <span>السابق</span>
          </button>
          <span className="font-display text-xs text-muted-foreground tabular-nums">
            {page + 1} / {totalPages.toLocaleString("en")}
          </span>
          <button
            type="button"
            disabled={page >= totalPages - 1 || busy}
            onClick={() => {
              setPage((p) => p + 1);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="flex h-10 items-center gap-1 rounded-full border border-border bg-card px-4 text-xs font-semibold disabled:opacity-40"
          >
            <span>التالي</span>
            <ChevronLeft className="size-4" />
          </button>
        </nav>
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
    </>
  );
}
