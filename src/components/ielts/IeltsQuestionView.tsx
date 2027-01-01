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
  Maximize2,
  Mic,
  Minimize2,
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
import { isIeltsQuestionAnswerCorrect } from "../../data/ielts/questionEngine";
import type { IeltsLessonQuestion, IeltsVocabItem } from "../../data/ielts/types";
import { formatReadablePron } from "../../lib/ipaToArabic";
import { createSeededRng, shuffleWithRng } from "../../lib/questions";
import { cn } from "../../lib/utils";
import { IeltsVisualDiagram } from "./IeltsVisualDiagram";
import {
  pauseAudio,
  playAudio,
  prefetchAudio,
  resumeAudio,
  setActiveAudioPlaybackRate,
  stopAudio,
  useAudioEngine,
} from "../../utils/audioEngine";

export interface IeltsQuestionViewProps {
  q: IeltsLessonQuestion;
  stageNumber: number;
  targetBand: string;
  locked: boolean;
  seed: string;
  onReady: (res: { ok: boolean; picked: string } | null) => void;
  onMatchDone: (mistakes: number) => void;
}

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
        className="rounded bg-amber-300/60 px-1 py-0.5 font-bold text-foreground dark:bg-amber-500/35"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );
}

function IeltsSpeakButton({
  text,
  label = "استمع",
}: {
  text: string;
  label?: string;
}) {
  const audio = useAudioEngine();
  const key = `ielts-qv-${text.slice(0, 72)}`;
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
              lang: "en-GB",
              rate: 0.92,
              exactRate: true,
              isVocab: text.trim().split(/\s+/).length <= 3,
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
  locked,
  onReady,
}: {
  q: Extract<IeltsLessonQuestion, { kind: "build_sentence" }>;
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
      ok: isIeltsQuestionAnswerCorrect(q, built),
      picked: built,
    });
  };

  return (
    <div className="animate-rise">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">
          رتّب الكلمات لتكوين الجملة الأكاديمية
        </p>
        <span dir="ltr" className="text-[11px] font-bold text-primary">
          {q.grammarPoint}
        </span>
      </div>

      <p className="mt-3 text-lg font-bold leading-snug text-foreground">
        {q.arabicMeaning}
      </p>

      <div
        dir="ltr"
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

      <div dir="ltr" className="mt-4 flex flex-wrap justify-center gap-2">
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
  seed,
  onDone,
}: {
  q: Extract<IeltsLessonQuestion, { kind: "match_pairs" }>;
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

  const [selLeft, setSelLeft] = useState<IeltsVocabItem | null>(null);
  const [selRight, setSelRight] = useState<IeltsVocabItem | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(new Set());
  const [wrongPair, setWrongPair] = useState<string | null>(null);

  const mistakesRef = useRef(0);
  const doneCalledRef = useRef(false);
  const onDoneRef = useRef(onDone);
  const doneTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrongTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  onDoneRef.current = onDone;

  useEffect(() => {
    setSelLeft(null);
    setSelRight(null);
    setMatchedIds(new Set());
    setWrongPair(null);
    mistakesRef.current = 0;
    doneCalledRef.current = false;
    return () => {
      if (doneTimerRef.current) clearTimeout(doneTimerRef.current);
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
    };
  }, [seed]);

  const checkPair = (left: IeltsVocabItem, right: IeltsVocabItem) => {
    if (left.id === right.id) {
      const next = new Set(matchedIds);
      next.add(left.id);
      setMatchedIds(next);
      setSelLeft(null);
      setSelRight(null);
      if (!doneCalledRef.current && q.pairs.every((p) => next.has(p.id))) {
        doneCalledRef.current = true;
        const mistakes = mistakesRef.current;
        doneTimerRef.current = setTimeout(() => onDoneRef.current(mistakes), 250);
      }
      return;
    }

    mistakesRef.current += 1;
    setSelLeft(left);
    setSelRight(right);
    setWrongPair(`${left.id}|${right.id}`);
    if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
    wrongTimerRef.current = setTimeout(() => {
      setWrongPair(null);
      setSelLeft(null);
      setSelRight(null);
      wrongTimerRef.current = null;
    }, 450);
  };

  const handleTileClick = (item: IeltsVocabItem, side: "a" | "b") => {
    if (doneCalledRef.current || matchedIds.has(item.id)) return;
    if (wrongPair) {
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
      setWrongPair(null);
      if (side === "a") {
        setSelLeft(item);
        setSelRight(null);
        playAudio(item.term, { lang: "en-GB" });
      } else {
        setSelLeft(null);
        setSelRight(item);
      }
      return;
    }

    if (side === "a") {
      playAudio(item.term, { lang: "en-GB" });
      if (selRight) checkPair(item, selRight);
      else setSelLeft(item);
    } else {
      if (selLeft) checkPair(selLeft, item);
      else setSelRight(item);
    }
  };

  const renderTile = (item: IeltsVocabItem, side: "a" | "b") => {
    const selected = side === "a" ? selLeft?.id === item.id : selRight?.id === item.id;
    const isWrong = wrongPair?.split("|")[side === "a" ? 0 : 1] === item.id;
    const isMatched = matchedIds.has(item.id);
    return (
      <button
        key={item.id}
        type="button"
        disabled={isMatched}
        onClick={() => handleTileClick(item, side)}
        className={cn(
          "flex min-h-14 items-center justify-center rounded-2xl border-2 px-2.5 py-2 text-center text-sm font-semibold transition active:scale-95",
          isMatched
            ? "border-transparent bg-success/15 text-success opacity-60"
            : isWrong
              ? "animate-shake border-destructive"
              : selected
                ? "border-primary bg-accent"
                : "border-border bg-card",
        )}
      >
        <span dir={side === "a" ? "ltr" : "rtl"} className="break-words">
          {side === "a" ? item.term : item.arabic}
        </span>
      </button>
    );
  };

  return (
    <div className="animate-rise">
      <p className="text-sm font-medium text-muted-foreground">
        طابق كل مصطلح أكاديمي بمعناه الدقيق
      </p>
      <div className="mt-5 grid grid-cols-2 gap-2.5">
        <div className="grid gap-2.5">{leftCol.map((item) => renderTile(item, "a"))}</div>
        <div className="grid gap-2.5">{rightCol.map((item) => renderTile(item, "b"))}</div>
      </div>
    </div>
  );
}

