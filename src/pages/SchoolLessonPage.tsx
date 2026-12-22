import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  BookOpen,
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  ListChecks,
  RefreshCcw,
  Volume2,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import type {
  SchoolActivityUnit,
  SchoolEssay,
  SchoolGrade,
  SchoolLesson,
  SchoolPassageStory,
  SchoolUnit,
} from "../../server/schoolData";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import {
  CheckProgressControls,
  EssayReaderCard,
  PassageStoryCard,
} from "../components/SchoolResourceCards";
import { Button } from "../components/ui/button";
import { speak, usePrefs } from "../lib/prefs";
import { emitNiEvent } from "../lib/niCompanion";
import { RTL_LANGS } from "../lib/questions";
import { normalizeReviewTarget, recordSchoolQuizMistakes } from "../lib/reviewStore";
import { saveLessonScore, useSchoolProgress } from "../lib/schoolProgress";
import { cn } from "../lib/utils";

interface LessonResponse {
  grade: SchoolGrade;
  unit: SchoolUnit;
  lesson: SchoolLesson;
  prevLessonId: string | null;
  nextLessonId: string | null;
  essays?: SchoolEssay[];
  passagesAndStories?: SchoolPassageStory[];
  activityUnit?: SchoolActivityUnit | null;
}

const HAS_ARABIC_RE = /[\u0600-\u06FF]/;
const HAS_LATIN_RE = /[A-Za-z]/;
const HAS_TARGET_LTR_RE = /[A-Za-z\u00C0-\u024F\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF\u3130-\u318F]/;

interface BilingualPair {
  ar: string;
  en: string;
}

interface ParsedStackedLine {
  kind: "ar" | "en" | "stacked" | "pairs";
  arLines: string[];
  enLines: string[];
  pairs?: BilingualPair[];
}

function stripMarkdownBold(str: string): string {
  return str.replace(/\*\*/g, "").trim();
}

function findSafeColonSplit(text: string): number {
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ":") {
      const prev = text[i - 1] ?? "";
      const next = text[i + 1] ?? "";
      // Avoid splitting digital times like 15:10
      if (/\d/.test(prev) && /\d/.test(next)) continue;
      if (i > 1) return i;
    }
  }
  return -1;
}

