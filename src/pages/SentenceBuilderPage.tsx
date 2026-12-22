import { useEffect, useMemo, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  HelpCircle,
  Loader2,
  RotateCcw,
  Volume2,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  getLangInfo,
  getLocalizedLangName,
  getTargetTextDir,
  speak,
  stopAllSpeech,
  usePrefs,
} from "../lib/prefs";
import { cn } from "../lib/utils";

const DONE_KEY = "nearfa-sentence-builder-done-v2";
const DRILLS_PAGE_SIZE = 18;
const CJK_LANGS = new Set(["ja", "zh", "yue", "th", "km", "lo", "my"]);

function loadDoneDrills(): string[] {
  try {
    const raw = localStorage.getItem(DONE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveDoneDrills(ids: string[]) {
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event("lugha-sync"));
  } catch {
    // ignore
  }
}

function deterministicShuffle<T>(list: T[], seedStr: string): T[] {
  const arr = [...list];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) | 0;
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) | 0;
    const j = Math.abs(seed) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface FormulaVariant {
  id: string;
  labelAr: string;
  slots: Array<{
    text: string;
    roleAr: string;
    tone: "subject" | "aux" | "verb" | "connector" | "rest";
  }>;
  ar: string;
  ruleHintAr: string;
}

interface MetaResponse {
  lang: string;
  langNameAr: string;
  totalDrills: number;
  levels: Array<{ id: string; labelAr: string; descAr: string; total: number }>;
  categories: Array<{ id: string; labelAr: string }>;
  blueprint: {
    langGroup: string;
    wordOrderTag: string;
    orderLabelAr: string;
    howToFormAr: string;
    questionRuleAr: string;
    negationRuleAr: string;
    connectorRuleAr: string;
    variants: FormulaVariant[];
  };
}

interface ServerDrillItem {
  id: string;
  level: string;
  cat: string;
  targetTagAr: string;
  sentence: string;
  tokens: string[];
  promptAr: string;
  hintAr: string;
  diagnosticAr: string;
  distractors: string[];
  pron?: string;
}

interface DrillsResponse {
  lang: string;
  level: string;
  cat: string;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  catCounts: Record<string, number>;
  items: ServerDrillItem[];
}

interface TileChip {
  uid: string;
  text: string;
}

const SLOT_TEXT_TONE: Record<"subject" | "aux" | "verb" | "connector" | "rest", string> = {
  subject: "border-sky-500/30 bg-sky-500/8 text-sky-700 dark:text-sky-300",
  aux: "border-amber-500/30 bg-amber-500/8 text-amber-700 dark:text-amber-300",
  verb: "border-emerald-500/30 bg-emerald-500/8 text-emerald-700 dark:text-emerald-300",
  connector: "border-violet-500/30 bg-violet-500/8 text-violet-700 dark:text-violet-300",
  rest: "border-border bg-muted/50 text-foreground",
};

