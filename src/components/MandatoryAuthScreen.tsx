import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  LoaderCircle,
  Lock,
  Mail,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { NiRobot } from "./NiRobot";
import { prefetchUiLanguageBundle } from "./UiTranslator";
import {
  detectInAppBrowser,
  REDIRECT_ERROR_SESSION_KEY,
  useAuth,
} from "../lib/auth";
import type { NiMood } from "../lib/niCompanion";
import { usePrefs } from "../lib/prefs";
import { getUiLangInfo, searchUiLanguages, UI_LANGUAGES } from "../lib/uiLanguages";
import { cn } from "../lib/utils";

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

export function MandatoryAuthScreen() {
  const { signInWithGoogle, signInWithEmail, sendPasswordReset } = useAuth();
  const [prefs, updatePrefs] = usePrefs();

  const activeUiCode = (prefs.uiLang || "ar").trim().toLowerCase();
  const activeUiInfo = getUiLangInfo(activeUiCode);
  const isEn = activeUiCode === "en" || activeUiCode.startsWith("en-");
  const isRtl = activeUiInfo.dir === "rtl";
  const isOtherSelected = activeUiCode !== "ar" && !isEn;

  const [showLangModal, setShowLangModal] = useState(false);
  const [langQuery, setLangQuery] = useState("");
  const filteredLanguages = searchUiLanguages(langQuery);

  const handleSelectUiLang = (code: string) => {
    updatePrefs({ uiLang: code });
    void prefetchUiLanguageBundle(code);
    setShowLangModal(false);
    setLangQuery("");
  };

  const [showLegacyEmail, setShowLegacyEmail] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [busyGoogle, setBusyGoogle] = useState(false);
  const [busySubmit, setBusySubmit] = useState(false);
  const [busyReset, setBusyReset] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedHost, setCopiedHost] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(() => {
    try {
      const saved = sessionStorage.getItem(REDIRECT_ERROR_SESSION_KEY);
      if (saved) {
        sessionStorage.removeItem(REDIRECT_ERROR_SESSION_KEY);
        return saved;
      }
    } catch {
      // ignore
    }
    return null;
  });

  useEffect(() => {
    const onRedirErr = (ev: Event) => {
      const msg = (ev as CustomEvent<string>).detail;
      if (msg) setErrorMsg(msg);
    };
    window.addEventListener("nearfa-google-redirect-error", onRedirErr);
    return () => window.removeEventListener("nearfa-google-redirect-error", onRedirErr);
  }, []);

  const inAppInfo = detectInAppBrowser();
  const currentHost = typeof window !== "undefined" ? window.location.hostname : "";
  const isUnauthorizedDomainError = Boolean(errorMsg && errorMsg.includes("Authorized domains"));

  const [niMood, setNiMood] = useState<NiMood>("wave");
  const [naMood, setNaMood] = useState<NiMood>("dance");
  const moodOverrideRef = useRef<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const niWrapRef = useRef<HTMLDivElement | null>(null);
  const naWrapRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef<{ x: number; active: boolean }>({ x: 0, active: false });
  const stuntTriggerRef = useRef<((who: "ni" | "na") => void) | null>(null);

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
        if (Math.abs(nextX - otherX) < 76) {
          nextX = who === "ni" ? Math.max(48, otherX - 88) : Math.min(stageW - 48, otherX + 88);
        }
        r.targetX = nextX;
      }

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

  const handleCopyText = async (value: string, kind: "url" | "host") => {
    try {
      await navigator.clipboard.writeText(value);
      if (kind === "url") {
        setCopiedUrl(true);
        toast.success("تم نسخ الرابط — الصقه في Safari أو Chrome لتسجيل الدخول");
        window.setTimeout(() => setCopiedUrl(false), 2500);
      } else {
        setCopiedHost(true);
        toast.success("تم نسخ النطاق لإضافته في Firebase Console");
        window.setTimeout(() => setCopiedHost(false), 2500);
      }
    } catch {
      toast.error("انسخ الرابط يدوياً من شريط العنوان بالأعلى");
    }
  };

  const handleGoogleSignIn = async () => {
    if (busyGoogle || busySubmit) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusyGoogle(true);
    setTemporaryReaction("think", "think");
    try {
      const err = await signInWithGoogle();
      if (err) {
        setErrorMsg(err);
        setTemporaryReaction("sad", "comfort", 2000);
        toast.error(err);
      } else {
        setTemporaryReaction("celebrate", "celebrate", 2500);
        toast.success("أهلاً بك! تم تسجيل الدخول بحساب Google الموثّق بنجاح");
      }
    } finally {
      setBusyGoogle(false);
    }
  };

  const handleLegacyEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busySubmit || busyGoogle) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusySubmit(true);
    setTemporaryReaction("think", "think");

    try {
      const err = await signInWithEmail(email, password);
      if (err) {
        setErrorMsg(err);
        setTemporaryReaction("sad", "comfort", 2000);
      } else {
        setTemporaryReaction("celebrate", "celebrate", 2500);
        toast.success("تم تسجيل الدخول إلى حسابك السابق بنجاح!");
      }
    } finally {
      setBusySubmit(false);
    }
  };

  const handleForgotPassword = async () => {
    if (busyReset || busySubmit) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setBusyReset(true);
    try {
      const err = await sendPasswordReset(email);
      if (err) {
        setErrorMsg(err);
      } else {
        setInfoMsg("تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني إن كان مسجّلاً بكلمة مرور.");
        toast.success("تفقد بريدك الإلكتروني لتغيير كلمة المرور");
      }
    } finally {
      setBusyReset(false);
    }
  };

  return (
    <div
      dir={activeUiInfo.dir}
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

      <div className="relative z-10 w-full max-w-[430px]">
        {/* Top App Language Selector */}
        <div
          aria-label={isEn ? "Choose language" : "اختيار اللغة"}
          className="mb-3 flex flex-wrap items-center justify-center gap-1.5"
        >
          <div className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 rounded-2xl border border-[#9E6E46]/35 bg-[#F7F1E3]/95 p-1 shadow-[0_8px_22px_-16px_rgba(59,37,24,0.45)] backdrop-blur-xs">
            <button
              type="button"
              data-no-ui-translate="true"
              onClick={() => handleSelectUiLang("ar")}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition active:scale-95",
                activeUiCode === "ar"
                  ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs"
                  : "text-[#5B4030] hover:bg-[#EFE6D5]",
              )}
            >
              <span>🇮🇶</span>
              <span>العربية</span>
            </button>
            <button
              type="button"
              data-no-ui-translate="true"
              onClick={() => handleSelectUiLang("en")}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition active:scale-95",
                isEn
                  ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs"
                  : "text-[#5B4030] hover:bg-[#EFE6D5]",
              )}
            >
              <span>🇺🇸</span>
              <span>English</span>
            </button>
            <button
              type="button"
              onClick={() => setShowLangModal(true)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition active:scale-95",
                isOtherSelected
                  ? "bg-[#4A3222] text-[#FAF6EE] shadow-xs"
                  : "text-[#5B4030] hover:bg-[#EFE6D5]",
              )}
            >
              {isOtherSelected ? (
                <span data-no-ui-translate="true" className="inline-flex items-center gap-1">
                  <span>{activeUiInfo.flag}</span>
                  <span className="max-w-[96px] truncate">{activeUiInfo.native}</span>
                </span>
              ) : (
                <>
                  <Globe className="size-3.5" />
                  <span data-no-ui-translate="true">
                    {isEn ? "More" : "المزيد"}
                  </span>
                </>
              )}
              <ChevronDown className="size-3 opacity-80" />
            </button>
          </div>
        </div>

        <header className="mb-1 text-center">
          <div className="inline-flex items-center gap-2.5">
            <span className="font-display text-2xl font-extrabold tracking-tight text-[#3B2518]">
              nearfa
            </span>
            <span className="h-4 w-px bg-[#9E6E46]/45" aria-hidden="true" />
            <span className="text-xs font-semibold text-[#755B4A]">
              {isEn ? "Learn languages smartly" : "تعلّم اللغات بذكاء"}
            </span>
          </div>
        </header>

        {/* Dedicated Upper Stage for Ni & Na */}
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

        {/* Clean Warm Cream & Espresso Auth Card — Google Verified Only */}
        <section className="rounded-[28px] border border-[#9E6E46]/40 bg-[#F7F1E3] p-5 sm:p-6 shadow-[0_24px_60px_-28px_rgba(59,37,24,0.32)]">
          <div className="mb-5 text-center">
            <h1 className="font-display text-[23px] font-extrabold leading-snug tracking-tight text-[#3B2518]">
              {isEn ? "Sign in with Google" : "الدخول بحساب Google الحقيقي"}
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-[#755B4A]">
              {isEn
                ? "To protect your progress and prevent fake accounts, sign-in and account creation use your verified Google account in one tap."
                : "لحماية تقدّمك ومستواك ومنع الحسابات الوهمية، يتم الدخول وإنشاء الحساب حصرياً عبر حساب Google الموثّق بضغطة واحدة."}
            </p>
          </div>

          {inAppInfo.isInApp && (
            <div className="mb-4 rounded-2xl border border-[#9E6E46]/45 bg-[#EFE6D5] p-3.5 text-xs leading-relaxed text-[#3B2518]">
              <div className="flex items-start gap-2">
                <ExternalLink className="mt-0.5 size-4 shrink-0 text-[#8C5E3A]" />
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    {isEn
                      ? "Open in Safari or Chrome to sign in with Google"
                      : "افتح التطبيق في Safari أو Chrome للدخول عبر Google"}
                  </p>
                  <p className="mt-1 text-[#6E523F]">
                    {isEn
                      ? `${inAppInfo.name} browser may block Google sign-in. Copy the link and open it in your main browser.`
                      : `متصفح ${inAppInfo.name} قد يمنع نافذة حسابات Google. انسخ الرابط وافتحه في المتصفح الأساسي لعرض حساباتك والدخول فوراً.`}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCopyText(window.location.href, "url")}
                    className="mt-2 inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#4A3222] px-3 text-[11px] font-bold text-[#FAF6EE] transition active:scale-95"
                  >
                    {copiedUrl ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    <span>
                      {copiedUrl
                        ? isEn
                          ? "Link copied"
                          : "تم نسخ الرابط"
                        : isEn
                          ? "Copy link for Safari / Chrome"
                          : "نسخ الرابط لفتحه في Safari / Chrome"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="mb-4 rounded-2xl border border-[#3E7B58]/35 bg-[#EEF7F1] px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-[#255A3D]"
            >
              {infoMsg}
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-2xl border border-[#A63A3A]/35 bg-[#FDF2EF] px-3.5 py-3 text-xs font-medium leading-relaxed text-[#7B2323]"
            >
              <p>{errorMsg}</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {!inAppInfo.isInApp && showLegacyEmail && (
                  <button
                    type="button"
                    disabled={busyGoogle}
                    onClick={() => void handleGoogleSignIn()}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#4A3222] px-3 text-[11px] font-bold text-[#FAF6EE] transition active:scale-95 disabled:opacity-60"
                  >
                    <span>{isEn ? "Continue with Google" : "المتابعة بحساب Google"}</span>
                  </button>
                )}
                {isUnauthorizedDomainError && currentHost && (
                  <button
                    type="button"
                    onClick={() => void handleCopyText(currentHost, "host")}
                    className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#7B2323] px-3 text-[11px] font-bold text-white transition active:scale-95"
                  >
                    {copiedHost ? <Check className="size-3" /> : <Copy className="size-3" />}
                    <span>{copiedHost ? (isEn ? "Copied" : "تم النسخ") : isEn ? `Copy ${currentHost}` : `نسخ ${currentHost}`}</span>
                  </button>
                )}
                {inAppInfo.isInApp && (
                  <button
                    type="button"
                    onClick={() => void handleCopyText(window.location.href, "url")}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#7B2323]/30 bg-white/80 px-3 text-[11px] font-bold text-[#7B2323] transition active:scale-95"
                  >
                    {copiedUrl ? <Check className="size-3" /> : <Copy className="size-3" />}
                    <span>
                      {copiedUrl
                        ? isEn
                          ? "Copied"
                          : "تم النسخ"
                        : isEn
                          ? "Copy link for Safari / Chrome"
                          : "نسخ الرابط لفتحه في Safari / Chrome"}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Primary Real Verified Google Account Picker */}
          <button
            type="button"
            disabled={busyGoogle || busySubmit}
            onClick={handleGoogleSignIn}
            onMouseEnter={() => setTemporaryReaction("happy", "happy")}
            onMouseLeave={releaseReaction}
            className="flex h-[56px] w-full items-center justify-center gap-3 rounded-2xl bg-[#4A3222] px-5 text-[15px] font-extrabold text-[#FAF6EE] shadow-[0_16px_32px_-14px_rgba(59,37,24,0.6)] transition hover:bg-[#3B2518] active:scale-[0.985] disabled:opacity-70"
          >
            {busyGoogle ? (
              <LoaderCircle className="size-5 animate-spin text-[#FAF6EE]" />
            ) : (
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white shadow-xs">
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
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
              </span>
            )}
            <span>
              {busyGoogle
                ? isEn
                  ? "Opening Google accounts..."
                  : "جارٍ فتح حسابات Google..."
                : isEn
                  ? "Continue with Google"
                  : "المتابعة بحساب Google"}
            </span>
          </button>

          {/* Compact Trust Facts */}
          <div className="mt-4 grid grid-cols-1 gap-2 rounded-2xl border border-[#9E6E46]/25 bg-[#EFE6D5]/65 p-3.5 text-[11.5px] font-medium text-[#5B4030]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 shrink-0 text-[#3E7B58]" />
              <span>
                {isEn
                  ? "Real verified Google email only — no fake accounts"
                  : "بريد حقيقي وموثّق من Google فقط — بدون حسابات وهمية"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Check className="size-4 shrink-0 text-[#3E7B58]" />
              <span>
                {isEn
                  ? "Automatic sync for your level, photos, and progress on all devices"
                  : "حفظ تلقائي للمستوى والصور والتقدّم على كل أجهزتك"}
              </span>
            </div>
          </div>

          {/* Secondary Legacy Sign-In Only (Zero Sign-Up) so prior email users never lose progress */}
          <div className="mt-4 border-t border-[#9E6E46]/25 pt-3">
            <button
              type="button"
              onClick={() => {
                setShowLegacyEmail((v) => !v);
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl py-1.5 text-[11.5px] font-bold text-[#755B4A] transition hover:text-[#3B2518]"
            >
              <span>
                {isEn
                  ? "Have an older password account? (Sign in only)"
                  : "لديك حساب سابق بكلمة مرور؟ (دخول فقط)"}
              </span>
              <ChevronDown
                className={cn(
                  "size-3.5 transition-transform",
                  showLegacyEmail && "rotate-180",
                )}
              />
            </button>

            {showLegacyEmail && (
              <form onSubmit={handleLegacyEmailSubmit} method="post" className="mt-3 space-y-3">
                <p className="rounded-xl border border-[#9E6E46]/25 bg-[#FAF6EE] px-3 py-2 text-[11px] leading-relaxed text-[#755B4A]">
                  {isEn
                    ? "Only for recovering older accounts created with a password. New accounts cannot be created with email/password."
                    : "مخصّص فقط لاستعادة الحسابات القديمة التي أنشئت بكلمة مرور مسبقاً. لا يمكن إنشاء حسابات جديدة بالبريد العادي."}
                </p>

                <div>
                  <label
                    htmlFor="nearfa-auth-email"
                    className="mb-1.5 block text-xs font-bold text-[#4A3222]"
                  >
                    {isEn ? "Email address" : "البريد الإلكتروني"}
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#8C5E3A]" />
                    <input
                      id="nearfa-auth-email"
                      name="username"
                      type="email"
                      inputMode="email"
                      dir="ltr"
                      required
                      autoComplete="username"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="h-11 w-full rounded-2xl border border-[#9E6E46]/40 bg-[#FAF6EE] pr-3.5 pl-10 text-left text-sm font-medium text-[#3B2518] placeholder:text-[#9A806E] focus:border-[#4A3222] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label
                      htmlFor="nearfa-auth-password"
                      className="text-xs font-bold text-[#4A3222]"
                    >
                      {isEn ? "Password" : "كلمة المرور"}
                    </label>
                    <button
                      type="button"
                      disabled={busyReset}
                      onClick={() => void handleForgotPassword()}
                      className="text-[11px] font-bold text-[#8C5E3A] hover:underline disabled:opacity-60"
                    >
                      {busyReset
                        ? isEn
                          ? "Sending..."
                          : "جارٍ الإرسال..."
                        : isEn
                          ? "Forgot password?"
                          : "نسيت كلمة المرور؟"}
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#8C5E3A]" />
                    <input
                      id="nearfa-auth-password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      dir="ltr"
                      required
                      minLength={6}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-11 w-full rounded-2xl border border-[#9E6E46]/40 bg-[#FAF6EE] pr-10 pl-10 text-left text-sm font-medium text-[#3B2518] placeholder:text-[#9A806E] focus:border-[#4A3222] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={
                        showPassword
                          ? isEn
                            ? "Hide password"
                            : "إخفاء كلمة المرور"
                          : isEn
                            ? "Show password"
                            : "إظهار كلمة المرور"
                      }
                      className="absolute top-1/2 right-3 -translate-y-1/2 text-[#755B4A] hover:text-[#3B2518]"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busySubmit || busyGoogle}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-[#4A3222]/30 bg-[#EFE6D5] px-4 text-xs font-extrabold text-[#3B2518] transition hover:bg-[#E7DAC3] active:scale-[0.985] disabled:opacity-70"
                >
                  {busySubmit && <LoaderCircle className="size-4 animate-spin" />}
                  <span>
                    {busySubmit
                      ? isEn
                        ? "Signing in..."
                        : "جارٍ الدخول..."
                      : isEn
                        ? "Sign in to existing account"
                        : "دخول إلى حسابي السابق"}
                  </span>
                </button>
              </form>
            )}
          </div>
        </section>
      </div>

      {/* All App Languages Picker Modal */}
      {showLangModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? "Select app language" : "اختر لغة التطبيق"}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#3B2518]/45 p-3 backdrop-blur-[2px] sm:items-center"
          onClick={() => setShowLangModal(false)}
        >
          <div
            dir={activeUiInfo.dir}
            className="flex max-h-[82dvh] w-full max-w-[430px] flex-col overflow-hidden rounded-[26px] border border-[#9E6E46]/40 bg-[#FAF6EE] text-[#3B2518] shadow-[0_28px_70px_-24px_rgba(59,37,24,0.55)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#9E6E46]/25 bg-[#F7F1E3] px-4 py-3.5">
              <div className="flex items-center gap-2">
                <Globe className="size-4 text-[#8C5E3A]" />
                <h2 className="text-sm font-extrabold">
                  {isEn
                    ? `App Language (${UI_LANGUAGES.length})`
                    : `لغة التطبيق (${UI_LANGUAGES.length})`}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowLangModal(false)}
                aria-label={isEn ? "Close" : "إغلاق"}
                className="grid size-8 place-items-center rounded-xl text-[#5B4030] transition hover:bg-[#EFE6D5]"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="border-b border-[#9E6E46]/20 px-4 py-2.5">
              <div className="relative">
                <Search
                  className={cn(
                    "pointer-events-none absolute top-1/2 size-4 -translate-y-1/2 text-[#8C5E3A]",
                    isRtl ? "right-3" : "left-3",
                  )}
                />
                <input
                  type="search"
                  autoFocus
                  value={langQuery}
                  onChange={(e) => setLangQuery(e.target.value)}
                  placeholder={isEn ? "Search language or country..." : "ابحث عن اللغة أو البلد..."}
                  className={cn(
                    "h-10 w-full rounded-xl border border-[#9E6E46]/35 bg-[#F7F1E3] text-xs font-medium text-[#3B2518] placeholder:text-[#9A806E] focus:border-[#4A3222] focus:outline-none",
                    isRtl ? "pr-9 pl-3" : "pr-3 pl-9",
                  )}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2">
              {filteredLanguages.length === 0 ? (
                <p className="py-8 text-center text-xs font-medium text-[#755B4A]">
                  {isEn ? "No matching language found." : "لم يتم العثور على لغة مطابقة."}
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-1">
                  {filteredLanguages.map((lang) => {
                    const selected = activeUiCode === lang.code;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        data-no-ui-translate="true"
                        onClick={() => handleSelectUiLang(lang.code)}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start transition active:scale-[0.99]",
                          selected
                            ? "bg-[#4A3222] text-[#FAF6EE]"
                            : "text-[#3B2518] hover:bg-[#EFE6D5]",
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="shrink-0 text-lg leading-none">{lang.flag}</span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-extrabold">{lang.native}</p>
                            <p
                              className={cn(
                                "truncate text-[11px]",
                                selected ? "text-[#EFE6D5]/85" : "text-[#755B4A]",
                              )}
                            >
                              {isEn ? `${lang.nameEn} · ${lang.nameAr}` : `${lang.nameAr} · ${lang.nameEn}`}
                            </p>
                          </div>
                        </div>
                        {selected && <Check className="size-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