function ListeningBlockView({
  q,
  locked,
  onReady,
}: {
  q: Extract<IeltsLessonQuestion, { kind: "listening_block_item" }>;
  locked: boolean;
  onReady: (res: { ok: boolean; picked: string } | null) => void;
}) {
  const audio = useAudioEngine();
  const [rate, setRate] = useState<0.85 | 1.0 | 1.15>(1.0);
  const [showTranscript, setShowTranscript] = useState(false);
  const [pausedKey, setPausedKey] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [textVal, setTextVal] = useState("");

  const blockKey = `ielts-block-${q.blockId}`;
  const isCurrentThis = audio.activeKey === blockKey;
  const isBufferingThis = isCurrentThis && audio.isBuffering;
  const isPlayingThis = isCurrentThis && audio.isPlaying && !audio.isBuffering;
  const isPausedThis =
    audio.lastKey === blockKey && !audio.isPlaying && !audio.isBuffering && pausedKey === blockKey;

  useEffect(() => {
    setPicked(null);
    setTextVal("");
  }, [q.id]);

  useEffect(() => {
    setShowTranscript(false);
    setPausedKey(null);
    prefetchAudio(q.script, "en-GB", rate, undefined, "podcast");
  }, [q.blockId, q.script, rate]);

  const startPlayback = () => {
    setPausedKey(null);
    playAudio(q.script, {
      lang: "en-GB",
      rate,
      exactRate: true,
      key: blockKey,
      style: "podcast",
      onEnd: () => setPausedKey(null),
      onError: () => {
        setPausedKey(null);
        toast.error("تعذّر تشغيل الصوت حالياً — يمكنك إعادة المحاولة أو عرض النص");
      },
    });
  };

  const handleTogglePlay = () => {
    if (isBufferingThis) {
      stopAudio();
      setPausedKey(null);
    } else if (isPlayingThis) {
      pauseAudio();
      setPausedKey(blockKey);
    } else if (isPausedThis) {
      setPausedKey(null);
      resumeAudio();
    } else {
      startPlayback();
    }
  };

  const handleSpeed = (spd: 0.85 | 1.0 | 1.15) => {
    setRate(spd);
    if (audio.lastKey === blockKey && audio.isPlaying) {
      setActiveAudioPlaybackRate(spd);
    }
  };

  return (
    <div className="space-y-4 animate-rise">
      {/* Persistent 1–2 Min Audio Briefing Console */}
      <div className="rounded-3xl border border-primary/25 bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-xl bg-primary text-primary-foreground">
              <Headphones className="size-4" />
            </span>
            <div>
              <p dir="ltr" className="text-xs font-extrabold text-foreground">
                {q.blockTitle}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {q.durationLabel} · سؤال {q.itemIndexInBlock} من {q.blockTotal} على هذا التسجيل
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1" dir="ltr">
            {([0.85, 1.0, 1.15] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => handleSpeed(spd)}
                className={cn(
                  "rounded-lg px-2 py-1 font-mono text-[10.5px] font-bold transition",
                  rate === spd
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground transition active:scale-95"
          >
            {isBufferingThis ? (
              <Loader2 className="size-4 animate-spin" />
            ) : isPlayingThis ? (
              <Pause className="size-4" />
            ) : (
              <Play className="size-4" />
            )}
            <span>
              {isBufferingThis
                ? "جارٍ تحضير الصوت..."
                : isPlayingThis
                  ? "إيقاف مؤقت"
                  : isPausedThis
                    ? "استئناف التسجيل"
                    : "تشغيل المقطع الصوتي"}
            </span>
          </button>

          {(isBufferingThis || isPlayingThis || isPausedThis) && (
            <>
              <button
                type="button"
                onClick={startPlayback}
                aria-label="إعادة من البداية"
                className="grid size-9 place-items-center rounded-full bg-muted text-foreground"
              >
                <RotateCcw className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPausedKey(null);
                  stopAudio();
                }}
                aria-label="إيقاف"
                className="grid size-9 place-items-center rounded-full bg-muted text-foreground"
              >
                <Square className="size-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            className="ms-auto inline-flex h-9 items-center gap-1.5 rounded-full bg-muted px-3 text-[11px] font-bold text-foreground"
          >
            {showTranscript ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
            <span>{showTranscript ? "إخفاء النص" : "النص الصوتي"}</span>
          </button>
        </div>

        {isBufferingThis && (
          <p className="mt-2 text-[11px] font-medium text-primary">
            جارٍ تجهيز الصوت البريطاني...
          </p>
        )}

        {showTranscript && (
          <div
            dir="ltr"
            className="mt-3 max-h-52 space-y-2 overflow-y-auto rounded-2xl bg-muted/60 p-3 text-left text-xs leading-relaxed text-foreground/95"
          >
            {q.script.split("\n\n").map((para, i) => (
              <p key={i}>{highlightKeywords(para, q.targetKeywords)}</p>
            ))}
          </div>
        )}
      </div>

      {/* Question Body */}
      <div className="space-y-2">
        <p className="text-[11px] font-semibold text-primary">
          {q.subKind === "dictation"
            ? "إملاء صوتي"
            : q.subKind === "fill"
              ? "إكمال فراغ"
              : q.subKind === "tfng"
                ? "صواب / خطأ / غير مذكور"
                : q.subKind === "paraphrase"
                  ? "كشف إعادة الصياغة"
                  : "استيعاب المسموع"}
        </p>

        <div className="flex items-start gap-2.5">
          {q.dictationAudioText && (
            <IeltsSpeakButton text={q.dictationAudioText} label="استمع للمصطلح" />
          )}
          <p dir="ltr" className="min-w-0 flex-1 text-left text-base font-bold leading-snug text-foreground">
            {q.prompt}
          </p>
        </div>

        {q.subKind === "fill" || q.subKind === "dictation" ? (
          <div className="mt-3 space-y-2">
            <input
              dir="ltr"
              type="text"
              disabled={locked}
              value={textVal}
              onChange={(e) => {
                const next = e.target.value;
                setTextVal(next);
                onReady(
                  next.trim()
                    ? { ok: isIeltsQuestionAnswerCorrect(q, next), picked: next }
                    : null,
                );
              }}
              placeholder="Type exact answer in English..."
              className="h-12 w-full rounded-2xl border-2 border-border bg-card px-4 text-left text-base font-semibold text-foreground outline-none focus:border-primary disabled:opacity-80"
            />
            <p dir="ltr" className="text-left text-[11px] text-muted-foreground">
              Hint: {q.keywordHint}
            </p>
          </div>
        ) : (
          <OptionList
            options={q.options ?? []}
            picked={picked}
            locked={locked}
            correctAnswer={q.answer}
            onPick={(opt) => {
              setPicked(opt);
              onReady({ ok: isIeltsQuestionAnswerCorrect(q, opt), picked: opt });
            }}
          />
        )}
      </div>
    </div>
  );
}

function ReadingBlockView({
  q,
  stageNumber,
  locked,
  onReady,
}: {
  q: Extract<IeltsLessonQuestion, { kind: "reading_block_item" }>;
  stageNumber: number;
  locked: boolean;
  onReady: (res: { ok: boolean; picked: string } | null) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [textVal, setTextVal] = useState("");
  const paraRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    setPicked(null);
    setTextVal("");
  }, [q.id]);

  useEffect(() => {
    if (!locked || !q.paragraphLabel) return;
    const el = paraRefs.current[q.paragraphLabel];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [locked, q.paragraphLabel]);

  const renderParaText = (label: string, text: string) => {
    if (!locked || label !== q.paragraphLabel || !q.evidenceSentence) return text;
    const idx = text.indexOf(q.evidenceSentence);
    if (idx === -1) return text;
    return (
      <>
        {text.slice(0, idx)}
        <mark className="rounded bg-amber-300/75 px-1 py-0.5 font-semibold text-foreground ring-1 ring-amber-500/60">
          {q.evidenceSentence}
        </mark>
        {text.slice(idx + q.evidenceSentence.length)}
      </>
    );
  };

  return (
    <div className="space-y-4 animate-rise">
      {/* Collapsible Academic Reading Passage Card */}
      <div
        dir="ltr"
        className="rounded-3xl border border-border bg-card p-3.5 text-left shadow-xs"
      >
        <div className="flex items-start justify-between gap-2 border-b border-border/70 pb-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-primary">
              <BookOpen className="size-3.5" />
              <span>{q.wordCountLabel}</span>
              <span>·</span>
              <span>
                Q{q.itemIndexInBlock}/{q.blockTotal}
              </span>
            </div>
            <h3 className="mt-1 text-sm font-extrabold leading-snug text-foreground">
              {q.passageTitle}
            </h3>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <IeltsSpeakButton
              text={q.paragraphs.map((p) => `Paragraph ${p.label}. ${p.text}`).join(" ")}
              label="استمع لنص القراءة"
            />
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? "تصغير النص" : "توسيع النص"}
              className="grid size-9 place-items-center rounded-full bg-muted text-foreground"
            >
              {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
            </button>
          </div>
        </div>

        <div
          className={cn(
            "mt-2.5 space-y-2.5 overflow-y-auto pr-1 text-[12.5px] leading-[1.68]",
            expanded ? "max-h-[420px]" : "max-h-52",
          )}
        >
          {q.paragraphs.map((p) => {
            const isEvidencePara = locked && p.label === q.paragraphLabel;
            return (
              <div
                key={`${stageNumber}-${p.label}`}
                ref={(el) => {
                  paraRefs.current[p.label] = el;
                }}
                className={cn(
                  "rounded-2xl border p-2.5 transition",
                  isEvidencePara
                    ? "border-amber-500/60 bg-amber-500/10"
                    : "border-transparent bg-muted/40",
                )}
              >
                <span className="mr-2 inline-grid size-5 place-items-center rounded-md bg-primary font-mono text-[10.5px] font-black text-primary-foreground">
                  {p.label}
                </span>
                {renderParaText(p.label, p.text)}
              </div>
            );
          })}
        </div>
      </div>

      {/* Reading Question */}
      <div>
        <p className="text-[11px] font-semibold text-primary">
          {q.subKind.replace("_", " ").toUpperCase()}
        </p>
        <p dir="ltr" className="mt-1 text-left text-base font-bold leading-snug text-foreground">
          {q.prompt}
        </p>

        {q.subKind === "summary_completion" ? (
          <input
            dir="ltr"
            type="text"
            disabled={locked}
            value={textVal}
            onChange={(e) => {
              const next = e.target.value;
              setTextVal(next);
              onReady(
                next.trim()
                  ? { ok: isIeltsQuestionAnswerCorrect(q, next), picked: next }
                  : null,
              );
            }}
            placeholder="Type exact word from the passage..."
            className="mt-3 h-12 w-full rounded-2xl border-2 border-border bg-card px-4 text-left text-base font-semibold text-foreground outline-none focus:border-primary disabled:opacity-80"
          />
        ) : (
          <OptionList
            options={q.options ?? []}
            picked={picked}
            locked={locked}
            correctAnswer={q.answer}
            onPick={(opt) => {
              setPicked(opt);
              onReady({ ok: isIeltsQuestionAnswerCorrect(q, opt), picked: opt });
            }}
          />
        )}
      </div>
    </div>
  );
}

function SpeakingPromptView({
  q,
  locked,
  onReady,
}: {
  q: Extract<IeltsLessonQuestion, { kind: "speaking_prompt" }>;
  locked: boolean;
  onReady: (res: { ok: boolean; picked: string } | null) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [showModel, setShowModel] = useState(false);
  const [timerMode, setTimerMode] = useState<"idle" | "prep" | "speak">("idle");
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [recording, setRecording] = useState(false);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    setPicked(null);
    setShowModel(false);
    setTimerMode("idle");
  }, [q.id]);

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
          toast.success("اكتمل وقت التحدث!");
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

  const toggleRecording = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.info("التسجيل غير متاح على هذا المتصفح — تدرّب بالصوت العالي والمؤقت");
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
      toast.error("تعذّر الوصول للميكروفون — يمكنك متابعة التمرين بالاستماع والاختيار");
    }
  };

  const fmtTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="space-y-4 animate-rise">
      {/* Examiner Question & Cue Card */}
      <div dir="ltr" className="rounded-3xl border border-border bg-card p-4 text-left shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="text-[11px] font-extrabold text-primary">
              Speaking Part {q.part}
              {q.abstractAngle ? ` · ${q.abstractAngle}` : ""}
            </span>
            <p className="mt-1 text-base font-extrabold leading-snug text-foreground">
              {q.question}
            </p>
          </div>
          <IeltsSpeakButton text={q.question} label="استمع لسؤال الممتحن" />
        </div>

        {q.bullets && q.bullets.length > 0 && (
          <ul className="mt-2.5 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
            {q.bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        )}

        {/* Timer + Microphone Practice Bar */}
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-muted/60 p-2.5">
          {q.part === 2 && (
            <>
              <span className="inline-flex items-center gap-1 font-mono text-sm font-black text-foreground tabular-nums">
                <Timer className="size-3.5 text-primary" />
                {fmtTime(secondsLeft)}
              </span>
              <button
                type="button"
                onClick={() => {
                  setTimerMode("prep");
                  setSecondsLeft(60);
                }}
                className="rounded-lg bg-card px-2.5 py-1 text-[11px] font-bold text-foreground shadow-xs"
              >
                1m Prep
              </button>
              <button
                type="button"
                onClick={() => {
                  setTimerMode("speak");
                  setSecondsLeft(120);
                }}
                className="rounded-lg bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground"
              >
                2m Speak
              </button>
            </>
          )}

          <button
            type="button"
            onClick={toggleRecording}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition active:scale-95",
              recording
                ? "animate-pulse bg-destructive text-destructive-foreground"
                : "bg-secondary text-secondary-foreground",
            )}
          >
            <Mic className="size-3.5" />
            <span>{recording ? "إيقاف التسجيل" : "سجّل صوتك"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowModel((v) => !v)}
            className="ml-auto inline-flex items-center gap-1 text-[11px] font-bold text-primary"
          >
            {showModel ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
            <span>نموذج Band 9</span>
          </button>
        </div>

        {recordedUrl && (
          <div className="mt-2.5 rounded-xl bg-muted/50 p-2">
            <audio controls src={recordedUrl} className="h-8 w-full" />
          </div>
        )}

        {(showModel || locked) && (
          <div className="mt-3 space-y-2 rounded-2xl bg-muted/60 p-3 text-xs leading-relaxed">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-primary">Band 9 Model & Idioms</span>
              <IeltsSpeakButton text={q.modelAnswer} label="استمع للإجابة النموذجية" />
            </div>
            <p className="text-foreground/95">{q.modelAnswer}</p>
            <p className="text-[11px] font-semibold text-muted-foreground">
              Idioms: {q.idioms.join(" · ")}
            </p>
          </div>
        )}
      </div>

      {/* Assessment prompt */}
      <div>
        <p className="text-sm font-medium text-muted-foreground">{q.evalPrompt}</p>
        <OptionList
          options={q.options}
          picked={picked}
          locked={locked}
          correctAnswer={q.answer}
          onPick={(opt) => {
            setPicked(opt);
            onReady({ ok: opt === q.answer, picked: opt });
          }}
        />
      </div>
    </div>
  );
}

