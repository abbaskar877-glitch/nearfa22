import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Eye,
  EyeOff,
  LoaderCircle,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import { NiRobot } from "./NiRobot";
import { useAuth } from "../lib/auth";
import { syncCloudProgressNow } from "../lib/cloudSync";
import type { NiMood } from "../lib/niCompanion";
import { cn } from "../lib/utils";

type EmailTabMode = "signin" | "signup";

interface TopRoamerState {
  x: number;
  y: number;
  vx: number;
  targetX: number;
  turnY: number;
  targetTurnY: number;
  pauseUntil: number;
  stuntUntil: number;
  stuntKind: "none" | "spin" | "hop" | "dance";
}

const EMAIL_FORMAT_RE = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,24}$/i;
const BLOCKED_FAKE_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "test.com",
  "test.org",
  "fake.com",
  "invalid.com",
  "localhost",
  "mailinator.com",
  "tempmail.com",
  "yopmail.com",
  "123.com",
  "abc.com",
  "aaa.com",
  "asdf.com",
]);

function validateRealEmailClient(raw: string): string | null {
  const email = raw.trim().toLowerCase();
  if (!email || !EMAIL_FORMAT_RE.test(email)) {
    return "يرجى إدخال بريد إلكتروني حقيقي وصحيح (مثل name@gmail.com).";
  }
  const [localPart, domain = ""] = email.split("@");
  if (!localPart || localPart.length < 2) {
    return "يرجى إدخال بريد إلكتروني صحيح.";
  }
  if (
    BLOCKED_FAKE_DOMAINS.has(domain) ||
    domain.endsWith(".test") ||
    domain.endsWith(".invalid") ||
    domain.endsWith(".local") ||
    domain.includes("..")
  ) {
    return "لا يُسمح ببريد إلكتروني وهمي، يرجى استخدام بريدك الحقيقي.";
  }
  return null;
}

function pickTopStageX(stageW: number, side: "left" | "right" | "any"): number {
  const pad = 48;
  const usable = Math.max(120, stageW - pad * 2);
  const mid = stageW / 2;
  if (side === "left") {
    return pad + Math.random() * Math.max(50, mid - pad - 24);
  }
  if (side === "right") {
    const start = Math.min(stageW - pad - 50, mid + 24);
    return start + Math.random() * Math.max(50, stageW - pad - start);
  }
  return pad + Math.random() * usable;
}

/**
 * Mandatory Sign-In & Sign-Up experience in Warm Cream & Espresso Brown.
 * - Ni & Na stay strictly inside the upper stage above the card (never descending over inputs/buttons).
 * - Email + Password (Firebase / server scrypt), Google Sign-In, plus Quick Local Entry so the user is never locked out.
 */
