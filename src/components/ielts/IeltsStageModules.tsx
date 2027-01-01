import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Headphones,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Timer,
  Volume2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import type {
  IeltsErrorLogEntry,
  IeltsListeningDrill,
  IeltsReadingPassage,
  IeltsSpeakingSimulation,
  IeltsVocabItem,
} from "../../data/ielts/types";
import { formatReadablePron } from "../../lib/ipaToArabic";
import { cn } from "../../lib/utils";
import {
  pauseAudio,
  playAudio,
  resumeAudio,
  stopAudio,
  useAudioEngine,
} from "../../utils/audioEngine";

function normalizeAnswer(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s+/g, " ");
}

function isCorrectAnswer(userVal: string, target: string, accepted?: string[]): boolean {
  const norm = normalizeAnswer(userVal);
  if (!norm) return false;
  if (norm === normalizeAnswer(target)) return true;
  if (accepted?.some((a) => normalizeAnswer(a) === norm)) return true;
  return false;
}

/* ============================================================================
   1. ADVANCED VOCABULARY & COLLOCATIONS MODULE (22–24 Band 7.5–9.0 items)
   ============================================================================ */
export function IeltsVocabModule({
  items,
  masteredIds,
  onToggleMastered,
  onMarkModuleDone,
}: {
  items: IeltsVocabItem[];
  masteredIds: Set<string>;
  onToggleMastered: (id: string) => void;
  onMarkModuleDone: () => void;
}) {
  const [query, setQuery] = useState("");
  const [showOnlyUnmastered, setShowOnlyUnmastered] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (showOnlyUnmastered && masteredIds.has(item.id)) return false;
      if (!q) return true;
      return (
        item.term.toLowerCase().includes(q) ||
        item.arabic.includes(q) ||
        item.collocation.toLowerCase().includes(q) ||
        item.band9Upgrade.toLowerCase().includes(q)
      );
    });
  }, [items, query, showOnlyUnmastered, masteredIds]);

  const masteredHere = items.filter((i) => masteredIds.has(i.id)).length;

  return (
    <div className="space-y-3.5">
      {/* Top summary & filter bar */}
      <div className="glass-panel rounded-2xl border border-[#C8B69E]/60 bg-[#FAF6EE] p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[13px] font-extrabold text-foreground">
              المفردات الأكاديمية والتلازمات ({masteredHere} / {items.length})
            </p>
            <p className="text-[11px] text-muted-foreground">
              ترقية مباشرة من المفردات البسيطة إلى مستوى Band 8.5–9.0
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onMarkModuleDone();
              toast.success("تم تسجيل إتمام وحدة المفردات");
            }}
            className="glass-dark-btn inline-flex h-8 items-center gap-1.5 rounded-full bg-[#3E2723] px-3.5 text-[11px] font-extrabold text-[#FAF6EE] transition active:scale-95"
          >
            <CheckCircle2 className="size-3.5" />
            <span>إتمام الوحدة</span>
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1">
            <Search className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث بالكلمة أو المعنى أو التلازم..."
              className="h-9 w-full rounded-xl border border-[#C8B69E]/60 bg-white/75 pr-9 pl-3 text-[12px] text-foreground outline-none focus:border-primary"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowOnlyUnmastered((v) => !v)}
            className={cn(
              "glass-pill h-9 rounded-xl border px-3 text-[11px] font-bold transition",
              showOnlyUnmastered
                ? "border-primary bg-primary/15 text-primary"
                : "border-[#C8B69E]/60 bg-[#F4ECE0] text-foreground",
            )}
          >
            {showOnlyUnmastered ? "عرض غير المتقنة فقط ✓" : "كل الكلمات"}
          </button>
        </div>
      </div>

      {/* Vocab cards */}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {filtered.map((item, idx) => {
          const mastered = masteredIds.has(item.id);
          return (
            <article
              key={item.id}
              dir="ltr"
              className={cn(
                "glass-panel relative rounded-2xl border p-3.5 text-left transition",
                mastered
                  ? "border-emerald-600/45 bg-emerald-50/45 dark:bg-emerald-950/20"
                  : "border-[#C8B69E]/55 bg-[#FAF6EE]",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="font-mono text-[10px] font-bold text-[#9E6E46]">
                      #{idx + 1}
                    </span>
                    <h4 className="font-display text-[17px] font-black tracking-tight text-foreground">
                      {item.term}
                    </h4>
                    <span className="rounded-full bg-[#EFE4D0] px-2 py-0.5 text-[10px] font-bold text-[#5E3B22]">
                      {item.partOfSpeech}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] font-bold text-primary/85" dir="rtl">
                    <span>اللفظ: </span>
                    <span data-no-ui-translate="true">{formatReadablePron(item.ipa, item.term, "en")}</span>
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={`Listen to ${item.term}`}
                    onClick={() =>
                      playAudio(`${item.term}. ${item.contextSentence}`, {
                        lang: "en-GB",
                        key: `ielts-v-${item.id}`,
                      })
                    }
                    className="glass-pill grid size-8 place-items-center rounded-full border border-[#C8B69E]/70 bg-[#F4ECE0] text-[#3E2723] transition hover:border-primary active:scale-95"
                  >
                    <Volume2 className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Mark mastered"
                    onClick={() => onToggleMastered(item.id)}
                    className={cn(
                      "grid size-8 place-items-center rounded-full border transition active:scale-95",
                      mastered
                        ? "border-emerald-600 bg-emerald-600 text-white"
                        : "glass-pill border-[#C8B69E]/70 bg-white/70 text-muted-foreground hover:border-emerald-600",
                    )}
                  >
                    <CheckCircle2 className="size-3.5" />
                  </button>
                </div>
              </div>

              <p dir="rtl" className="mt-2 text-right text-[13px] font-bold text-[#3E2723] dark:text-[#F5E6C8]">
                {item.arabic}
              </p>

              {/* Basic -> Band 9 Upgrade Strip */}
              <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#D4A359]/35 bg-[#F4ECE0]/75 px-2.5 py-1.5 text-[11px] dark:bg-white/5">
                <span className="line-through opacity-65">{item.basicWord}</span>
                <ArrowRight className="size-3 text-[#B8843B]" />
                <span className="font-extrabold text-[#6B462B] dark:text-[#F3C37A]">
                  {item.band9Upgrade}
                </span>
              </div>

              <p className="mt-2 text-[11.5px] font-semibold text-[#7A5533] dark:text-[#E5C58A]">
                Collocation: <span className="font-bold">{item.collocation}</span>
              </p>

              <p className="mt-1.5 text-[12px] leading-relaxed text-foreground/90">
                “{item.contextSentence}”
              </p>

              <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-[#EFE4D0]/55 px-2.5 py-1.5 text-[10.5px] text-muted-foreground dark:bg-white/5">
                <Sparkles className="mt-0.5 size-3 shrink-0 text-[#B8843B]" />
                <span>{item.examTip}</span>
              </p>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   2. INTENSIVE LISTENING & ANALYSIS MODULE (1m Rapid + 3m Full + 10 Qs)
   ============================================================================ */
function highlightKeywords(text: string, keywords: string[]): React.ReactNode {
  if (!keywords.length) return text;
  const escaped = keywords
    .filter((k) => k.trim().length > 2)
    .sort((a, b) => b.length - a.length)
    .map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!escaped.length) return text;
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);
  const lowerSet = new Set(keywords.map((k) => k.toLowerCase()));
  return parts.map((part, i) =>
    lowerSet.has(part.toLowerCase()) ? (
      <mark
        key={i}
        className="rounded bg-[#E9C98E]/65 px-1 py-0.5 font-bold text-[#2B170A] dark:bg-[#D4A359]/40 dark:text-[#FFF5E0]"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );
}

export function IeltsListeningModule({
  stageNumber,
  stageTitle,
  drill,
  onComplete,
  onLogErrors,
}: {
  stageNumber: number;
  stageTitle: string;
  drill: IeltsListeningDrill;
  onComplete: (scorePct: number) => void;
  onLogErrors: (entries: Omit<IeltsErrorLogEntry, "id" | "createdAt">[]) => void;
}) {
  const audio = useAudioEngine();
  const [mode, setMode] = useState<"rapid" | "full">("full");
  const [rate, setRate] = useState<0.85 | 1.0 | 1.15>(1.0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [pausedKey, setPausedKey] = useState<string | null>(null);

  const activeKey = `ielts-listen-${stageNumber}-${mode}`;
  const isThisPlaying = audio.lastKey === activeKey && audio.isPlaying;
  const isThisPaused = audio.lastKey === activeKey && !audio.isPlaying && pausedKey === activeKey;
  const activeScript = mode === "rapid" ? drill.rapidScript : drill.fullScript;

  useEffect(() => {
    setPausedKey(null);
    return () => {
      if (audio.lastKey?.startsWith(`ielts-listen-${stageNumber}-`)) {
        stopAudio();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageNumber]);

  const handlePlayToggle = () => {
    if (isThisPlaying) {
      pauseAudio();
      setPausedKey(activeKey);
    } else if (isThisPaused) {
      setPausedKey(null);
      resumeAudio();
    } else {
      setPausedKey(null);
      playAudio(activeScript, {
        lang: "en-GB",
        rate,
        exactRate: true,
        key: activeKey,
        style: "podcast",
        onEnd: () => setPausedKey(null),
        onError: () => setPausedKey(null),
      });
    }
  };

  const handleSubmit = () => {
    let correct = 0;
    const errors: Omit<IeltsErrorLogEntry, "id" | "createdAt">[] = [];
    drill.questions.forEach((q) => {
      const userVal = answers[q.id] || "";
      if (isCorrectAnswer(userVal, q.answer, q.acceptedAnswers)) {
        correct++;
      } else {
        errors.push({
          stageNumber,
          stageTitle,
          module: "listening",
          questionPrompt: q.prompt,
          userAnswer: userVal || "بدون إجابة",
          correctAnswer: q.answer,
          explanation: `${q.trapAnalysis} (${q.paraphraseNote})`,
        });
      }
    });
    const pct = Math.round((correct / drill.questions.length) * 100);
    setSubmitted(true);
    setShowTranscript(true);
    onComplete(pct);
    if (errors.length) onLogErrors(errors);
    toast.success(`نتيجة الاستماع: ${correct}/${drill.questions.length} (${pct}%)`);
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  const correctCount = submitted
    ? drill.questions.filter((q) => isCorrectAnswer(answers[q.id] || "", q.answer, q.acceptedAnswers)).length
    : 0;

  return (
    <div className="space-y-4">
      {/* Audio Console Card */}
      <div className="glass-dark-panel rounded-3xl bg-gradient-to-br from-[#3E2723] via-[#4A3222] to-[#2B170A] p-4 text-[#FAF6EE] shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-[#F3C37A]">
              <Headphones className="size-3" />
              <span>{drill.formatLabel}</span>
            </span>
            <h3 dir="ltr" className="mt-2 text-left font-display text-[15.5px] font-extrabold leading-snug">
              {drill.title}
            </h3>
          </div>
          <div className="flex items-center gap-1 rounded-full bg-black/30 p-1">
            {(["rapid", "full"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  stopAudio();
                  setMode(m);
                }}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[10.5px] font-bold transition",
                  mode === m ? "bg-[#E9C98E] text-[#2B170A]" : "text-white/80 hover:text-white",
                )}
              >
                {m === "rapid" ? drill.rapidDurationLabel : drill.fullDurationLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePlayToggle}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#F3C37A] px-5 text-[12.5px] font-black text-[#2B170A] shadow transition hover:brightness-105 active:scale-95"
            >
              {isThisPlaying ? <Pause className="size-4" /> : <Play className="size-4" />}
              <span>
                {isThisPlaying ? "إيقاف مؤقت" : isThisPaused ? "استئناف" : "تشغيل التسجيل"}
              </span>
            </button>
            {(isThisPlaying || isThisPaused) && (
              <button
                type="button"
                onClick={() => stopAudio()}
                aria-label="Stop audio"
                className="grid size-10 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
              >
                <Square className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {([0.85, 1.0, 1.15] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setRate(spd)}
                className={cn(
                  "rounded-lg px-2.5 py-1 font-mono text-[10.5px] font-bold transition",
                  rate === spd ? "bg-white text-[#2B170A]" : "bg-white/10 text-white/80 hover:bg-white/20",
                )}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        {/* Toggle Transcript */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-white/20"
          >
            {showTranscript ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            <span>{showTranscript ? "إخفاء النص الصوتي" : "إظهار النص مع الكلمات المفتاحية"}</span>
          </button>
          {audio.isBuffering && (
            <span className="text-[11px] text-[#F3C37A]">جارٍ تجهيز الصوت البريطاني...</span>
          )}
        </div>

        {showTranscript && (
          <div
            dir="ltr"
            className="mt-3 space-y-2 rounded-2xl bg-black/25 p-3.5 text-left text-[12.5px] leading-relaxed text-[#FAF6EE]/95"
          >
            <p className="text-[11px] font-bold text-[#F3C37A]">
              {mode === "rapid" ? drill.rapidScriptTitle : drill.fullScriptTitle}
            </p>
            {activeScript.split("\n\n").map((para, i) => (
              <p key={i}>{highlightKeywords(para, drill.targetKeywords)}</p>
            ))}
            {submitted && drill.paraphraseHighlights.length > 0 && (
              <div className="mt-3 space-y-1.5 rounded-xl border border-[#F3C37A]/35 bg-white/10 p-2.5">
                <p className="text-[10.5px] font-extrabold text-[#F3C37A]">
                  Paraphrase Map (Spoken → Exam Question)
                </p>
                {drill.paraphraseHighlights.map((ph, i) => (
                  <p key={i} className="text-[11px]">
                    <span className="italic opacity-90">“{ph.spoken}”</span>{" "}
                    <span className="text-[#F3C37A]">→</span>{" "}
                    <span className="font-bold">{ph.questionEquivalent}</span>
                  </p>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Comprehension Questions */}
      <div className="space-y-3">
        {drill.questions.map((q, idx) => {
          const val = answers[q.id] || "";
          const ok = submitted && isCorrectAnswer(val, q.answer, q.acceptedAnswers);
          const wrong = submitted && !ok;
          return (
            <div
              key={q.id}
              dir="ltr"
              className={cn(
                "glass-panel rounded-2xl border p-3.5 text-left transition",
                ok
                  ? "border-emerald-600/50 bg-emerald-50/40 dark:bg-emerald-950/20"
                  : wrong
                    ? "border-rose-500/50 bg-rose-50/40 dark:bg-rose-950/20"
                    : "border-[#C8B69E]/55 bg-[#FAF6EE]",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-bold leading-snug text-foreground">
                  <span className="mr-1.5 font-mono text-[11px] font-black text-[#9E6E46]">
                    Q{idx + 1}.
                  </span>
                  {q.prompt}
                </p>
                <span className="shrink-0 rounded-full bg-[#EFE4D0] px-2 py-0.5 text-[9.5px] font-extrabold uppercase text-[#5E3B22]">
                  {q.kind}
                </span>
              </div>

              {q.kind === "fill" ? (
                <input
                  type="text"
                  disabled={submitted}
                  value={val}
                  onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                  placeholder="Type exact academic word..."
                  className="mt-2.5 h-10 w-full rounded-xl border border-[#C8B69E]/70 bg-white/80 px-3 text-[13px] font-semibold text-foreground outline-none focus:border-primary disabled:opacity-80"
                />
              ) : (
                <div className="mt-2.5 grid grid-cols-1 gap-1.5">
                  {q.options?.map((opt) => {
                    const selected = val === opt;
                    const isAnswer = opt === q.answer;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className={cn(
                          "rounded-xl border px-3 py-2 text-left text-[12px] font-semibold transition",
                          submitted && isAnswer
                            ? "border-emerald-600 bg-emerald-600/15 text-emerald-900 dark:text-emerald-200"
                            : submitted && selected && !isAnswer
                              ? "border-rose-500 bg-rose-500/15 text-rose-900 dark:text-rose-200"
                              : selected
                                ? "glass-dark-btn border-[#3E2723] bg-[#3E2723] text-white"
                                : "glass-pill border-[#C8B69E]/55 bg-white/70 text-foreground hover:border-primary",
                        )}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {submitted && (
                <div className="mt-3 space-y-1 rounded-xl border border-[#D4A359]/35 bg-[#F4ECE0]/80 p-2.5 text-[11.5px] dark:bg-white/5">
                  <p className="flex items-center gap-1.5 font-extrabold">
                    {ok ? (
                      <>
                        <CheckCircle2 className="size-3.5 text-emerald-600" />
                        <span className="text-emerald-700 dark:text-emerald-300">Correct!</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="size-3.5 text-rose-600" />
                        <span className="text-rose-700 dark:text-rose-300">
                          Answer: {q.answer}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-foreground/85">
                    <strong>Keyword cue:</strong> {q.keywordHint}
                  </p>
                  <p className="flex items-start gap-1 text-foreground/85">
                    <AlertTriangle className="mt-0.5 size-3 shrink-0 text-amber-600" />
                    <span>
                      <strong>Trap Analysis:</strong> {q.trapAnalysis}
                    </span>
                  </p>
                  <p className="text-muted-foreground">
                    <strong>Paraphrase:</strong> {q.paraphraseNote}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit / Result Bar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C8B69E]/60 bg-[#FAF6EE] p-3.5">
        {submitted ? (
          <>
            <p className="text-[13px] font-extrabold text-foreground">
              النتيجة: {correctCount} / {drill.questions.length} (
              {Math.round((correctCount / drill.questions.length) * 100)}%)
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C8B69E] bg-[#F4ECE0] px-4 text-[11.5px] font-bold text-foreground"
            >
              <RotateCcw className="size-3.5" />
              <span>إعادة المحاولة</span>
            </button>
          </>
        ) : (
          <>
            <p className="text-[12px] text-muted-foreground">
              أجبت على {Object.keys(answers).filter((k) => answers[k]).length} من{" "}
              {drill.questions.length}
            </p>
            <button
              type="button"
              onClick={handleSubmit}
              className="glass-dark-btn inline-flex h-10 items-center gap-1.5 rounded-full bg-[#3E2723] px-5 text-[12px] font-extrabold text-[#FAF6EE] active:scale-95"
            >
              <CheckCircle2 className="size-4" />
              <span>تصحيح وكشف الفخاخ</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   3. READING PASSAGE & DEEP EVIDENCE ANALYSIS MODULE
   ============================================================================ */
export function IeltsReadingModule({
  stageNumber,
  stageTitle,
  passage,
  onComplete,
  onLogErrors,
}: {
  stageNumber: number;
  stageTitle: string;
  passage: IeltsReadingPassage;
  onComplete: (scorePct: number) => void;
  onLogErrors: (entries: Omit<IeltsErrorLogEntry, "id" | "createdAt">[]) => void;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [activeEvidence, setActiveEvidence] = useState<{
    paragraphLabel: string;
    sentence: string;
  } | null>(null);
  const paraRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const jumpToEvidence = (paragraphLabel: string, sentence: string) => {
    setActiveEvidence({ paragraphLabel, sentence });
    const el = paraRefs.current[paragraphLabel];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleSubmit = () => {
    let correct = 0;
    const errors: Omit<IeltsErrorLogEntry, "id" | "createdAt">[] = [];
    passage.questions.forEach((q) => {
      const userVal = answers[q.id] || "";
      if (isCorrectAnswer(userVal, q.answer, q.acceptedAnswers)) {
        correct++;
      } else {
        errors.push({
          stageNumber,
          stageTitle,
          module: "reading",
          questionPrompt: q.prompt,
          userAnswer: userVal || "بدون إجابة",
          correctAnswer: q.answer,
          explanation: `[Paragraph ${q.paragraphLabel}] ${q.explanation}`,
        });
      }
    });
    const pct = Math.round((correct / passage.questions.length) * 100);
    setSubmitted(true);
    onComplete(pct);
    if (errors.length) onLogErrors(errors);
    toast.success(`نتيجة القراءة: ${correct}/${passage.questions.length} (${pct}%)`);
  };

  const renderHighlightedParagraph = (label: string, text: string) => {
    if (!activeEvidence || activeEvidence.paragraphLabel !== label || !activeEvidence.sentence) {
      return text;
    }
    const idx = text.indexOf(activeEvidence.sentence);
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="rounded bg-[#E9C98E]/80 px-1 py-0.5 font-semibold text-[#2B170A] ring-2 ring-[#B8843B]/50">
          {activeEvidence.sentence}
        </mark>
        {text.slice(idx + activeEvidence.sentence.length)}
      </>
    );
  };

  const correctCount = submitted
    ? passage.questions.filter((q) => isCorrectAnswer(answers[q.id] || "", q.answer, q.acceptedAnswers)).length
    : 0;

  return (
    <div className="space-y-4">
      {/* Passage Card */}
      <div
        dir="ltr"
        className="glass-panel space-y-3 rounded-3xl border border-[#C8B69E]/65 bg-[#FAF6EE] p-4 text-left shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#9E6E46]/20 pb-2.5">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE4D0] px-2.5 py-0.5 text-[10px] font-bold text-[#5E3B22]">
              <BookOpen className="size-3" />
              <span>{passage.wordCountLabel}</span>
            </span>
            <h3 className="mt-1.5 font-display text-[17px] font-black text-foreground">
              {passage.title}
            </h3>
            <p className="text-[11px] text-muted-foreground">{passage.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={() =>
              playAudio(
                passage.paragraphs.map((p) => `Paragraph ${p.label}. ${p.text}`).join(" "),
                { lang: "en-GB", key: `ielts-read-${stageNumber}`, style: "podcast" },
              )
            }
            className="glass-pill inline-flex h-8 items-center gap-1.5 rounded-full border border-[#C8B69E]/70 bg-[#F4ECE0] px-3 text-[11px] font-bold text-[#3E2723]"
          >
            <Volume2 className="size-3.5" />
            <span>Listen</span>
          </button>
        </div>

        <div className="space-y-3">
          {passage.paragraphs.map((p) => {
            const isActive = activeEvidence?.paragraphLabel === p.label;
            return (
              <div
                key={p.label}
                ref={(el) => {
                  paraRefs.current[p.label] = el;
                }}
                className={cn(
                  "rounded-2xl border p-3 text-[13px] leading-[1.7] transition",
                  isActive
                    ? "border-[#D4A359] bg-[#FFF8E6]/80 shadow-sm dark:bg-[#D4A359]/10"
                    : "border-transparent bg-white/45 dark:bg-white/5",
                )}
              >
                <span className="mr-2 inline-grid size-6 place-items-center rounded-lg bg-[#3E2723] font-mono text-[11px] font-black text-[#FAF6EE]">
                  {p.label}
                </span>
                {renderHighlightedParagraph(p.label, p.text)}
              </div>
            );
          })}
        </div>
      </div>

      {/* Reading Questions */}
      <div className="space-y-3">
        {passage.questions.map((q, idx) => {
          const val = answers[q.id] || "";
          const ok = submitted && isCorrectAnswer(val, q.answer, q.acceptedAnswers);
          const wrong = submitted && !ok;
          return (
            <div
              key={q.id}
              dir="ltr"
              className={cn(
                "glass-panel rounded-2xl border p-3.5 text-left transition",
                ok
                  ? "border-emerald-600/50 bg-emerald-50/40 dark:bg-emerald-950/20"
                  : wrong
                    ? "border-rose-500/50 bg-rose-50/40 dark:bg-rose-950/20"
                    : "border-[#C8B69E]/55 bg-[#FAF6EE]",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-bold leading-snug text-foreground">
                  <span className="mr-1.5 font-mono text-[11px] font-black text-[#9E6E46]">
                    R{idx + 1}.
                  </span>
                  {q.prompt}
                </p>
                <span className="shrink-0 rounded-full bg-[#EFE4D0] px-2 py-0.5 text-[9.5px] font-extrabold uppercase text-[#5E3B22]">
                  {q.kind.replace("_", " ")}
                </span>
              </div>

              {q.kind === "summary_completion" ? (
                <input
                  type="text"
                  disabled={submitted}
                  value={val}
                  onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                  placeholder="Type exact word from the passage..."
                  className="mt-2.5 h-10 w-full rounded-xl border border-[#C8B69E]/70 bg-white/80 px-3 text-[13px] font-semibold text-foreground outline-none focus:border-primary"
                />
              ) : (
                <div className="mt-2.5 grid grid-cols-1 gap-1.5">
                  {q.options?.map((opt) => {
                    const selected = val === opt;
                    const isAnswer = opt === q.answer;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={submitted}
                        onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                        className={cn(
                          "rounded-xl border px-3 py-2 text-left text-[12px] font-semibold transition",
                          submitted && isAnswer
                            ? "border-emerald-600 bg-emerald-600/15 text-emerald-900 dark:text-emerald-200"
                            : submitted && selected && !isAnswer
                              ? "border-rose-500 bg-rose-500/15 text-rose-900 dark:text-rose-200"
                              : selected
                                ? "glass-dark-btn border-[#3E2723] bg-[#3E2723] text-white"
                                : "glass-pill border-[#C8B69E]/55 bg-white/70 text-foreground hover:border-primary",
                        )}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {submitted && (
                <div className="mt-3 space-y-1.5 rounded-xl border border-[#D4A359]/35 bg-[#F4ECE0]/80 p-2.5 text-[11.5px] dark:bg-white/5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-extrabold">
                      {ok ? (
                        <>
                          <CheckCircle2 className="size-3.5 text-emerald-600" />
                          <span className="text-emerald-700 dark:text-emerald-300">Correct!</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="size-3.5 text-rose-600" />
                          <span className="text-rose-700 dark:text-rose-300">
                            Answer: {q.answer}
                          </span>
                        </>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => jumpToEvidence(q.paragraphLabel, q.evidenceSentence)}
                      className="rounded-full bg-[#3E2723] px-2.5 py-0.5 text-[10px] font-bold text-[#F3C37A] transition hover:brightness-110"
                    >
                      Highlight Evidence (Para {q.paragraphLabel}) ↑
                    </button>
                  </div>
                  <p className="italic text-foreground/85">“{q.evidenceSentence}”</p>
                  <p className="text-muted-foreground">{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit Bar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#C8B69E]/60 bg-[#FAF6EE] p-3.5">
        {submitted ? (
          <>
            <p className="text-[13px] font-extrabold text-foreground">
              نتيجة القراءة: {correctCount} / {passage.questions.length} (
              {Math.round((correctCount / passage.questions.length) * 100)}%)
            </p>
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setSubmitted(false);
                setActiveEvidence(null);
              }}
              className="glass-pill inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C8B69E] bg-[#F4ECE0] px-4 text-[11.5px] font-bold text-foreground"
            >
              <RotateCcw className="size-3.5" />
              <span>إعادة المحاولة</span>
            </button>
          </>
        ) : (
          <>
            <p className="text-[12px] text-muted-foreground">
              أجبت على {Object.keys(answers).filter((k) => answers[k]).length} من{" "}
              {passage.questions.length}
            </p>
            <button
              type="button"
              onClick={handleSubmit}
              className="glass-dark-btn inline-flex h-10 items-center gap-1.5 rounded-full bg-[#3E2723] px-5 text-[12px] font-extrabold text-[#FAF6EE] active:scale-95"
            >
              <CheckCircle2 className="size-4" />
              <span>تصحيح وإبراز الأدلة في النص</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ============================================================================
   4. SPEAKING SIMULATION MODULE (Part 1, Part 2 Timers + Recorder, Part 3)
   ============================================================================ */
export function IeltsSpeakingModule({
  speaking,
  onMarkModuleDone,
}: {
  speaking: IeltsSpeakingSimulation;
  onMarkModuleDone: () => void;
}) {
  const [part, setPart] = useState<1 | 2 | 3>(2);
  const [openModel, setOpenModel] = useState<Record<string, boolean>>({});
  const [timerMode, setTimerMode] = useState<"idle" | "prep" | "speak">("idle");
  const [secondsLeft, setSecondsLeft] = useState(60);

  // Voice recording state (real MediaRecorder with graceful fallback)
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (timerMode === "idle") return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (timerMode === "prep") {
            toast.info("انتهى وقت التحضير! ابدأ التحدث الآن (دقيقتان)");
            setTimerMode("speak");
            return 120;
          }
          toast.success("اكتمل وقت المحادثة (دقيقتان)!");
          setTimerMode("idle");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerMode]);

  useEffect(() => {
    return () => {
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, [recordedUrl]);

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.info("التسجيل غير متاح على هذا المتصفح — استخدم المؤقت للتقييم الذاتي");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setRecordedUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      recorderRef.current = mr;
      setRecording(true);
    } catch {
      toast.error("تعذر الوصول للميكروفون — يمكنك التدرّب باستخدام المؤقت وإجابات Band 9");
    }
  };

  const stopRecording = () => {
    if (recorderRef.current && recording) {
      recorderRef.current.stop();
      setRecording(false);
    }
  };

  const fmtTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="space-y-4">
      {/* Sub-tab switcher */}
      <div className="glass-panel flex items-center justify-between gap-2 rounded-2xl border border-[#C8B69E]/60 bg-[#FAF6EE] p-2">
        <div className="grid flex-1 grid-cols-3 gap-1.5">
          {([1, 2, 3] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPart(p)}
              className={cn(
                "rounded-xl py-2 text-[12px] font-extrabold transition",
                part === p
                  ? "glass-dark-btn bg-[#3E2723] text-[#FAF6EE]"
                  : "glass-pill text-foreground/80 hover:text-foreground",
              )}
            >
              Part {p}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            onMarkModuleDone();
            toast.success("تم تسجيل إتمام وحدة المحادثة");
          }}
          className="glass-pill shrink-0 rounded-xl border border-emerald-600/40 bg-emerald-600/10 px-3 py-2 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300"
        >
          ✓ إتمام
        </button>
      </div>

      {/* Part 1 */}
      {part === 1 && (
        <div dir="ltr" className="space-y-3 text-left">
          {speaking.part1.map((item, i) => {
            const key = `p1-${i}`;
            const expanded = Boolean(openModel[key]);
            return (
              <div key={key} className="glass-panel rounded-2xl border border-[#C8B69E]/60 bg-[#FAF6EE] p-4">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[14px] font-extrabold text-foreground">{item.question}</p>
                  <button
                    type="button"
                    onClick={() => playAudio(item.question, { lang: "en-GB", key })}
                    className="glass-pill grid size-8 shrink-0 place-items-center rounded-full border border-[#C8B69E]/60"
                  >
                    <Volume2 className="size-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenModel((p) => ({ ...p, [key]: !expanded }))}
                  className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#9E6E46]"
                >
                  {expanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                  <span>Band 8.5–9.0 Model Answer</span>
                </button>
                {expanded && (
                  <div className="mt-2 space-y-2 rounded-xl bg-[#EFE4D0]/65 p-3 text-[12.5px] leading-relaxed dark:bg-white/5">
                    <p>{item.modelAnswer}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.idioms.map((id) => (
                        <span key={id} className="rounded-full bg-[#3E2723] px-2.5 py-0.5 text-[10.5px] font-bold text-[#F3C37A]">
                          {id}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Part 2 Cue Card with 1m Prep + 2m Speak Timer + Voice Recorder */}
      {part === 2 && (
        <div dir="ltr" className="space-y-3 text-left">
          <div className="glass-panel rounded-3xl border border-[#C8B69E]/70 bg-[#FAF6EE] p-4 shadow-sm">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EFE4D0] px-2.5 py-0.5 text-[10px] font-extrabold text-[#5E3B22]">
              Cue Card · Long Turn
            </span>
            <h4 className="mt-2 font-display text-[16px] font-black text-foreground">
              {speaking.part2.topic}
            </h4>
            <p className="mt-2 text-[12px] font-semibold text-muted-foreground">You should say:</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-[12.5px] text-foreground/90">
              {speaking.part2.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>

            {/* Timers & Mic Controls */}
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#D4A359]/35 bg-[#F4ECE0]/80 p-3 dark:bg-white/5">
              <div className="flex items-center gap-2 font-mono text-[18px] font-black text-[#3E2723] dark:text-[#F3C37A]">
                <Timer className="size-4" />
                <span>{fmtTime(secondsLeft)}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setTimerMode("prep");
                  setSecondsLeft(60);
                }}
                className="glass-pill rounded-full border border-[#C8B69E] bg-white/80 px-3 py-1.5 text-[11px] font-bold"
              >
                1m Prep
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerMode("speak");
                  setSecondsLeft(120);
                }}
                className="glass-dark-btn rounded-full bg-[#3E2723] px-3 py-1.5 text-[11px] font-bold text-[#FAF6EE]"
              >
                2m Speak
              </button>
              {timerMode !== "idle" && (
                <button
                  type="button"
                  onClick={() => setTimerMode("idle")}
                  className="rounded-full bg-rose-500/15 px-3 py-1.5 text-[11px] font-bold text-rose-700 dark:text-rose-300"
                >
                  Stop Timer
                </button>
              )}
              <button
                type="button"
                onClick={recording ? stopRecording : startRecording}
                className={cn(
                  "ml-auto inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold text-white transition active:scale-95",
                  recording ? "animate-pulse bg-rose-600" : "bg-[#6B462B]",
                )}
              >
                <Mic className="size-3.5" />
                <span>{recording ? "Stop Recording" : "Record Voice"}</span>
              </button>
            </div>

            {recordedUrl && (
              <div className="mt-3 rounded-xl bg-[#EFE4D0]/65 p-2.5 dark:bg-white/5">
                <p className="mb-1 text-[10.5px] font-bold text-[#5E3B22]">
                  Your Recording (Self-Check Playback)
                </p>
                <audio controls src={recordedUrl} className="h-9 w-full" />
              </div>
            )}

            {/* Band 9 Model Answer */}
            <div className="mt-4 space-y-2 rounded-2xl border border-[#D4A359]/35 bg-[#EFE4D0]/55 p-3.5 dark:bg-white/5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-extrabold text-[#5E3B22] dark:text-[#F3C37A]">
                  Band 8.5–9.0 Model Answer
                </p>
                <button
                  type="button"
                  onClick={() =>
                    playAudio(speaking.part2.modelAnswer, { lang: "en-GB", key: "ielts-p2-model" })
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-[#3E2723] px-2.5 py-1 text-[10.5px] font-bold text-[#F3C37A]"
                >
                  <Volume2 className="size-3" />
                  <span>Listen</span>
                </button>
              </div>
              <p className="text-[12.5px] leading-relaxed text-foreground/95">
                {speaking.part2.modelAnswer}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {speaking.part2.idioms.map((id) => (
                  <span key={id} className="rounded-full bg-[#3E2723] px-2.5 py-0.5 text-[10.5px] font-bold text-[#F3C37A]">
                    {id}
                  </span>
                ))}
                {speaking.part2.discourseMarkers.map((dm) => (
                  <span key={dm} className="rounded-full border border-[#9E6E46]/40 bg-white/70 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#5E3B22]">
                    {dm}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Part 3 Abstract Discussion */}
      {part === 3 && (
        <div dir="ltr" className="space-y-3 text-left">
          {speaking.part3.map((item, i) => {
            const key = `p3-${i}`;
            const expanded = Boolean(openModel[key]);
            return (
              <div key={key} className="glass-panel rounded-2xl border border-[#C8B69E]/60 bg-[#FAF6EE] p-4">
                <span className="inline-flex rounded-full bg-[#EFE4D0] px-2.5 py-0.5 text-[10px] font-bold text-[#5E3B22]">
                  Angle: {item.abstractAngle}
                </span>
                <div className="mt-2 flex items-start justify-between gap-2">
                  <p className="text-[14px] font-extrabold text-foreground">{item.question}</p>
                  <button
                    type="button"
                    onClick={() => playAudio(item.question, { lang: "en-GB", key })}
                    className="glass-pill grid size-8 shrink-0 place-items-center rounded-full border border-[#C8B69E]/60"
                  >
                    <Volume2 className="size-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setOpenModel((p) => ({ ...p, [key]: !expanded }))}
                  className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#9E6E46]"
                >
                  {expanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                  <span>Band 9 Abstract Model Answer</span>
                </button>
                {expanded && (
                  <div className="mt-2 space-y-2 rounded-xl bg-[#EFE4D0]/65 p-3 text-[12.5px] leading-relaxed dark:bg-white/5">
                    <p>{item.modelAnswer}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {item.idioms.map((id) => (
                        <span key={id} className="rounded-full bg-[#3E2723] px-2.5 py-0.5 text-[10.5px] font-bold text-[#F3C37A]">
                          {id}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