function tryExtractTranslationPairs(text: string): BilingualPair[] | null {
  // Matches sequences like: climb (يتسلق), slide (يتزحلق) OR Noun (اسم) | Verb (فعل)
  const pairRegex = /([A-Za-z][A-Za-z0-9\s'’\/+\-.,!?]+?)\s*\(([^)]*[\u0600-\u06FF][^)]*)\)/g;
  const matches = [...text.matchAll(pairRegex)];
  if (matches.length < 2) return null;

  const pairs: BilingualPair[] = [];
  for (const m of matches) {
    const en = stripMarkdownBold(m[1]).replace(/^[,،|•\-\s]+/, "").trim();
    const ar = stripMarkdownBold(m[2]).trim();
    if (en && ar) {
      pairs.push({ ar, en });
    }
  }
  return pairs.length >= 2 ? pairs : null;
}

function parseStackedBilingualLine(raw: string): ParsedStackedLine {
  const cleaned = stripMarkdownBold(raw);
  const hasAr = HAS_ARABIC_RE.test(cleaned);
  const hasEn = HAS_TARGET_LTR_RE.test(cleaned);

  if (!hasAr && hasEn) {
    return { kind: "en", arLines: [], enLines: [cleaned] };
  }
  if (hasAr && !hasEn) {
    return { kind: "ar", arLines: [cleaned], enLines: [] };
  }

  // Case 1: Multiple English (Arabic) term pairs on a single line
  const colonIdx = findSafeColonSplit(cleaned);
  if (colonIdx > 0) {
    const left = cleaned.slice(0, colonIdx).trim();
    const right = cleaned.slice(colonIdx + 1).trim();

    if (left && right) {
      const rightPairs = tryExtractTranslationPairs(right);
      if (rightPairs) {
        const leftClean = parseStackedBilingualLine(left);
        return {
          kind: "pairs",
          arLines: leftClean.arLines,
          enLines: leftClean.enLines,
          pairs: rightPairs,
        };
      }

      const leftHasAr = HAS_ARABIC_RE.test(left);
      const rightHasAr = HAS_ARABIC_RE.test(right);
      const rightHasEn = HAS_LATIN_RE.test(right);

      // Clean split: Arabic label/explanation on top, English formula/examples below
      if (leftHasAr && rightHasEn && !rightHasAr) {
        const leftClean = left.replace(/\(([^)]*[A-Za-z][^)]*)\)/g, "").replace(/\s{2,}/g, " ").trim();
        const leftEnglishParens = [...left.matchAll(/\(([^)]*[A-Za-z][^)]*)\)/g)]
          .map((m) => m[1].trim())
          .filter((s) => HAS_LATIN_RE.test(s) && !HAS_ARABIC_RE.test(s));

        const enOut = right
          .split(/\s*\|\s*/g)
          .map((s) => s.trim())
          .filter(Boolean);

        return {
          kind: "stacked",
          arLines: [leftClean || left],
          enLines: leftEnglishParens.length > 0 && enOut.length === 0 ? leftEnglishParens : enOut,
        };
      }
    }
  }

  const wholePairs = tryExtractTranslationPairs(cleaned);
  if (wholePairs) {
    return {
      kind: "pairs",
      arLines: [],
      enLines: [],
      pairs: wholePairs,
    };
  }

  // Case 2: Extract distinct English formulas/clauses/lists onto separate LTR lines below Arabic
  const enExtracted: string[] = [];
  let arOnly = cleaned;

  // First extract arrow transformations or English clauses joined by + / -> / =
  const arrowOrFormulaParts = cleaned.split(/\s*(?:->|=>)\s*/);
  if (arrowOrFormulaParts.length >= 2) {
    const arParts: string[] = [];
    const enParts: string[] = [];
    for (const seg of arrowOrFormulaParts) {
      const s = seg.trim();
      if (HAS_LATIN_RE.test(s) && !HAS_ARABIC_RE.test(s)) {
        enParts.push(s);
      } else if (HAS_ARABIC_RE.test(s) && !HAS_LATIN_RE.test(s)) {
        arParts.push(s);
      } else {
        // Mixed segment: extract pure English runs
        const enRuns = s.match(/[A-Za-z][A-Za-z0-9'’"+/=.,\-?!\s]*[A-Za-z0-9.?!)]/g) ?? [];
        enRuns.forEach((r) => enParts.push(r.trim()));
        const stripped = s
          .replace(/[A-Za-z][A-Za-z0-9'’"+/=.,\-?!\s]*[A-Za-z0-9.?!)]/g, " ")
          .replace(/\(\s*\)/g, "")
          .replace(/\s{2,}/g, " ")
          .trim();
        if (HAS_ARABIC_RE.test(stripped)) arParts.push(stripped);
      }
    }
    if (enParts.length > 0) {
      return {
        kind: "stacked",
        arLines: arParts.length > 0 ? [arParts.join(" — ")] : [],
        enLines: [enParts.join(" -> ")],
      };
    }
  }

  // Extract ONLY multi-word / formula parenthesized English phrases (ignore tiny 1-4 char tags like (s/es) or (-ing) in the middle of prose)
  arOnly = arOnly.replace(/\(([^()]*[A-Za-z][^()]*)\)/g, (full, inner: string) => {
    const trimmedInner = inner.trim();
    if (
      HAS_LATIN_RE.test(trimmedInner) &&
      !HAS_ARABIC_RE.test(trimmedInner) &&
      (trimmedInner.includes(" ") || trimmedInner.includes("->") || trimmedInner.includes("+") || trimmedInner.length > 6)
    ) {
      enExtracted.push(trimmedInner);
      return "";
    }
    return full;
  });

  // Extract standalone multi-word English formulas/clauses (>= 3 words or containing syntax operators like + / =)
  arOnly = arOnly.replace(
    /([A-Za-z][A-Za-z0-9'’]*(?:\s*(?:->|=>|\+|\/|=)\s*[A-Za-z0-9'’()+/=.,\-?!]+)+)/g,
    (match, _g, offset: number, whole: string) => {
      const m = match.trim();
      // Keep tiny slash tokens like he/she/it or s/es inline if surrounded by Arabic prose
      if (/^(?:[A-Za-z]{1,4}\/){1,3}[A-Za-z]{1,4}$/.test(m) && HAS_ARABIC_RE.test(whole.slice(offset + m.length))) {
        return match;
      }
      if (HAS_LATIN_RE.test(m)) {
        enExtracted.push(m);
        return " ";
      }
      return match;
    },
  );

  // Clean up leftover empty brackets/spacing while preserving full Arabic readability
  const cleanedAr = arOnly
    .replace(/\(\s*\)/g, "")
    .replace(/[:،+]\s*$/g, "")
    .replace(/^\s*[:،+]\s*/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  const dedupedEn = [...new Set(enExtracted.map((s) => s.replace(/^[,.\s]+|[,.\s]+$/g, "").trim()).filter(Boolean))];

  return {
    kind: cleanedAr && dedupedEn.length > 0 ? "stacked" : dedupedEn.length > 0 ? "en" : "ar",
    arLines: cleanedAr ? [cleanedAr] : [],
    enLines: dedupedEn.length > 0 ? [dedupedEn.join("   |   ")] : [],
  };
}

function renderRtlWithBdi(text: string) {
  const parts = text.split(/([A-Za-z0-9\u00C0-\u024F\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF\u3130-\u318F][A-Za-z0-9\u00C0-\u024F\u0400-\u04FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF\u3130-\u318F'’/+=\-:.*]*)/g);
  return parts.map((part, idx) => {
    if (!part) return null;
    if (HAS_TARGET_LTR_RE.test(part)) {
      return (
        <bdi
          key={idx}
          dir="ltr"
          className="inline-block font-display font-bold text-primary mx-0.5"
        >
          {part}
        </bdi>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function StackedBilingualLine({ text }: { text: string }) {
  const segments = text
    .split(/\s*\|\s*/g)
    .map((s) => s.trim())
    .filter(Boolean);

  // If pipe-separated comparison blocks exist, check whether they are paired comparisons
  if (segments.length >= 2) {
    const parsedSegments = segments.map((seg) => parseStackedBilingualLine(seg));
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
        {parsedSegments.map((parsed, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-border/70 bg-background/70 px-3 py-2 space-y-1"
          >
            {parsed.arLines.map((arLine, aIdx) => (
              <p key={aIdx} dir="rtl" className="text-xs leading-relaxed text-foreground text-right">
                {arLine}
              </p>
            ))}
            {parsed.enLines.map((enLine, eIdx) => (
              <p
                key={eIdx}
                dir="ltr"
                className="text-xs font-semibold leading-relaxed text-primary text-left border-t border-border/50 pt-1"
              >
                {enLine}
              </p>
            ))}
            {parsed.pairs && (
              <div className="space-y-1">
                {parsed.pairs.map((p, pIdx) => (
                  <div key={pIdx} className="space-y-0.5">
                    <p dir="rtl" className="text-xs text-foreground text-right">
                      {p.ar}
                    </p>
                    <p dir="ltr" className="text-xs font-semibold text-primary text-left">
                      {p.en}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    );
  }

  const parsed = parseStackedBilingualLine(text);

  if (parsed.kind === "pairs" && parsed.pairs) {
    return (
      <div className="space-y-1.5">
        {parsed.arLines.map((arLine, idx) => (
          <p key={idx} dir="rtl" className="text-[13px] leading-6 text-foreground text-right">
            {arLine}
          </p>
        ))}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {parsed.pairs.map((pair, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-border/60 bg-background/70 px-2.5 py-1.5 space-y-0.5"
            >
              <p dir="rtl" className="text-[11px] text-foreground text-right">
                {pair.ar}
              </p>
              <p dir="ltr" className="text-xs font-semibold text-primary text-left">
                {pair.en}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (parsed.kind === "en") {
    return (
      <div className="space-y-1">
        {parsed.enLines.map((enLine, idx) => (
          <div
            key={idx}
            dir="ltr"
            className="rounded-lg border border-border/60 bg-background/70 px-3 py-1.5 text-[13px] font-medium leading-relaxed text-foreground text-left"
          >
            {enLine}
          </div>
        ))}
      </div>
    );
  }

  // Render RTL line with isolated <bdi dir="ltr"> spans for inline keywords
  if (parsed.kind === "ar") {
    return (
      <div className="space-y-1">
        {parsed.arLines.map((arLine, idx) => (
          <p key={idx} dir="rtl" className="text-[13px] leading-6 text-foreground/95 text-right">
            {renderRtlWithBdi(arLine)}
          </p>
        ))}
      </div>
    );
  }

  // Stacked bilingual: Pure Arabic line on top, Pure English line underneath!
  return (
    <div className="space-y-1">
      {parsed.arLines.map((arLine, idx) => (
        <p key={idx} dir="rtl" className="text-[13px] leading-6 text-foreground text-right">
          {renderRtlWithBdi(arLine)}
        </p>
      ))}
      {parsed.enLines.map((enLine, idx) => (
        <div
          key={idx}
          dir="ltr"
          className="rounded-lg border border-border/60 bg-background/70 px-3 py-1.5 text-[13px] font-semibold leading-relaxed text-primary text-left"
        >
          {enLine}
        </div>
      ))}
    </div>
  );
}

function splitLeadingHeading(raw: string): { heading: string | null; body: string } {
  const colonIdx = findSafeColonSplit(raw);
  if (colonIdx > 2 && colonIdx < 80) {
    const before = stripMarkdownBold(raw.slice(0, colonIdx));
    const after = raw.slice(colonIdx + 1).trim();
    if (before && !before.includes("http")) {
      return { heading: before, body: after };
    }
  }
  return { heading: null, body: raw };
}

interface GrammarBlock {
  heading: string | null;
  headingEn: string | null;
  lines: string[];
}

function splitHeadingArabicAndEnglish(rawHeading: string): { ar: string | null; en: string | null } {
  const cleaned = stripMarkdownBold(rawHeading);
  const enParenMatch = cleaned.match(/\(([^()]*[A-Za-z][^()]*)\)/);
  if (enParenMatch && HAS_ARABIC_RE.test(cleaned)) {
    const enPart = enParenMatch[1].trim();
    const arPart = cleaned.replace(enParenMatch[0], "").replace(/\s{2,}/g, " ").trim();
    if (arPart && enPart && !HAS_ARABIC_RE.test(enPart)) {
      return { ar: arPart, en: enPart };
    }
  }
  return { ar: cleaned, en: null };
}

function parseGrammarBlocks(grammar: string): GrammarBlock[] {
  const rawLines = grammar
    .split("\n")
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  const blocks: GrammarBlock[] = [];
  let current: GrammarBlock | null = null;

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    const isTopBullet = trimmed.startsWith("• ");
    const isNumberedSection = /^\d+\.\s+/.test(trimmed) && !current;

    if (isTopBullet || isNumberedSection) {
      if (current) blocks.push(current);
      const cleaned = isTopBullet ? trimmed.slice(2).trim() : trimmed;
      const { heading, body } = splitLeadingHeading(cleaned);
      if (heading) {
        const splitH = splitHeadingArabicAndEnglish(heading);
        current = {
          heading: splitH.ar,
          headingEn: splitH.en,
          lines: body ? [body] : [],
        };
      } else {
        current = {
          heading: null,
          headingEn: null,
          lines: body ? [body] : [],
        };
      }
    } else {
      if (!current) {
        const { heading, body } = splitLeadingHeading(trimmed);
        if (heading) {
          const splitH = splitHeadingArabicAndEnglish(heading);
          current = { heading: splitH.ar, headingEn: splitH.en, lines: body ? [body] : [] };
        } else {
          current = { heading: null, headingEn: null, lines: [trimmed] };
        }
      } else {
        current.lines.push(trimmed);
      }
    }
  }
  if (current) blocks.push(current);
  return blocks;
}

function StructuredGrammarView({ grammar }: { grammar: string }) {
  const blocks = parseGrammarBlocks(grammar);

  return (
    <div className="divide-y divide-border/60">
      {blocks.map((block, bIdx) => (
        <div key={bIdx} className={cn("space-y-2", bIdx > 0 ? "pt-3.5 mt-3.5" : "")}>
          {block.heading && (
            <div className="flex items-start gap-2">
              <span className="text-xs font-bold text-primary tabular-nums mt-0.5">
                {bIdx + 1}.
              </span>
              <div className="min-w-0 space-y-0.5">
                <h3 dir="rtl" className="text-[13.5px] font-semibold text-foreground text-right">
                  {block.heading}
                </h3>
                {block.headingEn && (
                  <p dir="ltr" className="text-[11px] font-medium text-primary text-left">
                    {block.headingEn}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className={cn("space-y-2.5", block.heading ? "pr-0 sm:pr-8" : "")}>
            {block.lines.map((line, lIdx) => {
              const trimmed = line.trim();
              const isSubBullet = /^[-–▸]\s+/.test(trimmed);
              const isNumberedSub = /^\d+\.\s+/.test(trimmed);

              if (isSubBullet) {
                const content = trimmed.replace(/^[-–▸]\s+/, "");
                return (
                  <div key={lIdx} className="flex items-start gap-2.5">
                    <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-primary" />
                    <div className="min-w-0 flex-1">
                      <StackedBilingualLine text={content} />
                    </div>
                  </div>
                );
              }

              if (isNumberedSub) {
                const match = trimmed.match(/^(\d+\.)\s+(.*)$/);
                const numLabel = match?.[1] ?? "";
                const content = match?.[2] ?? trimmed;
                return (
                  <div key={lIdx} className="flex items-start gap-2.5">
                    <span className="font-display text-xs font-bold text-primary pt-1.5 shrink-0 tabular-nums">
                      {numLabel}
                    </span>
                    <div className="min-w-0 flex-1">
                      <StackedBilingualLine text={content} />
                    </div>
                  </div>
                );
              }

              return <StackedBilingualLine key={lIdx} text={trimmed} />;
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export function SchoolLessonPage() {
  return <SchoolLessonPageInner />;
}

function SchoolLessonPageInner() {
  const { lessonId = "" } = useParams();
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const isRtlTarget = RTL_LANGS.has(lang);
  const targetDir = isRtlTarget ? "rtl" : "ltr";
  const [activeTab, setActiveTab] = useState<"study" | "quiz">("study");
  const [quizViewMode, setQuizViewMode] = useState<"focus" | "all">("focus");
  const [focusStep, setFocusStep] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string | boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [activeQuestionIndices, setActiveQuestionIndices] = useState<number[] | null>(null);
  const [capturedMistakeCount, setCapturedMistakeCount] = useState(0);
  const { masteredIds, bestScores } = useSchoolProgress(lang);
  const isAlreadyMastered = masteredIds.includes(lessonId);
  const savedBest = bestScores[lessonId];

  useEffect(() => {
    setActiveTab("study");
    setFocusStep(0);
    setSelectedAnswers({});
    setSubmitted(false);
    setActiveQuestionIndices(null);
    setCapturedMistakeCount(0);
  }, [lessonId, lang]);

  const query = useQuery({
    queryKey: ["school-lesson", lang, lessonId],
    queryFn: async () => {
      const res = await fetch(
        `/api/school/lesson/${encodeURIComponent(lessonId)}?lang=${encodeURIComponent(lang)}`,
      );
      if (!res.ok) return null;
      return res.json() as Promise<LessonResponse>;
    },
    staleTime: Infinity,
  });

  const data = query.data;
  const lesson = data?.lesson;
  const unit = data?.unit;
  const grade = data?.grade;

  const visibleIndices: number[] = lesson
    ? activeQuestionIndices ?? lesson.questions.map((_, i) => i)
    : [];

  useEffect(() => {
    if (focusStep >= visibleIndices.length) {
      setFocusStep(0);
    }
  }, [focusStep, visibleIndices.length]);

  const handleSelectAnswer = (qIdx: number, val: string | boolean) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [qIdx]: val }));
  };

  const calculateScore = () => {
    if (!lesson) return { correct: 0, total: 0, pct: 0, wrongIndices: [] as number[] };
    let correct = 0;
    const wrongIndices: number[] = [];
    const total = visibleIndices.length;
    visibleIndices.forEach((idx) => {
      const q = lesson.questions[idx];
      if (selectedAnswers[idx] === q.answer) {
        correct++;
      } else {
        wrongIndices.push(idx);
      }
    });
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
    return { correct, total, pct, wrongIndices };
  };

  const handleSubmitQuiz = () => {
    if (!lesson) return;
    setSubmitted(true);
    let fullCorrect = 0;
    const wrongForReview: { question: string; answer: string | boolean; explanation: string }[] = [];

    visibleIndices.forEach((idx) => {
      const q = lesson.questions[idx];
      if (selectedAnswers[idx] !== q.answer) {
        wrongForReview.push({
          question: q.question,
          answer: q.answer,
          explanation: q.explanation,
        });
      }
    });

    lesson.questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.answer) {
        fullCorrect++;
      }
    });

    if (wrongForReview.length > 0) {
      const res = recordSchoolQuizMistakes({
        lessonId: lesson.id,
        lessonTitleAr: lesson.titleAr,
        gradeNameAr: grade?.nameAr,
        vocab: lesson.vocab,
        wrongQuestions: wrongForReview,
        lang,
      });
      setCapturedMistakeCount(res.totalCaptured);
    } else {
      setCapturedMistakeCount(0);
    }

    const fullPct =
      lesson.questions.length > 0
        ? Math.round((fullCorrect / lesson.questions.length) * 100)
        : 0;
    saveLessonScore(lesson.id, fullPct, lang);
    if (fullPct >= 80) {
      emitNiEvent("stage_complete");
    } else if (fullPct < 60) {
      emitNiEvent("wrong");
    } else {
      emitNiEvent("correct");
    }
  };

  const handleResetQuiz = () => {
    setSelectedAnswers({});
    setSubmitted(false);
    setActiveQuestionIndices(null);
    setCapturedMistakeCount(0);
    setFocusStep(0);
  };

  const handleRetryWrongOnly = (wrongIndices: number[]) => {
    const nextAnswers = { ...selectedAnswers };
    wrongIndices.forEach((idx) => {
      delete nextAnswers[idx];
    });
    setSelectedAnswers(nextAnswers);
    setActiveQuestionIndices(wrongIndices);
    setFocusStep(0);
    setSubmitted(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const answeredInViewCount = visibleIndices.filter((idx) => selectedAnswers[idx] !== undefined).length;
  const indicesToRender =
    quizViewMode === "focus" && visibleIndices.length > 0
      ? [visibleIndices[focusStep] ?? visibleIndices[0]]
      : visibleIndices;

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-20 pt-5 sm:px-5">
      <header className="flex items-start gap-3">
        <Button asChild variant="secondary" size="icon" className="shrink-0">
          <Link to={grade ? `/school/grade/${grade.id}` : "/school"} aria-label="رجوع">
            <ChevronRight />
          </Link>
        </Button>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="text-[11px] text-muted-foreground truncate">
            {grade?.nameAr} · {unit?.titleAr}
          </div>
          <h1 className="text-base sm:text-lg font-bold leading-snug">
            {lesson?.titleAr ?? "جارِ التحميل…"}
          </h1>
          {lesson && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {lesson.questions.length} سؤال
                {isAlreadyMastered
                  ? " · مُتقن 100%"
                  : savedBest !== undefined
                    ? ` · أعلى درجة ${savedBest}%`
                    : ""}
              </span>
              <CheckProgressControls itemId={lesson.id} compact />
            </div>
          )}
        </div>
      </header>

      {query.isPending ? (
        <p className="py-16 text-center text-xs text-muted-foreground">جارِ التحميل…</p>
      ) : !lesson ? (
        <div className="py-16 text-center space-y-3">
          <p className="text-sm font-medium">الدرس غير موجود</p>
          <Button asChild size="sm">
            <Link to="/school">العودة</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* Mode Switcher */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            <button
              type="button"
              onClick={() => setActiveTab("study")}
              className={cn(
                "flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition",
                activeTab === "study"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <BookOpen className="size-3.5 shrink-0" />
              <span>الشرح والمادة</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("quiz")}
              className={cn(
                "flex h-9 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition tabular-nums",
                activeTab === "quiz"
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <HelpCircle className="size-3.5 shrink-0" />
              <span>الاختبار ({lesson.questions.length})</span>
            </button>
          </div>

          {/* Study Tab */}
          {activeTab === "study" && (
            <div className="space-y-4">
              {data?.essays && data.essays.length > 0 && (
                <div className="space-y-3">
                  {data.essays.map((essay) => (
                    <EssayReaderCard
                      key={essay.id}
                      essay={essay}
                      showLessonLink={false}
                      defaultExpanded={true}
                    />
                  ))}
                </div>
              )}

              {data?.passagesAndStories && data.passagesAndStories.length > 0 && (
                <div className="space-y-3">
                  {data.passagesAndStories.map((ps) => (
                    <PassageStoryCard
                      key={ps.id}
                      item={ps}
                      showLessonLink={false}
                      defaultExpanded={true}
                      defaultQAsExpanded={true}
                    />
                  ))}
                </div>
              )}

              {/* Grammar & Explanation */}
              <section className="rounded-2xl border border-border bg-muted/35 p-4 space-y-3">
                <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-2">
                  الشرح والقاعدة
                </h2>
                <StructuredGrammarView grammar={lesson.grammar} />
              </section>

              {/* Solved Examples */}
              {lesson.examples && lesson.examples.length > 0 && (
                <section className="rounded-2xl border border-border bg-muted/35 p-4 space-y-2.5">
                  <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-2">
                    أمثلة محلولة
                  </h2>
                  <div className="divide-y divide-border/50">
                    {lesson.examples.map((item, idx) => (
                      <div key={idx} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                        <p dir="rtl" className="text-xs text-muted-foreground text-right">
                          {item.ar}
                        </p>
                        <div className="flex items-center justify-between gap-2">
                          <p
                            dir={targetDir}
                            className={cn(
                              "text-[13px] font-semibold text-primary flex-1",
                              isRtlTarget ? "text-right" : "text-left",
                            )}
                          >
                            {item.en}
                          </p>
                          <div className="flex items-center gap-1 shrink-0">
                            <MarkDifficultButton
                              size="xs"
                              item={{
                                kind: item.en.trim().split(/\s+/).length >= 4 ? "sentence" : "word",
                                target: item.en,
                                meaningAr: item.ar,
                                noteAr: item.note,
                                lang,
                                sourceType: "school_example",
                                sourceLabelAr: grade ? `${grade.nameAr} · ${lesson.titleAr}` : lesson.titleAr,
                                sourceUrl: `/school/lesson/${lesson.id}`,
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => speak(item.en, lang)}
                              aria-label="استمع"
                              className="grid size-7 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground"
                            >
                              <Volume2 className="size-3.5" />
                            </button>
                          </div>
                        </div>
                        {item.note && (
                          <div className="pt-0.5">
                            <StackedBilingualLine text={item.note} />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Exam Tips */}
              {lesson.tips && lesson.tips.length > 0 && (
                <section className="rounded-2xl border border-border bg-muted/35 p-4 space-y-2">
                  <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-2">
                    ملاحظات امتحانية
                  </h2>
                  <ul className="space-y-2 text-xs text-foreground/95">
                    {lesson.tips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-2 size-1 shrink-0 rounded-full bg-primary" />
                        <div className="min-w-0 flex-1">
                          <StackedBilingualLine text={tip} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Vocabulary */}
              {lesson.vocab.length > 0 && (
                <section className="rounded-2xl border border-border bg-muted/35 p-4 space-y-2.5">
                  <h2 className="text-sm font-semibold text-foreground border-b border-border/60 pb-2">
                    المفردات ({lesson.vocab.length})
                  </h2>
                  <div className="divide-y divide-border/50">
                    {lesson.vocab.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 py-2"
                      >
                        <button
                          type="button"
                          onClick={() => speak(item.en, lang)}
                          className="flex min-w-0 flex-1 items-baseline justify-between gap-2 text-right hover:text-primary transition"
                        >
                          <span className="text-xs font-medium text-foreground truncate">
                            {item.ar}
                          </span>
                          <span className={cn("shrink-0", isRtlTarget ? "text-right" : "text-left")}>
                            <span dir={targetDir} className="block text-[13px] font-semibold text-primary">
                              {item.en}
                            </span>
                            {item.pron && item.pron !== item.en && (
                              <span dir="auto" className="block text-[10px] text-muted-foreground">
                                {item.pron}
                              </span>
                            )}
                          </span>
                        </button>
                        <div className="flex items-center gap-1 shrink-0">
                          <MarkDifficultButton
                            size="xs"
                            item={{
                              kind: item.en.trim().split(/\s+/).length >= 5 ? "sentence" : "word",
                              target: item.en,
                              meaningAr: item.ar,
                              lang,
                              sourceType: "school_vocab",
                              sourceLabelAr: grade ? `${grade.nameAr} · ${lesson.titleAr}` : lesson.titleAr,
                              sourceUrl: `/school/lesson/${lesson.id}`,
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => speak(item.en, lang)}
                            aria-label={`استمع ${item.en}`}
                            className="grid size-7 place-items-center rounded text-muted-foreground hover:text-foreground"
                          >
                            <Volume2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                <Button
                  onClick={() => {
                    setActiveTab("quiz");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="h-10 flex-1 rounded-xl text-xs font-semibold gap-1.5"
                >
                  <span>بدء الاختبار ({lesson.questions.length})</span>
                  <ChevronLeft className="size-4" />
                </Button>
                {grade && data?.activityUnit && (
                  <Button asChild variant="secondary" className="h-10 rounded-xl text-xs font-medium">
                    <Link to={`/school/grade/${grade.id}?tab=activity`}>
                      حل نشاط الوحدة {unit?.unitNumber}
                    </Link>
                  </Button>
                )}
                {data?.nextLessonId && (
                  <Button asChild variant="secondary" className="h-10 rounded-xl text-xs font-medium gap-1">
                    <Link to={`/school/lesson/${data.nextLessonId}`}>
                      <span>التالي</span>
                      <ChevronLeft className="size-3.5" />
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Quiz Tab */}
          {activeTab === "quiz" && (
            <div className="space-y-4">
              {/* Quiz Progress & View Mode Strip */}
              <section className="rounded-2xl border border-border bg-muted/35 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">
                      {activeQuestionIndices
                        ? "تدريب على الأخطاء"
                        : "اختبار الدرس"}
                    </h2>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {answeredInViewCount} / {visibleIndices.length} مجاب
                    </p>
                  </div>

                  <div className="inline-flex rounded-lg bg-muted p-0.5">
                    <button
                      type="button"
                      onClick={() => setQuizViewMode("focus")}
                      className={cn(
                        "h-7 rounded-md px-2.5 text-[11px] font-medium whitespace-nowrap transition",
                        quizViewMode === "focus"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      سؤال بسؤال
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuizViewMode("all")}
                      className={cn(
                        "inline-flex items-center gap-1 h-7 rounded-md px-2.5 text-[11px] font-medium whitespace-nowrap transition",
                        quizViewMode === "all"
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      <ListChecks className="size-3" />
                      <span>الكل</span>
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-300"
                    style={{
                      width: `${visibleIndices.length > 0 ? Math.round((answeredInViewCount / visibleIndices.length) * 100) : 0}%`,
                    }}
                  />
                </div>

                {quizViewMode === "focus" && visibleIndices.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1 pt-1">
                    {visibleIndices.map((qIdx, order) => {
                      const isCurrent = order === focusStep;
                      const hasAns = selectedAnswers[qIdx] !== undefined;
                      const qRight = submitted && selectedAnswers[qIdx] === lesson.questions[qIdx].answer;
                      return (
                        <button
                          key={qIdx}
                          type="button"
                          onClick={() => setFocusStep(order)}
                          aria-label={`السؤال ${order + 1}`}
                          className={cn(
                            "grid size-7 place-items-center rounded-md text-[11px] font-medium transition tabular-nums",
                            isCurrent
                              ? "bg-primary text-primary-foreground"
                              : submitted
                                ? qRight
                                  ? "bg-success text-success-foreground"
                                  : "bg-destructive text-destructive-foreground"
                                : hasAns
                                  ? "bg-secondary text-foreground border border-primary/40"
                                  : "bg-background/70 text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {order + 1}
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Questions List */}
              <div className="space-y-3">
                {indicesToRender.map((qIdx) => {
                  const displayOrder = visibleIndices.indexOf(qIdx);
                  const q = lesson.questions[qIdx];
                  const userAnswer = selectedAnswers[qIdx];
                  const isCorrect = submitted && userAnswer === q.answer;

                  return (
                    <div
                      key={qIdx}
                      className={cn(
                        "rounded-2xl border bg-muted/35 p-4 space-y-3 transition",
                        submitted
                          ? isCorrect
                            ? "border-success/60"
                            : "border-destructive/60"
                          : "border-border",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p
                          dir={targetDir}
                          className={cn(
                            "text-[13.5px] font-medium leading-relaxed text-foreground flex-1",
                            isRtlTarget ? "text-right" : "text-left",
                          )}
                        >
                          <span className="text-muted-foreground mr-1.5 tabular-nums">
                            {displayOrder + 1}.
                          </span>
                          {q.question}
                        </p>
                        <div className="flex items-center gap-1 shrink-0">
                          <MarkDifficultButton
                            size="xs"
                            item={{
                              id: `sq:${lang}:${lesson.id}:${normalizeReviewTarget(q.question).slice(0, 120)}`,
                              kind: "school_question",
                              target: q.question,
                              answerEn: String(q.answer),
                              meaningAr: q.explanation || `الإجابة الصحيحة: ${String(q.answer)}`,
                              lang,
                              sourceType: "school_mistake",
                              sourceLabelAr: grade ? `${grade.nameAr} · ${lesson.titleAr}` : lesson.titleAr,
                              sourceUrl: `/school/lesson/${lesson.id}`,
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => speak(q.question.replace(/\.{3,}/g, "blank"), lang)}
                            aria-label="استمع"
                            className="grid size-7 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground"
                          >
                            <Volume2 className="size-3.5" />
                          </button>
                        </div>
                      </div>

                      {q.type === "mcq" && q.options && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" dir={targetDir}>
                          {q.options.map((opt) => {
                            const isSelected = userAnswer === opt;
                            const isRightOpt = submitted && opt === q.answer;
                            const isWrongSelected = submitted && isSelected && !isCorrect;
                            return (
                              <button
                                key={opt}
                                type="button"
                                disabled={submitted}
                                onClick={() => handleSelectAnswer(qIdx, opt)}
                                className={cn(
                                  "flex min-h-10 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition",
                                  isRtlTarget ? "text-right" : "text-left",
                                  isRightOpt
                                    ? "border-success bg-success text-success-foreground"
                                    : isWrongSelected
                                      ? "border-destructive bg-destructive text-destructive-foreground"
                                      : isSelected
                                        ? "border-primary bg-primary text-primary-foreground"
                                        : "border-border bg-background/70 text-foreground hover:border-primary/50",
                                )}
                              >
                                <span className="min-w-0 flex-1">{opt}</span>
                                {isRightOpt && <CheckCircle2 className="size-3.5 shrink-0" />}
                                {isWrongSelected && <AlertCircle className="size-3.5 shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {q.type === "truefalse" && (
                        <div className="flex gap-2" dir={targetDir}>
                          {[true, false].map((tfVal) => {
                            const isSelected = userAnswer === tfVal;
                            const isRightOpt = submitted && tfVal === q.answer;
                            const isWrongSelected = submitted && isSelected && !isCorrect;
                            return (
                              <button
                                key={String(tfVal)}
                                type="button"
                                disabled={submitted}
                                onClick={() => handleSelectAnswer(qIdx, tfVal)}
                                className={cn(
                                  "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition",
                                  isRightOpt
                                    ? "border-success bg-success text-success-foreground"
                                    : isWrongSelected
                                      ? "border-destructive bg-destructive text-destructive-foreground"
                                      : isSelected
                                        ? "border-primary bg-primary text-primary-foreground"
                                        : "border-border bg-background/70 text-foreground hover:border-primary/50",
                                )}
                              >
                                <span>{tfVal ? "True (صح)" : "False (خطأ)"}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {submitted && (
                        <div className="border-t border-border/60 pt-2.5 text-xs space-y-1.5">
                          {!isCorrect && (
                            <p
                              dir={targetDir}
                              className={cn(
                                "font-semibold text-primary",
                                isRtlTarget ? "text-right" : "text-left",
                              )}
                            >
                              {isRtlTarget ? `الإجابة: ${String(q.answer)}` : `Answer: ${String(q.answer)}`}
                            </p>
                          )}
                          <StackedBilingualLine text={q.explanation} />
                        </div>
                      )}

                      {quizViewMode === "focus" && visibleIndices.length > 1 && (
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={focusStep === 0}
                            onClick={() => setFocusStep((s) => Math.max(0, s - 1))}
                            className="h-8 rounded-lg text-xs gap-1"
                          >
                            <ChevronRight className="size-3.5" />
                            <span>السابق</span>
                          </Button>

                          <span className="text-[11px] text-muted-foreground tabular-nums">
                            {focusStep + 1} / {visibleIndices.length}
                          </span>

                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={focusStep >= visibleIndices.length - 1}
                            onClick={() =>
                              setFocusStep((s) => Math.min(visibleIndices.length - 1, s + 1))
                            }
                            className="h-8 rounded-lg text-xs gap-1"
                          >
                            <span>التالي</span>
                            <ChevronLeft className="size-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Submit & Score Card */}
              <div className="pt-1">
                {!submitted ? (
                  <Button
                    disabled={answeredInViewCount < visibleIndices.length}
                    onClick={handleSubmitQuiz}
                    className="w-full h-10 rounded-xl text-xs font-semibold"
                  >
                    {answeredInViewCount < visibleIndices.length
                      ? `متبقي ${visibleIndices.length - answeredInViewCount} سؤال`
                      : "تسليم الإجابات"}
                  </Button>
                ) : (
                  <div className="rounded-2xl border border-border bg-muted/35 p-5 text-center space-y-3">
                    {(() => {
                      const { correct, total, pct, wrongIndices } = calculateScore();
                      const isMastered = pct === 100;

                      return (
                        <>
                          <div className="text-xl font-bold text-primary tabular-nums">
                            {pct}%
                          </div>
                          <p className="text-xs text-muted-foreground tabular-nums">
                            {isMastered
                              ? "ممتاز! أتقنت الدرس بنسبة 100%"
                              : `أجبت صحيحاً على ${correct} من ${total}`}
                          </p>

                          {!isMastered && capturedMistakeCount > 0 && (
                            <div className="mx-auto max-w-sm rounded-xl border border-primary/30 bg-primary/8 px-3.5 py-2.5 text-xs space-y-1.5">
                              <p className="font-medium text-foreground">
                                تم حفظ {capturedMistakeCount} كلمة/سؤال من أخطائك للمراجعة بالتكرار المتباعد
                              </p>
                              <Link
                                to="/review"
                                className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
                              >
                                <Brain className="size-3.5" />
                                <span>افتح صفحة المراجعة الآن</span>
                                <ChevronLeft className="size-3.5" />
                              </Link>
                            </div>
                          )}

                          <div className="flex flex-wrap justify-center gap-2 pt-1">
                            {!isMastered && wrongIndices.length > 0 && (
                              <Button
                                size="sm"
                                onClick={() => handleRetryWrongOnly(wrongIndices)}
                                className="h-9 rounded-lg text-xs gap-1.5"
                              >
                                <RefreshCcw className="size-3.5" />
                                <span>إعادة الأخطاء ({wrongIndices.length})</span>
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={handleResetQuiz}
                              className="h-9 rounded-lg text-xs gap-1.5"
                            >
                              <RefreshCcw className="size-3.5" />
                              <span>إعادة الاختبار</span>
                            </Button>
                            {data?.nextLessonId && (
                              <Button asChild size="sm" className="h-9 rounded-lg text-xs gap-1">
                                <Link to={`/school/lesson/${data.nextLessonId}`}>
                                  <span>الدرس التالي</span>
                                  <ChevronLeft className="size-3.5" />
                                </Link>
                              </Button>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
