import React, { useEffect, useMemo, useRef, useState } from "react";
import { Eye, RotateCcw, Snail, Sparkles, Square, Volume2 } from "lucide-react";
import { playAudio, stopAllSpeech, useSpeechPlayback } from "../lib/prefs";
import {
  createSeededRng,
  RTL_LANGS,
  shuffleWithRng,
  type Question,
  type VocabItem,
} from "../lib/questions";
import type { ReviewItemDraft, ReviewSourceType } from "../lib/reviewStore";
import { cn } from "../lib/utils";
import { MarkDifficultButton } from "./MarkDifficultButton";

export function SpeakButton({
  text,
  lang,
  big = false,
  label = "استمع",
}: {
  text: string;
  lang: string;
  big?: boolean;
  label?: string;
}) {
  const speech = useSpeechPlayback();
  const key = `qv-${text.slice(0, 80)}`;
  const slowKey = `qv-slow-${text.slice(0, 60)}`;
  const rawKey = text.trim().slice(0, 120);
  const active =
    speech.isPlaying &&
    (speech.activeKey === key || speech.activeKey === slowKey || speech.activeKey === rawKey);

  return (
    <button
      type="button"
      aria-label={active ? "إيقاف" : label}
      onClick={() => (active ? stopAllSpeech() : playAudio(text, { lang, rate: 0.9, key }))}
      className={cn(
        "grid shrink-0 place-items-center rounded-full transition active:scale-90",
        active
          ? "bg-primary text-primary-foreground"
          : "bg-secondary text-secondary-foreground",
        big ? "size-20" : "size-10",
      )}
    >
      {active ? (
        <Square className={big ? "size-7" : "size-4"} />
      ) : (
        <Volume2 className={big ? "size-8" : "size-5"} />
      )}
    </button>
  );
}

function PromptFrame({
  label,
  reviewDraft,
  children,
}: {
  label: string;
  reviewDraft?: ReviewItemDraft;
  children: React.ReactNode;
}) {
  return (
    <div className="animate-rise">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {reviewDraft && <MarkDifficultButton item={reviewDraft} variant="pill" size="xs" />}
      </div>
      {children}
    </div>
  );
}

function OptionList({
  options,
  picked,
  setPicked,
  lang,
  targetSide,
  locked,
}: {
  options: string[];
  picked: string | null;
  setPicked: (opt: string) => void;
  lang: string;
  targetSide: boolean;
  locked: boolean;
}) {
  return (
    <div role="radiogroup" className="mt-6 grid gap-2.5">
      {options.map((opt, idx) => (
        <button
          key={opt}
          type="button"
          role="radio"
          aria-checked={picked === opt}
          disabled={locked}
          onClick={() => setPicked(opt)}
          style={{ animationDelay: `${idx * 40}ms` }}
          className={cn(
            "animate-rise flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-start text-base transition active:scale-[0.98]",
            picked === opt ? "border-primary bg-accent" : "border-border bg-card",
          )}
        >
          <span className="grid size-6 shrink-0 place-items-center rounded-md border border-border text-[11px] text-muted-foreground">
            {idx + 1}
          </span>
          <span
            dir={targetSide ? (RTL_LANGS.has(lang) ? "rtl" : "ltr") : "rtl"}
            className="min-w-0 flex-1 break-words"
          >
            {opt}
          </span>
        </button>
      ))}
    </div>
  );
}

function PromptItem({
  item,
  lang,
  sentence,
}: {
  item: VocabItem;
  lang: string;
  sentence: boolean;
}) {
  return (
    <div className="mt-4 flex items-start gap-3">
      <SpeakButton text={item.target} lang={lang} />
      <div className="min-w-0 flex-1">
        <p
          dir={RTL_LANGS.has(lang) ? "rtl" : "ltr"}
          className={cn(
            "break-words font-semibold leading-snug",
            sentence ? "text-xl" : "text-3xl",
          )}
        >
          {item.target}
        </p>
        {item.pron && (
          <p dir="auto" className="mt-1 text-sm text-muted-foreground">
            {item.pron}
          </p>
        )}
      </div>
    </div>
  );
}

