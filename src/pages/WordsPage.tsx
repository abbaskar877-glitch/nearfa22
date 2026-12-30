import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Brain,
  Camera,
  Check,
  ChevronRight,
  Flag,
  LoaderCircle,
  PenTool,
  Plus,
  SpellCheck,
  Square,
  Stethoscope,
  Trash2,
  Volume2,
  Wand2,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { SentencesPanel } from "../components/SentencesPanel";
import {
  CustomVocabComposer,
  HighlightedText,
  VocabSearchHeader,
  VocabWordRow,
} from "../components/VocabWordRow";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { useCustomVocab } from "../lib/customVocab";
import { openDevPosterStudio } from "../lib/devPosterBridge";
import { useLearnedItems } from "../lib/niCompanion";
import { oxfordWordsCatalogQuery, type OxfordCatalogWord } from "../lib/oxfordData";
import {
  getLangInfo,
  getLocalizedLangName,
  playAudio,
  stopAllSpeech,
  usePrefs,
  useSpeechPlayback,
} from "../lib/prefs";
import { wordsQuery, type WordTuple } from "../lib/queries";
import { RTL_LANGS } from "../lib/questions";
import { formatDueRelativeAr, removeReviewItem, useReviewStore } from "../lib/reviewStore";
import {
  parseSearchQuery,
  precomputeSearchFields,
  scoreSearchCandidate,
  type PrecomputedSearchFields,
} from "../lib/smartSearch";
import { cn } from "../lib/utils";

const LEVEL_CODES = ["A1", "A2", "B1", "B2", "C1", "C2"];
const PAGE_SIZE = 60;

type VocabTab = "general" | "oxford" | "sentences" | "saved" | "difficult";

const OXFORD_POS_OPTIONS = [
  { value: "", label: "كل الأقسام" },
  { value: "noun", label: "اسم" },
  { value: "verb", label: "فعل" },
  { value: "adjective", label: "صفة" },
  { value: "adverb", label: "ظرف" },
  { value: "preposition", label: "حرف جر" },
];

