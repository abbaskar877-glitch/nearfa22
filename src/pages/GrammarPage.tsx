import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Gauge,
  MessageSquare,
  RotateCcw,
  Search,
  Square,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import {
  GRAMMAR_LANGUAGES,
  isGrammarLanguageSupported,
  loadLanguageGrammar,
  resolveGrammarLanguage,
} from "../lib/grammar/registry";
import {
  GRAMMAR_LEVELS,
  type GrammarLevelCode,
  type GrammarRule,
  type LanguageGrammarCurriculum,
  useGrammarProgress,
} from "../lib/grammar/types";
import { loadLanguagePronunciation } from "../lib/pronunciation/registry";
import {
  PRONUNCIATION_LEVELS,
  type LanguagePronunciationCurriculum,
  type PronunciationRule,
  type SoundCardItem,
  usePronunciationProgress,
} from "../lib/pronunciation/types";
import { loadLanguageSpeaking } from "../lib/speaking/registry";
import {
  SPEAKING_LEVELS,
  type LanguageSpeakingCurriculum,
  type SpeakingRule,
  useSpeakingProgress,
} from "../lib/speaking/types";
import {
  getLangInfo,
  speak,
  stopAllSpeech,
  usePrefs,
  useSpeechPlayback,
} from "../lib/prefs";
import { cn } from "../lib/utils";

type PageSection = "grammar" | "pronunciation" | "speaking";
type RuleTab = "explain" | "examples" | "mistakes" | "quiz";
type AnyRule = GrammarRule | PronunciationRule | SpeakingRule;
type AnyCurriculum =
  | LanguageGrammarCurriculum
  | LanguagePronunciationCurriculum
  | LanguageSpeakingCurriculum;

const LATIN_SCRIPT_LANGS = new Set([
  "en",
  "en-gb",
  "es",
  "fr",
  "pt",
  "id",
  "de",
  "pcm",
  "tr",
  "vi",
  "sw",
  "tl",
  "pl",
  "ro",
  "nl",
  "sv",
  "ms",
  "uz",
  "az",
  "hu",
  "cs",
  "da",
  "no",
  "fi",
  "zu",
  "so",
  "af",
  "sq",
  "sk",
  "hr",
  "sr",
  "it",
]);

function getRuleCategoryTag(rule: AnyRule): string | undefined {
  if ("categoryTagAr" in rule && typeof rule.categoryTagAr === "string") {
    return rule.categoryTagAr;
  }
  return undefined;
}

function getRuleSoundCards(rule: AnyRule): SoundCardItem[] {
  if ("soundCards" in rule && Array.isArray(rule.soundCards)) {
    return rule.soundCards as SoundCardItem[];
  }
  return [];
}

function extractSpeakableWord(raw: string, lang: string): string {
  let clean = raw.split("→")[0]?.split("·")[0]?.split("/")[0]?.trim() ?? raw.trim();
  clean = clean.replace(/\([^)]*\)/g, "").trim();
  if (!LATIN_SCRIPT_LANGS.has(lang)) {
    const stripped = clean.replace(/\s+[A-Za-zÀ-ÖØ-öø-ÿĀ-žɑɔɛəɪʊʌæœøŋʃʒθðɾɹːˈˌ̃].*$/, "").trim();
    if (stripped.length > 0) {
      clean = stripped;
    }
  }
  return clean || raw.trim();
}

const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

// Matches contiguous non-Arabic foreign words/phrases (Latin, Cyrillic, Greek, CJK, Kana, Hangul, Indic, SE Asian, Georgian, Ethiopic, etc.)
// keeping internal spaces/digits/punctuation and trailing apostrophes (like l', d') intact so BiDi never flips them.
const FOREIGN_RUN_RE =
  /([^\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\s()[\]{}«»""،؛؟+\-=→←·|0-9'’]+(?:[\s'’\-–—/,.:;!؟?~*0-9]+[^\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\s()[\]{}«»""،؛؟+\-=→←·|0-9'’]+)*['’]?)/g;

function hasArabic(text: string): boolean {
  return ARABIC_CHAR_RE.test(text);
}

/**
 * Safely renders mixed Arabic + foreign-script text without BiDi flipping or scrambled parentheses.
 */