function BuildView({
  q,
  lang,
  locked,
  onReady,
  reviewDraft,
}: {
  q: Extract<Question, { kind: "build" }>;
  lang: string;
  locked: boolean;
  onReady: (res: { ok: boolean; picked: string } | null) => void;
  reviewDraft?: ReviewItemDraft;
}) {
  const [selectedIdx, setSelectedIdx] = useState<number[]>([]);
  const isRtl = RTL_LANGS.has(lang);

  const updateSelected = (next: number[]) => {
    setSelectedIdx(next);
    const built = next.map((i) => q.tiles[i]).join(" ");
    onReady(next.length ? { ok: built === q.answer.join(" "), picked: built } : null);
  };

  return (
    <PromptFrame label="رتّب الكلمات حتى تكوّن الجملة" reviewDraft={reviewDraft}>
      <p className="mt-4 text-xl font-semibold leading-snug">{q.item.gloss}</p>
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className="mt-5 flex min-h-28 flex-wrap content-start gap-2 border-y border-border py-3"
      >
        {selectedIdx.map((tileIdx, pos) => (
          <button
            key={`${tileIdx}-${pos}`}
            type="button"
            disabled={locked}
            onClick={() => updateSelected(selectedIdx.filter((_, idx) => idx !== pos))}
            className="animate-pop rounded-xl border-2 border-border bg-card px-3 py-2 text-base"
          >
            {q.tiles[tileIdx]}
          </button>
        ))}
      </div>
      <div
        dir={isRtl ? "rtl" : "ltr"}
        className="mt-5 flex flex-wrap justify-center gap-2"
      >
        {q.tiles.map((tile, idx) => {
          const used = selectedIdx.includes(idx);
          return (
            <button
              key={idx}
              type="button"
              disabled={used || locked}
              onClick={() => updateSelected([...selectedIdx, idx])}
              className={cn(
                "rounded-xl border-2 px-3 py-2 text-base transition active:scale-95",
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
    </PromptFrame>
  );
}

function MatchView({
  q,
  lang,
  onDone,
  seed,
}: {
  q: Extract<Question, { kind: "match" }>;
  lang: string;
  onDone: (mistakes: number) => void;
  seed: string;
}) {
  const leftCol = useMemo(
    () => shuffleWithRng(q.pairs, createSeededRng(`${seed}L`)),
    [q, seed],
  );
  const rightCol = useMemo(
    () => shuffleWithRng(q.pairs, createSeededRng(`${seed}R`)),
    [q, seed],
  );

  const [selLeft, setSelLeft] = useState<VocabItem | null>(null);
  const [selRight, setSelRight] = useState<VocabItem | null>(null);
  const [matchedKeys, setMatchedKeys] = useState<Set<string>>(new Set());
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
    setMatchedKeys(new Set());
    setWrongPair(null);
    mistakesRef.current = 0;
    doneCalledRef.current = false;
    if (doneTimerRef.current) {
      clearTimeout(doneTimerRef.current);
      doneTimerRef.current = null;
    }
    if (wrongTimerRef.current) {
      clearTimeout(wrongTimerRef.current);
      wrongTimerRef.current = null;
    }
  }, [seed]);

  useEffect(() => {
    return () => {
      if (doneTimerRef.current) clearTimeout(doneTimerRef.current);
      if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
    };
  }, []);

  const checkPair = (left: VocabItem, right: VocabItem) => {
    if (left.key === right.key) {
      const next = new Set(matchedKeys);
      next.add(left.key);
      setMatchedKeys(next);
      setSelLeft(null);
      setSelRight(null);
      if (!doneCalledRef.current && q.pairs.every((p) => next.has(p.key))) {
        doneCalledRef.current = true;
        const totalMistakes = mistakesRef.current;
        doneTimerRef.current = setTimeout(() => {
          onDoneRef.current(totalMistakes);
        }, 250);
      }
      return;
    }

    mistakesRef.current += 1;
    setSelLeft(left);
    setSelRight(right);
    setWrongPair(`${left.key}|${right.key}`);
    if (wrongTimerRef.current) clearTimeout(wrongTimerRef.current);
    wrongTimerRef.current = setTimeout(() => {
      setWrongPair(null);
      setSelLeft(null);
      setSelRight(null);
      wrongTimerRef.current = null;
    }, 450);
  };

  const handleTileClick = (item: VocabItem, side: "a" | "b") => {
    if (doneCalledRef.current || matchedKeys.has(item.key)) return;
    if (wrongPair) {
      if (wrongTimerRef.current) {
        clearTimeout(wrongTimerRef.current);
        wrongTimerRef.current = null;
      }
      setWrongPair(null);
      if (side === "a") {
        setSelLeft(item);
        setSelRight(null);
        playAudio(item.target, { lang });
      } else {
        setSelLeft(null);
        setSelRight(item);
      }
      return;
    }

    if (side === "a") {
      playAudio(item.target, { lang });
      if (selRight) {
        checkPair(item, selRight);
      } else {
        setSelLeft(item);
      }
    } else {
      if (selLeft) {
        checkPair(selLeft, item);
      } else {
        setSelRight(item);
      }
    }
  };

  const renderTile = (item: VocabItem, side: "a" | "b") => {
    const selected = side === "a" ? selLeft?.key === item.key : selRight?.key === item.key;
    const isWrong = wrongPair?.split("|")[side === "a" ? 0 : 1] === item.key;
    const isMatched = matchedKeys.has(item.key);
    return (
      <button
        key={item.key}
        type="button"
        disabled={isMatched}
        onClick={() => handleTileClick(item, side)}
        className={cn(
          "flex min-h-14 items-center justify-center rounded-2xl border-2 px-2 py-2 text-center text-sm transition active:scale-95",
          isMatched
            ? "border-transparent bg-success/15 text-success opacity-60"
            : isWrong
              ? "animate-shake border-destructive"
              : selected
                ? "border-primary bg-accent"
                : "border-border bg-card",
        )}
      >
        <span dir={side === "a" ? "auto" : "rtl"} className="break-words">
          {side === "a" ? item.target : item.gloss}
        </span>
      </button>
    );
  };

  return (
    <PromptFrame label="طابق كل كلمة بمعناها">
      <div className="mt-6 grid grid-cols-2 gap-2.5">
        <div className="grid gap-2.5">{leftCol.map((item) => renderTile(item, "a"))}</div>
        <div className="grid gap-2.5">{rightCol.map((item) => renderTile(item, "b"))}</div>
      </div>
    </PromptFrame>
  );
}

export interface QuestionViewProps {
  q: Question;
  lang: string;
  langName: string;
  locked: boolean;
  onReady: (res: { ok: boolean; picked: string } | null) => void;
  onMatchDone: (mistakes: number) => void;
  seed: string;
  reviewSource?: {
    sourceType: ReviewSourceType;
    sourceLabelAr?: string;
    sourceUrl?: string;
  };
}

export function QuestionView({
  q,
  lang,
  langName,
  locked,
  onReady,
  onMatchDone,
  seed,
  reviewSource,
}: QuestionViewProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);

  const pickOption = (opt: string, answer: string) => {
    setPicked(opt);
    onReady({ ok: opt === answer, picked: opt });
  };

  const autoSpeakTarget = q.kind === "intro" || q.kind === "listen" ? q.item.target : "";

  useEffect(() => {
    if (!autoSpeakTarget) return;
    const key = `qv-${autoSpeakTarget.slice(0, 80)}`;
    const timer = setTimeout(() => playAudio(autoSpeakTarget, { lang, rate: 0.9, key }), 250);
    return () => clearTimeout(timer);
  }, [seed, q.kind, autoSpeakTarget, lang]);

  const makeDraft = (item: VocabItem, isSentence = false): ReviewItemDraft => ({
    kind: isSentence ? "sentence" : "word",
    target: item.target,
    meaningAr: item.gloss,
    pron: item.pron,
    lang,
    sourceType: reviewSource?.sourceType ?? "path",
    sourceLabelAr: reviewSource?.sourceLabelAr ?? "مسار التعلّم",
    sourceUrl: reviewSource?.sourceUrl,
  });

  switch (q.kind) {
    case "intro":
      return (
        <PromptFrame label="كلمة جديدة" reviewDraft={makeDraft(q.item, false)}>
          <div className="mt-3 rounded-3xl border-2 border-reward/50 bg-card p-5">
            <span className="inline-flex items-center gap-1 rounded-full bg-reward px-2.5 py-0.5 text-[11px] font-semibold text-reward-foreground">
              <Sparkles className="size-3" /> جديد
            </span>
            <PromptItem item={q.item} lang={lang} sentence={false} />
            <button
              type="button"
              onClick={() => setRevealed(true)}
              className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <Eye className="size-3.5" />{" "}
              {revealed ? (
                <span className="text-sm font-semibold text-foreground">{q.answer}</span>
              ) : (
                "اضغط حتى تشوف المعنى"
              )}
            </button>
          </div>
          <p className="mt-5 text-sm font-medium">شنو معناها؟</p>
          <OptionList
            options={q.options}
            picked={picked}
            setPicked={(opt) => pickOption(opt, q.answer)}
            lang={lang}
            targetSide={false}
            locked={locked}
          />
        </PromptFrame>
      );

    case "meaning":
      return (
        <PromptFrame
          label={q.sentence ? "شنو معنى هذي الجملة؟" : "شنو معنى هذي الكلمة؟"}
          reviewDraft={makeDraft(q.item, q.sentence)}
        >
          <PromptItem item={q.item} lang={lang} sentence={q.sentence} />
          <OptionList
            options={q.options}
            picked={picked}
            setPicked={(opt) => pickOption(opt, q.answer)}
            lang={lang}
            targetSide={false}
            locked={locked}
          />
        </PromptFrame>
      );

    case "reverse":
      return (
        <PromptFrame
          label={`اختر الترجمة الصحيحة بـ${langName}`}
          reviewDraft={makeDraft(q.item, q.sentence)}
        >
          <p
            className={cn(
              "mt-4 break-words font-semibold leading-snug",
              q.sentence ? "text-xl" : "text-3xl",
            )}
          >
            {q.item.gloss}
          </p>
          <OptionList
            options={q.options}
            picked={picked}
            setPicked={(opt) => pickOption(opt, q.answer)}
            lang={lang}
            targetSide={true}
            locked={locked}
          />
        </PromptFrame>
      );

    case "listen":
      return (
        <PromptFrame
          label={q.sentence ? "اسمع الجملة واختر اللي سمعته" : "اسمع واختر الكلمة"}
          reviewDraft={makeDraft(q.item, q.sentence)}
        >
          <div className="mt-5 flex items-center justify-center gap-3">
            <SpeakButton text={q.item.target} lang={lang} big label="شغّل الصوت" />
            <button
              type="button"
              aria-label="ببطء"
              title="ببطء"
              onClick={() => playAudio(q.item.target, { lang, rate: 0.5, key: `qv-slow-${q.item.target.slice(0, 60)}` })}
              className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground transition active:scale-90"
            >
              <Snail className="size-5" />
            </button>
            <button
              type="button"
              aria-label="إيقاف"
              title="إيقاف"
              onClick={stopAllSpeech}
              className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground transition active:scale-90"
            >
              <Square className="size-4" />
            </button>
            <button
              type="button"
              aria-label="إعادة"
              title="إعادة"
              onClick={() => playAudio(q.item.target, { lang, rate: 0.9, key: `qv-${q.item.target.slice(0, 80)}` })}
              className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground transition active:scale-90"
            >
              <RotateCcw className="size-4" />
            </button>
          </div>
          <OptionList
            options={q.options}
            picked={picked}
            setPicked={(opt) => pickOption(opt, q.answer)}
            lang={lang}
            targetSide={true}
            locked={locked}
          />
        </PromptFrame>
      );

    case "fill":
      return (
        <PromptFrame label="أكمل الفراغ" reviewDraft={makeDraft(q.word, false)}>
          <div className="mt-4 rounded-2xl bg-card p-4">
            <p
              dir={RTL_LANGS.has(lang) ? "rtl" : "ltr"}
              className="break-words text-xl font-semibold leading-relaxed"
            >
              {q.before}
              <span
                className={cn(
                  "mx-1 inline-block min-w-16 border-b-2 text-center",
                  picked ? "border-primary" : "border-muted-foreground",
                )}
              >
                {picked ?? "\u00A0"}
              </span>
              {q.after}
            </p>
            <p className="mt-3 text-sm text-muted-foreground">{q.item.gloss}</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {q.options.map((opt) => (
              <button
                key={opt}
                type="button"
                disabled={locked}
                onClick={() => pickOption(opt, q.answer)}
                dir="auto"
                className={cn(
                  "rounded-xl border-2 px-4 py-2.5 text-base transition active:scale-95",
                  picked === opt ? "border-primary bg-accent" : "border-border bg-card",
                )}
              >
                {opt}
              </button>
            ))}
          </div>
        </PromptFrame>
      );

    case "build":
      return (
        <BuildView
          q={q}
          lang={lang}
          locked={locked}
          onReady={onReady}
          reviewDraft={makeDraft(q.item, true)}
        />
      );

    case "match":
      return <MatchView q={q} lang={lang} onDone={onMatchDone} seed={seed} />;
  }
}
