import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Timer,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { MarkDifficultButton } from "../MarkDifficultButton";
import { isExamQuestionCorrect } from "../../data/exams/engine";
import type { ExamCertSpec, ExamLessonQuestion, ExamVocabItem } from "../../data/exams/types";
import { formatReadablePron } from "../../lib/ipaToArabic";
import { createSeededRng, shuffleWithRng } from "../../lib/questions";
import { cn } from "../../lib/utils";
import {
  pauseAudio,
  playAudio,
  prefetchAudio,
  resumeAudio,
  setActiveAudioPlaybackRate,
  stopAudio,
  useAudioEngine,
} from "../../utils/audioEngine";

const RTL_LANGS = new Set(["ar", "fa", "ur", "ps", "he", "ckb"]);

export function getExamTargetDir(lang: string): "rtl" | "ltr" {
  return RTL_LANGS.has(lang) ? "rtl" : "ltr";
}

export interface ExamQuestionViewProps {
  cert: ExamCertSpec;
  q: ExamLessonQuestion;
  stageNumber: number;
  locked: boolean;
  seed: string;
  onReady: (res: { ok: boolean; picked: string } | null) => void;
  onMatchDone: (mistakes: number) => void;
}

function highlightKeywords(text: string, keywords: string[]): React.ReactNode {
  if (!keywords.length) return text;
  const escaped = keywords
    .filter((k) => k.trim().length > 1)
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
        className="rounded bg-amber-300/60 px-1 py-0.5 font-bold text-foreground dark:bg-amber-500/35"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );
}

function ExamSpeakButton({
  text,
  ttsLang,
  label = "استمع",
}: {
  text: string;
  ttsLang: string;
  label?: string;
}) {
  const audio = useAudioEngine();
  const key = `exam-qv-${ttsLang}-${text.slice(0, 64)}`;
  const isCurrent = audio.activeKey === key;
  const buffering = isCurrent && audio.isBuffering;
  const active = isCurrent && audio.isPlaying && !audio.isBuffering;

  return (
    <button
      type="button"
      aria-label={buffering ? "جارٍ تحميل الصوت" : active ? "إيقاف" : label}
      onClick={() =>
        isCurrent && !audio.isBuffering
          ? stopAudio()
          : playAudio(text, {
              lang: ttsLang,
              rate: 0.92,
              exactRate: true,
              isVocab: true,
              key,
            })
      }
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-full transition active:scale-90",
        isCurrent
          ? "bg-primary text-primary-foreground"
          : "bg-secondary text-secondary-foreground",
      )}
    >
      {buffering ? (
        <Loader2 className="size-4 animate-spin" />
      ) : active ? (
        <Square className="size-4" />
      ) : (
        <Volume2 className="size-5" />
      )}
    </button>
  );
}

