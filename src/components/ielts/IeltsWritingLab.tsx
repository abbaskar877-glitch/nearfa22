import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  PenTool,
  Play,
  Sparkles,
  Timer,
  X,
} from "lucide-react";
import { Button } from "../ui/button";
import {
  IELTS_WRITING_LAB_TASKS,
  type WritingLabTaskSpec,
} from "../../data/ielts/advancedBank";
import { cn } from "../../lib/utils";
import { IeltsVisualDiagram } from "./IeltsVisualDiagram";

interface WritingAnalysisReport {
  words: number;
  paragraphs: number;
  taskBand: number;
  cohesionBand: number;
  lexicalBand: number;
  grammarBand: number;
  overallBand: number;
  strengths: string[];
  improvements: string[];
  detectedBand9Tokens: string[];
  flaggedCliches: string[];
}

const BAND9_LEXIS_SIGNALS = [
  "notwithstanding",
  "albeit",
  "conversely",
  "nevertheless",
  "precisely",
  "mitigate",
  "curb",
  "erode",
  "exacerbate",
  "disproportionately",
  "predicated",
  "hinges",
  "panacea",
  "ubiquity",
  "repercussion",
  "surpassed",
  "plateaued",
  "contracted",
  "trajectory",
  "infrastructure",
  "empirical",
  "overhaul",
  "structural",
  "viable",
  "incentives",
  "proportion",
  "decisively",
  "consequently",
  "whereas",
  "overall",
];

const CLICHE_OR_INFORMAL_PATTERNS = [
  "every coin has two sides",
  "in a nutshell",
  "nowadays",
  "kids",
  "a lot of",
  "very good",
  "very bad",
  "things",
  "100%",
  "everybody knows",
];

function analyseIeltsWriting(text: string, task: WritingLabTaskSpec): WritingAnalysisReport {
  const cleaned = text.trim();
  const wordList = cleaned ? cleaned.split(/\s+/).filter(Boolean) : [];
  const words = wordList.length;
  const paragraphs = cleaned
    ? cleaned.split(/\n{2,}/).filter((p) => p.trim().length > 12).length
    : 0;
  const lower = cleaned.toLowerCase();

  const detectedBand9Tokens = BAND9_LEXIS_SIGNALS.filter((tok) =>
    new RegExp(`\\b${tok}\\b`, "i").test(lower),
  );
  const flaggedCliches = CLICHE_OR_INFORMAL_PATTERNS.filter((pat) =>
    lower.includes(pat),
  );

  const uniqueRatio =
    words > 0 ? new Set(wordList.map((w) => w.toLowerCase().replace(/[^a-z]/g, ""))).size / words : 0;

  // Grammar complexity detectors
  const hasInversion = /\b(not only\b.*\bbut\b|seldom\b|had\s+\w+\s+(been|intervened|invested|adopted)|little\s+did)/i.test(lower);
  const hasPassive = /\b(was|were|is|are|has been|had been)\s+(converted|demolished|fed|moulded|replaced|reduced|implemented|adopted|paired|allocated)\b/i.test(lower);
  const hasSubordinators = /\b(while|whereas|although|unless|albeit|notwithstanding)\b/i.test(lower);
  const hasOverview =
    task.taskType === "Task 1 Academic"
      ? /\b(overall|in general|broadly speaking)\b/i.test(lower)
      : true;
  const hasClosing =
    task.taskType === "Task 1 General"
      ? /\b(yours faithfully|yours sincerely|look forward)\b/i.test(lower)
      : true;

  // Scoring heuristics (realistically calibrated from Band 5.0 -> 9.0)
  let taskBand = 5.5;
  if (words >= task.targetWords) taskBand += 1.5;
  else if (words >= Math.round(task.targetWords * 0.65)) taskBand += 0.8;
  if (hasOverview && hasClosing) taskBand += 1.0;
  if (paragraphs >= (task.taskType === "Task 2 Essay" ? 4 : 3)) taskBand += 1.0;

  let cohesionBand = 5.5;
  if (paragraphs >= 3) cohesionBand += 1.2;
  if (hasSubordinators) cohesionBand += 1.0;
  if (detectedBand9Tokens.some((t) => ["conversely", "nevertheless", "consequently", "notwithstanding"].includes(t))) {
    cohesionBand += 1.0;
  }

  let lexicalBand = 5.5 + Math.min(2.5, detectedBand9Tokens.length * 0.45);
  if (uniqueRatio >= 0.56 && words >= 100) lexicalBand += 0.8;
  if (flaggedCliches.length > 0) lexicalBand -= Math.min(1.5, flaggedCliches.length * 0.5);

  let grammarBand = 5.5;
  if (hasSubordinators) grammarBand += 1.0;
  if (hasPassive || /\b(which|whose|whereby)\b/i.test(lower)) grammarBand += 1.0;
  if (hasInversion) grammarBand += 1.3;

  const roundHalf = (n: number) =>
    Math.min(9.0, Math.max(4.5, Math.round(n * 2) / 2));

  const tb = roundHalf(taskBand);
  const cb = roundHalf(cohesionBand);
  const lb = roundHalf(lexicalBand);
  const gb = roundHalf(grammarBand);
  const overallBand = roundHalf((tb + cb + lb + gb) / 4);

  const strengths: string[] = [];
  const improvements: string[] = [];

  if (words >= task.targetWords) {
    strengths.push(`استوفيت الحد الرسمي المطلوب للكلمات (${words} كلمة)`);
  } else {
    improvements.push(`أضف ${task.targetWords - words} كلمة إضافية لتجنّب خصم Task Achievement`);
  }

  if (task.taskType === "Task 1 Academic") {
    if (hasOverview) strengths.push("تضمين فقرة نظرة شاملة واضحة (Overview)");
    else improvements.push("أضف فقرة Overview تبدأ بكلمة Overall وتلخص الاتجاه العام بدون أرقام تفصيلية");
  }

  if (detectedBand9Tokens.length >= 3) {
    strengths.push(`توظيف مفردات Band 8–9 دقيقة: ${detectedBand9Tokens.slice(0, 5).join(" · ")}`);
  } else {
    improvements.push("استعمل مفردات أكاديمية أقوى مثل albeit, notwithstanding, mitigate, plateaued, disproportionately");
  }

  if (hasInversion) {
    strengths.push("استخدام تراكيب نحوية عالية المستوى (Inversion / Conditional)");
  } else {
    improvements.push("أضف جملة مقلوبة مثل Not only did... أو عبارة ظرفية بينما (whereas / albeit) لرفع التقييم النحوي");
  }

  if (flaggedCliches.length > 0) {
    improvements.push(`تجنّب العبارات المبتذلة أو العامية: ${flaggedCliches.join(" / ")}`);
  }

  if (paragraphs < (task.taskType === "Task 2 Essay" ? 4 : 3)) {
    improvements.push("قسّم النص إلى 3–4 فقرات مفصولة بأسطر فارغة لتحقيق ترابط بصري ومنطقي واضح");
  }

  return {
    words,
    paragraphs,
    taskBand: tb,
    cohesionBand: cb,
    lexicalBand: lb,
    grammarBand: gb,
    overallBand,
    strengths,
    improvements,
    detectedBand9Tokens,
    flaggedCliches,
  };
}

