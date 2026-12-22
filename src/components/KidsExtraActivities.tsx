import { useMemo, useState } from "react";
import { CheckCircle2, RefreshCcw, Sparkles, Star, Volume2 } from "lucide-react";
import {
  EXTRA_KID_WORDS,
  EXTRA_WORD_CATEGORIES,
  KID_DAY_TIMES,
  KID_DAYS,
  KID_MEMORY_ITEMS,
  KID_OPPOSITES,
  KID_RIDDLES,
  KID_SEASONS,
  KID_SPELLING_CHALLENGES,
  KID_STICKER_BADGES,
  type ExtraWordCategory,
} from "../lib/kidsExtraContent";
import {
  playGentleRetry,
  playPopSound,
  playStarFanfare,
  playSuccessChime,
} from "../lib/kidSounds";
import { cn } from "../lib/utils";

type LangMode = "both" | "ar" | "en";

interface SharedStudioProps {
  langMode: LangMode;
  speakKid: (ar: string, en: string, slow?: boolean) => void;
  awardStars: (amount: number, msg?: string) => void;
}

// =========================================================================
// 1. Extra Picture Words Studio (Feelings, Jobs, Clothes, Weather & Space)
// =========================================================================
export function KidsExtraWordsStudio({ langMode, speakKid, awardStars }: SharedStudioProps) {
  const [cat, setCat] = useState<ExtraWordCategory>("all");
  const [activeId, setActiveId] = useState(EXTRA_KID_WORDS[0].id);

  const filtered = useMemo(
    () => (cat === "all" ? EXTRA_KID_WORDS : EXTRA_KID_WORDS.filter((w) => w.category === cat)),
    [cat],
  );
  const current = filtered.find((w) => w.id === activeId) ?? filtered[0];

  return (
    <div className="space-y-4">
      {/* Simple category buttons */}
      <div className="flex flex-wrap gap-2">
        {EXTRA_WORD_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              playPopSound();
              setCat(c.id);
              const first =
                c.id === "all"
                  ? EXTRA_KID_WORDS[0]
                  : EXTRA_KID_WORDS.find((w) => w.category === c.id);
              if (first) setActiveId(first.id);
            }}
            className={cn(
              "inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-extrabold transition active:scale-95 whitespace-nowrap",
              cat === c.id
                ? "border-primary bg-primary text-primary-foreground shadow-sm"
                : "border-border bg-card text-foreground hover:bg-secondary",
            )}
          >
            <span className="text-base">{c.emoji}</span>
            <span>{c.labelAr}</span>
          </button>
        ))}
      </div>

      {/* Selected Big Spotlight Card */}
      {current && (
        <div
          className={cn(
            "rounded-3xl border border-border bg-gradient-to-br p-5 sm:p-6",
            current.bgClass,
          )}
        >
          <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-right">
            <button
              type="button"
              onClick={() => {
                playPopSound();
                speakKid(current.ar, current.en);
                awardStars(1);
              }}
              className="grid size-24 shrink-0 place-items-center rounded-3xl border border-border/70 bg-card text-6xl shadow-sm transition hover:scale-105 active:scale-95"
              aria-label={`استمع لكلمة ${current.ar}`}
            >
              {current.emoji}
            </button>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-center gap-2.5 sm:justify-start">
                {(langMode === "both" || langMode === "ar") && (
                  <h3 className="text-2xl font-black text-foreground">{current.ar}</h3>
                )}
                {(langMode === "both" || langMode === "en") && (
                  <span className="font-display text-xl font-extrabold text-primary">
                    {current.en}
                  </span>
                )}
              </div>
              {langMode !== "ar" && (
                <p className="text-xs font-semibold text-muted-foreground">
                  النطق: {current.pronAr}
                </p>
              )}
              <p className="text-sm font-bold text-foreground/90">
                {langMode === "en" ? current.sentenceEn : current.sentenceAr}
              </p>
              {langMode === "both" && (
                <p dir="ltr" className="text-xs font-semibold text-muted-foreground">
                  {current.sentenceEn}
                </p>
              )}
            </div>

            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => {
                  playPopSound();
                  speakKid(current.ar, current.en);
                }}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground transition active:scale-95 whitespace-nowrap"
              >
                <Volume2 className="size-4" />
                اسمع الكلمة
              </button>
              <button
                type="button"
                onClick={() => {
                  playPopSound();
                  speakKid(current.sentenceAr, current.sentenceEn, true);
                  awardStars(2, "أحسنت! استمعت للجملة");
                }}
                className="inline-flex min-h-[46px] items-center gap-1.5 rounded-2xl border border-border bg-card px-4 py-2.5 text-xs font-bold text-foreground transition hover:bg-secondary active:scale-95 whitespace-nowrap"
              >
                الجملة
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Big Tactile Word Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {filtered.map((item) => {
          const isSelected = current?.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playPopSound();
                setActiveId(item.id);
                speakKid(item.ar, item.en);
              }}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center transition active:scale-95",
                isSelected
                  ? "border-primary bg-primary/10 shadow-sm"
                  : "border-border bg-card hover:border-primary/40",
              )}
            >
              <span className="text-4xl leading-none">{item.emoji}</span>
              {(langMode === "both" || langMode === "ar") && (
                <span className="text-sm font-extrabold text-foreground">{item.ar}</span>
              )}
              {(langMode === "both" || langMode === "en") && (
                <span className="font-display text-xs font-bold text-primary">{item.en}</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// =========================================================================
// 2. Opposites, Days of the Week & Seasons Studio
// =========================================================================
export function KidsOppositesAndTimeStudio({ langMode, speakKid, awardStars }: SharedStudioProps) {
  const [sub, setSub] = useState<"opposites" | "days" | "seasons">("opposites");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "opposites" as const, label: "الأضداد والمقارنة", emoji: "⚖️" },
          { id: "days" as const, label: "أيام الأسبوع", emoji: "📅" },
          { id: "seasons" as const, label: "الفصول والوقت", emoji: "🌦️" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              playPopSound();
              setSub(t.id);
            }}
            className={cn(
              "inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-extrabold transition active:scale-95 whitespace-nowrap",
              sub === t.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground hover:bg-secondary",
            )}
          >
            <span className="text-base">{t.emoji}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {sub === "opposites" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {KID_OPPOSITES.map((pair) => (
            <div
              key={pair.id}
              className="grid grid-cols-2 items-stretch gap-2 rounded-3xl border border-border bg-card p-3"
            >
              {[pair.left, pair.right].map((side, idx) => (
                <button
                  key={side.en}
                  type="button"
                  onClick={() => {
                    playPopSound();
                    speakKid(side.ar, side.en);
                    awardStars(1);
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 rounded-2xl border p-3 text-center transition active:scale-95",
                    idx === 0
                      ? "border-sky-500/25 bg-sky-500/[0.06] hover:bg-sky-500/12"
                      : "border-amber-500/25 bg-amber-500/[0.06] hover:bg-amber-500/12",
                  )}
                >
                  <span className="text-4xl leading-none">{side.emoji}</span>
                  {(langMode === "both" || langMode === "ar") && (
                    <span className="mt-1 text-sm font-black text-foreground">{side.ar}</span>
                  )}
                  {(langMode === "both" || langMode === "en") && (
                    <span className="font-display text-xs font-extrabold text-primary">
                      {side.en}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ))}
        </div>
      )}

      {sub === "days" && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {KID_DAYS.map((day, idx) => (
            <button
              key={day.en}
              type="button"
              onClick={() => {
                playPopSound();
                speakKid(day.ar, day.en);
                awardStars(1);
              }}
              className="flex flex-col items-center gap-1.5 rounded-3xl border border-border bg-card p-4 text-center transition hover:border-primary/50 active:scale-95"
            >
              <span className="text-xs font-bold text-muted-foreground tabular-nums">
                اليوم {idx + 1}
              </span>
              <span className="text-4xl">{day.emoji}</span>
              {(langMode === "both" || langMode === "ar") && (
                <span className="text-base font-black text-foreground">{day.ar}</span>
              )}
              {(langMode === "both" || langMode === "en") && (
                <span className="font-display text-xs font-extrabold text-primary">{day.en}</span>
              )}
              {langMode !== "ar" && (
                <span className="text-[11px] text-muted-foreground">{day.pronAr}</span>
              )}
            </button>
          ))}
        </div>
      )}

      {sub === "seasons" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {KID_SEASONS.map((season) => (
              <button
                key={season.en}
                type="button"
                onClick={() => {
                  playPopSound();
                  speakKid(season.ar, season.en);
                  awardStars(1);
                }}
                className="flex flex-col items-center gap-1.5 rounded-3xl border border-border bg-card p-4 text-center transition hover:border-primary/50 active:scale-95"
              >
                <span className="text-5xl">{season.emoji}</span>
                <span className="mt-1 text-base font-black text-foreground">{season.ar}</span>
                {langMode !== "ar" && (
                  <span className="font-display text-xs font-extrabold text-primary">
                    {season.en}
                  </span>
                )}
                <span className="text-[11px] leading-snug text-muted-foreground">
                  {season.descAr}
                </span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {KID_DAY_TIMES.map((t) => (
              <button
                key={t.en}
                type="button"
                onClick={() => {
                  playPopSound();
                  speakKid(t.greetingAr, t.greetingEn);
                  awardStars(1);
                }}
                className="flex flex-col items-center gap-1 rounded-3xl border border-border bg-muted/40 p-4 text-center transition hover:border-primary/50 active:scale-95"
              >
                <span className="text-4xl">{t.emoji}</span>
                <span className="mt-1 text-sm font-black text-foreground">{t.ar}</span>
                {langMode !== "ar" && (
                  <span className="font-display text-xs font-bold text-primary">{t.en}</span>
                )}
                <span className="mt-0.5 text-[11px] font-semibold text-muted-foreground">
                  {t.greetingAr}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 3. Visual Fun Math Studio (Counting, Addition, Subtraction with Icons!)
// =========================================================================
const MATH_ICONS = ["🍎", "⭐", "🍓", "🎈", "🦋", "🍪", "🚗", "🌼"];

interface MathProblem {
  op: "count" | "add" | "sub";
  a: number;
  b: number;
  answer: number;
  icon: string;
  options: number[];
}

function makeMathProblem(op: "count" | "add" | "sub"): MathProblem {
  const icon = MATH_ICONS[Math.floor(Math.random() * MATH_ICONS.length)];
  let a = 3;
  let b = 2;
  let answer = 5;

  if (op === "count") {
    a = 2 + Math.floor(Math.random() * 8); // 2..9
    b = 0;
    answer = a;
  } else if (op === "add") {
    a = 1 + Math.floor(Math.random() * 5); // 1..5
    b = 1 + Math.floor(Math.random() * 5); // 1..5
    answer = a + b;
  } else {
    a = 3 + Math.floor(Math.random() * 6); // 3..8
    b = 1 + Math.floor(Math.random() * (a - 1)); // 1..a-1
    answer = a - b;
  }

  const opts = new Set<number>([answer]);
  while (opts.size < 4) {
    const cand = Math.max(0, answer + (Math.floor(Math.random() * 5) - 2));
    if (cand !== answer) opts.add(cand);
    else opts.add(answer + opts.size + 1);
  }
  const options = Array.from(opts).sort(() => Math.random() - 0.5);
  return { op, a, b, answer, icon, options };
}

export function KidsVisualMathStudio({ speakKid, awardStars }: SharedStudioProps) {
  const [op, setOp] = useState<"add" | "sub" | "count">("add");
  const [problem, setProblem] = useState<MathProblem>(() => makeMathProblem("add"));
  const [picked, setPicked] = useState<number | null>(null);
  const [streak, setStreak] = useState(0);

  const nextProblem = (nextOp = op) => {
    setProblem(makeMathProblem(nextOp));
    setPicked(null);
  };

  const handleChoose = (val: number) => {
    if (picked !== null) return;
    setPicked(val);
    if (val === problem.answer) {
      playSuccessChime();
      setStreak((s) => s + 1);
      awardStars(3, "إجابة ذكية في الحساب!");
      speakKid(`أحسنت! الجواب ${problem.answer}`, `Great job! The answer is ${problem.answer}`);
      setTimeout(() => nextProblem(op), 1200);
    } else {
      playGentleRetry();
      setStreak(0);
      setTimeout(() => setPicked(null), 700);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "add" as const, label: "الجمع (+)", emoji: "➕" },
            { id: "sub" as const, label: "الطرح (-)", emoji: "➖" },
            { id: "count" as const, label: "كم عددها؟", emoji: "🔢" },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                playPopSound();
                setOp(m.id);
                nextProblem(m.id);
              }}
              className={cn(
                "inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-extrabold transition active:scale-95 whitespace-nowrap",
                op === m.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-secondary",
              )}
            >
              <span>{m.emoji}</span>
              <span>{m.label}</span>
            </button>
          ))}
        </div>
        <span className="text-xs font-extrabold text-primary tabular-nums">
          سلسلة صحيحة: {streak} 🔥
        </span>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6 text-center">
        <p className="text-sm font-bold text-muted-foreground">
          {problem.op === "count"
            ? "عدّ الصور الجميلة واختر الرقم الصحيح:"
            : problem.op === "add"
              ? "اجمع المجموعتين معاً:"
              : "انظر كم يتبقى بعد أن نأخذ منها:"}
        </p>

        {/* Visual countable icons */}
        <div className="my-5 flex flex-wrap items-center justify-center gap-4">
          <div className="flex flex-wrap justify-center gap-1.5 rounded-2xl border border-border/70 bg-muted/40 px-4 py-3 text-3xl sm:text-4xl">
            {Array.from({ length: problem.a }).map((_, i) => (
              <span
                key={i}
                className={cn(
                  problem.op === "sub" && i >= problem.a - problem.b && "opacity-30 grayscale",
                )}
              >
                {problem.icon}
              </span>
            ))}
          </div>

          {problem.op === "add" && (
            <>
              <span className="font-display text-3xl font-black text-primary">+</span>
              <div className="flex flex-wrap justify-center gap-1.5 rounded-2xl border border-border/70 bg-muted/40 px-4 py-3 text-3xl sm:text-4xl">
                {Array.from({ length: problem.b }).map((_, i) => (
                  <span key={i}>{problem.icon}</span>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Numeric formula */}
        <p dir="ltr" className="font-display text-2xl font-black text-foreground tabular-nums">
          {problem.op === "count"
            ? "? ="
            : problem.op === "add"
              ? `${problem.a} + ${problem.b} = ?`
              : `${problem.a} - ${problem.b} = ?`}
        </p>

        {/* 4 Big Tactile Answer Buttons */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {problem.options.map((opt) => {
            const isPicked = picked === opt;
            const isRight = opt === problem.answer;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => handleChoose(opt)}
                className={cn(
                  "font-display min-h-[64px] rounded-2xl border-2 text-2xl font-black tabular-nums transition active:scale-95",
                  isPicked && isRight
                    ? "border-success bg-success text-white"
                    : isPicked && !isRight
                      ? "border-destructive bg-destructive/15 text-destructive"
                      : "border-border bg-background hover:border-primary hover:bg-primary/5",
                )}
              >
                {opt}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// 4. Memory Match Card Game
// =========================================================================
interface MemoryCard {
  uid: string;
  pairId: string;
  emoji: string;
  ar: string;
  en: string;
}

function buildMemoryDeck(pairCount: number): MemoryCard[] {
  const chosen = [...KID_MEMORY_ITEMS].sort(() => Math.random() - 0.5).slice(0, pairCount);
  const deck: MemoryCard[] = [];
  chosen.forEach((item) => {
    deck.push({ uid: `${item.id}-a`, pairId: item.id, emoji: item.emoji, ar: item.ar, en: item.en });
    deck.push({ uid: `${item.id}-b`, pairId: item.id, emoji: item.emoji, ar: item.ar, en: item.en });
  });
  return deck.sort(() => Math.random() - 0.5);
}

export function KidsMemoryMatchStudio({ langMode, speakKid, awardStars }: SharedStudioProps) {
  const [pairCount, setPairCount] = useState<4 | 6>(4);
  const [deck, setDeck] = useState<MemoryCard[]>(() => buildMemoryDeck(4));
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [locked, setLocked] = useState(false);

  const startNewGame = (pairs: 4 | 6 = pairCount) => {
    playPopSound();
    setPairCount(pairs);
    setDeck(buildMemoryDeck(pairs));
    setFlipped([]);
    setMatched([]);
    setMoves(0);
    setLocked(false);
  };

  const handleFlip = (card: MemoryCard) => {
    if (locked || flipped.includes(card.uid) || matched.includes(card.pairId)) return;
    playPopSound();
    const nextFlipped = [...flipped, card.uid];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      const firstCard = deck.find((c) => c.uid === nextFlipped[0]);
      if (firstCard && firstCard.pairId === card.pairId) {
        const nextMatched = [...matched, card.pairId];
        setMatched(nextMatched);
        setFlipped([]);
        playSuccessChime();
        speakKid(card.ar, card.en);
        if (nextMatched.length === pairCount) {
          setTimeout(() => {
            playStarFanfare();
            awardStars(6, "بطل الذاكرة! طابقت كل البطاقات!");
          }, 350);
        } else {
          awardStars(1);
        }
      } else {
        setLocked(true);
        setTimeout(() => {
          setFlipped([]);
          setLocked(false);
        }, 750);
      }
    }
  };

  const won = matched.length === pairCount;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => startNewGame(4)}
            className={cn(
              "min-h-[44px] rounded-2xl border px-4 py-2 text-xs font-extrabold transition whitespace-nowrap",
              pairCount === 4
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground",
            )}
          >
            سهل (8 بطاقات)
          </button>
          <button
            type="button"
            onClick={() => startNewGame(6)}
            className={cn(
              "min-h-[44px] rounded-2xl border px-4 py-2 text-xs font-extrabold transition whitespace-nowrap",
              pairCount === 6
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-foreground",
            )}
          >
            متوسط (12 بطاقة)
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs font-bold text-muted-foreground tabular-nums">
          <span>المحاولات: {moves}</span>
          <button
            type="button"
            onClick={() => startNewGame(pairCount)}
            className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-3 py-2 text-foreground hover:bg-secondary"
          >
            <RefreshCcw className="size-3.5" />
            جولة جديدة
          </button>
        </div>
      </div>

      {won && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-success/40 bg-success/10 p-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-6 text-success" />
            <p className="text-sm font-black text-foreground">
              أحسنت يا بطل! أكملت كل البطاقات في {moves} محاولة!
            </p>
          </div>
          <button
            type="button"
            onClick={() => startNewGame(pairCount)}
            className="min-h-[42px] rounded-xl bg-success px-4 py-2 text-xs font-extrabold text-white"
          >
            العب مرة أخرى
          </button>
        </div>
      )}

      <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
        {deck.map((card) => {
          const isOpen = flipped.includes(card.uid) || matched.includes(card.pairId);
          const isDone = matched.includes(card.pairId);
          return (
            <button
              key={card.uid}
              type="button"
              onClick={() => handleFlip(card)}
              className={cn(
                "flex aspect-square flex-col items-center justify-center rounded-2xl border-2 p-2 text-center transition duration-200 active:scale-95",
                isDone
                  ? "border-success/50 bg-success/10"
                  : isOpen
                    ? "border-primary bg-card shadow-sm"
                    : "border-primary/25 bg-primary/10 hover:bg-primary/15",
              )}
            >
              {isOpen ? (
                <>
                  <span className="text-3xl sm:text-4xl leading-none">{card.emoji}</span>
                  <span className="mt-1 text-[11px] font-extrabold text-foreground">
                    {langMode === "en" ? card.en : card.ar}
                  </span>
                </>
              ) : (
                <span className="text-2xl font-black text-primary">؟</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// =========================================================================
// 5. "Who Am I?" Riddles + Kid Word Builder (Spelling)
// =========================================================================
export function KidsRiddlesAndSpellingStudio({
  langMode,
  speakKid,
  awardStars,
}: SharedStudioProps) {
  const [sub, setSub] = useState<"riddles" | "spelling">("riddles");

  // Riddles state
  const [riddleIdx, setRiddleIdx] = useState(0);
  const [pickedOpt, setPickedOpt] = useState<string | null>(null);
  const currentRiddle = KID_RIDDLES[riddleIdx % KID_RIDDLES.length];

  // Spelling state
  const [spellIdx, setSpellIdx] = useState(0);
  const [spellLang, setSpellLang] = useState<"ar" | "en">(langMode === "en" ? "en" : "ar");
  const currentSpell = KID_SPELLING_CHALLENGES[spellIdx % KID_SPELLING_CHALLENGES.length];
  const targetLetters = spellLang === "ar" ? currentSpell.arLetters : currentSpell.enLetters;
  const scrambledLetters = useMemo(() => {
    const indexed = targetLetters.map((ch, i) => ({ ch, i }));
    // Deterministic non-identical scramble
    return [...indexed].reverse().sort((a, b) => ((a.i * 7 + spellIdx) % 5) - ((b.i * 7 + spellIdx) % 5));
  }, [targetLetters, spellIdx]);
  const [builtIndices, setBuiltIndices] = useState<number[]>([]);
  const [spellSolved, setSpellSolved] = useState(false);

  const handleRiddlePick = (optId: string) => {
    if (pickedOpt) return;
    setPickedOpt(optId);
    const chosen = currentRiddle.options.find((o) => o.id === optId);
    if (optId === currentRiddle.answerId) {
      playSuccessChime();
      if (chosen) speakKid(chosen.ar, chosen.en);
      awardStars(3, "إجابة رائعة في الحزورة!");
      setTimeout(() => {
        setRiddleIdx((i) => (i + 1) % KID_RIDDLES.length);
        setPickedOpt(null);
      }, 1300);
    } else {
      playGentleRetry();
      setTimeout(() => setPickedOpt(null), 650);
    }
  };

  const handleSpellTile = (origIndex: number) => {
    if (spellSolved || builtIndices.includes(origIndex)) return;
    playPopSound();
    const next = [...builtIndices, origIndex];
    setBuiltIndices(next);

    if (next.length === targetLetters.length) {
      const formed = next.map((idx) => targetLetters[idx]).join("");
      const expected = targetLetters.join("");
      if (formed === expected) {
        setSpellSolved(true);
        playStarFanfare();
        speakKid(currentSpell.ar, currentSpell.en);
        awardStars(4, "كوّنت الكلمة بنجاح!");
        setTimeout(() => {
          setSpellIdx((i) => (i + 1) % KID_SPELLING_CHALLENGES.length);
          setBuiltIndices([]);
          setSpellSolved(false);
        }, 1400);
      } else {
        playGentleRetry();
        setTimeout(() => setBuiltIndices([]), 650);
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            playPopSound();
            setSub("riddles");
          }}
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-extrabold transition whitespace-nowrap",
            sub === "riddles"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground",
          )}
        >
          <span>🕵️</span>
          <span>حزورة: من أنا؟</span>
        </button>
        <button
          type="button"
          onClick={() => {
            playPopSound();
            setSub("spelling");
          }}
          className={cn(
            "inline-flex min-h-[44px] items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-extrabold transition whitespace-nowrap",
            sub === "spelling"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-card text-foreground",
          )}
        >
          <span>🔤</span>
          <span>رتّب حروف الكلمة</span>
        </button>
      </div>

      {sub === "riddles" && (
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-primary tabular-nums">
                حزورة {riddleIdx + 1} من {KID_RIDDLES.length}
              </p>
              <p className="mt-1.5 text-base font-extrabold leading-relaxed text-foreground sm:text-lg">
                {langMode === "en" ? currentRiddle.clueEn : currentRiddle.clueAr}
              </p>
              {langMode === "both" && (
                <p dir="ltr" className="mt-1 text-xs font-semibold text-muted-foreground">
                  {currentRiddle.clueEn}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => speakKid(currentRiddle.clueAr, currentRiddle.clueEn)}
              className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground active:scale-95"
              aria-label="اقرأ الحزورة بالصوت"
            >
              <Volume2 className="size-5" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {currentRiddle.options.map((opt) => {
              const isPicked = pickedOpt === opt.id;
              const isCorrect = opt.id === currentRiddle.answerId;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleRiddlePick(opt.id)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-2xl border-2 p-4 text-center transition active:scale-95",
                    isPicked && isCorrect
                      ? "border-success bg-success/15"
                      : isPicked && !isCorrect
                        ? "border-destructive bg-destructive/10"
                        : "border-border bg-background hover:border-primary/50",
                  )}
                >
                  <span className="text-5xl leading-none">{opt.emoji}</span>
                  <span className="mt-1 text-sm font-extrabold text-foreground">{opt.ar}</span>
                  {langMode !== "ar" && (
                    <span className="font-display text-xs font-bold text-primary">{opt.en}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {sub === "spelling" && (
        <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 text-center">
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSpellLang("ar");
                  setBuiltIndices([]);
                  setSpellSolved(false);
                }}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-bold",
                  spellLang === "ar"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground",
                )}
              >
                كلمات عربية
              </button>
              <button
                type="button"
                onClick={() => {
                  setSpellLang("en");
                  setBuiltIndices([]);
                  setSpellSolved(false);
                }}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-bold",
                  spellLang === "en"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground",
                )}
              >
                English Words
              </button>
            </div>
            <button
              type="button"
              onClick={() => speakKid(currentSpell.ar, currentSpell.en)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary/12 px-3 py-1.5 text-xs font-extrabold text-primary"
            >
              <Volume2 className="size-4" />
              اسمع الكلمة
            </button>
          </div>

          <div className="my-4 text-7xl leading-none">{currentSpell.emoji}</div>
          <p className="text-xs font-semibold text-muted-foreground">
            اضغط على الحروف بالترتيب الصحيح لتكوين كلمة «
            {spellLang === "ar" ? currentSpell.ar : currentSpell.en}»
          </p>

          {/* Answer slots */}
          <div
            dir={spellLang === "ar" ? "rtl" : "ltr"}
            className="mt-4 flex justify-center gap-2"
          >
            {targetLetters.map((_, slotIdx) => {
              const chosenOrig = builtIndices[slotIdx];
              const letter = chosenOrig !== undefined ? targetLetters[chosenOrig] : "";
              return (
                <div
                  key={slotIdx}
                  className={cn(
                    "grid size-14 place-items-center rounded-2xl border-2 text-2xl font-black transition",
                    spellSolved
                      ? "border-success bg-success/15 text-success"
                      : letter
                        ? "border-primary bg-primary/10 text-foreground"
                        : "border-dashed border-border bg-muted/40 text-muted-foreground",
                  )}
                >
                  {letter || "•"}
                </div>
              );
            })}
          </div>

          {/* Letter tiles */}
          <div
            dir={spellLang === "ar" ? "rtl" : "ltr"}
            className="mt-5 flex flex-wrap justify-center gap-2.5"
          >
            {scrambledLetters.map((tile) => {
              const used = builtIndices.includes(tile.i);
              return (
                <button
                  key={`${tile.ch}-${tile.i}`}
                  type="button"
                  disabled={used || spellSolved}
                  onClick={() => handleSpellTile(tile.i)}
                  className={cn(
                    "grid size-14 place-items-center rounded-2xl border-2 text-2xl font-black transition active:scale-95",
                    used
                      ? "border-border/40 bg-muted/40 text-muted-foreground/30"
                      : "border-border bg-background text-foreground hover:border-primary hover:bg-primary/5",
                  )}
                >
                  {tile.ch}
                </button>
              );
            })}
          </div>

          {builtIndices.length > 0 && !spellSolved && (
            <button
              type="button"
              onClick={() => setBuiltIndices([])}
              className="mt-4 text-xs font-bold text-primary hover:underline"
            >
              مسح وإعادة المحاولة
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// =========================================================================
// 6. Kid Stickers & Trophy Shelf
// =========================================================================
export function KidsStickersBoardStudio({ starCount }: { starCount: number }) {
  const unlockedCount = KID_STICKER_BADGES.filter((b) => starCount >= b.requiredStars).length;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl border border-amber-500/30 bg-amber-500/10 p-4">
        <div className="flex items-center gap-2.5">
          <Sparkles className="size-6 text-amber-500" />
          <div>
            <p className="text-sm font-black text-foreground">
              جمعت {unlockedCount} من {KID_STICKER_BADGES.length} ملصقاً رائعاً!
            </p>
            <p className="text-xs text-muted-foreground">
              العب وتعلم أكثر لتحصل على نجوم وتفتح كل الملصقات الذهبية.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-2xl bg-card px-3.5 py-2 text-sm font-black text-amber-600 tabular-nums dark:text-amber-400">
          <Star className="size-4 fill-amber-500 text-amber-500" />
          {starCount} نجمة
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {KID_STICKER_BADGES.map((badge) => {
          const unlocked = starCount >= badge.requiredStars;
          return (
            <button
              key={badge.id}
              type="button"
              onClick={() => {
                if (unlocked) playStarFanfare();
                else playPopSound();
              }}
              className={cn(
                "flex flex-col items-center gap-1.5 rounded-3xl border p-4 text-center transition active:scale-95",
                unlocked
                  ? "border-amber-500/40 bg-card shadow-sm"
                  : "border-border/60 bg-muted/40 opacity-65",
              )}
            >
              <span className={cn("text-5xl leading-none", !unlocked && "grayscale")}>
                {badge.emoji}
              </span>
              <span className="mt-1 text-sm font-extrabold text-foreground">{badge.titleAr}</span>
              <span
                className={cn(
                  "text-[11px] font-bold tabular-nums",
                  unlocked ? "text-success" : "text-muted-foreground",
                )}
              >
                {unlocked ? "مفتوح ✓" : `يفتح عند ${badge.requiredStars} نجمة`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