export function IeltsQuestionView({
  q,
  stageNumber,
  targetBand,
  locked,
  seed,
  onReady,
  onMatchDone,
}: IeltsQuestionViewProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    setPicked(null);
    setRevealed(false);
  }, [q.id, seed]);

  // Auto-play English pronunciation once whenever a new vocab card appears
  useEffect(() => {
    if (q.kind !== "intro_word" && q.kind !== "vocab_meaning") return undefined;
    const term = q.item?.term?.trim();
    if (!term) return undefined;
    const t = window.setTimeout(() => {
      playAudio(term, {
        lang: "en-GB",
        rate: 0.92,
        exactRate: true,
        isVocab: true,
        key: `ielts-qv-auto-${q.id}-${Date.now()}`,
      });
    }, 180);
    return () => window.clearTimeout(t);
  }, [q]);

  const makeVocabDraft = (item: IeltsVocabItem) => ({
    kind: "word" as const,
    target: item.term,
    meaningAr: item.arabic,
    pron: formatReadablePron(item.ipa, item.term, "en"),
    lang: "en",
    sourceType: "path" as const,
    sourceLabelAr: `IELTS Band ${targetBand} · مرحلة ${stageNumber}`,
    sourceUrl: `/ielts-mastery/${stageNumber}`,
  });

  if (q.kind === "listening_block_item") {
    return <ListeningBlockView q={q} locked={locked} onReady={onReady} />;
  }

  if (q.kind === "reading_block_item") {
    return (
      <ReadingBlockView
        q={q}
        stageNumber={stageNumber}
        locked={locked}
        onReady={onReady}
      />
    );
  }

  if (q.kind === "speaking_prompt") {
    return <SpeakingPromptView q={q} locked={locked} onReady={onReady} />;
  }

  if (q.kind === "build_sentence") {
    return <BuildSentenceView q={q} locked={locked} onReady={onReady} />;
  }

  if (q.kind === "match_pairs") {
    return <MatchPairsView q={q} seed={seed} onDone={onMatchDone} />;
  }

  if (q.kind === "writing_task_analysis") {
    return (
      <div className="space-y-3.5 animate-rise">
        <IeltsVisualDiagram
          visualKind={q.visualKind}
          visualTitle={q.visualTitle}
          visualSubtitle={q.visualSubtitle}
          chartSeries={q.chartSeries}
          steps={q.steps}
          mapCompare={q.mapCompare}
        />
        <p dir="ltr" className="text-left text-base font-bold leading-snug text-foreground">
          {q.prompt}
        </p>
        <OptionList
          options={q.options}
          picked={picked}
          locked={locked}
          correctAnswer={q.answer}
          onPick={(opt) => {
            setPicked(opt);
            onReady({ ok: opt === q.answer, picked: opt });
          }}
        />
      </div>
    );
  }

  if (q.kind === "error_spotting") {
    return (
      <div className="space-y-3.5 animate-rise">
        <p className="text-xs font-extrabold text-primary" dir="ltr">
          Diagnostic Target · {q.flawCategory}
        </p>
        <div
          dir="ltr"
          className="rounded-2xl border border-amber-500/40 bg-amber-500/8 p-3.5 text-left"
        >
          <p className="text-[10.5px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
            Flawed Band 6 Draft
          </p>
          <p className="mt-1 text-sm font-semibold leading-relaxed text-foreground line-through decoration-amber-500/70">
            {q.flawedDraft}
          </p>
        </div>
        <p dir="ltr" className="text-left text-base font-bold leading-snug text-foreground">
          {q.prompt}
        </p>
        <OptionList
          options={q.options}
          picked={picked}
          locked={locked}
          correctAnswer={q.answer}
          onPick={(opt) => {
            setPicked(opt);
            onReady({ ok: opt === q.answer, picked: opt });
          }}
        />
      </div>
    );
  }

  if (q.kind === "grammar_writing") {
    return (
      <div className="animate-rise">
        <p className="text-xs font-bold text-primary" dir="ltr">
          {q.categoryLabel}
        </p>
        <p dir="ltr" className="mt-2 text-left text-base font-bold leading-snug text-foreground">
          {q.prompt}
        </p>
        {q.sentenceSnippet && (
          <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-border bg-card p-3.5">
            <IeltsSpeakButton text={q.sentenceSnippet} />
            <p dir="ltr" className="min-w-0 flex-1 text-left text-sm leading-relaxed text-foreground">
              {q.sentenceSnippet}
            </p>
          </div>
        )}
        <OptionList
          options={q.options}
          picked={picked}
          locked={locked}
          correctAnswer={q.answer}
          onPick={(opt) => {
            setPicked(opt);
            onReady({ ok: opt === q.answer, picked: opt });
          }}
        />
      </div>
    );
  }

  // Vocabulary & Band Upgrade cards (intro_word | band_upgrade | vocab_meaning | vocab_reverse | collocation_fill)
  const targetSide =
    q.kind === "vocab_reverse" ||
    q.kind === "band_upgrade" ||
    q.kind === "collocation_fill";

  if (q.kind === "intro_word") {
    return (
      <div className="animate-rise">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-medium text-muted-foreground">مفردة جديدة بمستوى IELTS</p>
          <MarkDifficultButton item={makeVocabDraft(q.item)} variant="pill" size="xs" />
        </div>

        <div className="mt-3 rounded-3xl border-2 border-reward/50 bg-card p-5">
          <span className="inline-flex items-center gap-1 rounded-full bg-reward px-2.5 py-0.5 text-[11px] font-semibold text-reward-foreground">
            <Sparkles className="size-3" /> Band {targetBand}
          </span>

          <div className="mt-3 flex items-start gap-3">
            <IeltsSpeakButton text={`${q.item.term}. ${q.item.contextSentence}`} />
            <div className="min-w-0 flex-1" dir="ltr">
              <p className="text-2xl font-extrabold tracking-tight text-foreground">
                {q.item.term}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-muted-foreground" dir="rtl">
                <span dir="ltr">{q.item.partOfSpeech}</span> · اللفظ:{" "}
                <span data-no-ui-translate="true" className="font-bold text-primary/90">
                  {formatReadablePron(q.item.ipa, q.item.term, "en")}
                </span>
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs" dir="ltr">
            <span className="line-through text-muted-foreground">{q.item.basicWord}</span>
            <ArrowRight className="size-3 text-primary" />
            <span className="font-bold text-primary">{q.item.band9Upgrade}</span>
          </div>

          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            <Eye className="size-3.5" />
            {revealed ? (
              <span className="text-sm font-bold text-foreground">{q.item.arabic}</span>
            ) : (
              "اضغط حتى تشوف المعنى"
            )}
          </button>
        </div>

        <p className="mt-5 text-sm font-medium">{q.prompt}</p>
        <OptionList
          options={q.options}
          picked={picked}
          locked={locked}
          dir="rtl"
          correctAnswer={q.answer}
          onPick={(opt) => {
            setPicked(opt);
            onReady({ ok: opt === q.answer, picked: opt });
          }}
        />
      </div>
    );
  }

  return (
    <div className="animate-rise">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{q.prompt}</p>
        <MarkDifficultButton item={makeVocabDraft(q.item)} variant="pill" size="xs" />
      </div>

      {q.kind === "vocab_meaning" && (
        <div className="mt-4 flex items-start gap-3">
          <IeltsSpeakButton text={q.item.term} />
          <div className="min-w-0 flex-1" dir="ltr">
            <p className="text-2xl font-extrabold text-foreground">{q.item.term}</p>
            <p className="mt-0.5 text-xs font-bold text-primary/90" dir="rtl">
              <span>اللفظ: </span>
              <span data-no-ui-translate="true">{formatReadablePron(q.item.ipa, q.item.term, "en")}</span>
            </p>
            {q.sentenceContext && (
              <p className="mt-2 rounded-xl bg-muted/60 p-2.5 text-xs leading-relaxed text-foreground/90">
                “{q.sentenceContext}”
              </p>
            )}
          </div>
        </div>
      )}

      {q.kind === "vocab_reverse" && (
        <p className="mt-4 text-2xl font-extrabold leading-snug text-foreground">
          {q.item.arabic}
        </p>
      )}

      {(q.kind === "band_upgrade" || q.kind === "collocation_fill") && q.sentenceContext && (
        <div className="mt-4 rounded-2xl border border-border bg-card p-4" dir="ltr">
          <p className="text-left text-base font-semibold leading-relaxed text-foreground">
            {q.sentenceContext}
          </p>
          <p className="mt-2 text-right text-xs font-semibold text-muted-foreground" dir="rtl">
            المعنى المطلوب: {q.item.arabic}
          </p>
        </div>
      )}

      <OptionList
        options={q.options}
        picked={picked}
        locked={locked}
        dir={targetSide ? "ltr" : "rtl"}
        correctAnswer={q.answer}
        onPick={(opt) => {
          setPicked(opt);
          onReady({ ok: opt === q.answer, picked: opt });
        }}
      />
    </div>
  );
}