function BidiText({
  text,
  targetDir = "ltr",
  className,
}: {
  text: string;
  targetDir?: "ltr" | "rtl";
  className?: string;
}) {
  if (!hasArabic(text)) {
    return (
      <span dir={targetDir} className={cn("inline-block text-start", className)}>
        {text}
      </span>
    );
  }

  const parts = text.split(FOREIGN_RUN_RE);
  return (
    <span dir="rtl" className={className}>
      {parts.map((part, idx) => {
        if (!part) return null;
        const isForeign = !hasArabic(part) && /[^\s\d()[\]{}«»"".,:;!?+\-=→←·|'/]/.test(part);
        if (isForeign) {
          return (
            <bdi
              key={idx}
              dir="ltr"
              className="mx-0.5 inline font-semibold text-foreground"
            >
              {part}
            </bdi>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </span>
  );
}

/**
 * Splits a formula string on top-level ` · ` or ` | ` outside parentheses/brackets.
 */
function splitFormulaSegments(pattern: string): string[] {
  const result: string[] = [];
  let depth = 0;
  let start = 0;

  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === "(" || ch === "[" || ch === "{") {
      depth++;
    } else if (ch === ")" || ch === "]" || ch === "}") {
      depth = Math.max(0, depth - 1);
    } else if (depth === 0) {
      if (pattern.slice(i, i + 3) === " · " || pattern.slice(i, i + 3) === " | ") {
        const piece = pattern.slice(start, i).trim();
        if (piece) result.push(piece);
        start = i + 3;
        i += 2;
      }
    }
  }

  const tail = pattern.slice(start).trim();
  if (tail) result.push(tail);
  return result.length > 0 ? result : [pattern];
}

interface ParsedFormulaSegment {
  kind: "pair" | "pure-target" | "mixed";
  token?: string;
  note?: string;
  raw: string;
}

function parseFormulaSegment(raw: string, targetDir: "ltr" | "rtl"): ParsedFormulaSegment {
  // Check for "foreignToken (Arabic explanation)"
  const pairMatch = raw.match(/^(.+?)\s*\(([^()]+)\)$/);
  if (pairMatch) {
    const main = pairMatch[1].trim();
    const note = pairMatch[2].trim();
    // Split into token + note when note has Arabic and main has non-Arabic foreign symbols/text (or targetDir is rtl and main isn't long prose)
    const noteIsArabic = hasArabic(note);
    const mainHasForeign =
      !/^[\u0600-\u06FF\s+\-=→←/،]+$/.test(main) && main.length <= 42;
    if (noteIsArabic && (mainHasForeign || (targetDir === "rtl" && !main.includes(" ")))) {
      return { kind: "pair", token: main, note, raw };
    }
  }

  if (!hasArabic(raw)) {
    return { kind: "pure-target", raw };
  }

  return { kind: "mixed", raw };
}

function FormulaBlock({
  labelAr,
  pattern,
  targetDir,
}: {
  labelAr: string;
  pattern: string;
  targetDir: "ltr" | "rtl";
}) {
  const segments = useMemo(() => splitFormulaSegments(pattern), [pattern]);
  const parsed = useMemo(
    () => segments.map((s) => parseFormulaSegment(s, targetDir)),
    [segments, targetDir],
  );
  const allPairs = parsed.length > 1 && parsed.every((p) => p.kind === "pair");

  return (
    <div className="py-3.5 first:pt-0 last:pb-0">
      <p className="mb-2 text-xs font-bold text-muted-foreground">{labelAr}</p>

      {allPairs ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {parsed.map((item, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-3 rounded-xl bg-muted/45 px-3.5 py-2.5"
            >
              <span className="text-xs font-medium text-muted-foreground">
                <BidiText text={item.note ?? ""} targetDir={targetDir} />
              </span>
              <bdi
                dir={targetDir}
                className="font-mono text-sm font-bold text-foreground"
              >
                {item.token}
              </bdi>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {parsed.map((item, idx) => {
            if (item.kind === "pair") {
              return (
                <div
                  key={idx}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/45 px-3.5 py-2.5"
                >
                  <span className="text-xs font-medium text-muted-foreground">
                    <BidiText text={item.note ?? ""} targetDir={targetDir} />
                  </span>
                  <bdi
                    dir={targetDir}
                    className="font-mono text-sm font-bold text-foreground"
                  >
                    {item.token}
                  </bdi>
                </div>
              );
            }

            if (item.kind === "pure-target") {
              return (
                <div
                  key={idx}
                  dir={targetDir}
                  className="rounded-xl bg-muted/45 px-3.5 py-2.5 text-start font-mono text-[13px] font-semibold leading-relaxed text-foreground sm:text-sm"
                >
                  {item.raw}
                </div>
              );
            }

            return (
              <div
                key={idx}
                dir="rtl"
                className="rounded-xl bg-muted/45 px-3.5 py-2.5 text-sm font-medium leading-relaxed text-foreground"
              >
                <BidiText text={item.raw} targetDir={targetDir} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function GrammarPage() {
  const [prefs] = usePrefs();
  const speech = useSpeechPlayback();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramSection = searchParams.get("section");
  const initialSection: PageSection =
    paramSection === "pronunciation" || paramSection === "speaking" ? paramSection : "grammar";
  const [activeSection, setActiveSection] = useState<PageSection>(initialSection);

  useEffect(() => {
    const nextParam = searchParams.get("section");
    if (nextParam === "pronunciation" || nextParam === "speaking" || nextParam === "grammar") {
      setActiveSection(nextParam);
    } else if (nextParam === null) {
      setActiveSection("grammar");
    }
  }, [searchParams]);

  const selectedLang = resolveGrammarLanguage(prefs.active);

  const [curriculum, setCurriculum] = useState<AnyCurriculum | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [activeLevel, setActiveLevel] = useState<GrammarLevelCode>("A1");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<"list" | "detail">("list");

  const grammarProgress = useGrammarProgress(selectedLang);
  const pronunciationProgress = usePronunciationProgress(selectedLang);
  const speakingProgress = useSpeakingProgress(selectedLang);
  const activeProgress =
    activeSection === "pronunciation"
      ? pronunciationProgress
      : activeSection === "speaking"
        ? speakingProgress
        : grammarProgress;
  const { masteredIds, quizScores, toggleMastered, saveQuizScore } = activeProgress;

  const activeLevelRef = useRefSafe(activeLevel);

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, []);

  useEffect(() => {
    stopAllSpeech();
  }, [selectedLang, selectedRuleId, activeSection]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    const loader =
      activeSection === "pronunciation"
        ? loadLanguagePronunciation(selectedLang)
        : activeSection === "speaking"
          ? loadLanguageSpeaking(selectedLang)
          : loadLanguageGrammar(selectedLang);

    void loader
      .then((data) => {
        if (cancelled) return;
        setCurriculum(data);
        setLoading(false);
        const firstForLevel =
          data.rules.find((r) => r.level === activeLevelRef.current) ?? data.rules[0] ?? null;
        setSelectedRuleId((prev) => {
          if (prev && data.rules.some((r) => r.id === prev)) return prev;
          return firstForLevel?.id ?? null;
        });
      })
      .catch(() => {
        if (cancelled) return;
        setLoadError(
          activeSection === "pronunciation"
            ? "تعذر تحميل منهج قواعد اللفظ والنطق لهذه اللغة."
            : activeSection === "speaking"
              ? "تعذر تحميل منهج قواعد الكلام والمحادثة لهذه اللغة."
              : "تعذر تحميل منهج قواعد اللغة لهذه اللغة.",
        );
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedLang, activeSection, activeLevelRef]);

  const activeLangMeta = useMemo(
    () => GRAMMAR_LANGUAGES.find((l) => l.code === selectedLang) ?? GRAMMAR_LANGUAGES[0],
    [selectedLang],
  );

  const masteredSet = useMemo(() => new Set(masteredIds), [masteredIds]);

  const levelList =
    activeSection === "pronunciation"
      ? PRONUNCIATION_LEVELS
      : activeSection === "speaking"
        ? SPEAKING_LEVELS
        : GRAMMAR_LEVELS;

  const levelCounts = useMemo(() => {
    const counts: Record<GrammarLevelCode, { total: number; mastered: number }> = {
      A1: { total: 0, mastered: 0 },
      A2: { total: 0, mastered: 0 },
      B1: { total: 0, mastered: 0 },
      B2: { total: 0, mastered: 0 },
      C1: { total: 0, mastered: 0 },
      C2: { total: 0, mastered: 0 },
    };
    if (!curriculum) return counts;
    for (const rule of curriculum.rules) {
      counts[rule.level].total += 1;
      if (masteredSet.has(rule.id)) counts[rule.level].mastered += 1;
    }
    return counts;
  }, [curriculum, masteredSet]);

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const visibleRules = useMemo(() => {
    if (!curriculum) return [];
    if (trimmedQuery) {
      return curriculum.rules.filter((rule) => {
        const categoryTag = getRuleCategoryTag(rule)?.toLowerCase() ?? "";
        return (
          rule.titleAr.toLowerCase().includes(trimmedQuery) ||
          rule.titleTarget.toLowerCase().includes(trimmedQuery) ||
          rule.summaryAr.toLowerCase().includes(trimmedQuery) ||
          categoryTag.includes(trimmedQuery) ||
          rule.level.toLowerCase() === trimmedQuery
        );
      });
    }
    return curriculum.rules.filter((rule) => rule.level === activeLevel);
  }, [curriculum, trimmedQuery, activeLevel]);

  const selectedRule = useMemo(() => {
    if (!visibleRules.length) {
      return curriculum?.rules.find((r) => r.id === selectedRuleId) ?? null;
    }
    return visibleRules.find((r) => r.id === selectedRuleId) ?? visibleRules[0];
  }, [visibleRules, curriculum, selectedRuleId]);

  const selectedRuleIndex = useMemo(() => {
    if (!selectedRule) return -1;
    return visibleRules.findIndex((r) => r.id === selectedRule.id);
  }, [visibleRules, selectedRule]);

  const activeLevelInfo = useMemo(
    () => levelList.find((l) => l.code === activeLevel) ?? levelList[0],
    [levelList, activeLevel],
  );

  const showFallbackNote = !isGrammarLanguageSupported(prefs.active);
  const activePrefsLangInfo = getLangInfo(prefs.active);

  const handleSwitchSection = (nextSection: PageSection) => {
    if (nextSection === activeSection) return;
    stopAllSpeech();
    setActiveSection(nextSection);
    setSearchQuery("");
    setSelectedRuleId(null);
    setMobileView("list");
    const nextParams = new URLSearchParams(searchParams);
    if (nextSection === "pronunciation" || nextSection === "speaking") {
      nextParams.set("section", nextSection);
    } else {
      nextParams.delete("section");
    }
    setSearchParams(nextParams, { replace: true });
  };

  const handleSelectLevel = (code: GrammarLevelCode) => {
    setActiveLevel(code);
    setSearchQuery("");
    if (curriculum) {
      const first = curriculum.rules.find((r) => r.level === code);
      if (first) setSelectedRuleId(first.id);
    }
    setMobileView("list");
  };

  const handleSelectRule = (ruleId: string) => {
    setSelectedRuleId(ruleId);
    setMobileView("detail");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handlePrevNextRule = (direction: -1 | 1) => {
    if (selectedRuleIndex < 0) return;
    const target = visibleRules[selectedRuleIndex + direction];
    if (!target) return;
    setSelectedRuleId(target.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const totalRulesCount =
    curriculum?.rules.length ??
    (activeSection === "pronunciation" ? 22 : activeSection === "speaking" ? 12 : 42);
  const totalMasteredCount = curriculum
    ? curriculum.rules.filter((r) => masteredSet.has(r.id)).length
    : 0;

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Compact Sticky Header (<= 56px) */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 lg:px-6">
          {/* Mobile Detail Back Button vs Normal Home Back */}
          <div className="flex min-w-0 items-center gap-2.5">
            {mobileView === "detail" ? (
              <button
                type="button"
                onClick={() => {
                  setMobileView("list");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                aria-label="العودة لقائمة القواعد"
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl px-2 text-sm font-semibold text-foreground transition hover:bg-muted lg:hidden"
              >
                <ArrowRight className="size-4" />
                <span>القائمة</span>
              </button>
            ) : null}

            <Link
              to="/"
              aria-label="العودة للرئيسية"
              className={cn(
                "grid size-10 shrink-0 place-items-center rounded-xl text-foreground transition hover:bg-muted active:scale-95",
                mobileView === "detail" && "hidden lg:grid",
              )}
            >
              <ArrowRight className="size-5" />
            </Link>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold leading-tight sm:text-lg">
                  {activeSection === "pronunciation"
                    ? "قواعد اللفظ والنطق"
                    : activeSection === "speaking"
                      ? "قواعد الكلام"
                      : "قواعد اللغة"}
                </h1>
                <span className="font-display text-xs text-muted-foreground tabular-nums">
                  · {totalMasteredCount}/{totalRulesCount}
                </span>
              </div>
            </div>
          </div>

          <div className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-muted-foreground">
            <span aria-hidden="true" className="text-sm leading-none">
              {activeLangMeta.flag}
            </span>
            <span className="max-w-[125px] truncate sm:max-w-none">
              {activeLangMeta.nameAr}
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-24 pt-4 lg:px-6">
        {/* Top Separated 3-Pillar Section Switcher: قواعد اللغة vs قواعد اللفظ والنطق vs قواعد الكلام */}
        <section
          aria-label="أقسام القواعد"
          className={cn(
            "mb-4",
            mobileView === "detail" ? "hidden lg:block" : "block",
          )}
        >
          <div
            role="tablist"
            aria-label="اختيار قسم القواعد"
            className="surface grid grid-cols-3 gap-1.5 rounded-2xl p-1.5 sm:gap-2"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeSection === "grammar"}
              onClick={() => handleSwitchSection("grammar")}
              className={cn(
                "flex min-h-[54px] flex-col items-start justify-between gap-1 rounded-xl px-2.5 py-2 text-start transition active:scale-[0.99] sm:min-h-[52px] sm:flex-row sm:items-center sm:gap-2 sm:px-3.5 sm:py-2.5",
                activeSection === "grammar"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-foreground hover:bg-muted/60",
              )}
            >
              <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <BookOpen className="size-3.5 shrink-0 sm:size-4" />
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-bold sm:text-sm">
                    قواعد اللغة
                  </span>
                  <span
                    className={cn(
                      "hidden truncate text-[11px] md:block",
                      activeSection === "grammar"
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground",
                    )}
                  >
                    التراكيب والأزمنة والتصريف
                  </span>
                </span>
              </span>
              <span
                className={cn(
                  "shrink-0 font-display text-[10px] font-bold tabular-nums sm:text-[11px]",
                  activeSection === "grammar"
                    ? "text-primary-foreground/90"
                    : "text-muted-foreground",
                )}
              >
                {grammarProgress.masteredIds.length} مُتقَنة
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeSection === "pronunciation"}
              onClick={() => handleSwitchSection("pronunciation")}
              className={cn(
                "flex min-h-[54px] flex-col items-start justify-between gap-1 rounded-xl px-2.5 py-2 text-start transition active:scale-[0.99] sm:min-h-[52px] sm:flex-row sm:items-center sm:gap-2 sm:px-3.5 sm:py-2.5",
                activeSection === "pronunciation"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-foreground hover:bg-muted/60",
              )}
            >
              <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <Volume2 className="size-3.5 shrink-0 sm:size-4" />
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-bold sm:text-sm">
                    قواعد اللفظ
                  </span>
                  <span
                    className={cn(
                      "hidden truncate text-[11px] md:block",
                      activeSection === "pronunciation"
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground",
                    )}
                  >
                    المخارج، النبر، الصوائت والوصل
                  </span>
                </span>
              </span>
              <span
                className={cn(
                  "shrink-0 font-display text-[10px] font-bold tabular-nums sm:text-[11px]",
                  activeSection === "pronunciation"
                    ? "text-primary-foreground/90"
                    : "text-muted-foreground",
                )}
              >
                {pronunciationProgress.masteredIds.length} مُتقَنة
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeSection === "speaking"}
              onClick={() => handleSwitchSection("speaking")}
              className={cn(
                "flex min-h-[54px] flex-col items-start justify-between gap-1 rounded-xl px-2.5 py-2 text-start transition active:scale-[0.99] sm:min-h-[52px] sm:flex-row sm:items-center sm:gap-2 sm:px-3.5 sm:py-2.5",
                activeSection === "speaking"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-foreground hover:bg-muted/60",
              )}
            >
              <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                <MessageSquare className="size-3.5 shrink-0 sm:size-4" />
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-bold sm:text-sm">
                    قواعد الكلام
                  </span>
                  <span
                    className={cn(
                      "hidden truncate text-[11px] md:block",
                      activeSection === "speaking"
                        ? "text-primary-foreground/80"
                        : "text-muted-foreground",
                    )}
                  >
                    المحادثة واللباقة والأسلوب اليومي
                  </span>
                </span>
              </span>
              <span
                className={cn(
                  "shrink-0 font-display text-[10px] font-bold tabular-nums sm:text-[11px]",
                  activeSection === "speaking"
                    ? "text-primary-foreground/90"
                    : "text-muted-foreground",
                )}
              >
                {speakingProgress.masteredIds.length} مُتقَنة
              </span>
            </button>
          </div>
        </section>

        {showFallbackNote && (
          <p className="mb-3 text-xs text-muted-foreground">
            منهج {activePrefsLangInfo.name} غير مضاف بعد — نعرض حالياً منهج{" "}
            {activeLangMeta.nameAr}.
          </p>
        )}

        {/* CEFR Level Selector + Search (hidden in mobile detail view to eliminate visual clutter) */}
        <section
          aria-label="مستويات القواعد والبحث"
          className={cn(
            "space-y-3",
            mobileView === "detail" ? "hidden lg:block" : "block",
          )}
        >
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {levelList.map((lvl) => {
              const isSelected = !trimmedQuery && activeLevel === lvl.code;
              const stats = levelCounts[lvl.code];
              return (
                <button
                  key={lvl.code}
                  type="button"
                  onClick={() => handleSelectLevel(lvl.code)}
                  aria-pressed={isSelected}
                  className={cn(
                    "inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs transition active:scale-[0.98]",
                    isSelected
                      ? "border-primary bg-primary font-bold text-primary-foreground"
                      : "border-border bg-card font-medium text-foreground hover:bg-muted/70",
                  )}
                >
                  <span className="font-display tracking-wide">{lvl.code}</span>
                  <span>{lvl.nameAr}</span>
                  <span
                    className={cn(
                      "font-display text-[11px] tabular-nums",
                      isSelected ? "text-primary-foreground/85" : "text-muted-foreground",
                    )}
                  >
                    {stats.mastered}/{stats.total}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-medium text-muted-foreground">
              {trimmedQuery ? (
                <span className="tabular-nums">
                  نتائج البحث: {visibleRules.length} قاعدة
                </span>
              ) : (
                <>
                  <span className="font-display font-bold text-foreground">
                    {activeLevelInfo.code}
                  </span>{" "}
                  · {activeLevelInfo.subtitleAr}
                </>
              )}
            </p>

            <div className="relative w-full sm:w-72">
              <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  activeSection === "pronunciation"
                    ? "ابحث في قواعد اللفظ والنطق (الحروف المركبة، النبر)..."
                    : activeSection === "speaking"
                      ? "ابحث في قواعد الكلام (التحية، اللباقة، إدارة الحوار)..."
                      : "ابحث عن قاعدة (مثال: الماضي، الأدوات، الضمائر)..."
                }
                aria-label={
                  activeSection === "pronunciation"
                    ? "ابحث في قواعد اللفظ والنطق"
                    : activeSection === "speaking"
                      ? "ابحث في قواعد الكلام"
                      : "ابحث في قواعد اللغة"
                }
                className="h-11 w-full rounded-xl border border-input bg-card pe-9 ps-9 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="مسح البحث"
                  className="absolute end-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Main Workspace */}
        {loading ? (
          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[300px_1fr]">
            <div className="surface h-64 animate-pulse rounded-2xl" />
            <div className="surface h-96 animate-pulse rounded-2xl" />
          </div>
        ) : loadError || !curriculum ? (
          <div className="surface mt-4 rounded-2xl p-6 text-center">
            <p className="text-sm font-semibold text-foreground">
              {loadError ?? "تعذر تحميل المحتوى."}
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 items-start gap-6 lg:grid-cols-[300px_1fr]">
            {/* Calm Rule List */}
            <aside
              aria-label={
                activeSection === "pronunciation"
                  ? "قائمة قواعد اللفظ والنطق"
                  : activeSection === "speaking"
                    ? "قائمة قواعد الكلام"
                    : "قائمة قواعد اللغة"
              }
              className={cn(
                "surface overflow-hidden rounded-2xl",
                mobileView === "detail" ? "hidden lg:block" : "block",
              )}
            >
              {visibleRules.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <BookOpen className="mx-auto size-6 text-muted-foreground" />
                  <p className="mt-2 text-sm font-semibold">لا توجد قاعدة مطابقة</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    جرّب كلمة بحث أبسط أو اختر مستوى آخر.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {visibleRules.map((rule, idx) => {
                    const isActive = selectedRule?.id === rule.id;
                    const isMastered = masteredSet.has(rule.id);
                    const indexLabel = String(idx + 1).padStart(2, "0");
                    const categoryTag = getRuleCategoryTag(rule);

                    return (
                      <li key={rule.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectRule(rule.id)}
                          aria-current={isActive ? "true" : undefined}
                          className={cn(
                            "flex min-h-[62px] w-full items-center gap-3 px-4 py-3.5 text-start transition hover:bg-muted/45",
                            isActive && "bg-muted/75",
                          )}
                        >
                          <span className="shrink-0 font-display text-xs font-bold text-muted-foreground tabular-nums">
                            {trimmedQuery ? `${rule.level}·${indexLabel}` : indexLabel}
                          </span>

                          <span className="min-w-0 flex-1">
                            {categoryTag && (
                              <span className="mb-1 inline-block rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                                {categoryTag}
                              </span>
                            )}
                            <span className="block text-sm font-bold leading-snug text-foreground">
                              {rule.titleAr}
                            </span>
                            <span className="mt-0.5 block truncate text-xs font-medium text-muted-foreground">
                              <bdi dir={curriculum.dir}>{rule.titleTarget}</bdi>
                            </span>
                          </span>

                          <span className="shrink-0">
                            {isMastered ? (
                              <CheckCircle2
                                aria-label="قاعدة مُتقَنة"
                                className="size-4 text-primary"
                              />
                            ) : (
                              <ChevronLeft className="size-4 text-muted-foreground/60 lg:hidden" />
                            )}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>

            {/* Focused Step-by-Step Rule Reading Stage */}
            <section
              aria-label="تفاصيل القاعدة"
              className={cn(mobileView === "list" ? "hidden lg:block" : "block")}
            >
              {selectedRule ? (
                <RuleDetailPanel
                  key={`${curriculum.lang}:${selectedRule.id}`}
                  rule={selectedRule}
                  curriculum={curriculum}
                  ruleOrder={selectedRuleIndex >= 0 ? selectedRuleIndex + 1 : 1}
                  totalInView={visibleRules.length || 1}
                  isMastered={masteredSet.has(selectedRule.id)}
                  bestScore={quizScores[selectedRule.id]}
                  onToggleMastered={() => toggleMastered(selectedRule.id)}
                  onSaveQuizScore={(pct) => saveQuizScore(selectedRule.id, pct, true)}
                  speechActiveKey={speech.activeKey}
                  speechPlaying={speech.isPlaying}
                  canGoPrev={selectedRuleIndex > 0}
                  canGoNext={
                    selectedRuleIndex >= 0 && selectedRuleIndex < visibleRules.length - 1
                  }
                  onPrev={() => handlePrevNextRule(-1)}
                  onNext={() => handlePrevNextRule(1)}
                />
              ) : (
                <div className="surface rounded-2xl p-8 text-center">
                  <p className="text-sm text-muted-foreground">
                    اختر قاعدة من القائمة لعرض الشرح والأمثلة والتدريب.
                  </p>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

function useRefSafe<T>(val: T) {
  const [refObj] = useState(() => ({ current: val }));
  refObj.current = val;
  return refObj;
}

function RuleDetailPanel({
  rule,
  curriculum,
  ruleOrder,
  totalInView,
  isMastered,
  bestScore,
  onToggleMastered,
  onSaveQuizScore,
  speechActiveKey,
  speechPlaying,
  canGoPrev,
  canGoNext,
  onPrev,
  onNext,
}: {
  rule: AnyRule;
  curriculum: AnyCurriculum;
  ruleOrder: number;
  totalInView: number;
  isMastered: boolean;
  bestScore: number | undefined;
  onToggleMastered: () => void;
  onSaveQuizScore: (pct: number) => void;
  speechActiveKey: string | null;
  speechPlaying: boolean;
  canGoPrev: boolean;
  canGoNext: boolean;
  onPrev: () => void;
  onNext: () => void;
}) {
  const [activeTab, setActiveTab] = useState<RuleTab>("explain");
  const categoryTagAr = getRuleCategoryTag(rule);
  const soundCards = getRuleSoundCards(rule);

  const tabs = useMemo(() => {
    const list: Array<{ id: RuleTab; label: string }> = [
      { id: "explain", label: "الفهم والشرح" },
    ];
    if (rule.examples.length > 0) {
      list.push({ id: "examples", label: `أمثلة (${rule.examples.length})` });
    }
    if (rule.mistakes.length > 0) {
      list.push({ id: "mistakes", label: `أخطاء (${rule.mistakes.length})` });
    }
    if (rule.quiz.length > 0) {
      list.push({ id: "quiz", label: `اختبار (${rule.quiz.length})` });
    }
    return list;
  }, [rule.examples.length, rule.mistakes.length, rule.quiz.length]);

  const currentTabIndex = tabs.findIndex((t) => t.id === activeTab);
  const nextTab =
    currentTabIndex >= 0 && currentTabIndex < tabs.length - 1
      ? tabs[currentTabIndex + 1]
      : null;

  const switchTab = (tab: RuleTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <article className="surface overflow-hidden rounded-2xl">
      {/* 1. Clean Rule Header — zero clipping, aligned start edge, concise plain idea */}
      <header className="border-b border-border p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-display text-xs font-semibold text-muted-foreground tabular-nums">
              {rule.level}
              {categoryTagAr ? ` · ${categoryTagAr}` : ""} · القاعدة{" "}
              {String(ruleOrder).padStart(2, "0")} من{" "}
              {String(totalInView).padStart(2, "0")}
              {bestScore !== undefined ? ` · نتيجتك ${bestScore}%` : ""}
            </p>
            <h2 className="mt-1.5 text-xl font-bold leading-snug text-foreground sm:text-2xl">
              {rule.titleAr}
            </h2>
            <p className="mt-1 text-start text-sm font-medium text-muted-foreground">
              <bdi dir={curriculum.dir}>{rule.titleTarget}</bdi>
            </p>
          </div>

          <button
            type="button"
            onClick={onToggleMastered}
            aria-pressed={isMastered}
            className={cn(
              "inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition active:scale-[0.98]",
              isMastered
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-muted/60 text-foreground hover:bg-muted",
            )}
          >
            <CheckCircle2 className="size-4" />
            <span>{isMastered ? "تم الإتقان" : "تحديد كمُتقَنة"}</span>
          </button>
        </div>

        {/* One clear sentence explaining what this rule does */}
        <div className="mt-4 rounded-xl bg-muted/40 px-4 py-3">
          <p className="text-[11px] font-bold text-muted-foreground">الفكرة ببساطة</p>
          <p className="mt-1 text-sm leading-relaxed text-foreground">
            <BidiText text={rule.summaryAr} targetDir={curriculum.dir} />
          </p>
        </div>

        {/* Focused 4-Step Segmented Tabs */}
        <div
          role="tablist"
          aria-label="أقسام القاعدة"
          className="no-scrollbar mt-4 flex items-center gap-1.5 overflow-x-auto rounded-xl bg-muted/55 p-1"
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "min-h-[40px] flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition",
                  selected
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* 2. Focused Tab Body — only ONE clear section at a time */}
      <div className="p-5 sm:p-6">
        {activeTab === "explain" && (
          <div className="space-y-7">
            {/* Interactive Pronunciation Sound & Digraph Cards */}
            {soundCards.length > 0 && (
              <section aria-label="بطاقات النطق التفاعلية">
                <h3 className="mb-3 text-sm font-bold text-foreground">
                  الأصوات والحروف المركبة — استمع وقارن
                </h3>
                <div
                  className={cn(
                    "grid grid-cols-1 gap-3",
                    soundCards.length > 1 && "sm:grid-cols-2",
                  )}
                >
                  {soundCards.map((card, idx) => {
                    const sampleSpeak = extractSpeakableWord(
                      card.sampleWord,
                      curriculum.lang,
                    );
                    const sampleNormKey = `${rule.id}:sc:${idx}:norm`;
                    const sampleSlowKey = `${rule.id}:sc:${idx}:slow`;
                    const isSampleNormPlaying =
                      speechPlaying && speechActiveKey === sampleNormKey;
                    const isSampleSlowPlaying =
                      speechPlaying && speechActiveKey === sampleSlowKey;

                    const contrastSpeak = card.contrastWord
                      ? extractSpeakableWord(card.contrastWord, curriculum.lang)
                      : "";
                    const contrastKey = `${rule.id}:sc:${idx}:contrast`;
                    const isContrastPlaying =
                      speechPlaying && speechActiveKey === contrastKey;

                    return (
                      <div
                        key={idx}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-muted/30 p-3.5"
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <bdi
                              dir={curriculum.dir}
                              className="text-base font-extrabold text-foreground"
                            >
                              {card.grapheme}
                            </bdi>
                            <span
                              dir="ltr"
                              className="rounded-md bg-card px-2 py-0.5 font-mono text-xs font-semibold text-primary"
                            >
                              {card.ipa}
                            </span>
                          </div>

                          <p className="text-xs leading-relaxed text-muted-foreground">
                            <BidiText
                              text={card.arabicApprox}
                              targetDir={curriculum.dir}
                            />
                          </p>
                        </div>

                        <div className="space-y-2 border-t border-border/70 pt-2.5">
                          {/* Primary sample word + audio controls */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p
                                dir={curriculum.dir}
                                className="truncate text-start text-sm font-bold text-foreground"
                              >
                                {card.sampleWord}
                              </p>
                              <p className="truncate text-[11px] text-muted-foreground">
                                {card.sampleMeaningAr}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  if (isSampleNormPlaying) stopAllSpeech();
                                  else
                                    speak(
                                      sampleSpeak,
                                      curriculum.lang,
                                      0.9,
                                      sampleNormKey,
                                    );
                                }}
                                aria-label={
                                  isSampleNormPlaying
                                    ? "إيقاف النطق"
                                    : `استمع: ${sampleSpeak}`
                                }
                                className={cn(
                                  "grid size-8 place-items-center rounded-lg border transition active:scale-95",
                                  isSampleNormPlaying
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-card text-foreground hover:bg-muted",
                                )}
                              >
                                {isSampleNormPlaying ? (
                                  <Square className="size-3.5 fill-current" />
                                ) : (
                                  <Volume2 className="size-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isSampleSlowPlaying) stopAllSpeech();
                                  else
                                    speak(
                                      sampleSpeak,
                                      curriculum.lang,
                                      0.65,
                                      sampleSlowKey,
                                    );
                                }}
                                aria-label={
                                  isSampleSlowPlaying
                                    ? "إيقاف النطق البطيء"
                                    : `استمع ببطء: ${sampleSpeak}`
                                }
                                title="نطق بطيء"
                                className={cn(
                                  "grid size-8 place-items-center rounded-lg border transition active:scale-95",
                                  isSampleSlowPlaying
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                                )}
                              >
                                {isSampleSlowPlaying ? (
                                  <Square className="size-3.5 fill-current" />
                                ) : (
                                  <Gauge className="size-3.5" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Optional contrast word for side-by-side comparison */}
                          {card.contrastWord && (
                            <div className="flex items-center justify-between gap-2 rounded-lg bg-card/85 px-2.5 py-1.5">
                              <div className="min-w-0">
                                <p
                                  dir={curriculum.dir}
                                  className="truncate text-start text-xs font-bold text-foreground"
                                >
                                  {card.contrastWord}
                                </p>
                                {card.contrastMeaningAr && (
                                  <p className="truncate text-[11px] text-muted-foreground">
                                    {card.contrastMeaningAr}
                                  </p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isContrastPlaying) stopAllSpeech();
                                  else
                                    speak(
                                      contrastSpeak,
                                      curriculum.lang,
                                      0.85,
                                      contrastKey,
                                    );
                                }}
                                aria-label={
                                  isContrastPlaying
                                    ? "إيقاف المقارنة"
                                    : `استمع للمقارنة: ${contrastSpeak}`
                                }
                                className={cn(
                                  "grid size-7 shrink-0 place-items-center rounded-md border transition active:scale-95",
                                  isContrastPlaying
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-muted/40 text-foreground hover:bg-muted",
                                )}
                              >
                                {isContrastPlaying ? (
                                  <Square className="size-3 fill-current" />
                                ) : (
                                  <Volume2 className="size-3" />
                                )}
                              </button>
                            </div>
                          )}

                          {card.noteAr && (
                            <p className="text-[11px] leading-relaxed text-muted-foreground">
                              <BidiText text={card.noteAr} targetDir={curriculum.dir} />
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Step-by-step BiDi-safe Formulas */}
            {rule.formulas.length > 0 && (
              <section
                aria-label="القاعدة والتركيب"
                className={cn(soundCards.length > 0 && "border-t border-border pt-6")}
              >
                <h3 className="mb-3 text-sm font-bold text-foreground">
                  القاعدة والتركيب
                </h3>
                <div className="divide-y divide-border">
                  {rule.formulas.map((f, i) => (
                    <FormulaBlock
                      key={i}
                      labelAr={f.labelAr}
                      pattern={f.pattern}
                      targetDir={curriculum.dir}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Calm Numbered Explanation */}
            {rule.explanationAr.length > 0 && (
              <section aria-label="الشرح المبسط" className="border-t border-border pt-6">
                <h3 className="mb-3.5 text-sm font-bold text-foreground">
                  الشرح المبسط
                </h3>
                <ol className="space-y-3.5">
                  {rule.explanationAr.map((para, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-[15px] leading-[1.85] text-foreground/95"
                    >
                      <span className="mt-1 grid size-6 shrink-0 place-items-center rounded-full bg-muted font-display text-xs font-bold text-foreground tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <BidiText text={para} targetDir={curriculum.dir} />
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Clean Reference Table */}
            {rule.table && (
              <section aria-label={rule.table.titleAr} className="border-t border-border pt-6">
                <h3 className="mb-3 text-sm font-bold text-foreground">
                  {rule.table.titleAr}
                </h3>
                <div className="overflow-x-auto rounded-xl border border-border">
                  <table className="w-full min-w-[400px] border-collapse text-start text-xs sm:text-[13px]">
                    <thead className="bg-muted/60 text-foreground">
                      <tr className="border-b border-border">
                        {rule.table.headers.map((header, i) => (
                          <th key={i} className="px-3.5 py-2.5 text-start font-bold">
                            <BidiText text={header} targetDir={curriculum.dir} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border bg-card">
                      {rule.table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-muted/30">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={cn(
                                "px-3.5 py-2.5 align-top leading-relaxed",
                                cIdx === 0
                                  ? "font-semibold text-foreground"
                                  : "text-foreground/90",
                              )}
                            >
                              <BidiText text={cell} targetDir={curriculum.dir} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}

        {activeTab === "examples" && (
          <div className="divide-y divide-border">
            {rule.examples.map((ex, idx) => {
              const normalKey = `${rule.id}:ex:${idx}:norm`;
              const slowKey = `${rule.id}:ex:${idx}:slow`;
              const isNormalPlaying = speechPlaying && speechActiveKey === normalKey;
              const isSlowPlaying = speechPlaying && speechActiveKey === slowKey;

              return (
                <div key={idx} className="space-y-3 py-4 first:pt-0 last:pb-0">
                  <div className="space-y-1.5">
                    <p
                      dir={curriculum.dir}
                      className="text-start text-base font-bold leading-relaxed text-foreground sm:text-lg"
                    >
                      {ex.target}
                    </p>
                    {ex.phonetic && (
                      <p dir="ltr" className="text-start font-mono text-xs text-muted-foreground">
                        {ex.phonetic}
                      </p>
                    )}
                    <p className="text-sm leading-relaxed text-foreground/90">{ex.ar}</p>
                    {ex.noteAr && (
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        ملاحظة: <BidiText text={ex.noteAr} targetDir={curriculum.dir} />
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (isNormalPlaying) stopAllSpeech();
                        else speak(ex.target, curriculum.lang, 0.9, normalKey);
                      }}
                      aria-label={isNormalPlaying ? "إيقاف النطق" : `استمع: ${ex.target}`}
                      className={cn(
                        "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition active:scale-95",
                        isNormalPlaying
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-muted/60 text-foreground hover:bg-muted",
                      )}
                    >
                      {isNormalPlaying ? (
                        <Square className="size-3.5 fill-current" />
                      ) : (
                        <Volume2 className="size-4" />
                      )}
                      <span>{isNormalPlaying ? "إيقاف" : "استماع"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (isSlowPlaying) stopAllSpeech();
                        else speak(ex.target, curriculum.lang, 0.68, slowKey);
                      }}
                      aria-label={
                        isSlowPlaying ? "إيقاف النطق البطيء" : `استمع ببطء: ${ex.target}`
                      }
                      className={cn(
                        "inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition active:scale-95",
                        isSlowPlaying
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {isSlowPlaying ? (
                        <Square className="size-3.5 fill-current" />
                      ) : (
                        <Gauge className="size-4" />
                      )}
                      <span>نطق بطيء</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "mistakes" && (
          <div className="divide-y divide-border">
            {rule.mistakes.map((m, idx) => {
              const canSpeakRight =
                !hasArabic(m.right) && m.right.trim().length > 0 && m.right.length <= 60;
              const rightText = canSpeakRight
                ? extractSpeakableWord(m.right, curriculum.lang)
                : "";
              const rightKey = `${rule.id}:err:${idx}`;
              const isRightPlaying = speechPlaying && speechActiveKey === rightKey;

              return (
                <div key={idx} className="space-y-3 py-4 first:pt-0 last:pb-0">
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl bg-destructive/8 p-3.5">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-destructive">
                        <XCircle className="size-4 shrink-0" />
                        <span>خطأ شائع (لا تقل)</span>
                      </div>
                      <p
                        dir={curriculum.dir}
                        className="mt-1.5 text-start text-sm font-medium text-foreground line-through decoration-destructive/60"
                      >
                        <BidiText text={m.wrong} targetDir={curriculum.dir} />
                      </p>
                    </div>

                    <div className="rounded-xl bg-primary/8 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
                          <CheckCircle2 className="size-4 shrink-0" />
                          <span>الصحيح (قل)</span>
                        </div>
                        {canSpeakRight && rightText && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isRightPlaying) stopAllSpeech();
                              else speak(rightText, curriculum.lang, 0.85, rightKey);
                            }}
                            aria-label={
                              isRightPlaying ? "إيقاف النطق" : `استمع للصواب: ${rightText}`
                            }
                            className={cn(
                              "grid size-7 place-items-center rounded-lg border transition active:scale-95",
                              isRightPlaying
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-card text-foreground hover:bg-muted",
                            )}
                          >
                            {isRightPlaying ? (
                              <Square className="size-3 fill-current" />
                            ) : (
                              <Volume2 className="size-3" />
                            )}
                          </button>
                        )}
                      </div>
                      <p
                        dir={curriculum.dir}
                        className="mt-1.5 text-start text-sm font-bold text-foreground"
                      >
                        <BidiText text={m.right} targetDir={curriculum.dir} />
                      </p>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-muted-foreground">
                    <span className="font-semibold text-foreground">السبب: </span>
                    <BidiText text={m.whyAr} targetDir={curriculum.dir} />
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === "quiz" && (
          <RuleMiniQuiz
            rule={rule}
            targetDir={curriculum.dir}
            onComplete={onSaveQuizScore}
          />
        )}

        {/* Single Clear Next-Step Action inside the focused view */}
        {nextTab && (
          <div className="mt-7 border-t border-border pt-5">
            <button
              type="button"
              onClick={() => switchTab(nextTab.id)}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:opacity-95 active:scale-[0.99]"
            >
              <span>الخطوة التالية: {nextTab.label}</span>
              <ArrowLeft className="size-4" />
            </button>
          </div>
        )}
      </div>

      {/* 3. Previous / Next Rule Navigation */}
      <footer className="flex items-center justify-between gap-3 border-t border-border bg-muted/25 px-5 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={onPrev}
          disabled={!canGoPrev}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="size-4" />
          <span>القاعدة السابقة</span>
        </button>

        <button
          type="button"
          onClick={onNext}
          disabled={!canGoNext}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-card px-3.5 text-xs font-semibold text-foreground transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>القاعدة التالية</span>
          <ChevronLeft className="size-4" />
        </button>
      </footer>
    </article>
  );
}

function RuleMiniQuiz({
  rule,
  targetDir,
  onComplete,
}: {
  rule: AnyRule;
  targetDir: "ltr" | "rtl";
  onComplete: (pct: number) => void;
}) {
  const [questionIdx, setQuestionIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const items = rule.quiz;
  const current = items[questionIdx];

  const handleChoose = (optIdx: number) => {
    if (selectedOption !== null || !current) return;
    setSelectedOption(optIdx);
    const isCorrect = optIdx === current.answerIndex;
    const nextCorrect = isCorrect ? correctCount + 1 : correctCount;
    if (isCorrect) setCorrectCount(nextCorrect);

    if (questionIdx === items.length - 1) {
      const pct = Math.round((nextCorrect / items.length) * 100);
      onComplete(pct);
    }
  };

  const handleAdvance = () => {
    if (questionIdx < items.length - 1) {
      setQuestionIdx((i) => i + 1);
      setSelectedOption(null);
    } else {
      setFinished(true);
    }
  };

  const handleReset = () => {
    setQuestionIdx(0);
    setSelectedOption(null);
    setCorrectCount(0);
    setFinished(false);
  };

  if (finished) {
    const pct = Math.round((correctCount / items.length) * 100);
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-foreground">نتيجة التدريب</h3>
          <span className="font-display text-sm font-bold text-foreground tabular-nums">
            {correctCount} / {items.length} ({pct}%)
          </span>
        </div>

        <div className="rounded-xl bg-muted/45 p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-foreground">
            <CheckCircle2 className="size-4 shrink-0 text-primary" />
            <span>
              {pct >= 66
                ? "ممتاز! تم تثبيت فهمك للقاعدة وتحديدها كمُتقَنة."
                : "محاولة جيدة — راجع الشرح والأمثلة وأعد التدريب."}
            </span>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="mt-3 inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-border bg-card px-4 text-xs font-semibold text-foreground transition hover:bg-muted"
          >
            <RotateCcw className="size-3.5" />
            <span>إعادة التدريب</span>
          </button>
        </div>
      </div>
    );
  }

  if (!current) return null;

  const isAnswered = selectedOption !== null;
  const isCorrect = selectedOption === current.answerIndex;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-foreground">اختبر فهمك</h3>
        <span className="font-display text-xs font-semibold text-muted-foreground tabular-nums">
          السؤال {questionIdx + 1} من {items.length}
        </span>
      </div>

      <p className="text-[15px] font-bold leading-snug text-foreground">
        <BidiText text={current.promptAr} targetDir={targetDir} />
      </p>

      {current.promptTarget && (
        <p
          dir={hasArabic(current.promptTarget) ? "rtl" : targetDir}
          className="rounded-xl bg-muted/45 px-4 py-3 text-start text-base font-semibold text-foreground"
        >
          <BidiText text={current.promptTarget} targetDir={targetDir} />
        </p>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {current.options.map((option, optIdx) => {
          const isThisSelected = selectedOption === optIdx;
          const isThisCorrect = optIdx === current.answerIndex;

          return (
            <button
              key={optIdx}
              type="button"
              disabled={isAnswered}
              onClick={() => handleChoose(optIdx)}
              dir="auto"
              className={cn(
                "flex min-h-[48px] items-center justify-between gap-2 rounded-xl border px-4 py-3 text-start text-sm font-semibold transition",
                !isAnswered &&
                  "border-border bg-card text-foreground hover:bg-muted/60 active:scale-[0.99]",
                isAnswered &&
                  isThisCorrect &&
                  "border-primary bg-primary/10 text-foreground",
                isAnswered &&
                  isThisSelected &&
                  !isThisCorrect &&
                  "border-destructive bg-destructive/10 text-foreground",
                isAnswered &&
                  !isThisSelected &&
                  !isThisCorrect &&
                  "border-border bg-card/60 text-muted-foreground opacity-65",
              )}
            >
              <span className="min-w-0 flex-1">{option}</span>
              {isAnswered && isThisCorrect && (
                <CheckCircle2 className="size-4 shrink-0 text-primary" />
              )}
              {isAnswered && isThisSelected && !isThisCorrect && (
                <XCircle className="size-4 shrink-0 text-destructive" />
              )}
            </button>
          );
        })}
      </div>

      {isAnswered && (
        <div className="space-y-3 rounded-xl bg-muted/50 p-4">
          <div className="flex items-center gap-2 text-xs font-bold">
            {isCorrect ? (
              <>
                <CheckCircle2 className="size-4 shrink-0 text-primary" />
                <span className="text-primary">إجابة صحيحة</span>
              </>
            ) : (
              <>
                <XCircle className="size-4 shrink-0 text-destructive" />
                <span className="text-destructive">إجابة غير دقيقة</span>
              </>
            )}
          </div>
          <p className="text-sm leading-relaxed text-foreground/90">
            <BidiText text={current.explanationAr} targetDir={targetDir} />
          </p>
          <button
            type="button"
            onClick={handleAdvance}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition hover:opacity-95"
          >
            <span>
              {questionIdx < items.length - 1 ? "السؤال التالي" : "عرض النتيجة"}
            </span>
            <ArrowLeft className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}


