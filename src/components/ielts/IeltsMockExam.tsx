import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Headphones,
  Mic,
  Pause,
  PenTool,
  Play,
  RotateCcw,
  Square,
  Timer,
  X,
} from "lucide-react";
import { Button } from "../ui/button";
import {
  IELTS_ERROR_SPOTTING_DRILLS,
  IELTS_LISTENING_TRAP_SCENARIOS,
  IELTS_TASK1_VISUAL_DRILLS,
} from "../../data/ielts/advancedBank";
import { loadIeltsStage } from "../../data/ielts/loader";
import type { IeltsMockRecord, IeltsStage } from "../../data/ielts/types";
import { cn } from "../../lib/utils";
import { playAudio, stopAudio, useAudioEngine } from "../../utils/audioEngine";

interface MockItem {
  id: string;
  skill: "listening" | "reading" | "writing" | "speaking";
  script?: string;
  passageText?: string;
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
}

function scoreSkillBand(correct: number, total: number): number {
  const ratio = total > 0 ? correct / total : 0;
  const raw = 5.0 + ratio * 4.0;
  return Math.min(9.0, Math.max(5.0, Math.round(raw * 2) / 2));
}

export function IeltsMockExamModal({
  history,
  onSaveResult,
  onClose,
}: {
  history: IeltsMockRecord[];
  onSaveResult: (rec: Omit<IeltsMockRecord, "id" | "completedAt">) => void;
  onClose: () => void;
}) {
  const [mode, setMode] = useState<"academic" | "general">("academic");
  const [started, setStarted] = useState(false);
  const [stageSample, setStageSample] = useState<IeltsStage | null>(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState<Omit<IeltsMockRecord, "id" | "completedAt"> | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const audio = useAudioEngine();

  useEffect(() => {
    let cancelled = false;
    void loadIeltsStage(mode === "academic" ? 255 : 140).then((st) => {
      if (!cancelled) setStageSample(st);
    });
    return () => {
      cancelled = true;
      stopAudio();
    };
  }, [mode]);

  useEffect(() => {
    if (!started || finished) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [started, finished]);

  const items: MockItem[] = useMemo(() => {
    const out: MockItem[] = [];
    // 1. Listening Section (5 items from Section 1-3 authentic trap dialogues)
    const s0 = IELTS_LISTENING_TRAP_SCENARIOS[0];
    const s1 = IELTS_LISTENING_TRAP_SCENARIOS[1];
    const s2 = IELTS_LISTENING_TRAP_SCENARIOS[2];
    [
      { sc: s0, q: s0.questions[0] },
      { sc: s0, q: s0.questions[2] },
      { sc: s1, q: s1.questions[0] },
      { sc: s1, q: s1.questions[1] },
      { sc: s2, q: s2.questions[0] },
    ].forEach((pair, i) => {
      if (pair.q.options && pair.q.options.length > 0) {
        out.push({
          id: `mock-l-${i}`,
          skill: "listening",
          script: pair.sc.script,
          prompt: `[${pair.sc.sectionTag}] ${pair.q.prompt}`,
          options: pair.q.options,
          answer: pair.q.answer,
          explanation: pair.q.trapAnalysis,
        });
      }
    });

    // 2. Reading Section (5 items from loaded stage academic passage)
    if (stageSample) {
      const joinedText = stageSample.reading.paragraphs
        .map((p) => `[${p.label}] ${p.text}`)
        .join("\n\n");
      stageSample.reading.questions
        .filter((rq) => Array.isArray(rq.options) && rq.options.length >= 2)
        .slice(0, 5)
        .forEach((rq, i) => {
          out.push({
            id: `mock-r-${i}`,
            skill: "reading",
            passageText: joinedText,
            prompt: rq.prompt,
            options: rq.options!,
            answer: rq.answer,
            explanation: rq.explanation,
          });
        });
    }

    // 3. Writing Task 1 & Error Spotting Precision (4 items)
    [
      IELTS_TASK1_VISUAL_DRILLS[0],
      IELTS_TASK1_VISUAL_DRILLS[1],
      IELTS_ERROR_SPOTTING_DRILLS[0],
      IELTS_ERROR_SPOTTING_DRILLS[2],
    ].forEach((w, i) => {
      out.push({
        id: `mock-w-${i}`,
        skill: "writing",
        prompt: "flawedDraft" in w ? `${w.prompt}\nDraft: "${w.flawedDraft}"` : `${w.visualTitle}: ${w.prompt}`,
        options: w.options,
        answer: w.answer,
        explanation: w.explanation,
      });
    });

    // 4. Speaking Part 1–3 Band 9 Examiner Assessment (4 items)
    if (stageSample) {
      const sp = stageSample.speaking;
      sp.part1.slice(0, 2).forEach((p1, i) => {
        out.push({
          id: `mock-s-p1-${i}`,
          skill: "speaking",
          prompt: `Speaking Part 1 — "${p1.question}"\nChoose the Band 9 response:`,
          options: [
            p1.modelAnswer,
            "Yes, I really like it very much because it is good and useful for everyone.",
            "No, I don't think so because my friends never talk about it at home.",
            "Maybe yes maybe no, it depends on the price and weather.",
          ],
          answer: p1.modelAnswer,
          explanation: `Natural Band 9 idioms: ${p1.idioms.join(" · ")}`,
        });
      });
      sp.part3.slice(0, 2).forEach((p3, i) => {
        out.push({
          id: `mock-s-p3-${i}`,
          skill: "speaking",
          prompt: `Speaking Part 3 — "${p3.question}"\nSelect the nuanced analytical response:`,
          options: [
            p3.modelAnswer,
            "I totally agree 100% because all experts have the exact same opinion.",
            "Governments should always fix everything right now without delay.",
            "I never read about this issue so I cannot say anything more.",
          ],
          answer: p3.modelAnswer,
          explanation: `Evaluates abstract balance (${p3.abstractAngle}).`,
        });
      });
    }

    return out;
  }, [stageSample]);

  const submitMock = () => {
    stopAudio();
    const bySkill = {
      listening: { ok: 0, total: 0 },
      reading: { ok: 0, total: 0 },
      writing: { ok: 0, total: 0 },
      speaking: { ok: 0, total: 0 },
    };
    for (const item of items) {
      bySkill[item.skill].total += 1;
      if (answers[item.id] === item.answer) {
        bySkill[item.skill].ok += 1;
      }
    }
    const l = scoreSkillBand(bySkill.listening.ok, bySkill.listening.total);
    const r = scoreSkillBand(bySkill.reading.ok, bySkill.reading.total);
    const w = scoreSkillBand(bySkill.writing.ok, bySkill.writing.total);
    const s = scoreSkillBand(bySkill.speaking.ok, bySkill.speaking.total);
    const overallRaw = (l + r + w + s) / 4;
    const overall = Math.min(9.0, Math.round(overallRaw * 2) / 2);
    const rec = {
      mode,
      listeningBand: l,
      readingBand: r,
      writingBand: w,
      speakingBand: s,
      overallBand: overall,
    };
    setFinished(rec);
    onSaveResult(rec);
  };

  const current = items[idx];
  const fmtTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[75] flex items-end justify-center bg-background/75 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => {
        stopAudio();
        onClose();
      }}
    >
      <div
        role="dialog"
        aria-label="محاكي امتحان IELTS الرسمي"
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="surface flex max-h-[92vh] w-full max-w-2xl animate-rise flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Award className="size-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-foreground">
                محاكي اختبار <span dir="ltr">IELTS</span> الكامل
              </h2>
              <p className="text-[11px] text-muted-foreground">
                تقييم المهارات الأربع وحساب الدرجة الرسمية بنظام Band 0.5–9.0
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {started && !finished && (
              <span className="inline-flex items-center gap-1 rounded-xl bg-muted px-2.5 py-1 font-mono text-xs font-bold tabular-nums">
                <Timer className="size-3.5 text-primary" />
                {fmtTime(secondsLeft)}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                stopAudio();
                onClose();
              }}
              aria-label="إغلاق"
              className="grid size-8 place-items-center rounded-full bg-muted"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {!started && !finished && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                {(
                  [
                    { key: "academic", title: "IELTS Academic", desc: "للدراسة الجامعية والمنح الأكاديمية" },
                    { key: "general", title: "IELTS General Training", desc: "للهجرة والعمل والرسائل الرسمية" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setMode(m.key)}
                    className={cn(
                      "rounded-2xl border-2 p-3.5 text-start transition",
                      mode === m.key
                        ? "border-primary bg-primary/8"
                        : "border-border bg-card",
                    )}
                  >
                    <p dir="ltr" className="text-sm font-extrabold text-foreground">
                      {m.title}
                    </p>
                    <p className="mt-1 text-[11px] text-muted-foreground">{m.desc}</p>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { icon: Headphones, label: "الاستماع", count: "5 أسئلة" },
                  { icon: BookOpen, label: "القراءة", count: "5 أسئلة" },
                  { icon: PenTool, label: "الكتابة", count: "4 أسئلة" },
                  { icon: Mic, label: "المحادثة", count: "4 أسئلة" },
                ].map((s) => (
                  <div
                    key={s.label}
                    className="rounded-2xl border border-border bg-muted/40 p-3 text-center"
                  >
                    <s.icon className="mx-auto size-4 text-primary" />
                    <p className="mt-1.5 text-xs font-bold">{s.label}</p>
                    <p className="text-[10.5px] text-muted-foreground">{s.count}</p>
                  </div>
                ))}
              </div>

              <Button
                type="button"
                disabled={!stageSample}
                onClick={() => {
                  setAnswers({});
                  setIdx(0);
                  setSecondsLeft(25 * 60);
                  setStarted(true);
                }}
                className="h-12 w-full rounded-2xl text-sm font-extrabold"
              >
                <Play className="size-4" />
                <span>{stageSample ? "ابدأ الاختبار التجريبي الموقّت" : "جارِ تجهيز الاختبار…"}</span>
              </Button>

              {history.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-3.5">
                  <p className="mb-2 text-xs font-extrabold text-foreground">
                    سجل نتائجك السابقة
                  </p>
                  <div className="space-y-1.5">
                    {history.slice(0, 4).map((h) => (
                      <div
                        key={h.id}
                        dir="ltr"
                        className="flex items-center justify-between rounded-xl bg-muted/50 px-3 py-2 text-xs tabular-nums"
                      >
                        <span className="font-bold uppercase text-primary">{h.mode}</span>
                        <span className="text-muted-foreground">
                          L {h.listeningBand.toFixed(1)} · R {h.readingBand.toFixed(1)} · W{" "}
                          {h.writingBand.toFixed(1)} · S {h.speakingBand.toFixed(1)}
                        </span>
                        <span className="font-display font-black text-foreground">
                          Band {h.overallBand.toFixed(1)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {started && !finished && current && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-primary">
                  {current.skill === "listening"
                    ? "قسم الاستماع · فخاخ Sections 1–3"
                    : current.skill === "reading"
                      ? "قسم القراءة الأكاديمية"
                      : current.skill === "writing"
                        ? "قسم دقة الكتابة والتحرير"
                        : "قسم تقييم المحادثة"}
                </span>
                <span className="font-display font-bold tabular-nums text-muted-foreground">
                  {idx + 1} / {items.length}
                </span>
              </div>

              {current.script && (
                <div className="rounded-2xl border border-primary/30 bg-primary/5 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-foreground">
                      استمع للحوار قبل اختيار الإجابة
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const key = `mock-${current.id}`;
                        if (audio.isPlaying && audio.activeKey === key) stopAudio();
                        else playAudio(current.script!, { lang: "en-GB", style: "podcast", key });
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3 text-xs font-bold text-primary-foreground"
                    >
                      {audio.isPlaying && audio.activeKey === `mock-${current.id}` ? (
                        <>
                          <Pause className="size-3.5" />
                          <span>إيقاف</span>
                        </>
                      ) : (
                        <>
                          <Play className="size-3.5" />
                          <span>تشغيل الصوت</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {current.passageText && (
                <div
                  dir="ltr"
                  className="max-h-44 overflow-y-auto rounded-2xl border border-border bg-muted/40 p-3 text-left text-xs leading-relaxed text-foreground/90"
                >
                  {current.passageText.split("\n\n").map((p, i) => (
                    <p key={i} className="mb-2 last:mb-0">
                      {p}
                    </p>
                  ))}
                </div>
              )}

              <p dir="ltr" className="text-left text-sm font-bold leading-snug text-foreground whitespace-pre-line">
                {current.prompt}
              </p>

              <div className="grid gap-2">
                {current.options.map((opt, oIdx) => {
                  const picked = answers[current.id] === opt;
                  return (
                    <button
                      key={`${opt}-${oIdx}`}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [current.id]: opt }))
                      }
                      className={cn(
                        "flex items-center gap-2.5 rounded-2xl border-2 px-3.5 py-2.5 text-left text-xs font-semibold transition",
                        picked
                          ? "border-primary bg-primary/10 text-foreground"
                          : "border-border bg-card text-foreground",
                      )}
                      dir="ltr"
                    >
                      <span className="grid size-5 shrink-0 place-items-center rounded border border-border text-[10px] font-bold">
                        {oIdx + 1}
                      </span>
                      <span className="min-w-0 flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={idx === 0}
                  onClick={() => setIdx((i) => Math.max(0, i - 1))}
                  className="h-10 rounded-xl px-4 text-xs font-bold"
                >
                  السابق
                </Button>
                {idx + 1 < items.length ? (
                  <Button
                    type="button"
                    onClick={() => setIdx((i) => i + 1)}
                    className="h-10 rounded-xl px-5 text-xs font-bold"
                  >
                    السؤال التالي
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={submitMock}
                    className="h-10 rounded-xl px-5 text-xs font-extrabold"
                  >
                    <CheckCircle2 className="size-4" />
                    <span>إنهاء وإصدار النتيجة</span>
                  </Button>
                )}
              </div>
            </div>
          )}

          {finished && (
            <div className="space-y-4 text-center animate-rise">
              <div className="mx-auto inline-flex flex-col items-center rounded-3xl border border-primary/40 bg-primary/10 px-8 py-4">
                <span className="text-xs font-bold text-primary">الدرجة الإجمالية</span>
                <span dir="ltr" className="mt-1 font-display text-4xl font-black text-foreground tabular-nums">
                  Band {finished.overallBand.toFixed(1)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" dir="ltr">
                {[
                  { label: "Listening", val: finished.listeningBand },
                  { label: "Reading", val: finished.readingBand },
                  { label: "Writing", val: finished.writingBand },
                  { label: "Speaking", val: finished.speakingBand },
                ].map((b) => (
                  <div key={b.label} className="rounded-2xl border border-border bg-card p-3">
                    <p className="text-[11px] font-bold text-muted-foreground">{b.label}</p>
                    <p className="mt-1 font-display text-2xl font-black text-foreground tabular-nums">
                      {b.val.toFixed(1)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-start">
                <p className="text-xs font-extrabold text-foreground">مراجعة الإجابات الخاطئة</p>
                {items.filter((it) => answers[it.id] !== it.answer).length === 0 ? (
                  <div className="rounded-2xl bg-success/10 p-4 text-center text-xs font-bold text-success">
                    علامة كاملة في جميع أقسام المحاكاة!
                  </div>
                ) : (
                  items
                    .filter((it) => answers[it.id] !== it.answer)
                    .map((it) => (
                      <div key={it.id} className="rounded-2xl border border-border bg-card p-3 text-xs">
                        <p dir="ltr" className="font-bold text-foreground">
                          {it.prompt}
                        </p>
                        <p dir="ltr" className="mt-1 text-success font-semibold">
                          Correct: {it.answer}
                        </p>
                        <p className="mt-1 text-[11px] text-muted-foreground">{it.explanation}</p>
                      </div>
                    ))
                )}
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  onClick={() => {
                    setFinished(null);
                    setStarted(false);
                  }}
                  variant="secondary"
                  className="h-11 flex-1 rounded-2xl text-xs font-bold"
                >
                  <RotateCcw className="size-4" />
                  <span>إعادة الاختبار</span>
                </Button>
                <Button
                  type="button"
                  onClick={onClose}
                  className="h-11 flex-1 rounded-2xl text-xs font-bold"
                >
                  تم
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