export function SentenceBuilderPage() {
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const langInfo = getLangInfo(lang);
  const langName = getLocalizedLangName(lang, prefs.uiLang);
  const dir = getTargetTextDir(lang);
  const baseLang = lang.trim().toLowerCase().split("-")[0] || "en";
  const joinSep = CJK_LANGS.has(baseLang) ? "" : " ";

  // Start directly on the crystal-clear interactive practice card
  const [tab, setTab] = useState<"practice" | "guide">("practice");
  const [level, setLevel] = useState<string>("A1");
  const [cat, setCat] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [drillIdx, setDrillIdx] = useState(0);
  const [doneIds, setDoneIds] = useState<string[]>(() => loadDoneDrills());
  const [pickedTiles, setPickedTiles] = useState<TileChip[]>([]);
  const [checkResult, setCheckResult] = useState<"correct" | "wrong" | null>(null);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setPage(0);
    setDrillIdx(0);
    setPickedTiles([]);
    setCheckResult(null);
    setShowHint(false);
  }, [lang]);

  useEffect(() => {
    return () => stopAllSpeech();
  }, []);

  const metaQ = useQuery<MetaResponse>({
    queryKey: ["sb-meta", lang],
    queryFn: async () => {
      const qs = new URLSearchParams({ lang, name: langInfo.name });
      const r = await fetch(`/api/sentence-builder/meta?${qs.toString()}`);
      if (!r.ok) throw new Error("Failed loading sentence builder meta");
      return r.json();
    },
    staleTime: 1000 * 60 * 30,
  });

  const drillsQ = useQuery<DrillsResponse>({
    queryKey: ["sb-drills", lang, level, cat, page],
    queryFn: async () => {
      const qs = new URLSearchParams({
        lang,
        level,
        cat,
        page: String(page),
        pageSize: String(DRILLS_PAGE_SIZE),
      });
      const r = await fetch(`/api/sentence-builder/drills?${qs.toString()}`);
      if (!r.ok) throw new Error("Failed loading drills");
      return r.json();
    },
    placeholderData: keepPreviousData,
  });

  const drills = drillsQ.data?.items ?? [];
  const currentDrill = drills[drillIdx] ?? drills[0] ?? null;

  const poolTiles: TileChip[] = useMemo(() => {
    if (!currentDrill) return [];
    const raw = [...currentDrill.tokens, ...(currentDrill.distractors ?? [])].map(
      (text, idx) => ({
        uid: `${currentDrill.id}-t-${idx}`,
        text,
      }),
    );
    return deterministicShuffle(raw, currentDrill.id);
  }, [currentDrill]);

  const remainingTiles = useMemo(() => {
    const usedUids = new Set(pickedTiles.map((t) => t.uid));
    return poolTiles.filter((t) => !usedUids.has(t.uid));
  }, [poolTiles, pickedTiles]);

  useEffect(() => {
    setPickedTiles([]);
    setCheckResult(null);
    setShowHint(false);
  }, [currentDrill?.id]);

  const handlePickTile = (tile: TileChip) => {
    if (checkResult === "correct") return;
    setCheckResult(null);
    setPickedTiles((prev) => [...prev, tile]);
  };

  const handleRemoveTile = (uid: string) => {
    if (checkResult === "correct") return;
    setCheckResult(null);
    setPickedTiles((prev) => prev.filter((t) => t.uid !== uid));
  };

  const handleCheckDrill = () => {
    if (!currentDrill || pickedTiles.length === 0) return;
    const userTokens = pickedTiles.map((t) => t.text).join(joinSep).trim();
    const targetTokens = currentDrill.tokens.join(joinSep).trim();

    if (userTokens === targetTokens) {
      setCheckResult("correct");
      speak(currentDrill.sentence, lang, 0.9);
      if (!doneIds.includes(currentDrill.id)) {
        const nextDone = [...doneIds, currentDrill.id];
        setDoneIds(nextDone);
        saveDoneDrills(nextDone);
      }
    } else {
      setCheckResult("wrong");
    }
  };

  const handleRevealSolution = () => {
    if (!currentDrill) return;
    const solutionChips = currentDrill.tokens.map((text, idx) => ({
      uid: `${currentDrill.id}-t-${idx}`,
      text,
    }));
    setPickedTiles(solutionChips);
    setCheckResult("correct");
    speak(currentDrill.sentence, lang, 0.9);
  };

  const handleNextDrill = () => {
    if (drillIdx + 1 < drills.length) {
      setDrillIdx((i) => i + 1);
    } else if (drillsQ.data && page + 1 < drillsQ.data.totalPages) {
      setPage((p) => p + 1);
      setDrillIdx(0);
    } else {
      setPage(0);
      setDrillIdx(0);
    }
  };

  const blueprint = metaQ.data?.blueprint;
  const levels = metaQ.data?.levels ?? [
    { id: "A1", labelAr: "A1 · مبتدئ", descAr: "جمل قصيرة", total: 300 },
    { id: "A2", labelAr: "A2 · أساسي", descAr: "مواقف يومية", total: 300 },
    { id: "B1", labelAr: "B1 · متوسط", descAr: "ربط السبب والنتيجة", total: 300 },
    { id: "B2", labelAr: "B2 · فوق المتوسط", descAr: "جمل مركّبة", total: 300 },
    { id: "C1", labelAr: "C1 · متقدم", descAr: "تراكيب احترافية", total: 300 },
    { id: "C2", labelAr: "C2 · إتقان", descAr: "صياغات رفيعة", total: 300 },
  ];
  const categories = metaQ.data?.categories ?? [];
  const totalDrillsCount = metaQ.data?.totalDrills ?? 1800;

  const globalDrillNum = (drillsQ.data?.page ?? 0) * DRILLS_PAGE_SIZE + drillIdx + 1;
  const totalInFilter = drillsQ.data?.total ?? 300;
  const isSolved = currentDrill ? doneIds.includes(currentDrill.id) : false;

  const ruleNotes = blueprint
    ? [
        blueprint.howToFormAr,
        blueprint.questionRuleAr,
        blueprint.negationRuleAr,
        blueprint.connectorRuleAr,
      ]
    : [];

  return (
    <div dir="rtl" className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <Link
            to="/"
            onClick={() => stopAllSpeech()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground transition hover:bg-muted"
            aria-label="العودة للرئيسية"
          >
            <ChevronRight className="h-5 w-5" />
          </Link>

          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-extrabold text-foreground">
              مصنع الجمل
            </h1>
            <p className="truncate text-xs text-muted-foreground tabular-nums">
              {langInfo.flag} {langName} · {totalDrillsCount.toLocaleString("en-US")} جملة
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1 rounded-xl border border-border bg-muted/50 p-1">
            <button
              type="button"
              onClick={() => setTab("practice")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0",
                tab === "practice"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              تدرّب الآن
            </button>
            <button
              type="button"
              onClick={() => setTab("guide")}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0",
                tab === "guide"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              طريقة التركيب
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-5 space-y-4">
        {tab === "practice" ? (
          <>
            {/* Clean 1-Row Level Selector + Optional Topic Filter */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                {levels.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => {
                      setLevel(lvl.id);
                      setPage(0);
                      setDrillIdx(0);
                    }}
                    className={cn(
                      "shrink-0 whitespace-nowrap rounded-xl border px-3 py-2 text-xs font-bold transition tabular-nums",
                      level === lvl.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {lvl.id} · {lvl.total}
                  </button>
                ))}
              </div>

              {categories.length > 0 && (
                <select
                  aria-label="نوع الجمل"
                  value={cat}
                  onChange={(e) => {
                    setCat(e.target.value);
                    setPage(0);
                    setDrillIdx(0);
                  }}
                  className="h-9 shrink-0 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground outline-none focus:border-primary"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.labelAr}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Single Focused Interactive Exercise Stage */}
            {drillsQ.isFetching && drills.length === 0 ? (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card py-16 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>جاري تجهيز جمل المستوى {level}...</span>
              </div>
            ) : !currentDrill ? (
              <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
                <p className="text-sm font-medium text-muted-foreground">
                  لا توجد جمل في هذا القسم حالياً.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setCat("all");
                    setPage(0);
                    setDrillIdx(0);
                  }}
                  className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
                >
                  عرض كل جمل المستوى {level}
                </button>
              </div>
            ) : (
              <section className="rounded-2xl border border-border bg-card p-5 space-y-5">
                {/* Quiet Metadata Line (Zero Pill Clutter) */}
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
                  <span>
                    المستوى {level} · {currentDrill.targetTagAr}
                  </span>
                  <span>
                    جملة {globalDrillNum} من {totalInFilter}
                    {isSolved ? " · متقنة ✓" : ""}
                  </span>
                </div>

                {/* Step 1: What to say in Arabic */}
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">
                    ١. اقرأ الجملة بالعربية ثم ركّبها بـ {langName}:
                  </p>
                  <h2 className="text-xl font-extrabold leading-snug text-foreground">
                    {currentDrill.promptAr}
                  </h2>
                  {currentDrill.pron && checkResult === "correct" && (
                    <p className="text-xs text-muted-foreground">{currentDrill.pron}</p>
                  )}
                </div>

                {/* Step 2: Assembly Drop Area */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>٢. جملتك هنا (اضغط على الكلمة لإرجاعها):</span>
                    <button
                      type="button"
                      onClick={() => setShowHint((h) => !h)}
                      className="inline-flex items-center gap-1 font-semibold text-primary hover:underline whitespace-nowrap"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>{showHint ? "إخفاء التلميح" : "مساعدة"}</span>
                    </button>
                  </div>

                  {showHint && (
                    <p className="rounded-xl bg-muted/60 px-3.5 py-2.5 text-xs leading-relaxed text-foreground">
                      {currentDrill.hintAr}
                    </p>
                  )}

                  <div
                    dir={dir}
                    className={cn(
                      "min-h-[76px] rounded-xl border-2 border-dashed p-3 flex flex-wrap items-center gap-2 transition-colors",
                      checkResult === "correct" && "border-emerald-500/60 bg-emerald-500/5",
                      checkResult === "wrong" && "border-rose-500/60 bg-rose-500/5",
                      checkResult === null && "border-border bg-muted/20",
                    )}
                  >
                    {pickedTiles.length === 0 ? (
                      <span className="w-full text-center text-xs text-muted-foreground" dir="rtl">
                        اختر الكلمات بالترتيب من الأسفل...
                      </span>
                    ) : (
                      pickedTiles.map((tile) => (
                        <button
                          key={tile.uid}
                          type="button"
                          onClick={() => handleRemoveTile(tile.uid)}
                          className="min-h-[40px] rounded-xl border border-primary/40 bg-background px-3.5 py-1.5 text-sm font-bold text-foreground transition hover:border-rose-400 active:scale-95"
                        >
                          {tile.text}
                        </button>
                      ))
                    )}
                  </div>
                </div>

                {/* Step 3: Word Bank */}
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground">٣. اضغط على الكلمات بالترتيب:</p>
                  <div className="flex flex-wrap gap-2" dir={dir}>
                    {remainingTiles.map((tile) => (
                      <button
                        key={tile.uid}
                        type="button"
                        onClick={() => handlePickTile(tile)}
                        className="min-h-[44px] rounded-xl border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition hover:border-primary/50 hover:bg-muted/40 active:scale-95"
                      >
                        {tile.text}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Instant Plain Feedback */}
                {checkResult === "correct" && (
                  <div className="flex flex-col gap-3 rounded-xl bg-emerald-500/10 p-3.5 text-emerald-700 dark:text-emerald-300 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <div className="text-xs leading-relaxed">
                        <p className="font-bold">صحيح! أحسنت</p>
                        <p className="mt-0.5 opacity-90">{currentDrill.diagnosticAr}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => speak(currentDrill.sentence, lang, 0.9)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white whitespace-nowrap"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>اسمع النطق</span>
                    </button>
                  </div>
                )}

                {checkResult === "wrong" && (
                  <div className="flex items-start gap-2 rounded-xl bg-rose-500/10 p-3.5 text-xs leading-relaxed text-rose-700 dark:text-rose-300">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-bold">الترتيب غير دقيق بعد:</p>
                      <p className="mt-0.5">{currentDrill.diagnosticAr}</p>
                    </div>
                  </div>
                )}

                {/* Step 4: Clean Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPickedTiles([]);
                        setCheckResult(null);
                      }}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold text-muted-foreground transition hover:text-foreground whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>إفراغ</span>
                    </button>
                    {checkResult !== "correct" && (
                      <button
                        type="button"
                        onClick={handleRevealSolution}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border px-3 text-xs font-semibold text-muted-foreground transition hover:text-foreground whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>أظهر الحل</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {checkResult === "correct" ? (
                      <button
                        type="button"
                        onClick={handleNextDrill}
                        className="h-10 rounded-xl bg-primary px-5 text-xs font-bold text-primary-foreground transition hover:opacity-90 whitespace-nowrap"
                      >
                        الجملة التالية ←
                      </button>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={handleNextDrill}
                          className="h-10 rounded-xl border border-border px-3.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground whitespace-nowrap"
                        >
                          تخطي
                        </button>
                        <button
                          type="button"
                          disabled={pickedTiles.length === 0}
                          onClick={handleCheckDrill}
                          className="h-10 rounded-xl bg-primary px-5 text-xs font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-40 whitespace-nowrap"
                        >
                          تحقق من الجملة
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Quiet Batch Pagination across the 300 sentences of this level */}
            {drillsQ.data && drillsQ.data.totalPages > 1 && (
              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={page <= 0}
                  onClick={() => {
                    setPage((p) => Math.max(0, p - 1));
                    setDrillIdx(0);
                  }}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground disabled:opacity-40 whitespace-nowrap"
                >
                  <ChevronRight className="h-4 w-4" />
                  <span>السابق</span>
                </button>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  مجموعة {drillsQ.data.page + 1} من {drillsQ.data.totalPages} · {totalInFilter} جملة
                </span>
                <button
                  type="button"
                  disabled={page + 1 >= drillsQ.data.totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(drillsQ.data!.totalPages - 1, p + 1));
                    setDrillIdx(0);
                  }}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground disabled:opacity-40 whitespace-nowrap"
                >
                  <span>التالي</span>
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
            )}
          </>
        ) : (
          /* =================================================================== */
          /* TAB 2: SIMPLE VISUAL SENTENCE GUIDE (NO CLUTTER / NO JARGON)        */
          /* =================================================================== */
          metaQ.isLoading || !blueprint ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-border bg-card py-16 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>جاري تجهيز أمثلة التركيب لـ {langName}...</span>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Golden Rule Summary */}
              <section className="rounded-2xl border border-border bg-card p-5 space-y-2">
                <p className="text-xs font-semibold text-primary">
                  القاعدة الأساسية في {langName}
                </p>
                <h2 className="text-base font-extrabold text-foreground">
                  {blueprint.orderLabelAr}
                </h2>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {blueprint.howToFormAr}
                </p>
              </section>

              {/* 4 Crystal-Clear Examples: Normal, Question, Negative, Connector */}
              <div className="space-y-3">
                {blueprint.variants.map((variant, idx) => {
                  const fullSentence = variant.slots
                    .filter((s) => s.text !== "(—)")
                    .map((s) => s.text)
                    .join(joinSep);
                  const note = ruleNotes[idx] || variant.ruleHintAr;

                  return (
                    <article
                      key={variant.id}
                      className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-foreground">
                          {idx + 1}. {variant.labelAr}
                        </h3>
                        <button
                          type="button"
                          onClick={() => speak(fullSentence, lang, 0.88)}
                          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-primary/10 px-3 text-xs font-bold text-primary transition hover:bg-primary/20 whitespace-nowrap"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>اسمع المثال</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2" dir={dir}>
                        {variant.slots.map((slot, sIdx) => (
                          <div
                            key={sIdx}
                            className={cn(
                              "flex flex-col items-center rounded-xl border px-3 py-2",
                              SLOT_TEXT_TONE[slot.tone],
                            )}
                          >
                            <span className="text-sm font-bold">{slot.text}</span>
                            <span className="mt-0.5 text-[11px] opacity-80" dir="rtl">
                              {slot.roleAr}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="space-y-1 border-t border-border/60 pt-2.5">
                        <p className="text-sm font-bold text-foreground">{variant.ar}</p>
                        <p className="text-xs leading-relaxed text-muted-foreground">{note}</p>
                      </div>
                    </article>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setTab("practice")}
                className="w-full rounded-2xl bg-primary py-3.5 text-sm font-bold text-primary-foreground transition hover:opacity-90"
              >
                ابدأ التدريب العملي الآن ({totalDrillsCount.toLocaleString("en-US")} جملة) ←
              </button>
            </div>
          )
        )}
      </main>
    </div>
  );
}
