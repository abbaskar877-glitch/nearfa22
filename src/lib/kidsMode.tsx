import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Lock, X } from "lucide-react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { playGentleRetry, playPopSound, playSuccessChime } from "./kidSounds";

interface KidsModeContextValue {
  /** Strictly in-memory: closing, refreshing, or reopening the app ALWAYS resets to false. */
  isKidsMode: boolean;
  exitGateOpen: boolean;
  enterKidsMode: () => void;
  exitKidsMode: () => void;
  openExitGate: () => void;
  closeExitGate: () => void;
}

const KidsModeContext = createContext<KidsModeContextValue | null>(null);

/** Allow-list of child-safe learning routes available inside Kids Mode. */
export function isKidsSafePath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/") return true;
  if (clean === "/kids" || clean === "/kids-path" || clean.startsWith("/kids-path/")) return true;
  if (
    clean === "/cartoons" ||
    clean.startsWith("/cartoon/") ||
    clean.startsWith("/real-cartoon/")
  ) {
    return true;
  }
  if (clean === "/tracing" || clean === "/spelling") return true;
  if (
    clean === "/stories" ||
    clean.startsWith("/story/") ||
    clean.startsWith("/illustrated-stories/")
  ) {
    return true;
  }
  if (clean === "/listening" || clean.startsWith("/listening/")) return true;
  if (clean === "/sign-language" || clean.startsWith("/sign-language/lesson/")) return true;
  if (clean === "/places" || clean.startsWith("/places/")) return true;
  return false;
}

/** Shows the simplified Kids bottom bar everywhere except immersive full-screen players/stages. */
export function hasKidsBottomNav(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean.startsWith("/real-cartoon/")) return false;
  if (clean.startsWith("/animation")) return false;
  if (clean.startsWith("/story/")) return false;
  if (clean.startsWith("/illustrated-stories/")) return false;
  if (clean.startsWith("/sign-language/lesson/")) return false;
  if (clean.startsWith("/listening/")) return false;
  if (clean.startsWith("/kids-path/")) return false;
  return true;
}

export function KidsModeProvider({ children }: { children: React.ReactNode }) {
  // Intentionally NOT persisted to localStorage, sessionStorage, URL, or Firestore.
  // Any close/reopen/refresh automatically returns the user to Normal Mode.
  const [isKidsMode, setIsKidsMode] = useState(false);
  const [exitGateOpen, setExitGateOpen] = useState(false);

  const enterKidsMode = useCallback(() => {
    setExitGateOpen(false);
    setIsKidsMode(true);
    playSuccessChime();
  }, []);

  const exitKidsMode = useCallback(() => {
    setExitGateOpen(false);
    setIsKidsMode(false);
  }, []);

  const openExitGate = useCallback(() => {
    playPopSound();
    setExitGateOpen(true);
  }, []);

  const closeExitGate = useCallback(() => {
    setExitGateOpen(false);
  }, []);

  const value = useMemo<KidsModeContextValue>(
    () => ({
      isKidsMode,
      exitGateOpen,
      enterKidsMode,
      exitKidsMode,
      openExitGate,
      closeExitGate,
    }),
    [isKidsMode, exitGateOpen, enterKidsMode, exitKidsMode, openExitGate, closeExitGate],
  );

  return <KidsModeContext.Provider value={value}>{children}</KidsModeContext.Provider>;
}

export function useKidsMode(): KidsModeContextValue {
  const ctx = useContext(KidsModeContext);
  if (!ctx) {
    throw new Error("useKidsMode must be used within KidsModeProvider");
  }
  return ctx;
}

/** Silently keeps children inside kid-safe learning screens. */
export function KidsModeRouteGuard() {
  const { isKidsMode } = useKidsMode();
  const { pathname } = useLocation();

  if (isKidsMode && !isKidsSafePath(pathname)) {
    return <Navigate to="/" replace />;
  }
  return null;
}

interface ParentChallenge {
  label: string;
  answer: number;
  choices: number[];
}