export function WordsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const resolveTabFromParams = (raw: string | null): VocabTab => {
    if (raw === "oxford") return "oxford";
    if (raw === "sentences") return "sentences";
    if (raw === "saved") return "saved";
    if (raw === "difficult") return "difficult";
    return "general";
  };

  const [tab, setTab] = useState<VocabTab>(() => resolveTabFromParams(searchParams.get("tab")));

  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const uiLang = prefs.uiLang || "ar";
  const isRtlTarget = RTL_LANGS.has(lang);
  const isTablet = prefs.deviceMode === "tablet";
  const speech = useSpeechPlayback();
  const { learnedKeys, learnedSet, learnedMetaMap, toggleLearned } = useLearnedItems(lang);
  const { customItems, customWords, addItem, removeItem } = useCustomVocab(lang);
  const {
    items: difficultItems,
    dueCount: difficultDueCount,
    totalCount: difficultTotalCount,
    now,
  } = useReviewStore(lang);

  // Unified search & level state shared across tabs
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const deferredSearch = useDeferredValue(search);
  const [level, setLevel] = useState(() => {
    const raw = searchParams.get("level");
    if (raw === null) return -1;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 && n <= 5 ? n : -1;
  });

  // General Dictionary state (progressively refreshes while server expands dictionary to 50,000+ words)
  const wordsRes = useQuery(wordsQuery(lang, uiLang));
  const allWords = wordsRes.data ?? null;
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [wordsExpanding, setWordsExpanding] = useState(false);
  const wordPollStateRef = useRef<{ lang: string; lastCount: number; stagnant: number }>({
    lang: "",
    lastCount: 0,
    stagnant: 0,
  });

  useEffect(() => {
    const isForeign = lang !== "en" && lang !== "en-gb";
    if (!isForeign) {
      setWordsExpanding(false);
      return;
    }
    const count = allWords?.length ?? 0;
    if (count >= 48_000) {
      setWordsExpanding(false);
      return;
    }

    const st = wordPollStateRef.current;
    if (st.lang !== lang) {
      st.lang = lang;
      st.lastCount = count;
      st.stagnant = 0;
    } else if (count > st.lastCount) {
      st.lastCount = count;
      st.stagnant = 0;
    }

    if (st.stagnant >= 6 && count >= 1500) {
      setWordsExpanding(false);
      return;
    }

    setWordsExpanding(true);
    const timer = window.setTimeout(() => {
      if ((wordsRes.data?.length ?? 0) === wordPollStateRef.current.lastCount) {
        wordPollStateRef.current.stagnant += 1;
      }
      void wordsRes.refetch();
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [lang, allWords, wordsRes]);

  // Oxford 5,000 Vocabulary state (auto-appended infinite scroll)
  const [oxPage, setOxPage] = useState(0);
  const [oxPos, setOxPos] = useState("");
  const [oxAccumulated, setOxAccumulated] = useState<OxfordCatalogWord[]>([]);
  const oxFilterKeyRef = useRef<string>("");
  const generalSentinelRef = useRef<HTMLDivElement | null>(null);
  const oxfordSentinelRef = useRef<HTMLDivElement | null>(null);

  // Add custom word inline composer
  const [wordComposerOpen, setWordComposerOpen] = useState(false);

  // Sentences count for header
  const [sentencesCount, setSentencesCount] = useState(15000);

  const oxQuery = useQuery({
    ...oxfordWordsCatalogQuery(
      level,
      deferredSearch.trim(),
      oxPage,
      lang,
      PAGE_SIZE,
      "relevance",
      "smart",
      oxPos,
      uiLang,
    ),
    placeholderData: keepPreviousData,
    enabled: tab === "oxford",
  });

  useEffect(() => {
    const paramTab = searchParams.get("tab");
    if (
      paramTab === "oxford" ||
      paramTab === "sentences" ||
      paramTab === "saved" ||
      paramTab === "difficult" ||
      paramTab === "general"
    ) {
      setTab(paramTab);
    }
  }, [searchParams]);

  const handleTabChange = (nextTab: VocabTab) => {
    setTab(nextTab);
    setWordComposerOpen(false);
    if (nextTab === "general") {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ tab: nextTab }, { replace: true });
    }
  };

  // Precompute normalized & tokenized search index once per loaded word list for <5ms search
  const indexedWords = useMemo(() => {
    if (!allWords) return [];
    return allWords.map((row, idx): {
      row: WordTuple;
      rank: number;
      fields: PrecomputedSearchFields;
    } => ({
      row,
      rank: idx + 1,
      fields: precomputeSearchFields({
        target: row[0],
        meaning: row[2],
        pron: row[1],
        rank: idx + 1,
        levelCode: LEVEL_CODES[row[3]] ?? "A1",
      }),
    }));
  }, [allWords]);

  const parsedQuery = useMemo(() => parseSearchQuery(deferredSearch), [deferredSearch]);

  const filteredCustomWords = useMemo(() => {
    const hasQuery = Boolean(parsedQuery.raw);
    return customWords.filter((item) => {
      if (level >= 0 && item.level !== level) return false;
      if (!hasQuery) return true;
      const fields = precomputeSearchFields({
        target: item.target,
        meaning: item.meaning,
        pron: item.pron ?? "",
        levelCode: LEVEL_CODES[item.level] ?? "A1",
      });
      return scoreSearchCandidate(fields, parsedQuery, { fuzzy: true }).score > 0;
    });
  }, [customWords, level, parsedQuery]);

  const filteredGeneral = useMemo(() => {
    if (!indexedWords.length) return [] as Array<{ row: WordTuple; rank: number; score: number }>;
    const hasQuery = Boolean(parsedQuery.raw);
    const out: Array<{ row: WordTuple; rank: number; score: number }> = [];

    for (let i = 0; i < indexedWords.length; i++) {
      const item = indexedWords[i];
      if (level >= 0 && item.row[3] !== level) continue;

      if (!hasQuery) {
        out.push({ row: item.row, rank: item.rank, score: 1 });
        continue;
      }

      const res = scoreSearchCandidate(item.fields, parsedQuery, {
        fuzzy: true,
        exactOnly: false,
      });
      if (res.score > 0) {
        out.push({ row: item.row, rank: item.rank, score: res.score });
      }
    }

    if (hasQuery) {
      out.sort((a, b) => b.score - a.score || a.row[0].length - b.row[0].length || a.rank - b.rank);
    }
    return out;
  }, [indexedWords, level, parsedQuery]);

  // Saved items list for the elevated "المحفوظة" tab
  const savedItemsList = useMemo(() => {
    if (tab !== "saved") return [];
    const wordMap = new Map<string, WordTuple>();
    if (allWords) {
      for (const row of allWords) {
        wordMap.set(row[0], row);
      }
    }
    const customMap = new Map(customItems.map((c) => [`${c.kind === "sentence" ? "cs" : "cw"}:${c.id}`, c]));
    const hasQuery = Boolean(parsedQuery.raw);

    const out: Array<{
      key: string;
      kind: "word" | "sentence";
      target: string;
      pron: string;
      meaning: string;
      level: number;
    }> = [];

    for (let i = learnedKeys.length - 1; i >= 0; i--) {
      const key = learnedKeys[i];
      const meta = learnedMetaMap[key];
      let item: {
        key: string;
        kind: "word" | "sentence";
        target: string;
        pron: string;
        meaning: string;
        level: number;
      } | null = null;

      if (meta?.target) {
        item = {
          key,
          kind: meta.kind,
          target: meta.target,
          pron: meta.pron ?? "",
          meaning: meta.meaning ?? "",
          level: typeof meta.level === "number" ? meta.level : 0,
        };
      } else if (key.startsWith("w:")) {
        const wTarget = key.slice(2);
        const found = wordMap.get(wTarget);
        item = {
          key,
          kind: "word",
          target: found ? String(found[0]) : wTarget,
          pron: found ? String(found[1] ?? "") : "",
          meaning: found ? String(found[2] ?? "") : "",
          level: found ? Number(found[3] ?? 0) : 0,
        };
      } else if (key.startsWith("cw:") || key.startsWith("cs:")) {
        const found = customMap.get(key);
        if (found) {
          item = {
            key,
            kind: found.kind,
            target: found.target,
            pron: found.pron ?? "",
            meaning: found.meaning,
            level: found.level,
          };
        }
      } else if (key.startsWith("s:")) {
        item = {
          key,
          kind: "sentence",
          target: `جملة محفوظة #${key.slice(2)}`,
          pron: "",
          meaning: "",
          level: 0,
        };
      } else if (key.startsWith("ox:")) {
        item = {
          key,
          kind: "word",
          target: key.slice(3),
          pron: "",
          meaning: "",
          level: 0,
        };
      }

      if (!item) continue;
      if (level >= 0 && item.level !== level) continue;
      if (hasQuery) {
        const fields = precomputeSearchFields({
          target: item.target,
          meaning: item.meaning,
          pron: item.pron,
          levelCode: LEVEL_CODES[item.level] ?? "A1",
        });
        if (scoreSearchCandidate(fields, parsedQuery, { fuzzy: true }).score <= 0) continue;
      }
      out.push(item);
    }

    return out;
  }, [tab, learnedKeys, learnedMetaMap, allWords, customItems, level, parsedQuery]);

  // Difficult items list for the "الصعبة" tab
  const filteredDifficultItems = useMemo(() => {
    if (tab !== "difficult") return [];
    const hasQuery = Boolean(parsedQuery.raw);
    if (!hasQuery) return difficultItems;
    return difficultItems.filter((item) => {
      const fields = precomputeSearchFields({
        target: item.target,
        meaning: item.meaningAr,
        pron: item.pron ?? "",
      });
      return scoreSearchCandidate(fields, parsedQuery, { fuzzy: true }).score > 0;
    });
  }, [tab, difficultItems, parsedQuery]);

  useEffect(() => {
    setLimit(PAGE_SIZE);
  }, [deferredSearch, level, lang]);

  const oxFilterKey = `${lang}::${uiLang}::${level}::${oxPos}::${deferredSearch.trim()}`;

  useEffect(() => {
    setOxPage(0);
    setOxAccumulated([]);
    oxFilterKeyRef.current = oxFilterKey;
  }, [oxFilterKey]);

  useEffect(() => {
    const pageItems = oxQuery.data?.items;
    if (!pageItems || oxFilterKeyRef.current !== oxFilterKey) return;
    if (oxQuery.isPlaceholderData) return;
    setOxAccumulated((prev) => {
      if (oxPage === 0) return pageItems;
      const seen = new Set(prev.map((w) => w.id));
      const merged = [...prev];
      for (const item of pageItems) {
        if (!seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
      return merged;
    });
  }, [oxQuery.data, oxQuery.isPlaceholderData, oxPage, oxFilterKey]);

  const visibleGeneral = filteredGeneral.slice(0, limit);
  const langInfo = getLangInfo(lang);
  const activeLangName = getLocalizedLangName(lang, uiLang);
  const oxBusy = oxQuery.isFetching || deferredSearch.trim() !== search.trim();
  const generalTotalCount = allWords
    ? (allWords.length + customWords.length).toLocaleString("en")
    : "25,000+";
  const oxfordItems = oxAccumulated.length > 0 ? oxAccumulated : (oxQuery.data?.items ?? []);
  const oxHasMore = Boolean(oxQuery.data && oxPage + 1 < oxQuery.data.totalPages);

  useEffect(() => {
    if (tab !== "general" || limit >= filteredGeneral.length) return;
    const node = generalSentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setLimit((n) => Math.min(filteredGeneral.length, n + PAGE_SIZE));
        }
      },
      { rootMargin: "650px 0px" },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [tab, limit, filteredGeneral.length]);

  useEffect(() => {
    if (tab !== "oxford" || !oxHasMore || oxQuery.isFetching) return;
    const node = oxfordSentinelRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setOxPage((p) => p + 1);
        }
      },
      { rootMargin: "650px 0px" },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [tab, oxHasMore, oxQuery.isFetching, oxfordItems.length]);

  const headerSubtitle = useMemo(() => {
    if (tab === "oxford") return `${langInfo.flag} ${activeLangName} · أوكسفورد`;
    if (tab === "sentences") {
      return `${langInfo.flag} ${activeLangName} · ${sentencesCount.toLocaleString("en")} جملة`;
    }
    if (tab === "saved") {
      return `${langInfo.flag} ${activeLangName} · ${learnedKeys.length.toLocaleString("en")} محفوظة`;
    }
    if (tab === "difficult") {
      return `${langInfo.flag} ${activeLangName} · ${difficultTotalCount.toLocaleString("en")} صعبة`;
    }
    return `${langInfo.flag} ${activeLangName} · ${
      allWords
        ? `${(allWords.length + customWords.length).toLocaleString("en")} كلمة${wordsExpanding ? " · جارِ التوسيع…" : ""}`
        : "جارِ التحميل…"
    }`;
  }, [
    tab,
    langInfo.flag,
    activeLangName,
    sentencesCount,
    learnedKeys.length,
    difficultTotalCount,
    allWords,
    customWords.length,
    wordsExpanding,
  ]);

  const [practiceOpen, setPracticeOpen] = useState(false);

  const renderAddWordAction = () => (
    <button
      type="button"
      onClick={() => setWordComposerOpen((v) => !v)}
      aria-expanded={wordComposerOpen}
      className={cn(
        "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition whitespace-nowrap",
        wordComposerOpen
          ? "border-primary bg-primary/10 text-primary"
          : "border-border bg-card text-foreground hover:bg-muted/60",
      )}
    >
      <Plus className="size-3.5" />
      <span>إضافة كلمة</span>
    </button>
  );

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-20 pt-5 md:max-w-3xl lg:max-w-4xl">
      <header className="flex items-center gap-3">
        <Link
          to="/"
          aria-label="رجوع"
          className="surface grid size-10 shrink-0 place-items-center rounded-full"
        >
          <ChevronRight className="size-5" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold leading-tight">
            {tab === "sentences"
              ? "المفردات والجمل"
              : tab === "saved"
                ? "المحفوظة"
                : tab === "difficult"
                  ? "الكلمات والجمل الصعبة"
                  : "المفردات"}
          </h1>
          <p className="text-xs text-muted-foreground">{headerSubtitle}</p>
        </div>

        {(tab === "general" ? !allWords : tab === "oxford" ? oxBusy : false) && (
          <LoaderCircle className="size-4 shrink-0 animate-spin text-muted-foreground" />
        )}

        <button
          type="button"
          onClick={() => setPracticeOpen((v) => !v)}
          aria-expanded={practiceOpen}
          className={cn(
            "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition whitespace-nowrap",
            practiceOpen
              ? "border-primary bg-primary/10 text-foreground"
              : "border-border bg-card text-foreground hover:bg-muted/60",
          )}
        >
          <PenTool className="size-3.5 text-primary" />
          <span>تمارين</span>
        </button>
      </header>

      {practiceOpen && (
        <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Link
            to="/spelling"
            className="surface flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-foreground transition hover:bg-muted/60 whitespace-nowrap"
          >
            <SpellCheck className="size-3.5 text-primary" />
            <span>تدرّب على الإملاء</span>
          </Link>
          <Link
            to={tab === "sentences" ? "/tracing?mode=sentence" : "/tracing?mode=word"}
            className="surface flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-foreground transition hover:bg-muted/60 whitespace-nowrap"
          >
            <PenTool className="size-3.5 text-primary" />
            <span>{tab === "sentences" ? "تتبع الجمل" : "تدرّب على التتبع"}</span>
          </Link>
          <Link
            to="/specialties"
            className="surface flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-foreground transition hover:bg-muted/60 whitespace-nowrap"
          >
            <Stethoscope className="size-3.5 text-primary" />
            <span>التخصصات المهنية والطبية</span>
          </Link>
        </div>
      )}

      {/* Clean Tabs: General | Oxford (no number) | Sentences | Saved | Difficult */}
      <nav
        aria-label="قوائم المفردات والجمل"
        className="mt-3 flex items-center gap-4 overflow-x-auto border-b border-border no-scrollbar"
      >
        {(
          [
            { id: "general", label: "القاموس الشامل" },
            { id: "oxford", label: "أوكسفورد" },
            { id: "sentences", label: "الجمل" },
            { id: "saved", label: "المحفوظة" },
            { id: "difficult", label: "الصعبة" },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() => handleTabChange(item.id)}
              className={cn(
                "relative min-h-[40px] shrink-0 pb-2 pt-1 text-xs transition whitespace-nowrap",
                active
                  ? "font-bold text-foreground"
                  : "font-medium text-muted-foreground hover:text-foreground",
              )}
            >
              <span>{item.label}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-foreground"
                />
              )}
            </button>
          );
        })}
      </nav>

      {tab === "general" ? (
        <>
          <VocabSearchHeader
            search={search}
            onSearchChange={setSearch}
            placeholder={`ابحث في ${generalTotalCount} كلمة بـ ${activeLangName}، المعنى، أو النطق…`}
            level={level}
            onLevelChange={setLevel}
            countText={
              allWords
                ? `${(filteredGeneral.length + filteredCustomWords.length).toLocaleString("en")} كلمة${wordsExpanding ? " · …50k+" : ""}`
                : "جارِ التحميل…"
            }
            busy={!allWords || wordsExpanding}
            actionSlot={renderAddWordAction()}
          />

          {wordComposerOpen && (
            <CustomVocabComposer
              kind="word"
              defaultLevel={level >= 0 ? level : 0}
              onAdd={addItem}
              onClose={() => setWordComposerOpen(false)}
            />
          )}

          <ul
            className={
              isTablet
                ? "mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2"
                : "mt-1 divide-y divide-border border-t border-border"
            }
          >
            {filteredCustomWords.map((cw) => {
              const levelCode = LEVEL_CODES[cw.level] ?? "A1";
              const key = `cw:${cw.id}`;
              return (
                <VocabWordRow
                  key={cw.id}
                  isCustom
                  levelCode={levelCode}
                  target={cw.target}
                  pronAr={cw.pron}
                  meaningAr={cw.meaning}
                  highlightQuery={deferredSearch}
                  lang={lang}
                  isRtlTarget={isRtlTarget}
                  learned={learnedSet.has(key)}
                  onToggleLearned={() =>
                    toggleLearned(key, cw.target, {
                      kind: "word",
                      target: cw.target,
                      meaning: cw.meaning,
                      pron: cw.pron,
                      level: cw.level,
                    })
                  }
                  onDelete={() => removeItem(cw.id)}
                  speechKey={`custom-word-${cw.id}`}
                  cardMode={isTablet}
                  reviewItem={{
                    kind: "word",
                    target: cw.target,
                    meaningAr: cw.meaning,
                    pron: cw.pron,
                    lang,
                    sourceType: "dictionary",
                    sourceLabelAr: `كلمة مضافة (${levelCode})`,
                    sourceUrl: "/words",
                  }}
                />
              );
            })}

            {visibleGeneral.map(({ row, rank }) => {
              const levelCode = LEVEL_CODES[row[3]] ?? "A1";
              return (
                <VocabWordRow
                  key={row[0]}
                  rank={rank}
                  levelCode={levelCode}
                  target={row[0]}
                  pronAr={row[1]}
                  meaningAr={row[2]}
                  highlightQuery={deferredSearch}
                  lang={lang}
                  isRtlTarget={isRtlTarget}
                  learned={learnedSet.has(`w:${row[0]}`)}
                  onToggleLearned={() =>
                    toggleLearned(`w:${row[0]}`, row[0], {
                      kind: "word",
                      target: row[0],
                      meaning: row[2],
                      pron: row[1],
                      level: row[3],
                    })
                  }
                  speechKey={`word-${row[0]}`}
                  cardMode={isTablet}
                  reviewItem={{
                    kind: "word",
                    target: row[0],
                    meaningAr: row[2],
                    pron: row[1],
                    lang,
                    sourceType: "dictionary",
                    sourceLabelAr: `المفردات (${levelCode})`,
                    sourceUrl: "/words",
                  }}
                />
              );
            })}
          </ul>

          {limit < filteredGeneral.length && (
            <div
              ref={generalSentinelRef}
              aria-live="polite"
              className="flex h-12 items-center justify-center gap-2 text-xs text-muted-foreground"
            >
              <LoaderCircle className="size-4 animate-spin text-primary/70" />
              <span>جارٍ تحميل المزيد…</span>
            </div>
          )}

          {allWords && filteredGeneral.length === 0 && filteredCustomWords.length === 0 && (
            <div className="mt-10 text-center text-sm text-muted-foreground">
              <p>ماكو نتائج مطابقة في القاموس الشامل</p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs">
                {(search || level >= 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setLevel(-1);
                    }}
                    className="font-semibold text-primary underline"
                  >
                    مسح الفلاتر
                  </button>
                )}
                {search.trim() && (
                  <button
                    type="button"
                    onClick={() => handleTabChange("sentences")}
                    className="font-semibold text-primary underline"
                  >
                    ابحث في الجمل عن «{search.trim()}»
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      ) : tab === "oxford" ? (
        <>
          <VocabSearchHeader
            search={search}
            onSearchChange={setSearch}
            placeholder={`ابحث في أوكسفورد بـ ${activeLangName}، المعنى، النطق، أو الأمثلة…`}
            level={level}
            onLevelChange={setLevel}
            countText={
              oxQuery.data
                ? `${oxQuery.data.total.toLocaleString("en")} كلمة`
                : "جارِ التحميل…"
            }
            busy={oxBusy}
            pos={oxPos}
            onPosChange={setOxPos}
            posOptions={OXFORD_POS_OPTIONS}
            actionSlot={renderAddWordAction()}
          />

          {wordComposerOpen && (
            <CustomVocabComposer
              kind="word"
              defaultLevel={level >= 0 ? level : 0}
              onAdd={addItem}
              onClose={() => setWordComposerOpen(false)}
            />
          )}

          {oxQuery.isPending && !oxQuery.data ? (
            <p className="py-10 text-center text-xs text-muted-foreground">
              جارِ تجهيز مفردات {activeLangName}…
            </p>
          ) : oxQuery.isError ? (
            <div className="mt-6 text-center text-xs text-muted-foreground">
              <p>تعذّر تحميل الكلمات.</p>
              <button
                type="button"
                onClick={() => oxQuery.refetch()}
                className="mt-2 font-semibold text-primary underline"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : (
            <>
              <ul
                className={
                  isTablet
                    ? "mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2"
                    : "mt-1 divide-y divide-border border-t border-border"
                }
              >
                {filteredCustomWords.map((cw) => {
                    const levelCode = LEVEL_CODES[cw.level] ?? "A1";
                    const key = `cw:${cw.id}`;
                    return (
                      <VocabWordRow
                        key={cw.id}
                        isCustom
                        levelCode={levelCode}
                        target={cw.target}
                        pronAr={cw.pron}
                        meaningAr={cw.meaning}
                        highlightQuery={deferredSearch}
                        lang={lang}
                        isRtlTarget={isRtlTarget}
                        learned={learnedSet.has(key)}
                        onToggleLearned={() =>
                          toggleLearned(key, cw.target, {
                            kind: "word",
                            target: cw.target,
                            meaning: cw.meaning,
                            pron: cw.pron,
                            level: cw.level,
                          })
                        }
                        onDelete={() => removeItem(cw.id)}
                        speechKey={`ox-custom-${cw.id}`}
                        cardMode={isTablet}
                        reviewItem={{
                          kind: "word",
                          target: cw.target,
                          meaningAr: cw.meaning,
                          pron: cw.pron,
                          lang,
                          sourceType: "dictionary",
                          sourceLabelAr: `كلمة مضافة (${levelCode})`,
                          sourceUrl: "/words?tab=oxford",
                        }}
                      />
                    );
                  })}

                {oxfordItems.map((w) => (
                  <VocabWordRow
                    key={w.id}
                    rank={w.rank}
                    levelCode={w.levelCode}
                    posAr={w.posAr}
                    target={w.target}
                    pronAr={w.pronAr}
                    meaningAr={w.meaningAr}
                    exampleEn={w.exampleEn}
                    exampleAr={w.exampleAr}
                    highlightQuery={deferredSearch}
                    lang={lang}
                    isRtlTarget={isRtlTarget}
                    learned={learnedSet.has(`ox:${w.id}`)}
                    onToggleLearned={() =>
                      toggleLearned(`ox:${w.id}`, w.target, {
                        kind: "word",
                        target: w.target,
                        meaning: w.meaningAr,
                        pron: w.pronAr,
                        level: w.levelIdx,
                      })
                    }
                    speechKey={`ox-cat-${w.id}`}
                    cardMode={isTablet}
                    reviewItem={{
                      kind: "word",
                      target: w.target,
                      meaningAr: w.meaningAr,
                      pron: w.pronAr,
                      lang,
                      sourceType: "dictionary",
                      sourceLabelAr: `كلمات أوكسفورد (${w.levelCode})`,
                      sourceUrl: "/words?tab=oxford",
                    }}
                  />
                ))}
              </ul>

              {oxfordItems.length === 0 && (
                <div className="mt-10 text-center text-sm text-muted-foreground">
                  <p>ماكو نتائج مطابقة في أوكسفورد</p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs">
                    {(search || level >= 0 || oxPos) && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setLevel(-1);
                          setOxPos("");
                        }}
                        className="font-semibold text-primary underline"
                      >
                        مسح الفلاتر
                      </button>
                    )}
                    {search.trim() && (
                      <button
                        type="button"
                        onClick={() => handleTabChange("sentences")}
                        className="font-semibold text-primary underline"
                      >
                        ابحث في الجمل عن «{search.trim()}»
                      </button>
                    )}
                  </div>
                </div>
              )}

              {oxHasMore && (
                <div
                  ref={oxfordSentinelRef}
                  aria-live="polite"
                  className="flex h-12 items-center justify-center gap-2 text-xs text-muted-foreground"
                >
                  <LoaderCircle className="size-4 animate-spin text-primary/70" />
                  <span>جارٍ تحميل المزيد…</span>
                </div>
              )}
            </>
          )}
        </>
      ) : tab === "sentences" ? (
        <SentencesPanel
          search={search}
          onSearchChange={setSearch}
          level={level}
          onLevelChange={setLevel}
          showAttribution={false}
          onTotalCountChange={setSentencesCount}
        />
      ) : tab === "saved" ? (
        <>
          <VocabSearchHeader
            search={search}
            onSearchChange={setSearch}
            placeholder="ابحث في الكلمات والجمل المحفوظة…"
            level={level}
            onLevelChange={setLevel}
            countText={`${savedItemsList.length.toLocaleString("en")} عنصر محفوظ`}
          />

          {savedItemsList.length === 0 ? (
            <div className="mt-10 text-center text-sm text-muted-foreground">
              <p>ماكو كلمات أو جمل محفوظة بعد</p>
              <p className="mt-1 text-xs">
                اضغط علامة الصح (✓) بجانب أي كلمة أو جملة لحفظها هنا.
              </p>
            </div>
          ) : (
            <ul
              className={
                isTablet
                  ? "mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2"
                  : "mt-1 divide-y divide-border border-y border-border"
              }
            >
              {savedItemsList.map((item) => {
                const levelCode = LEVEL_CODES[item.level] ?? "A1";
                const speechKey = `saved-${item.key}`;
                const isSpeakingThis = speech.isPlaying && speech.activeKey === speechKey;

                if (item.kind === "sentence") {
                  return (
                    <li
                      key={item.key}
                      className={cn(
                        "flex flex-col gap-2 bg-success/[0.03] py-4",
                        isTablet && "surface rounded-2xl px-4",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span>جملة</span>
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
                                  pronunciation: item.pron || undefined,
                                  lang,
                                })
                              }
                              aria-label={`تحويل لصورة: ${item.target}`}
                              title="تعديل وسحب كصورة"
                              className="grid size-9 shrink-0 place-items-center rounded-full border border-[#9E6E46]/35 bg-[#F3E6CE] text-[#6E4427] transition hover:bg-[#E7D4B3] active:scale-90"
                            >
                              <Wand2 className="size-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => toggleLearned(item.key)}
                            aria-label="إزالة من المحفوظة"
                            aria-pressed
                            className="grid size-9 shrink-0 place-items-center rounded-full border border-success/60 bg-success/15 text-success transition active:scale-90"
                          >
                            <Check className="size-4" strokeWidth={2.4} />
                          </button>
                          <MarkDifficultButton
                            size="sm"
                            item={{
                              kind: "sentence",
                              target: item.target,
                              meaningAr: item.meaning,
                              pron: item.pron || undefined,
                              lang,
                              sourceType: "sentence",
                              sourceLabelAr: `المحفوظة (${levelCode})`,
                              sourceUrl: "/words?tab=saved",
                            }}
                          />
                          <button
                            type="button"
                            aria-label="استمع للجملة"
                            onClick={() =>
                              isSpeakingThis
                                ? stopAllSpeech()
                                : playAudio(item.target, { lang, rate: 0.9, key: speechKey })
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
                        <p
                          dir="auto"
                          onClick={
                            isDev
                              ? () =>
                                  openDevPosterStudio({
                                    text: item.target,
                                    meaning: item.meaning,
                                    pronunciation: item.pron || undefined,
                                    lang,
                                  })
                              : undefined
                          }
                          title={isDev ? "اضغط لتعديل الجملة وسحبها كصورة" : undefined}
                          className={cn(
                            "break-words text-[15.5px] font-semibold leading-relaxed text-foreground",
                            isDev && "cursor-pointer hover:text-primary hover:underline decoration-primary/40 underline-offset-4",
                          )}
                        >
                          <HighlightedText text={item.target} query={deferredSearch} />
                        </p>
                        {item.pron && (
                          <p dir="auto" className="break-words text-xs leading-relaxed text-muted-foreground">
                            <HighlightedText text={item.pron} query={deferredSearch} />
                          </p>
                        )}
                        {item.meaning && (
                          <p dir="auto" className="break-words text-[13px] leading-relaxed text-foreground/85">
                            <HighlightedText text={item.meaning} query={deferredSearch} />
                          </p>
                        )}
                      </div>
                    </li>
                  );
                }

                return (
                  <VocabWordRow
                    key={item.key}
                    levelCode={levelCode}
                    target={item.target}
                    pronAr={item.pron}
                    meaningAr={item.meaning}
                    highlightQuery={deferredSearch}
                    lang={lang}
                    isRtlTarget={isRtlTarget}
                    learned
                    onToggleLearned={() => toggleLearned(item.key)}
                    speechKey={speechKey}
                    cardMode={isTablet}
                    reviewItem={{
                      kind: "word",
                      target: item.target,
                      meaningAr: item.meaning,
                      pron: item.pron || undefined,
                      lang,
                      sourceType: "dictionary",
                      sourceLabelAr: `المحفوظة (${levelCode})`,
                      sourceUrl: "/words?tab=saved",
                    }}
                  />
                );
              })}
            </ul>
          )}
        </>
      ) : (
        <>
          <VocabSearchHeader
            search={search}
            onSearchChange={setSearch}
            placeholder="ابحث في الكلمات والجمل الصعبة…"
            countText={`${filteredDifficultItems.length.toLocaleString("en")} عنصر صعب`}
            actionSlot={
              difficultItems.length > 0 ? (
                <Link
                  to="/review"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-[11px] font-semibold text-primary-foreground transition whitespace-nowrap"
                >
                  <Brain className="size-3.5" />
                  <span>
                    بدء المراجعة ({(difficultDueCount > 0 ? difficultDueCount : difficultItems.length).toLocaleString("en")})
                  </span>
                </Link>
              ) : undefined
            }
          />

          {filteredDifficultItems.length === 0 ? (
            <div className="mt-10 text-center text-sm text-muted-foreground">
              <p>ماكو كلمات أو جمل صعبة محددة بعد</p>
              <p className="mt-1 text-xs">
                اضغط علامة العلم (🏴) بجانب أي كلمة أو جملة لإضافتها لقائمة الصعبة ومراجعتها.
              </p>
            </div>
          ) : (
            <ul
              className={
                isTablet
                  ? "mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2"
                  : "mt-1 divide-y divide-border border-y border-border"
              }
            >
              {filteredDifficultItems.map((item) => {
                const speechKey = `diff-${item.id}`;
                const isSpeakingThis = speech.isPlaying && speech.activeKey === speechKey;
                return (
                  <li
                    key={item.id}
                    className={cn(
                      "flex flex-col gap-2 py-4",
                      isTablet && "surface rounded-2xl px-4",
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
                        <Flag className="size-3 shrink-0 text-amber-500" />
                        <span className="truncate">
                          {item.sourceLabelAr || (item.kind === "sentence" ? "جملة صعبة" : "كلمة صعبة")}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">{formatDueRelativeAr(item.dueAt, now)}</span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {isDev && (
                          <button
                            type="button"
                            onClick={() =>
                              openDevPosterStudio({
                                text: item.target,
                                meaning: item.meaningAr,
                                pronunciation: item.pron,
                                lang: item.lang || lang,
                                focusWord: item.kind === "word" ? item.target : undefined,
                              })
                            }
                            aria-label={`تحويل لصورة: ${item.target}`}
                            title="تعديل وسحب كصورة"
                            className="grid size-9 shrink-0 place-items-center rounded-full border border-[#9E6E46]/35 bg-[#F3E6CE] text-[#6E4427] transition hover:bg-[#E7D4B3] active:scale-90"
                          >
                            <Wand2 className="size-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeReviewItem(item.id)}
                          aria-label={`إزالة من الصعبة: ${item.target}`}
                          title="إزالة من الصعبة"
                          className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground transition hover:text-destructive active:scale-90"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`استمع: ${item.target}`}
                          onClick={() =>
                            isSpeakingThis
                              ? stopAllSpeech()
                              : playAudio(item.target, {
                                  lang: item.lang || lang,
                                  rate: item.kind === "sentence" ? 0.9 : undefined,
                                  key: speechKey,
                                })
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
                      <p
                        dir="auto"
                        onClick={
                          isDev
                            ? () =>
                                openDevPosterStudio({
                                  text: item.target,
                                  meaning: item.meaningAr,
                                  pronunciation: item.pron,
                                  lang: item.lang || lang,
                                  focusWord: item.kind === "word" ? item.target : undefined,
                                })
                            : undefined
                        }
                        title={isDev ? "اضغط لتعديل النص وسحبه كصورة" : undefined}
                        className={cn(
                          "break-words text-[15.5px] font-semibold leading-relaxed text-foreground",
                          isDev && "cursor-pointer hover:text-primary hover:underline decoration-primary/40 underline-offset-4",
                        )}
                      >
                        <HighlightedText text={item.target} query={deferredSearch} />
                      </p>
                      {item.pron && (
                        <p dir="auto" className="break-words text-xs leading-relaxed text-muted-foreground">
                          <HighlightedText text={item.pron} query={deferredSearch} />
                        </p>
                      )}
                      <p dir="auto" className="break-words text-[13px] leading-relaxed text-foreground/85">
                        <HighlightedText text={item.meaningAr} query={deferredSearch} />
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
