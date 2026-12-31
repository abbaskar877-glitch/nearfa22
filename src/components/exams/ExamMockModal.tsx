import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Award,
  BookOpen,
  Check,
  Clock,
  Headphones,
  LoaderCircle,
  PenTool,
  Play,
  RotateCcw,
  Square,
  X,
} from "lucide-react";
import { getExamTargetDir } from "./ExamQuestionView";
import { loadExamStage } from "../../data/exams/loader";
import { estimateExamScoreLabel } from "../../data/exams/progress";
import type { ExamCertSpec, ExamMockResult, ExamStageBundle } from "../../data/exams/types";
import { cn } from "../../lib/utils";
import { playAudio, stopAudio, useAudioEngine } from "../../utils/audioEngine";

interface MockItem {
  id: string;
  section: string;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

export function ExamMockModal({
  open,
  cert,
  stageHint,
  onClose,
  onSaveMock,
  mockHistory,
}: {
  open: boolean;
  cert: ExamCertSpec;
  stageHint: number;
  onClose: () => void;
  onSaveMock: (rec: Omit<ExamMockResult, "id" | "completedAt">) => void;
  mockHistory: ExamMockResult[];
}) {
  const [bundle, setBundle] = useState<ExamStageBundle | null>(null);
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(12 * 60);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [essayText, setEssayText] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<Omit<ExamMockResult, "id" | "completedAt"> | null>(null);
  const audio = useAudioEngine();
  const targetDir = getExamTargetDir(cert.lang);

  useEffect(() => {
    if (!open) {
      stopAudio();
      return;
    }
    setLoading(true);
    setStarted(false);
    setSubmitted(false);
    setAnswers({});
    setEssayText("");
    setResult(null);
    setSecondsLeft(12 * 60);

    void loadExamStage(cert.id, stageHint)
      .then((loaded) => {
        setBundle(loaded);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [open, cert.id, stageHint]);

  useEffect(() => {
    if (!open || !started || submitted) return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [open, started, submitted]);

  if (!open) return null;

  const mockItems: MockItem[] = [];
  if (bundle) {
    bundle.listeningRapid.questions.slice(0, 2).forEach((lq) => {
      if (lq.options?.length) {
        mockItems.push({
          id: `m-lr-${lq.id}`,
          section: "Listening",
          prompt: lq.prompt,
          options: lq.options,
          answer: lq.answer,
          explanation: lq.explanation,
        });
      }
    });
    bundle.listeningExtended.questions.slice(0, 2).forEach((lq) => {
      if (lq.options?.length) {
        mockItems.push({
          id: `m-le-${lq.id}`,
          section: "Listening",
          prompt: lq.prompt,
          options: lq.options,
          answer: lq.answer,
          explanation: lq.explanation,
        });
      }
    });
    bundle.reading.questions.slice(0, 2).forEach((rq) => {
      if (rq.options?.length) {
        mockItems.push({
          id: `m-r-${rq.id}`,
          section: "Reading",
          prompt: rq.prompt,
          options: rq.options,
          answer: rq.answer,
          explanation: rq.explanation,
        });
      }
    });
    bundle.grammarDrills.slice(0, 2).forEach((gd, i) => {
      mockItems.push({
        id: `m-g-${i}`,
        section: "Grammar & Vocab",
        prompt: `${gd.prompt}${gd.snippet ? ` — "${gd.snippet}"` : ""}`,
        options: gd.options,
        answer: gd.answer,
        explanation: gd.explanation,
      });
    });
  }

  const submitExam = () => {
    stopAudio();
    const correctCount = mockItems.filter((it) => answers[it.id] === it.answer).length;
    const quizPct = mockItems.length ? (correctCount / mockItems.length) * 100 : 80;
    const cleanEssay = essayText.trim();
    const isCjk = cert.lang === "zh" || cert.lang === "yue" || cert.lang === "ja";
    const cjkChars = Array.from(cleanEssay.replace(/\s+/g, "")).length;
    const wordTokens = cleanEssay.split(/\s+/).filter(Boolean).length;
    const writingBonus = isCjk
      ? cjkChars >= 80
        ? 100
        : cjkChars >= 30
          ? 78
          : 55
      : wordTokens >= 25
        ? 100
        : wordTokens >= 10
          ? 78
          : 55;
    const overallPct = Math.round(quizPct * 0.72 + writingBonus * 0.28);

    const est = estimateExamScoreLabel(cert, overallPct, stageHint);
    const sectionScores = [
      {
        name: "Listening",
        pct: Math.round(
          (mockItems.filter((m) => m.section === "Listening" && answers[m.id] === m.answer).length /
            Math.max(1, mockItems.filter((m) => m.section === "Listening").length)) *
            100,
        ),
      },
      {
        name: "Reading",
        pct: Math.round(
          (mockItems.filter((m) => m.section === "Reading" && answers[m.id] === m.answer).length /
            Math.max(1, mockItems.filter((m) => m.section === "Reading").length)) *
            100,
        ),
      },
      {
        name: "Grammar & Lexis",
        pct: Math.round(
          (mockItems.filter((m) => m.section === "Grammar & Vocab" && answers[m.id] === m.answer).length /
            Math.max(1, mockItems.filter((m) => m.section === "Grammar & Vocab").length)) *
            100,
        ),
      },
      {
        name: "Writing Studio",
        pct: writingBonus,
      },
    ];

    const rec: Omit<ExamMockResult, "id" | "completedAt"> = {
      examId: cert.id,
      scoreLabel: est.scoreLabel,
      numericScore: est.numericScore,
      accuracyPct: overallPct,
      sectionScores,
    };
    setResult(rec);
    setSubmitted(true);
    onSaveMock(rec);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");
  const audioKey = `exam-mock-audio-${cert.id}-${stageHint}`;
  const playingMock = audio.isPlaying && audio.activeKey === audioKey;

  return createPortal(
    <div
      dir="rtl"
      className="fixed inset-0 z-[120] flex items-end justify-center bg-black/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-border bg-background shadow-2xl sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Award className="size-5 text-primary" />
            <div>
              <h2 className="text-sm font-black text-foreground">
                محاكي اختبار <span dir="ltr">{cert.shortName}</span> + مختبر الكتابة
              </h2>
              <p className="text-[11px] text-muted-foreground" dir="ltr">
                {cert.scoreScale} · {cert.issuingBody}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {started && !submitted && (
              <span
                dir="ltr"
                className="inline-flex items-center gap-1 rounded-xl bg-muted px-2.5 py-1 font-display text-xs font-extrabold tabular-nums"
              >
                <Clock className="size-3.5 text-primary" />
                {mins}:{secs}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="grid size-8 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {loading || !bundle ? (
            <div className="flex flex-col items-center justify-center py-12 text-sm text-muted-foreground">
              <LoaderCircle className="size-6 animate-spin text-primary" />
              <p className="mt-3">نجهّز ورقة الامتحان الرسمية…</p>
            </div>
          ) : !started ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-border bg-card p-4">
                <h3 className="text-sm font-extrabold text-foreground">{cert.arabicTitle}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  اختبار محاكاة موقّت يضم: مقطع استماع رسمي باللغة الأصلية + فقرة قراءة استدلالية + فخاخ القواعد + مهمة كتابة تقييمية تُحسب على السلم الرسمي ({cert.passLabel}).
                </p>
                <button
                  type="button"
                  onClick={() => setStarted(true)}
                  className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-extrabold text-primary-foreground transition active:scale-[0.98]"
                >
                  <Play className="size-4 fill-current" />
                  <span>ابدأ المحاكاة الآن</span>
                </button>
              </div>

              {mockHistory.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-extrabold text-muted-foreground">
                    سجل نتائج المحاكاة السابقة
                  </h4>
                  {mockHistory.slice(0, 4).map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs"
                    >
                      <span dir="ltr" className="font-display font-black text-primary">
                        {h.scoreLabel}
                      </span>
                      <span className="font-bold text-foreground tabular-nums">
                        دقة {h.accuracyPct}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : submitted && result ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-primary/35 bg-primary/8 p-5 text-center">
                <p className="text-xs font-bold text-muted-foreground">التقدير الرسمي المتوقع</p>
                <p dir="ltr" className="mt-1 font-display text-3xl font-black text-primary tabular-nums">
                  {result.scoreLabel}
                </p>
                <p className="mt-1 text-xs font-semibold text-foreground tabular-nums">
                  الدقة الإجمالية: {result.accuracyPct}%
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {result.sectionScores.map((s) => (
                  <div key={s.name} className="rounded-xl border border-border bg-card p-3 text-center">
                    <p className="text-[11px] font-bold text-muted-foreground" dir="ltr">
                      {s.name}
                    </p>
                    <p className="mt-1 font-display text-lg font-black text-foreground tabular-nums">
                      {s.pct}%
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                {mockItems.map((it) => {
                  const ok = answers[it.id] === it.answer;
                  return (
                    <div
                      key={it.id}
                      className={cn(
                        "rounded-xl border p-3 text-xs",
                        ok ? "border-success/40 bg-success/5" : "border-destructive/40 bg-destructive/5",
                      )}
                    >
                      <p className="font-bold text-foreground">{it.prompt}</p>
                      <p className="mt-1 text-muted-foreground">
                        الصحيح: <strong className="text-foreground">{it.answer}</strong> · {it.explanation}
                      </p>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  setStarted(false);
                  setSubmitted(false);
                  setAnswers({});
                  setEssayText("");
                }}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-border bg-card text-xs font-extrabold text-foreground"
              >
                <RotateCcw className="size-4" />
                <span>إعادة اختبار جديد</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Listening Stimulus */}
              <div className="rounded-2xl border border-border bg-card p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-extrabold text-primary">
                    <Headphones className="size-4" />
                    <span>قسم الاستماع الرسمي</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      playingMock
                        ? stopAudio()
                        : playAudio(bundle.listeningRapid.script, {
                            lang: cert.ttsLang,
                            rate: 0.96,
                            key: audioKey,
                          })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-extrabold text-primary-foreground"
                  >
                    {playingMock ? <Square className="size-3.5" /> : <Play className="size-3.5 fill-current" />}
                    <span>{playingMock ? "إيقاف" : "تشغيل المقطع"}</span>
                  </button>
                </div>
              </div>

              {/* Reading Stimulus */}
              <div className="rounded-2xl border border-border bg-card p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                  <BookOpen className="size-4" />
                  <span>{bundle.reading.title}</span>
                </p>
                <div dir={targetDir} className="mt-2 space-y-1.5 text-xs leading-relaxed text-foreground">
                  {bundle.reading.paragraphs.map((p) => (
                    <p key={p.label}>
                      <strong className="me-1">[{p.label}]</strong>
                      {p.text}
                    </p>
                  ))}
                </div>
              </div>

              {/* Questions */}
              <div className="space-y-3">
                {mockItems.map((it, idx) => (
                  <div key={it.id} className="rounded-2xl border border-border bg-card p-3.5">
                    <p className="text-[11px] font-bold text-primary" dir="ltr">
                      {it.section} · Q{idx + 1}
                    </p>
                    <p className="mt-1 text-sm font-bold text-foreground">{it.prompt}</p>
                    <div className="mt-2.5 grid gap-1.5">
                      {it.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setAnswers((p) => ({ ...p, [it.id]: opt }))}
                          className={cn(
                            "flex items-center gap-2 rounded-xl border px-3 py-2 text-start text-xs font-semibold transition",
                            answers[it.id] === opt
                              ? "border-primary bg-accent text-foreground"
                              : "border-border bg-background text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <span className="size-3 rounded-full border border-current shrink-0" />
                          <span className="flex-1 break-words">{opt}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Writing Task Studio */}
              {bundle.writingPrompts[0] && (
                <div className="rounded-2xl border border-border bg-card p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-extrabold text-primary">
                      <PenTool className="size-4" />
                      <span>{bundle.writingPrompts[0].taskLabel}</span>
                    </span>
                    <span dir="ltr" className="text-[10.5px] text-muted-foreground">
                      {bundle.writingPrompts[0].targetLengthLabel}
                    </span>
                  </div>
                  <p dir={targetDir} className="text-xs font-bold text-foreground">
                    {bundle.writingPrompts[0].prompt}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {bundle.writingPrompts[0].arabicGuide}
                  </p>
                  <textarea
                    dir={targetDir}
                    rows={4}
                    value={essayText}
                    onChange={(e) => setEssayText(e.target.value)}
                    placeholder="اكتب إجابتك باللغة المستهدفة هنا…"
                    className="w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground outline-none focus:border-primary"
                  />
                  <details className="rounded-xl bg-muted/50 px-3 py-2 text-xs">
                    <summary className="cursor-pointer font-bold text-primary">
                      عرض النموذج القياسي ومعايير التصحيح
                    </summary>
                    <p dir={targetDir} className="mt-2 leading-relaxed text-foreground">
                      {bundle.writingPrompts[0].modelAnswer}
                    </p>
                  </details>
                </div>
              )}

              <button
                type="button"
                onClick={submitExam}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-primary text-sm font-extrabold text-primary-foreground shadow-md active:scale-[0.98]"
              >
                <Check className="size-4" />
                <span>اعتماد الاختبار واستخراج الدرجة الرسمية</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