export function MandatoryAuthScreen() {
  const {
    signInWithGoogle,
    signInWithEmailPassword,
    signUpWithEmailPassword,
    sendPasswordReset,
    signInQuick,
  } = useAuth();

  const [tab, setTab] = useState<EmailTabMode>("signin");
  const [busyGoogle, setBusyGoogle] = useState(false);
  const [busyEmail, setBusyEmail] = useState(false);
  const [busyReset, setBusyReset] = useState(false);
  const [busyQuick, setBusyQuick] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showQuickBox, setShowQuickBox] = useState(false);
  const [quickName, setQuickName] = useState("");

  // Expressive moods (zero text on characters)
  const [niMood, setNiMood] = useState<NiMood>("wave");
  const [naMood, setNaMood] = useState<NiMood>("dance");
  const moodOverrideRef = useRef<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const niWrapRef = useRef<HTMLDivElement | null>(null);
  const naWrapRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<{ x: number; active: boolean }>({
    x: 0,
    active: false,
  });
  const stuntTriggerRef = useRef<((who: "ni" | "na") => void) | null>(null);

  // Bounded top-stage horizontal physics: Ni & Na NEVER descend below the top header stage
  useEffect(() => {
    let rafId = 0;
    const initialW = stageRef.current?.clientWidth || 380;

    const ni: TopRoamerState = {
      x: Math.max(54, initialW * 0.24),
      y: 16,
      vx: 0,
      targetX: Math.max(58, initialW * 0.3),
      turnY: 16,
      targetTurnY: 16,
      pauseUntil: performance.now() + 1400,
      stuntUntil: 0,
      stuntKind: "none",
    };

    const na: TopRoamerState = {
      x: Math.min(initialW - 54, initialW * 0.76),
      y: 18,
      vx: 0,
      targetX: Math.min(initialW - 58, initialW * 0.7),
      turnY: -16,
      targetTurnY: -16,
      pauseUntil: performance.now() + 2000,
      stuntUntil: 0,
      stuntKind: "none",
    };

    stuntTriggerRef.current = (who: "ni" | "na") => {
      const now = performance.now();
      const r = who === "ni" ? ni : na;
      r.stuntKind = Math.random() > 0.45 ? "spin" : "hop";
      r.stuntUntil = now + 1250;
      r.pauseUntil = now + 1350;
      if (who === "ni") {
        setNiMood("celebrate");
        window.setTimeout(() => {
          if (!moodOverrideRef.current) setNiMood("walk");
        }, 1300);
      } else {
        setNaMood("dance");
        window.setTimeout(() => {
          if (!moodOverrideRef.current) setNaMood("walk");
        }, 1300);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return;
      pointerRef.current = { x: e.clientX - rect.left, active: true };
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let last = performance.now();
    let lastMoodSync = 0;

    const updateTopRoamer = (
      r: TopRoamerState,
      who: "ni" | "na",
      otherX: number,
      now: number,
      dt: number,
      stageW: number,
      phaseOffset: number,
    ): NiMood | null => {
      const t = now / 1000;
      const dx = r.targetX - r.x;
      const dist = Math.abs(dx);
      let desiredMood: NiMood | null = null;

      if (now < r.stuntUntil) {
        if (r.stuntKind === "spin") {
          r.turnY += 410 * dt;
          desiredMood = "spin";
        } else if (r.stuntKind === "hop") {
          r.turnY += Math.sin(t * 9 + phaseOffset) * 130 * dt;
          desiredMood = "jump";
        } else {
          r.turnY = Math.sin(t * 5 + phaseOffset) * 30;
          desiredMood = "dance";
        }
      } else if (now < r.pauseUntil) {
        r.vx *= 0.85;
        if (pointerRef.current.active) {
          const px = pointerRef.current.x - r.x;
          r.targetTurnY = px >= 0 ? 20 : -20;
        } else {
          r.targetTurnY = Math.sin(t * 1.4 + phaseOffset) * 22;
        }
        r.turnY += (r.targetTurnY - r.turnY) * Math.min(1, dt * 4.5);
        desiredMood = r.stuntKind === "dance" ? "dance" : "wave";
      } else if (dist > 10) {
        const speed = 58;
        const desiredVx = Math.sign(dx) * speed;
        r.vx += (desiredVx - r.vx) * Math.min(1, dt * 4.2);
        r.x += r.vx * dt;
        r.targetTurnY = r.vx >= 0 ? 22 : -22;
        r.turnY += (r.targetTurnY - r.turnY) * Math.min(1, dt * 5.2);
        desiredMood = "walk";
      } else {
        const roll = Math.random();
        if (roll < 0.36) {
          r.stuntKind = "dance";
          r.stuntUntil = now + 2000;
          r.pauseUntil = now + 2200;
        } else if (roll < 0.56) {
          r.stuntKind = "spin";
          r.stuntUntil = now + 1000;
          r.pauseUntil = now + 1300;
        } else {
          r.stuntKind = "none";
          r.pauseUntil = now + 1500 + Math.random() * 1400;
        }
        let nextX = pickTopStageX(stageW, who === "ni" ? "left" : "right");
        // Keep comfortable horizontal spacing between Ni and Na
        if (Math.abs(nextX - otherX) < 76) {
          nextX = who === "ni" ? Math.max(48, otherX - 88) : Math.min(stageW - 48, otherX + 88);
        }
        r.targetX = nextX;
      }

      // Strictly clamp horizontally inside top stage; vertically locked near y=16..20 (never descends!)
      r.x = Math.max(44, Math.min(Math.max(120, stageW) - 44, r.x));

      const hopOffset =
        now < r.stuntUntil && r.stuntKind === "hop"
          ? -Math.abs(Math.sin(t * 10 + phaseOffset)) * 14
          : Math.sin(t * 3.1 + phaseOffset) * 3.5;
      const safeY = Math.max(4, Math.min(22, r.y + hopOffset));
      const tiltZ = Math.max(-7, Math.min(7, r.vx * 0.08));
      const depthScale = 0.96 + Math.sin(t * 1.1 + phaseOffset) * 0.04;

      const node = who === "ni" ? niWrapRef.current : naWrapRef.current;
      if (node) {
        node.style.transform = `translate3d(${(r.x - 38).toFixed(1)}px, ${safeY.toFixed(1)}px, 0) perspective(820px) rotateY(${r.turnY.toFixed(1)}deg) rotateZ(${tiltZ.toFixed(1)}deg) scale(${depthScale.toFixed(3)})`;
      }

      return desiredMood;
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.004, (now - last) / 1000));
      last = now;
      const stageW = stageRef.current?.clientWidth || 380;

      const nextNiMood = updateTopRoamer(ni, "ni", na.x, now, dt, stageW, 0);
      const nextNaMood = updateTopRoamer(na, "na", ni.x, now, dt, stageW, 2.2);

      if (!moodOverrideRef.current && now - lastMoodSync > 420) {
        lastMoodSync = now;
        if (nextNiMood) setNiMood((prev) => (prev === nextNiMood ? prev : nextNiMood));
        if (nextNaMood) setNaMood((prev) => (prev === nextNaMood ? prev : nextNaMood));
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  const setTemporaryReaction = (mNi: NiMood, mNa: NiMood, ms = 0) => {
    moodOverrideRef.current = true;
    setNiMood(mNi);
    setNaMood(mNa);
    if (ms > 0) {
      window.setTimeout(() => {
        moodOverrideRef.current = false;
      }, ms);
    }
  };

  const releaseReaction = () => {
    moodOverrideRef.current = false;
  };

  const handleGoogleSignIn = async () => {
    if (busyGoogle || busyEmail || busyQuick) return;
    setErrorMsg(null);
    setBusyGoogle(true);
    setTemporaryReaction("think", "think");
    try {
      const err = await signInWithGoogle();
      if (err) {
        setErrorMsg(err);
        if (err.includes("الدخول السريع")) {
          setShowQuickBox(true);
        }
        setTemporaryReaction("sad", "comfort", 2000);
        toast.error(err);
      } else {
        setTemporaryReaction("celebrate", "celebrate", 2500);
        toast.success("أهلاً بك! تم تسجيل الدخول بحساب Google بنجاح");
      }
    } finally {
      setBusyGoogle(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyGoogle || busyEmail || busyQuick) return;
    setErrorMsg(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password;

    const emailErr = validateRealEmailClient(cleanEmail);
    if (emailErr) {
      setErrorMsg(emailErr);
      setTemporaryReaction("think", "look", 1800);
      return;
    }

    if (tab === "signup" && cleanName.length < 2) {
      setErrorMsg("يرجى إدخال اسمك الكامل (حرفين على الأقل).");
      setTemporaryReaction("think", "look", 1800);
      return;
    }

    if (cleanPassword.length < 6) {
      setErrorMsg("يجب أن تتكون كلمة المرور من 6 أحرف أو أرقام على الأقل.");
      setTemporaryReaction("think", "shy", 1800);
      return;
    }

    setBusyEmail(true);
    setTemporaryReaction("think", "think");

    try {
      const err =
        tab === "signup"
          ? await signUpWithEmailPassword({
              name: cleanName,
              email: cleanEmail,
              password: cleanPassword,
            })
          : await signInWithEmailPassword({
              email: cleanEmail,
              password: cleanPassword,
            });

      if (err) {
        setErrorMsg(err);
        if (err.includes("الدخول السريع")) {
          setShowQuickBox(true);
        }
        setTemporaryReaction("sad", "comfort", 2200);
        toast.error(err);
      } else {
        await syncCloudProgressNow("email-password").catch(() => {});
        setTemporaryReaction("celebrate", "celebrate", 2500);
        toast.success(
          tab === "signup"
            ? "تم إنشاء حسابك وتفعيله بنجاح! مرحباً بك في nearfa"
            : "مرحباً بعودتك! تم تسجيل الدخول ومزامنة تقدمك",
        );
      }
    } finally {
      setBusyEmail(false);
    }
  };

  const handlePasswordReset = async () => {
    if (busyGoogle || busyEmail || busyReset || busyQuick) return;
    setErrorMsg(null);
    const emailErr = validateRealEmailClient(email);
    if (emailErr) {
      setErrorMsg(emailErr);
      return;
    }
    setBusyReset(true);
    try {
      const err = await sendPasswordReset(email);
      if (err) {
        setErrorMsg(err);
        toast.error(err);
      } else {
        toast.success("تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك إن كان مسجّلاً عبر Firebase.");
      }
    } finally {
      setBusyReset(false);
    }
  };

  const handleQuickLocalEnter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyGoogle || busyEmail || busyReset || busyQuick) return;
    setErrorMsg(null);
    const cleanQuick = quickName.trim() || name.trim();
    if (cleanQuick.length < 2) {
      setErrorMsg("اكتب اسمك (حرفين على الأقل) للدخول السريع.");
      setTemporaryReaction("think", "look", 1600);
      return;
    }
    setBusyQuick(true);
    setTemporaryReaction("happy", "happy");
    try {
      const err = await signInQuick({
        name: cleanQuick,
        provider: "email",
      });
      if (err) {
        setErrorMsg(err);
        toast.error(err);
      } else {
        setTemporaryReaction("celebrate", "celebrate", 2400);
        toast.success(`أهلاً ${cleanQuick}! تم دخولك وحفظ حسابك على هذا الجهاز`);
      }
    } finally {
      setBusyQuick(false);
    }
  };

  const isBusy = busyGoogle || busyEmail || busyReset || busyQuick;

  return (
    <div
      dir="rtl"
      className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-x-hidden bg-[#FAF6EE] px-4 py-6 text-[#3B2518] selection:bg-[#9E6E46]/20"
      style={{ colorScheme: "light" }}
    >
      {/* Layered Warm Cream & Espresso Ambient Depth */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -top-36 left-1/2 h-[440px] w-[660px] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(158,110,70,0.20) 0%, rgba(239,230,213,0.75) 50%, rgba(250,246,238,0) 76%)",
          }}
        />
        <div
          className="absolute -bottom-44 right-1/4 h-[380px] w-[520px] rounded-full opacity-55 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(74,50,34,0.12) 0%, rgba(158,110,70,0.08) 50%, rgba(250,246,238,0) 76%)",
          }}
        />
      </div>

      {/* Main Column Container: Top Stage (Ni & Na) strictly above the Auth Card */}
      <div className="relative z-10 w-full max-w-[440px]">
        {/* Brand Header */}
        <header className="mb-1 text-center">
          <div className="inline-flex items-center gap-2.5">
            <span className="font-display text-2xl font-extrabold tracking-tight text-[#3B2518]">
              nearfa
            </span>
            <span className="h-4 w-px bg-[#9E6E46]/45" aria-hidden="true" />
            <span className="text-xs font-semibold text-[#755B4A]">
              تعلّم اللغات بذكاء
            </span>
          </div>
        </header>

        {/* Dedicated Upper Stage for Ni & Na — Strictly stays at top, never descends over inputs */}
        <div
          ref={stageRef}
          aria-hidden="true"
          className="pointer-events-none relative mx-auto mb-2 h-[96px] w-full select-none overflow-visible"
        >
          <div
            ref={niWrapRef}
            onClick={() => stuntTriggerRef.current?.("ni")}
            style={{ transformStyle: "preserve-3d" }}
            className="pointer-events-auto absolute top-0 left-0 cursor-pointer will-change-transform drop-shadow-[0_10px_16px_rgba(59,37,24,0.20)]"
          >
            <NiRobot character="ni" mood={niMood} size={76} external3d />
          </div>

          <div
            ref={naWrapRef}
            onClick={() => stuntTriggerRef.current?.("na")}
            style={{ transformStyle: "preserve-3d" }}
            className="pointer-events-auto absolute top-0 left-0 cursor-pointer will-change-transform drop-shadow-[0_10px_16px_rgba(59,37,24,0.20)]"
          >
            <NiRobot character="na" mood={naMood} size={76} external3d />
          </div>
        </div>

        {/* Auth Card in Warm Cream & Brown */}
        <section className="rounded-[28px] border border-[#9E6E46]/40 bg-[#F7F1E3] p-6 shadow-[0_24px_60px_-28px_rgba(59,37,24,0.32)]">
          <div className="mb-5 text-right">
            <h1 className="font-display text-[22px] font-extrabold leading-snug tracking-tight text-[#3B2518]">
              {tab === "signin" ? "سجّل دخولك إلى حسابك" : "أنشئ حسابك الحقيقي"}
            </h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#755B4A]">
              {tab === "signin"
                ? "أدخل بريدك الإلكتروني وكلمة المرور المحفوظة لاستعادة مستواك وتقدّمك فوراً."
                : "سجّل ببريدك الإلكتروني الحقيقي وكلمة مرور خاصة بك لحفظ تقدّمك ومستواك بأمان."}
            </p>
          </div>

          {/* Sign In / Sign Up Mode Switcher */}
          <div
            role="tablist"
            aria-label="تسجيل الدخول أو إنشاء حساب"
            className="mb-5 grid grid-cols-2 gap-1 rounded-2xl border border-[#9E6E46]/30 bg-[#EFE6D5] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "signin"}
              onClick={() => {
                setTab("signin");
                setErrorMsg(null);
              }}
              className={cn(
                "h-10 rounded-xl text-[13px] font-bold transition-all",
                tab === "signin"
                  ? "bg-[#4A3222] text-[#FAF6EE] shadow-sm"
                  : "text-[#755B4A] hover:text-[#3B2518]",
              )}
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "signup"}
              onClick={() => {
                setTab("signup");
                setErrorMsg(null);
              }}
              className={cn(
                "h-10 rounded-xl text-[13px] font-bold transition-all",
                tab === "signup"
                  ? "bg-[#4A3222] text-[#FAF6EE] shadow-sm"
                  : "text-[#755B4A] hover:text-[#3B2518]",
              )}
            >
              إنشاء حساب جديد
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-2xl border border-[#A63A3A]/35 bg-[#FDF2EF] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-[#7B2323]"
            >
              <p>{errorMsg}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {tab === "signup" && errorMsg.includes("مسجّل مسبقاً") && (
                  <button
                    type="button"
                    onClick={() => {
                      setTab("signin");
                      setErrorMsg(null);
                    }}
                    className="inline-flex font-bold text-[#4A3222] underline underline-offset-4 transition hover:text-[#9E6E46]"
                  >
                    الانتقال إلى تسجيل الدخول
                  </button>
                )}
                {tab === "signin" && errorMsg.includes("إنشاء حساب جديد") && (
                  <button
                    type="button"
                    onClick={() => {
                      setTab("signup");
                      setErrorMsg(null);
                    }}
                    className="inline-flex font-bold text-[#4A3222] underline underline-offset-4 transition hover:text-[#9E6E46]"
                  >
                    إنشاء حساب جديد بهذا البريد
                  </button>
                )}
                {errorMsg.includes("الدخول السريع") && (
                  <button
                    type="button"
                    onClick={() => setShowQuickBox(true)}
                    className="inline-flex font-bold text-[#6B442A] underline underline-offset-4 transition hover:text-[#3B2518]"
                  >
                    فتح الدخول السريع بالاسم الآن
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Email + Password Form */}
          <form onSubmit={handleEmailSubmit} className="space-y-3.5" noValidate>
            {tab === "signup" && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#3B2518]">
                  الاسم الكامل
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#9E6E46]" />
                  <input
                    type="text"
                    required
                    value={name}
                    maxLength={40}
                    autoComplete="name"
                    onFocus={() => setTemporaryReaction("happy", "look")}
                    onBlur={releaseReaction}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="اكتب اسمك الحقيقي"
                    className="h-12 w-full rounded-2xl border border-[#9E6E46]/40 bg-[#FAF6EE] pl-3.5 pr-10 text-sm text-[#3B2518] outline-none transition placeholder:text-[#755B4A]/65 focus:border-[#4A3222] focus:ring-2 focus:ring-[#9E6E46]/25"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#3B2518]">
                البريد الإلكتروني
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#9E6E46]" />
                <input
                  type="email"
                  dir="ltr"
                  required
                  value={email}
                  maxLength={96}
                  autoComplete="email"
                  onFocus={() => setTemporaryReaction("look", "happy")}
                  onBlur={releaseReaction}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="h-12 w-full rounded-2xl border border-[#9E6E46]/40 bg-[#FAF6EE] pl-3.5 pr-10 text-left text-sm text-[#3B2518] outline-none transition placeholder:text-[#755B4A]/65 focus:border-[#4A3222] focus:ring-2 focus:ring-[#9E6E46]/25"
                />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-[#3B2518]">
                  كلمة المرور {tab === "signup" ? "(٦ أحرف على الأقل)" : ""}
                </label>
                {tab === "signin" && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handlePasswordReset}
                    className="text-[11px] font-semibold text-[#8C5E3A] transition hover:text-[#3B2518] disabled:opacity-50"
                  >
                    {busyReset ? "جارٍ الإرسال..." : "نسيت كلمة المرور؟"}
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#9E6E46]" />
                <input
                  type={showPassword ? "text" : "password"}
                  dir="ltr"
                  required
                  minLength={6}
                  maxLength={72}
                  autoComplete={tab === "signup" ? "new-password" : "current-password"}
                  value={password}
                  onFocus={() => setTemporaryReaction("shy", "shy")}
                  onBlur={releaseReaction}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-12 w-full rounded-2xl border border-[#9E6E46]/40 bg-[#FAF6EE] pl-11 pr-10 text-left text-sm text-[#3B2518] outline-none transition placeholder:text-[#755B4A]/65 focus:border-[#4A3222] focus:ring-2 focus:ring-[#9E6E46]/25"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
                  className="absolute left-3 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-[#755B4A] transition hover:text-[#3B2518]"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="mt-1 flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#4A3222] px-5 text-[15px] font-extrabold text-[#FAF6EE] shadow-[0_12px_28px_-12px_rgba(59,37,24,0.5)] transition hover:bg-[#3B2518] active:scale-[0.985] disabled:opacity-65"
            >
              {busyEmail ? (
                <>
                  <LoaderCircle className="size-5 animate-spin" />
                  <span>{tab === "signup" ? "جارٍ إنشاء الحساب..." : "جارٍ تسجيل الدخول..."}</span>
                </>
              ) : (
                <span>{tab === "signup" ? "إنشاء الحساب والمتابعة" : "تسجيل الدخول"}</span>
              )}
            </button>
          </form>

          {/* Divider + Google Sign-In */}
          <div className="my-4 flex items-center gap-3">
            <span className="h-px flex-1 bg-[#9E6E46]/30" />
            <span className="text-[11px] font-medium text-[#755B4A]">أو الدخول السريع</span>
            <span className="h-px flex-1 bg-[#9E6E46]/30" />
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={handleGoogleSignIn}
            onMouseEnter={() => setTemporaryReaction("happy", "happy")}
            onMouseLeave={releaseReaction}
            className="flex h-[50px] w-full items-center justify-center gap-3 rounded-2xl border border-[#9E6E46]/45 bg-[#FAF6EE] px-5 text-[14.5px] font-bold text-[#3B2518] shadow-[0_8px_20px_-12px_rgba(59,37,24,0.22)] transition hover:bg-[#EFE6D5] active:scale-[0.985] disabled:opacity-70"
          >
            {busyGoogle ? (
              <LoaderCircle className="size-5 animate-spin text-[#4A3222]" />
            ) : (
              <svg
                aria-hidden="true"
                width="19"
                height="19"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
              >
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
            )}
            <span>{busyGoogle ? "جارٍ تسجيل الدخول..." : "المتابعة بحساب Google"}</span>
          </button>

          {/* Guaranteed Instant Local Entry Fallback (never traps user on static hosts or popup-blocked browsers) */}
          <div className="mt-3 rounded-2xl border border-[#9E6E46]/30 bg-[#EFE6D5]/75">
            <button
              type="button"
              onClick={() => setShowQuickBox((v) => !v)}
              className="flex w-full items-center justify-between gap-2 px-4 py-3 text-right text-[12.5px] font-bold text-[#4A3222] transition hover:text-[#3B2518]"
            >
              <span className="inline-flex items-center gap-2">
                <Sparkles className="size-4 text-[#9E6E46]" />
                <span>دخول سريع بالاسم فقط (يعمل دائماً بدون قيود)</span>
              </span>
              <ChevronDown
                className={cn(
                  "size-4 text-[#755B4A] transition-transform duration-200",
                  showQuickBox && "rotate-180",
                )}
              />
            </button>

            {showQuickBox && (
              <form
                onSubmit={handleQuickLocalEnter}
                className="space-y-2.5 border-t border-[#9E6E46]/25 px-4 pb-4 pt-3"
              >
                <p className="text-[11.5px] leading-relaxed text-[#755B4A]">
                  يفتح التطبيق فوراً ويحفظ تقدّمك على هذا الجهاز مع إمكانية ربط Google أو البريد لاحقاً من الإعدادات.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={quickName}
                    maxLength={40}
                    onFocus={() => setTemporaryReaction("happy", "look")}
                    onBlur={releaseReaction}
                    onChange={(e) => setQuickName(e.target.value)}
                    placeholder="اكتب اسمك للدخول (مثال: عباس)"
                    className="h-11 flex-1 rounded-xl border border-[#9E6E46]/40 bg-[#FAF6EE] px-3.5 text-sm text-[#3B2518] outline-none transition placeholder:text-[#755B4A]/65 focus:border-[#4A3222]"
                  />
                  <button
                    type="submit"
                    disabled={isBusy}
                    className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#7A4E2D] px-4 text-xs font-extrabold text-[#FAF6EE] transition hover:bg-[#4A3222] disabled:opacity-60"
                  >
                    {busyQuick ? (
                      <LoaderCircle className="size-4 animate-spin" />
                    ) : (
                      <span>ادخل الآن</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Subtle Trust Footer */}
          <div className="mt-5 flex items-center justify-center gap-2 border-t border-[#9E6E46]/25 pt-4 text-[11.5px] text-[#755B4A]">
            <ShieldCheck className="size-4 shrink-0 text-[#9E6E46]" />
            <span>حساب موثّق بكلمة مرور مشفّرة ومزامن عبر أجهزتك</span>
          </div>
        </section>
      </div>
    </div>
  );
}