export function IeltsWritingLabModal({
  doneIds,
  onMarkDone,
  onClose,
}: {
  doneIds: string[];
  onMarkDone: (taskId: string) => void;
  onClose: () => void;
}) {
  const [selectedId, setSelectedId] = useState(IELTS_WRITING_LAB_TASKS[0].id);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [showModel, setShowModel] = useState(false);
  const [report, setReport] = useState<WritingAnalysisReport | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(20 * 60);

  const task = useMemo(
    () => IELTS_WRITING_LAB_TASKS.find((t) => t.id === selectedId) ?? IELTS_WRITING_LAB_TASKS[0],
    [selectedId],
  );

  useEffect(() => {
    setReport(null);
    setShowModel(false);
    setTimerRunning(false);
    setSecondsLeft(task.timeMinutes * 60);
  }, [task]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const draft = drafts[task.id] ?? "";
  const wordCount = draft.trim() ? draft.trim().split(/\s+/).filter(Boolean).length : 0;

  const fmtTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-background/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="مختبر كتابة IELTS Band 9"
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="surface flex max-h-[92vh] w-full max-w-2xl animate-rise flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
              <PenTool className="size-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-foreground">
                مختبر الكتابة · <span dir="ltr">Task 1 & Task 2</span>
              </h2>
              <p className="text-[11px] text-muted-foreground">
                محاكي الكتابة مع تقييم الممتحن بمعايير Band 9 الأربعة ونماذج كاملة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 place-items-center rounded-full bg-muted text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Task Selector Bar */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-border/70 bg-muted/35 px-4 py-2.5">
          {IELTS_WRITING_LAB_TASKS.map((t) => {
            const active = t.id === task.id;
            const done = doneIds.includes(t.id);
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-bold transition",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "border border-border bg-card text-foreground hover:border-primary/40",
                )}
              >
                {done && <Check className="size-3" />}
                <span dir="ltr">{t.taskType}</span>
                <span>·</span>
                <span className="max-w-[130px] truncate">{t.title}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Workspace */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          {/* Prompt + Visual */}
          <div className="rounded-2xl border border-border bg-card p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-bold text-primary" dir="ltr">
                {task.taskType} · Min {task.targetWords} words · {task.timeMinutes} min
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-muted px-2.5 py-1 font-mono text-[11px] font-bold text-foreground tabular-nums"
              >
                <Timer className="size-3 text-primary" />
                <span>{fmtTime(secondsLeft)}</span>
                <span className="font-sans text-[10px] text-primary">
                  {timerRunning ? "إيقاف" : "مؤقت"}
                </span>
              </button>
            </div>
            <p className="mt-2 text-xs font-semibold text-muted-foreground">
              {task.arabicHint}
            </p>
            <p dir="ltr" className="mt-2 text-left text-sm font-bold leading-relaxed text-foreground">
              {task.prompt}
            </p>
          </div>

          {task.visual && (
            <IeltsVisualDiagram
              visualKind={task.visual.visualKind}
              visualTitle={task.visual.visualTitle}
              visualSubtitle={task.visual.visualSubtitle}
              chartSeries={task.visual.chartSeries}
              steps={task.visual.steps}
              mapCompare={task.visual.mapCompare}
            />
          )}

          {/* Key Examiner Checklist */}
          <div className="rounded-2xl border border-border/70 bg-muted/40 p-3">
            <p className="mb-1.5 text-[11px] font-extrabold text-foreground">
              نقاط الفحص لدى الممتحن (Band 9 Checklist)
            </p>
            <ul className="space-y-1 text-[11px] text-muted-foreground">
              {task.keyChecklist.map((c, idx) => (
                <li key={idx} className="flex items-start gap-1.5">
                  <Sparkles className="mt-0.5 size-3 shrink-0 text-primary" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Essay Editor */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-bold text-foreground">مساحتك للكتابة</span>
              <span
                className={cn(
                  "font-mono text-[11px] font-bold tabular-nums",
                  wordCount >= task.targetWords
                    ? "text-success"
                    : "text-muted-foreground",
                )}
              >
                {wordCount} / {task.targetWords}+ words
              </span>
            </div>
            <textarea
              dir="ltr"
              rows={8}
              value={draft}
              onChange={(e) => {
                setDrafts((prev) => ({ ...prev, [task.id]: e.target.value }));
              }}
              placeholder="Write your full Academic response here (separate paragraphs with a blank line)..."
              className="w-full rounded-2xl border-2 border-border bg-card p-3.5 text-left text-sm leading-relaxed text-foreground outline-none transition focus:border-primary"
            />
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                disabled={wordCount < 25}
                onClick={() => {
                  const res = analyseIeltsWriting(draft, task);
                  setReport(res);
                  if (res.words >= Math.round(task.targetWords * 0.6)) {
                    onMarkDone(task.id);
                  }
                }}
                className="h-10 rounded-xl px-4 text-xs font-bold"
              >
                <Play className="size-3.5" />
                <span>تقييم النص بمعايير Band 9</span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setShowModel((v) => !v)}
                className="h-10 rounded-xl px-3.5 text-xs font-bold"
              >
                {showModel ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                <span>{showModel ? "إخفاء نموذج Band 9" : "عرض نموذج الممتحن (Band 9)"}</span>
              </Button>
            </div>
          </div>

          {/* Rubric Feedback Report */}
          {report && (
            <div className="space-y-3 rounded-2xl border border-primary/35 bg-primary/[0.04] p-4 animate-rise">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-foreground">تقرير تقييم الممتحن</p>
                <span
                  dir="ltr"
                  className="rounded-full bg-primary px-3 py-1 font-display text-xs font-black text-primary-foreground tabular-nums"
                >
                  Estimated Writing: Band {report.overallBand.toFixed(1)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" dir="ltr">
                {[
                  { label: "Task", score: report.taskBand },
                  { label: "Cohesion", score: report.cohesionBand },
                  { label: "Lexical", score: report.lexicalBand },
                  { label: "Grammar", score: report.grammarBand },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="rounded-xl border border-border bg-card p-2 text-center"
                  >
                    <p className="text-[10.5px] font-bold text-muted-foreground">{c.label}</p>
                    <p className="font-display text-lg font-black text-foreground tabular-nums">
                      {c.score.toFixed(1)}
                    </p>
                  </div>
                ))}
              </div>

              {report.strengths.length > 0 && (
                <div className="space-y-1 text-xs">
                  {report.strengths.map((s, i) => (
                    <p key={i} className="flex items-start gap-1.5 text-success">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
                      <span>{s}</span>
                    </p>
                  ))}
                </div>
              )}

              {report.improvements.length > 0 && (
                <div className="space-y-1 text-xs">
                  {report.improvements.map((imp, i) => (
                    <p key={i} className="flex items-start gap-1.5 text-amber-700 dark:text-amber-400">
                      <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
                      <span>{imp}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Model Band 9 Essay */}
          {showModel && (
            <div dir="ltr" className="space-y-2 rounded-2xl border border-border bg-muted/45 p-4 text-left animate-rise">
              <p className="text-xs font-extrabold text-primary">
                Official Band 9 Examiner Model ({task.band9Model.split(/\s+/).length} words)
              </p>
              {task.band9Model.split("\n\n").map((para, idx) => (
                <p key={idx} className="text-xs leading-relaxed text-foreground/95">
                  {para}
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