function generateParentChallenge(): ParentChallenge {
  const kind = Math.floor(Math.random() * 3);
  let a = 0;
  let b = 0;
  let answer = 0;
  let label = "";

  if (kind === 0) {
    a = 6 + Math.floor(Math.random() * 7);
    b = 4 + Math.floor(Math.random() * 6);
    answer = a + b;
    label = `${a} + ${b} = ؟`;
  } else if (kind === 1) {
    a = 11 + Math.floor(Math.random() * 8);
    b = 3 + Math.floor(Math.random() * 6);
    answer = a - b;
    label = `${a} − ${b} = ؟`;
  } else {
    a = 3 + Math.floor(Math.random() * 4);
    b = 2 + Math.floor(Math.random() * 4);
    answer = a * b;
    label = `${a} × ${b} = ؟`;
  }

  const distractors = new Set<number>([answer]);
  while (distractors.size < 3) {
    const offset = (Math.floor(Math.random() * 5) + 1) * (Math.random() > 0.5 ? 1 : -1);
    const candidate = answer + offset;
    if (candidate > 0 && candidate !== answer) {
      distractors.add(candidate);
    }
  }
  const choices = Array.from(distractors).sort(() => Math.random() - 0.5);
  return { label, answer, choices };
}

/** Friendly quick parent check so toddlers cannot exit Kids Mode by accident. */
export function KidsParentExitModal() {
  const { isKidsMode, exitGateOpen, closeExitGate, exitKidsMode } = useKidsMode();
  const navigate = useNavigate();
  const [challenge, setChallenge] = useState<ParentChallenge>(() => generateParentChallenge());
  const [wrongMsg, setWrongMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!exitGateOpen) return;
    setChallenge(generateParentChallenge());
    setWrongMsg(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeExitGate();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [exitGateOpen, closeExitGate]);

  if (!isKidsMode || !exitGateOpen) return null;

  const handleChoice = (picked: number) => {
    if (picked === challenge.answer) {
      playSuccessChime();
      exitKidsMode();
      navigate("/", { replace: true });
      toast.success("تم العودة إلى الوضع العادي");
      return;
    }
    playGentleRetry();
    setWrongMsg("حاول مرة أخرى بسؤال جديد");
    setChallenge(generateParentChallenge());
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kids-exit-title"
      dir="rtl"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeExitGate();
      }}
      className="fixed inset-0 z-[140] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-sm rounded-[28px] border border-amber-200/80 bg-[#FFFBF2] p-6 text-center text-slate-900 shadow-2xl dark:border-white/15 dark:bg-[#1B2230] dark:text-[#FFF6E5]">
        <button
          type="button"
          onClick={closeExitGate}
          aria-label="إغلاق"
          className="absolute start-4 top-4 grid size-10 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 active:scale-95 dark:border-white/15 dark:bg-white/10 dark:text-slate-200"
        >
          <X className="size-4.5" />
        </button>

        <div className="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300">
          <Lock className="size-6" strokeWidth={2.2} />
        </div>

        <h2 id="kids-exit-title" className="font-display text-xl font-extrabold">
          هل أنت أحد الوالدين؟
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          للخروج من وضع الأطفال والعودة إلى التطبيق العادي، اختر الإجابة الصحيحة:
        </p>

        <div
          dir="ltr"
          className="mt-5 rounded-2xl border border-amber-200/90 bg-white py-4 font-display text-3xl font-black tracking-wide text-slate-900 tabular-nums shadow-sm dark:border-white/10 dark:bg-slate-900/60 dark:text-[#FFF6E5]"
        >
          {challenge.label}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2.5">
          {challenge.choices.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => handleChoice(val)}
              className="flex min-h-[56px] items-center justify-center rounded-2xl border border-sky-200 bg-white font-display text-2xl font-extrabold text-sky-800 shadow-[0_4px_0_rgba(14,116,144,0.18)] transition hover:bg-sky-50 active:translate-y-0.5 active:shadow-[0_1px_0_rgba(14,116,144,0.18)] tabular-nums dark:border-sky-400/25 dark:bg-slate-800 dark:text-sky-200 dark:shadow-[0_4px_0_rgba(0,0,0,0.4)] dark:hover:bg-slate-700"
            >
              {val}
            </button>
          ))}
        </div>

        {wrongMsg && (
          <p className="mt-3 text-xs font-bold text-rose-600 dark:text-rose-400">{wrongMsg}</p>
        )}

        <button
          type="button"
          onClick={closeExitGate}
          className="mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-sky-600 text-sm font-extrabold text-white shadow-sm transition hover:bg-sky-700 active:scale-[0.98] dark:bg-sky-500 dark:hover:bg-sky-400"
        >
          البقاء في وضع الأطفال
        </button>

        <p className="mt-3 text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
          يعود التطبيق للوضع العادي تلقائياً عند إغلاقه وإعادة فتحه.
        </p>
      </div>
    </div>
  );
}