function OptionList({
  options,
  picked,
  onPick,
  dir = "ltr",
  locked,
  correctAnswer,
}: {
  options: string[];
  picked: string | null;
  onPick: (opt: string) => void;
  dir?: "ltr" | "rtl";
  locked: boolean;
  correctAnswer?: string;
}) {
  return (
    <div role="radiogroup" className="mt-5 grid gap-2.5">
      {options.map((opt, idx) => {
        const isPicked = picked === opt;
        const isCorrect = locked && correctAnswer === opt;
        const isWrongPicked = locked && isPicked && correctAnswer !== opt;
        return (
          <button
            key={`${opt}-${idx}`}
            type="button"
            role="radio"
            aria-checked={isPicked}
            disabled={locked}
            onClick={() => onPick(opt)}
            className={cn(
              "animate-rise flex min-h-13 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-start text-[15px] transition active:scale-[0.98]",
              isCorrect
                ? "border-success bg-success/10 text-foreground"
                : isWrongPicked
                  ? "border-destructive bg-destructive/10 text-foreground"
                  : isPicked
                    ? "border-primary bg-accent"
                    : "border-border bg-card",
            )}
          >
            <span className="grid size-6 shrink-0 place-items-center rounded-md border border-border text-[11px] font-bold text-muted-foreground tabular-nums">
              {idx + 1}
            </span>
            <span dir={dir} className="min-w-0 flex-1 break-words leading-snug">
              {opt}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function BuildSentenceView({
  q,
  targetDir,
  locked,
  onReady,
}: {
  q: Extract<ExamLessonQuestion, { kind: "build_sentence" }>;
  targetDir: "rtl" | "ltr";
  locked: boolean;
  onReady: (res: { ok: boolean; picked: string } | null) => void;
}) {
  const [selectedIdx, setSelectedIdx] = useState<number[]>([]);

  const updateSelected = (next: number[]) => {
    setSelectedIdx(next);
    if (!next.length) {
      onReady(null);
      return;
    }
    const built = next.map((i) => q.tiles[i]).join(" ");
    onReady({
      ok: isExamQuestionCorrect(q, built),
      picked: built,
    });
  };

  return (
    <div className="animate-rise">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">
          رتّب المقاطع لتكوين الجملة المعتمدة
        </p>
        <span dir="ltr" className="text-[11px] font-bold text-primary">
          {q.grammarPoint}
        </span>
      </div>

      <p className="mt-3 text-lg font-bold leading-snug text-foreground">
        {q.arabicMeaning}
      </p>

      <div
        dir={targetDir}
        className="mt-4 flex min-h-24 flex-wrap content-start gap-2 border-y border-border py-3"
      >
        {selectedIdx.map((tileIdx, pos) => (
          <button
            key={`${tileIdx}-${pos}`}
            type="button"
            disabled={locked}
            onClick={() => updateSelected(selectedIdx.filter((_, idx) => idx !== pos))}
            className="animate-pop rounded-xl border-2 border-primary/50 bg-card px-3 py-2 text-sm font-semibold"
          >
            {q.tiles[tileIdx]}
          </button>
        ))}
      </div>

      <div dir={targetDir} className="mt-4 flex flex-wrap justify-center gap-2">
        {q.tiles.map((tile, idx) => {
          const used = selectedIdx.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={used || locked}
              onClick={() => updateSelected([...selectedIdx, idx])}
              className={cn(
                "rounded-xl border-2 px-3 py-2 text-sm font-semibold transition active:scale-95",
                used
                  ? "border-transparent bg-muted text-transparent"
                  : "border-border bg-card",
              )}
            >
              {tile}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function MatchPairsView({
  q,
  lang,
  targetDir,
  seed,
  onDone,
}: {
  q: Extract<ExamLessonQuestion, { kind: "match_pairs" }>;
  lang: string;
  targetDir: "rtl" | "ltr";
  seed: string;
  onDone: (mistakes: number) => void;
}) {
  const leftCol = useMemo(
    () => shuffleWithRng(q.pairs, createSeededRng(`${seed}L`)),
    [q, seed],
  );
  const rightCol = useMemo(
    () => shuffleWithRng(q.pairs, createSeededRng(`${seed}R`)),
    [q, seed],
  );

  const [selLeft, setSelLeft] = useState<ExamVocabItem | null>(null);
  const [selRight, setSelRight] = useState<ExamVocabItem | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [wrongPair, setWrongPair] = useState<string | null>(null);
  const mistakesRef = useRef(0);

  useEffect(() => {
    if (!selLeft || !selRight) return;
    if (selLeft.id === selRight.id) {
      const next = new Set(matchedIds);
      next.add(selLeft.id);
      setMatchedIds(next);
      setSelLeft(null);
      setSelRight(null);
      if (next.size === q.pairs.length) {
        onDone(mistakesRef.current);
      }
    } else {
      mistakesRef.current += 1;
      setWrongPair(`${selLeft.id}|${selRight.id}`);
      const timer = window.setTimeout(() => {
        setWrongPair(null);
        setSelLeft(null);
        setSelRight(null);
      }, 460);
      return () => window.clearTimeout(timer);
    }
  }, [selLeft, selRight, matchedIds, q.pairs.length, onDone]);

  return (
    <div className="animate-rise">
      <p className="text-sm font-medium text-muted-foreground">
        طابِق كل مصطلح بمعناه ({matchedIds.size}/{q.pairs.length})
      </p>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="grid gap-2.5">
          {leftCol.map((item) => {
            const matched = matchedIds.has(item.id);
            const selected = selLeft?.id === item.id;
            const wrong = wrongPair?.startsWith(`${item.id}|`);
            return (
              <button
                key={item.id}
                type="button"
                disabled={matched || wrong !== undefined}
                onClick={() => setSelLeft(item)}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center rounded-2xl border-2 px-2.5 py-2 text-center transition active:scale-95",
                  matched
                    ? "border-success/40 bg-success/10 opacity-45"
                    : wrong
                      ? "animate-shake border-destructive bg-destructive/15"
                      : selected
                        ? "border-primary bg-accent"
                        : "border-border bg-card",
                )}
              >
                <span dir={targetDir} className="text-sm font-bold text-foreground break-words">
                  {item.term}
                </span>
                {(() => {
                  const cleanPron = formatReadablePron(item.reading, item.term, lang);
                  return cleanPron ? (
                    <span dir="auto" data-no-ui-translate="true" className="mt-0.5 text-[10px] font-semibold text-muted-foreground">
                      {cleanPron}
                    </span>
                  ) : null;
                })()}
              </button>
            );
          })}
        </div>

        <div className="grid gap-2.5">
          {rightCol.map((item) => {
            const matched = matchedIds.has(item.id);
            const selected = selRight?.id === item.id;
            const wrong = wrongPair?.endsWith(`|${item.id}`);
            return (
              <button
                key={item.id}
                type="button"
                disabled={matched || wrong !== undefined}
                onClick={() => setSelRight(item)}
                className={cn(
                  "flex min-h-14 items-center justify-center rounded-2xl border-2 px-2.5 py-2 text-center text-xs font-semibold leading-snug transition active:scale-95",
                  matched
                    ? "border-success/40 bg-success/10 opacity-45"
                    : wrong
                      ? "animate-shake border-destructive bg-destructive/15"
                      : selected
                        ? "border-primary bg-accent"
                        : "border-border bg-card",
                )}
              >
                {item.arabic}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ListeningBlockView({
  cert,
  q,
  targetDir,
  locked,
  onReady,
}: {
  cert: ExamCertSpec;
  q: Extract<ExamLessonQuestion, { kind: "listening_block_item" }>;
  targetDir: "rtl" | "ltr";
  locked: boolean;
  onReady: (res: { ok: boolean; picked: string } | null) => void;
}) {
  const audio = useAudioEngine();
  const blockAudioKey = `exam-block-${q.blockId}`;
  const [pausedKey, setPausedKey] = useState<string | null>(null);
  const isCurrentThis = audio.activeKey === blockAudioKey;
  const isThisBuffering = isCurrentThis && audio.isBuffering;
  const isThisPlaying = isCurrentThis && audio.isPlaying && !audio.isBuffering;
  const isThisPaused =
    !audio.isPlaying && !audio.isBuffering && audio.lastKey === blockAudioKey && pausedKey === blockAudioKey;
  const [speed, setSpeed] = useState<0.85 | 1 | 1.15>(1);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [pickedOpt, setPickedOpt] = useState<string | null>(null);
  const [typedVal, setTypedVal] = useState("");
  const isPodcastStyle = q.script.length > 140;

  useEffect(() => {
    setShowTranscript(false);
    setPausedKey(null);
    prefetchAudio(
      q.script,
      cert.ttsLang,
      speed,
      undefined,
      isPodcastStyle ? "podcast" : "default",
    );
  }, [q.blockId, q.script, cert.ttsLang, speed, isPodcastStyle]);

  const startPlayback = () => {
    setPausedKey(null);
    playAudio(q.script, {
      lang: cert.ttsLang,
      rate: speed,
      exactRate: true,
      key: blockAudioKey,
      style: isPodcastStyle ? "podcast" : "default",
      onEnd: () => setPausedKey(null),
      onError: () => {
        setPausedKey(null);
        toast.error("تعذّر تشغيل الصوت حالياً — جرّب إعادة التشغيل أو عرض النص");
      },
    });
  };

  const togglePlay = () => {
    if (isThisBuffering) {
      stopAudio();
      setPausedKey(null);
      return;
    }
    if (isThisPlaying) {
      pauseAudio();
      setPausedKey(blockAudioKey);
      return;
    }
    if (isThisPaused) {
      setPausedKey(null);
      resumeAudio();
      return;
    }
    startPlayback();
  };

  const handleSpeed = (nextSpeed: 0.85 | 1 | 1.15) => {
    setSpeed(nextSpeed);
    if (isThisPlaying || isThisPaused) {
      setActiveAudioPlaybackRate(nextSpeed);
    }
  };

  return (
    <div className="animate-rise space-y-4">
      <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-primary">
              <Headphones className="size-3.5 shrink-0" />
              <span>
                سؤال {q.itemIndexInBlock + 1} من {q.blockTotal} · {q.durationLabel}
              </span>
            </div>
            <h3 className="mt-1 text-sm font-extrabold text-foreground" dir={targetDir}>
              {q.blockTitle}
            </h3>
          </div>
          <div className="flex shrink-0 items-center gap-1" dir="ltr">
            {([0.85, 1, 1.15] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleSpeed(r)}
                className={cn(
                  "rounded-lg px-2 py-1 text-[10.5px] font-bold transition",
                  speed === r
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {r}x
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground transition active:scale-[0.98]"
          >
            {isThisBuffering ? (
              <Loader2 className="size-4 animate-spin" />
            ) : isThisPlaying ? (
              <Pause className="size-4" />
            ) : (
              <Play className="size-4 fill-current" />
            )}
            <span>
              {isThisBuffering
                ? "جارٍ تحضير الصوت..."
                : isThisPlaying
                  ? "إيقاف مؤقت"
                  : isThisPaused
                    ? "متابعة الاستماع"
                    : "استمع للمقطع"}
            </span>
          </button>

          <button
            type="button"
            aria-label="إعادة التشغيل"
            onClick={startPlayback}
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-background text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-4" />
          </button>

          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            className={cn(
              "inline-flex h-10 items-center gap-1 rounded-xl border px-3 text-[11px] font-bold transition",
              showTranscript
                ? "border-amber-500/50 bg-amber-500/10 text-foreground"
                : "border-border bg-background text-muted-foreground",
            )}
          >
            {showTranscript ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            <span>النص</span>
          </button>
        </div>

        {(isThisBuffering || isThisPlaying || isThisPaused) && (
          <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-primary">
            <span className="font-semibold">
              {isThisBuffering
                ? "جارٍ تجهيز الصوت الأصلي…"
                : isThisPlaying
                  ? "جارٍ التشغيل المستمر…"
                  : "متوقف مؤقتاً"}
            </span>
            <span className="h-1.5 w-24 overflow-hidden rounded-full bg-primary/20">
              <span
                className={cn(
                  "block h-full w-full rounded-full bg-primary transition-all",
                  (isThisPlaying || isThisBuffering) && "animate-pulse",
                )}
              />
            </span>
          </div>
        )}

        {showTranscript && (
          <div
            dir={targetDir}
            className="mt-3 max-h-44 overflow-y-auto rounded-xl border border-border/70 bg-background/80 p-3 text-xs leading-relaxed text-foreground"
          >
            {highlightKeywords(q.script, q.keywords)}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-[17px] font-extrabold leading-snug text-foreground">
            {q.prompt}
          </h2>
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="shrink-0 text-[11px] font-bold text-primary hover:underline"
          >
            {showHint ? "إخفاء التلميح" : "تلميح؟"}
          </button>
        </div>

        {showHint && (
          <p className="rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-foreground">
            {q.hint}
          </p>
        )}

        {q.subKind === "fill" || q.subKind === "dictation" ? (
          <div className="mt-3 space-y-2">
            {q.dictationText && (
              <div className="flex items-center justify-between rounded-xl border border-border bg-card px-3 py-2">
                <span className="text-xs text-muted-foreground">إملاء المصطلح باللغة الأصلية</span>
                <ExamSpeakButton text={q.dictationText} ttsLang={cert.ttsLang} />
              </div>
            )}
            <input
              type="text"
              dir={targetDir}
              disabled={locked}
              value={typedVal}
              onChange={(e) => {
                const next = e.target.value;
                setTypedVal(next);
                if (!next.trim()) {
                  onReady(null);
                  return;
                }
                onReady({
                  ok: isExamQuestionCorrect(q, next),
                  picked: next,
                });
              }}
              placeholder="اكتب الإجابة الدقيقة هنا…"
              className="w-full rounded-2xl border-2 border-border bg-card px-4 py-3 text-base font-bold text-foreground outline-none focus:border-primary"
            />
          </div>
        ) : (
          <OptionList
            options={q.options ?? []}
            picked={pickedOpt}
            locked={locked}
            correctAnswer={q.answer}
            dir="rtl"
            onPick={(opt) => {
              setPickedOpt(opt);
              onReady({ ok: opt === q.answer, picked: opt });
            }}
          />
        )}
      </div>
    </div>
  );
}

function ReadingBlockView({
  cert,
  q,
  targetDir,
  locked,
  onReady,
}: {
  cert: ExamCertSpec;
  q: Extract<ExamLessonQuestion, { kind: "reading_block_item" }>;
  targetDir: "rtl" | "ltr";
  locked: boolean;
  onReady: (res: { ok: boolean; picked: string } | null) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [pickedOpt, setPickedOpt] = useState<string | null>(null);
  const [typedVal, setTypedVal] = useState("");

  return (
    <div className="animate-rise space-y-4">
      <div className="rounded-2xl border border-border bg-card p-3.5 shadow-sm">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-start"
        >
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              <BookOpen className="size-3.5 shrink-0" />
              <span>
                قراءة {q.itemIndexInBlock + 1} من {q.blockTotal} · {q.passageSubtitle}
              </span>
            </div>
            <h3 className="mt-0.5 truncate text-sm font-extrabold text-foreground" dir={targetDir}>
              {q.passageTitle}
            </h3>
          </div>
          {expanded ? <ChevronUp className="size-4 shrink-0" /> : <ChevronDown className="size-4 shrink-0" />}
        </button>

        {expanded && (
          <div
            dir={targetDir}
            className="mt-3 max-h-56 space-y-2.5 overflow-y-auto border-t border-border/60 pt-2.5 text-[13px] leading-relaxed text-foreground"
          >
            {q.paragraphs.map((p) => {
              const showEvidence = locked && q.paragraphLabel === p.label;
              return (
                <p key={p.label} className={cn(showEvidence && "rounded-xl bg-amber-500/10 p-2")}>
                  <span className="me-1.5 inline-grid size-5 place-items-center rounded bg-muted font-display text-[11px] font-black text-foreground">
                    {p.label}
                  </span>
                  {showEvidence && p.text.includes(q.evidenceSentence) ? (
                    <>
                      {p.text.split(q.evidenceSentence)[0]}
                      <mark className="rounded bg-amber-300/70 px-1 py-0.5 font-semibold text-foreground dark:bg-amber-500/40">
                        {q.evidenceSentence}
                      </mark>
                      {p.text.split(q.evidenceSentence).slice(1).join(q.evidenceSentence)}
                    </>
                  ) : (
                    p.text
                  )}
                </p>
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-2">
        <h2 className="text-[17px] font-extrabold leading-snug text-foreground">{q.prompt}</h2>
        {q.subKind === "fill" ? (
          <input
            type="text"
            dir={targetDir}
            disabled={locked}
            value={typedVal}
            onChange={(e) => {
              const next = e.target.value;
              setTypedVal(next);
              if (!next.trim()) {
                onReady(null);
                return;
              }
              onReady({ ok: isExamQuestionCorrect(q, next), picked: next });
            }}
            placeholder="استخرج الكلمة من النص…"
            className="mt-2 w-full rounded-2xl border-2 border-border bg-card px-4 py-3 text-base font-bold text-foreground outline-none focus:border-primary"
          />
        ) : (
          <OptionList
            options={q.options ?? []}
            picked={pickedOpt}
            locked={locked}
            correctAnswer={q.answer}
            dir={q.subKind === "vocab_in_context" ? targetDir : "rtl"}
            onPick={(opt) => {
              setPickedOpt(opt);
              onReady({ ok: opt === q.answer, picked: opt });
            }}
          />
        )}
      </div>
    </div>
  );
}

function SpeakingPromptView({
  cert,
  q,
  targetDir,
  locked,
  onReady,
}: {
  cert: ExamCertSpec;
  q: Extract<ExamLessonQuestion, { kind: "speaking_prompt" }>;
  targetDir: "rtl" | "ltr";
  locked: boolean;
  onReady: (res: { ok: boolean; picked: string } | null) => void;
}) {
  const [phase, setPhase] = useState<"idle" | "speaking">("idle");
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [showModel, setShowModel] = useState(false);
  const [pickedOpt, setPickedOpt] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    if (phase === "idle") return;
    const t = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setPhase("idle");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    return () => {
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
    };
  }, [recordedUrl]);

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("التسجيل الصوتي غير مدعوم في هذا المتصفح");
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
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setRecordedUrl((old) => {
          if (old) URL.revokeObjectURL(old);
          return url;
        });
      };
      mediaRecorderRef.current = mr;
      mr.start();
      setIsRecording(true);
      if (phase === "idle") {
        setSecondsLeft(60);
        setPhase("speaking");
      }
    } catch {
      toast.error("يرجى السماح للمتصفح بالوصول إلى الميكروفون");
    }
  };

  return (
    <div className="animate-rise space-y-4">
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span dir="ltr" className="text-xs font-extrabold text-primary">
            {q.partLabel}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-0.5 font-display text-xs font-bold tabular-nums">
            <Timer className="size-3.5" />
            {secondsLeft}s
          </span>
        </div>

        <p dir={targetDir} className="mt-2.5 text-base font-extrabold leading-snug text-foreground">
          {q.question}
        </p>

        {q.bullets && q.bullets.length > 0 && (
          <ul dir={targetDir} className="mt-2 space-y-1 text-xs text-muted-foreground">
            {q.bullets.map((b) => (
              <li key={b} className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-primary" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleRecording}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition active:scale-95",
              isRecording
                ? "bg-destructive text-destructive-foreground animate-pulse"
                : "bg-primary text-primary-foreground",
            )}
          >
            <Mic className="size-3.5" />
            <span>{isRecording ? "إيقاف التسجيل" : "سجّل إجابتك"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowModel((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold text-foreground"
          >
            <Sparkles className="size-3.5 text-amber-500" />
            <span>{showModel ? "إخفاء النموذج" : "نموذج الإجابة"}</span>
          </button>

          <ExamSpeakButton text={q.modelAnswer} ttsLang={cert.ttsLang} />
        </div>

        {recordedUrl && (
          <div className="mt-3 rounded-xl bg-muted/60 p-2">
            <audio controls src={recordedUrl} className="h-8 w-full" />
          </div>
        )}

        {showModel && (
          <div dir={targetDir} className="mt-3 rounded-xl border border-primary/25 bg-primary/5 p-3 text-xs leading-relaxed text-foreground">
            {q.modelAnswer}
          </div>
        )}
      </div>

      <div>
        <p className="text-sm font-bold text-foreground">{q.evalPrompt}</p>
        <OptionList
          options={q.options}
          picked={pickedOpt}
          locked={locked}
          correctAnswer={q.answer}
          dir={targetDir}
          onPick={(opt) => {
            setPickedOpt(opt);
            onReady({ ok: opt === q.answer, picked: opt });
          }}
        />
      </div>
    </div>
  );
}

export function ExamQuestionView({
  cert,
  q,
  stageNumber,
  locked,
  seed,
  onReady,
  onMatchDone,
}: ExamQuestionViewProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const targetDir = getExamTargetDir(cert.lang);

  useEffect(() => {
    setPicked(null);
  }, [q.id, seed]);

  const autoVocabTerm =
    q.kind === "intro_word" || q.kind === "vocab_meaning" ? q.item.term : "";
  useEffect(() => {
    if (!autoVocabTerm) return undefined;
    const t = window.setTimeout(() => {
      playAudio(autoVocabTerm, {
        lang: cert.ttsLang,
        rate: 0.92,
        exactRate: true,
        isVocab: true,
        key: `exam-auto-${q.id}-${Date.now()}`,
      });
    }, 180);
    return () => window.clearTimeout(t);
  }, [q.id, autoVocabTerm, cert.ttsLang]);

  if (q.kind === "match_pairs") {
    return (
      <MatchPairsView
        q={q}
        lang={cert.lang}
        targetDir={targetDir}
        seed={seed}
        onDone={onMatchDone}
      />
    );
  }

  if (q.kind === "build_sentence") {
    return (
      <BuildSentenceView
        q={q}
        targetDir={targetDir}
        locked={locked}
        onReady={onReady}
      />
    );
  }

  if (q.kind === "listening_block_item") {
    return (
      <ListeningBlockView
        cert={cert}
        q={q}
        targetDir={targetDir}
        locked={locked}
        onReady={onReady}
      />
    );
  }

  if (q.kind === "reading_block_item") {
    return (
      <ReadingBlockView
        cert={cert}
        q={q}
        targetDir={targetDir}
        locked={locked}
        onReady={onReady}
      />
    );
  }

  if (q.kind === "speaking_prompt") {
    return (
      <SpeakingPromptView
        cert={cert}
        q={q}
        targetDir={targetDir}
        locked={locked}
        onReady={onReady}
      />
    );
  }

  if (q.kind === "grammar_trap") {
    return (
      <div className="animate-rise">
        <span dir="ltr" className="text-xs font-extrabold text-primary">
          {q.category}
        </span>
        <h2 className="mt-2 text-lg font-extrabold leading-snug text-foreground">
          {q.prompt}
        </h2>
        {q.snippet && (
          <p
            dir={targetDir}
            className="mt-3 rounded-2xl border border-border bg-card p-3.5 text-sm font-semibold leading-relaxed text-foreground"
          >
            {q.snippet}
          </p>
        )}
        <OptionList
          options={q.options}
          picked={picked}
          locked={locked}
          correctAnswer={q.answer}
          dir={targetDir}
          onPick={(opt) => {
            setPicked(opt);
            onReady({ ok: opt === q.answer, picked: opt });
          }}
        />
      </div>
    );
  }

  if (q.kind === "writing_studio_check") {
    return (
      <div className="animate-rise">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-primary" dir="ltr">
            {q.taskLabel}
          </span>
        </div>
        <p dir={targetDir} className="mt-2 rounded-2xl border border-border bg-card p-3.5 text-sm font-bold leading-relaxed text-foreground">
          {q.prompt}
        </p>
        <p className="mt-3 text-sm font-semibold text-muted-foreground">{q.arabicGuide}</p>
        <OptionList
          options={q.options}
          picked={picked}
          locked={locked}
          correctAnswer={q.answer}
          dir="rtl"
          onPick={(opt) => {
            setPicked(opt);
            onReady({ ok: opt === q.answer, picked: opt });
          }}
        />
      </div>
    );
  }

  // Vocab / Intro / Script Phonetics / Reverse / Collocation
  const v = q.item;
  const optionDir =
    q.kind === "vocab_reverse" || q.kind === "collocation_fill" || q.kind === "script_phonetics"
      ? targetDir
      : "rtl";

  return (
    <div className="animate-rise">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-primary">{q.sectionLabel}</span>
        <MarkDifficultButton
          size="xs"
          item={{
            id: `${cert.id}-${v.id}`,
            kind: "word",
            target: v.term,
            meaningAr: v.arabic,
            pron: formatReadablePron(v.reading, v.term, cert.lang),
            lang: cert.lang,
            sourceType: "path",
            sourceLabelAr: `${cert.shortName} · مرحلة ${stageNumber}`,
            sourceUrl: `/exam-mastery/${cert.id}/${stageNumber}`,
          }}
        />
      </div>

      {q.kind === "intro_word" && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
          <div className="min-w-0">
            <p dir={targetDir} className="text-2xl font-black text-foreground">
              {v.term}
            </p>
            {(() => {
              const cleanPron = formatReadablePron(v.reading, v.term, cert.lang);
              return cleanPron ? (
                <p dir="auto" className="mt-0.5 text-xs font-bold text-primary">
                  <span>اللفظ: </span>
                  <span data-no-ui-translate="true">{cleanPron}</span>
                </p>
              ) : null;
            })()}
            {v.toneOrTag && (
              <p dir="ltr" className="mt-0.5 text-[11px] text-muted-foreground">
                {v.toneOrTag}
              </p>
            )}
          </div>
          <ExamSpeakButton text={v.term} ttsLang={cert.ttsLang} />
        </div>
      )}

      {q.kind !== "intro_word" && q.kind !== "vocab_reverse" && (
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p dir={targetDir} className="text-xl font-black text-foreground">
              {v.term}
            </p>
            {(() => {
              if (q.kind === "script_phonetics") return null;
              const cleanPron = formatReadablePron(v.reading, v.term, cert.lang);
              return cleanPron ? (
                <p dir="auto" className="text-xs font-semibold text-muted-foreground">
                  <span>اللفظ: </span>
                  <span data-no-ui-translate="true">{cleanPron}</span>
                </p>
              ) : null;
            })()}
          </div>
          <ExamSpeakButton text={v.term} ttsLang={cert.ttsLang} />
        </div>
      )}

      <h2 className="mt-3 text-base font-extrabold leading-snug text-foreground">
        {q.prompt}
      </h2>

      {q.sentenceContext && (
        <p
          dir={targetDir}
          className="mt-2.5 flex items-center gap-2 rounded-xl border border-border/70 bg-muted/40 px-3 py-2.5 text-sm font-medium text-foreground"
        >
          <ArrowRight className="size-3.5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">{q.sentenceContext}</span>
        </p>
      )}

      <OptionList
        options={q.options}
        picked={picked}
        locked={locked}
        correctAnswer={q.answer}
        dir={optionDir}
        onPick={(opt) => {
          setPicked(opt);
          onReady({ ok: opt === q.answer, picked: opt });
        }}
      />
    </div>
  );
}
