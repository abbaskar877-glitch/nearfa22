import {
  ArrowLeft,
  BookOpen,
  Camera,
  Compass,
  Flame,
  GraduationCap,
  Play,
  Radio,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Stethoscope,
  Trophy,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { UserAvatar } from "./UserAvatar";
import type { StudioAppDesignId } from "../lib/customization";
import type { AuthUser } from "../lib/auth";
import { useNirPassVisibility } from "../lib/communityStories";
import { usePrefs } from "../lib/prefs";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";

export interface StudioHomeHeroProps {
  designId: StudioAppDesignId;
  user: unknown;
  profile: { name?: string; avatarSrc?: string | null } | null;
  activeLangName: string;
  langFlag: string;
  uiLangFlag: string;
  uiLangNative: string;
  levelCode: string;
  levelName: string;
  nodeKind: "stage" | "review";
  nodeNumber: number;
  levelPct: number;
  started: boolean;
  completedStagesCount: number;
  learnedWordsCount: number;
  todayMinutes: number;
  dailyHoursFormatted: string;
  niHidden: boolean;
  onOpenNi?: () => void;
  onToggleNiHidden: () => void;
  onOpenCustomize: () => void;
  isDeveloper?: boolean;
  onGoogleSignIn: () => Promise<string | null>;
}

function getTimeGreetingAr(): string {
  const h = new Date().getHours();
  if (h < 12) return "صباح الخير";
  if (h < 18) return "طاب يومك";
  return "مساء الخير";
}

function GoogleSyncBar({
  onGoogleSignIn,
  className,
}: {
  onGoogleSignIn: () => Promise<string | null>;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mt-3 flex items-center justify-between gap-2.5 border border-border bg-card/85 px-3.5 py-2.5",
        className,
      )}
    >
      <span className="min-w-0 truncate text-[11.5px] font-medium text-muted-foreground">
        اربط حسابك لحفظ تقدّمك ومزامنته على كل أجهزتك
      </span>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={async () => {
            const err = await onGoogleSignIn();
            if (err) toast.error(err);
            else toast.success("تم ربط حساب Google ومزامنة تقدّمك");
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-secondary px-3 text-[11px] font-semibold text-foreground transition hover:bg-muted active:scale-95"
        >
          <span>Google</span>
        </button>
        <Link
          to="/settings"
          className="inline-flex h-8 items-center rounded-full bg-primary px-3 text-[11px] font-semibold text-primary-foreground transition hover:opacity-90 active:scale-95"
        >
          تسجيل
        </Link>
      </div>
    </div>
  );
}

export function StudioHomeHero(props: StudioHomeHeroProps) {
  const {
    designId,
    user,
    profile,
    activeLangName,
    langFlag,
    uiLangFlag,
    uiLangNative,
    levelCode,
    levelName,
    nodeKind,
    nodeNumber,
    levelPct,
    started,
    completedStagesCount,
    learnedWordsCount,
    todayMinutes,
    niHidden,
    onToggleNiHidden,
    onOpenCustomize,
    isDeveloper = false,
    onGoogleSignIn,
  } = props;

  const [prefs] = usePrefs();
  const { visible: showNirPass } = useNirPassVisibility((user ?? null) as AuthUser | null);
  const activeLangCode = prefs.active;
  const displayName = user ? (profile?.name?.trim() || "nearfa") : "nearfa";
  const initialLetter = (profile?.name?.[0] || "N").toUpperCase();
  const stageLabel = nodeKind === "stage" ? `المرحلة ${nodeNumber}` : `المراجعة ${nodeNumber}`;

  // =========================================================================
  // 0. NOVA HORIZON (Default Midnight Navy + Sweeping Silver Wave Hero)
  // =========================================================================
  if (designId === "nova") {
    return (
      <section className="animate-rise space-y-3 pt-1">
        <div className="hero-card relative overflow-hidden rounded-[22px] p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-muted-foreground">
                المسار النشط · {stageLabel}
              </p>
              <h1 className="mt-1 truncate font-display text-xl font-extrabold text-foreground">
                {levelName} ({levelCode})
              </h1>
            </div>
            <Link
              to="/learn"
              onMouseEnter={() => prefetchRoute("/learn")}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-[#080D1A]"
            >
              <span>{started ? "متابعة" : "ابدأ الدرس الآن"}</span>
              <ArrowLeft className="size-3.5" />
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // =========================================================================
  // A. RAYCAST PRO (Obsidian Command Center + Shortcut Spotlight & Coral CTA)
  // =========================================================================
  if (designId === "raycast") {
    return (
      <section className="animate-rise space-y-3 pt-1">
        {/* Top Command Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to="/profile"
              aria-label="الملف الشخصي"
              className="shrink-0 overflow-hidden rounded-lg border border-border transition hover:border-primary/50 active:scale-95"
            >
              {user && profile?.avatarSrc ? (
                <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-9 rounded-lg" />
              ) : (
                <span className="grid size-9 place-items-center bg-secondary font-display text-xs font-extrabold text-primary">
                  {initialLetter}
                </span>
              )}
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground tabular-nums">
                <span className="text-foreground font-semibold">{displayName}</span>
                <span>·</span>
                <span>{activeLangName} {langFlag}</span>
                <span>·</span>
                <span className="text-primary font-display font-bold">{levelCode}</span>
              </div>
              <h1 className="truncate font-display text-[17px] font-bold tracking-tight text-foreground">
                لوحة التحكم السريعة
              </h1>
            </div>
          </div>

          {isDeveloper && (
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenCustomize}
                aria-label="تخصيص الواجهة"
                className="grid size-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition hover:text-foreground active:scale-95"
              >
                <SlidersHorizontal className="size-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Raycast Command Launch Card */}
        <div className="hero-card relative overflow-hidden rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-primary">
                المسار النشط · {stageLabel}
              </p>
              <h2 className="mt-1 truncate font-display text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                {levelName} ({levelCode})
              </h2>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {completedStagesCount} مرحلة مكتملة · {learnedWordsCount} كلمة · {todayMinutes} د اليوم
              </p>
            </div>

            <Link
              to="/learn"
              onMouseEnter={() => prefetchRoute("/learn")}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-extrabold text-primary-foreground shadow-[0_6px_20px_-4px_rgba(255,99,99,0.55)] transition hover:brightness-110 active:scale-95 whitespace-nowrap"
            >
              <span>{started ? "متابعة" : "ابدأ"}</span>
              <ArrowLeft className="size-3.5" />
            </Link>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
              <span
                className="block h-full rounded-full bg-primary transition-all duration-700"
                style={{ width: `${Math.max(4, levelPct)}%` }}
              />
            </span>
            <span className="font-mono text-[11px] font-bold tabular-nums text-foreground">
              {levelPct}%
            </span>
          </div>

          {/* Raycast Quick Action Strip */}
          <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-white/10 pt-3">
            <Link
              to="/words"
              onMouseEnter={() => prefetchRoute("/words")}
              className="flex items-center justify-between rounded-lg bg-white/[0.04] px-2.5 py-2 text-[11px] font-semibold text-foreground/90 transition hover:bg-white/[0.09] active:scale-95"
            >
              <span className="truncate">القاموس</span>
              <span className="font-mono text-[10px] text-muted-foreground">01</span>
            </Link>
            <Link
              to="/stories"
              onMouseEnter={() => prefetchRoute("/stories")}
              className="flex items-center justify-between rounded-lg bg-white/[0.04] px-2.5 py-2 text-[11px] font-semibold text-foreground/90 transition hover:bg-white/[0.09] active:scale-95"
            >
              <span className="truncate">القصص</span>
              <span className="font-mono text-[10px] text-muted-foreground">02</span>
            </Link>
            {showNirPass && (
              <Link
                to="/nir-pass"
                onMouseEnter={() => prefetchRoute("/nir-pass")}
                className="flex items-center justify-between rounded-lg bg-white/[0.04] px-2.5 py-2 text-[11px] font-semibold text-primary transition hover:bg-white/[0.09] active:scale-95"
              >
                <span className="truncate">نير باس</span>
                <span className="font-mono text-[10px] text-primary/80">30</span>
              </Link>
            )}
          </div>
        </div>

        {!user && <GoogleSyncBar onGoogleSignIn={onGoogleSignIn} className="rounded-xl" />}
      </section>
    );
  }

  // =========================================================================
  // B. STRIPE PRECISION (Architectural White + Deep Navy Hero & Sharp Metrics)
  // =========================================================================
  if (designId === "stripe") {
    return (
      <section className="animate-rise space-y-3.5 pt-1">
        {/* Crisp Architectural Top Bar */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to="/profile"
              aria-label="الملف الشخصي"
              className="shrink-0 overflow-hidden rounded-full border border-border bg-card shadow-xs transition active:scale-95"
            >
              {user && profile?.avatarSrc ? (
                <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-9 rounded-full" />
              ) : (
                <span className="grid size-9 place-items-center bg-foreground font-display text-xs font-bold text-background">
                  {initialLetter}
                </span>
              )}
            </Link>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-muted-foreground">
                {getTimeGreetingAr()}، {displayName}
              </p>
              <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                <Link to="/settings?open=langs" className="hover:text-primary transition">
                  {activeLangName} {langFlag}
                </Link>
                <span className="text-muted-foreground">·</span>
                <span className="font-display text-primary tabular-nums">{levelCode}</span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              to="/settings?open=ui-lang"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-card px-2.5 text-[11px] font-semibold text-foreground shadow-xs transition hover:border-primary/35 active:scale-95"
            >
              <span aria-hidden="true">{uiLangFlag}</span>
              <span data-no-ui-translate="true">{uiLangNative}</span>
            </Link>
            {isDeveloper && (
              <button
                type="button"
                onClick={onOpenCustomize}
                aria-label="تخصيص الواجهة"
                className="grid size-8 place-items-center rounded-lg border border-border bg-card text-foreground shadow-xs transition hover:border-primary/35 active:scale-95"
              >
                <SlidersHorizontal className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Stripe Signature Deep-Navy Telemetry Card */}
        <div className="hero-card relative overflow-hidden rounded-2xl p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="text-[11px] font-bold tracking-wide text-[#00D4B6]">
                التقدّم الأكاديمي · {levelCode}
              </span>
              <h1 className="mt-1 truncate font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                {stageLabel} · {levelName}
              </h1>
            </div>

            <Link
              to="/learn"
              onMouseEnter={() => prefetchRoute("/learn")}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-[#00D4B6] px-4 text-xs font-extrabold text-[#0A2540] shadow-md transition hover:brightness-105 active:scale-95 whitespace-nowrap"
            >
              <span>{started ? "واصل التعلم" : "ابدأ الآن"}</span>
              <ArrowLeft className="size-3.5" />
            </Link>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
              <span
                className="block h-full rounded-full bg-[#00D4B6] transition-all duration-700"
                style={{ width: `${Math.max(4, levelPct)}%` }}
              />
            </span>
            <span className="font-display text-xs font-bold tabular-nums text-white">
              {levelPct}%
            </span>
          </div>

          <div className="mt-4 grid grid-cols-3 divide-x divide-x-reverse divide-white/12 border-t border-white/12 pt-3 text-center">
            <div className="px-2">
              <p className="font-display text-sm font-extrabold text-white tabular-nums">
                {completedStagesCount}
              </p>
              <p className="text-[10.5px] text-white/70">مرحلة منجزة</p>
            </div>
            <div className="px-2">
              <p className="font-display text-sm font-extrabold text-white tabular-nums">
                {learnedWordsCount}
              </p>
              <p className="text-[10.5px] text-white/70">كلمة مكتسبة</p>
            </div>
            <div className="px-2">
              <p className="font-display text-sm font-extrabold text-[#00D4B6] tabular-nums">
                {todayMinutes} د
              </p>
              <p className="text-[10.5px] text-white/70">نشاط اليوم</p>
            </div>
          </div>
        </div>

        {!user && <GoogleSyncBar onGoogleSignIn={onGoogleSignIn} className="rounded-xl" />}
      </section>
    );
  }

  // =========================================================================
  // 1. CUPERTINO (Apple iOS / Books / Fitness+)
  // =========================================================================
  if (designId === "cupertino") {
    const ringSize = 66;
    const stroke = 6;
    const r = (ringSize - stroke) / 2;
    const c = 2 * Math.PI * r;
    const offset = c - (Math.max(4, Math.min(100, levelPct)) / 100) * c;

    return (
      <section className="animate-rise pt-1">
        {/* Clean iOS Large Title Bar */}
        <div className="flex items-end justify-between gap-3 px-1 pb-3.5">
          <div className="min-w-0">
            <p className="text-[11.5px] font-medium text-muted-foreground">
              {getTimeGreetingAr()} · {activeLangName} {langFlag}
            </p>
            <h1 className="mt-0.5 truncate text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
              {user ? displayName : "الرئيسية"}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {isDeveloper && (
              <button
                type="button"
                onClick={onOpenCustomize}
                aria-label="تخصيص التطبيق"
                className="grid size-10 place-items-center rounded-full bg-card text-foreground shadow-[0_1px_4px_rgba(0,0,0,0.08)] transition hover:opacity-85 active:scale-95"
              >
                <SlidersHorizontal className="size-[17px]" />
              </button>
            )}
            <Link
              to="/profile"
              onMouseEnter={() => prefetchRoute("/profile")}
              aria-label="الملف الشخصي"
              className="shrink-0 rounded-full shadow-[0_1px_4px_rgba(0,0,0,0.1)] transition active:scale-95"
            >
              {user && profile?.avatarSrc ? (
                <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-10 rounded-full" />
              ) : (
                <span className="grid size-10 place-items-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground">
                  {initialLetter}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Apple Fitness / Books Hero Card */}
        <div className="hero-card overflow-hidden rounded-[26px] p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">
                المستوى {levelCode} · {levelName}
              </p>
              <h2 className="mt-1 text-lg font-bold leading-snug text-foreground">
                {started ? `أكمل من ${stageLabel}` : "ابدأ رحلتك اليوم"}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground tabular-nums">
                <span>{completedStagesCount} مرحلة</span>
                <span aria-hidden="true">·</span>
                <span>{learnedWordsCount} كلمة</span>
                <span aria-hidden="true">·</span>
                <span>{todayMinutes} دقيقة اليوم</span>
              </div>
            </div>

            {/* Clean Apple Activity Ring */}
            <div className="relative grid shrink-0 place-items-center" style={{ width: ringSize, height: ringSize }}>
              <svg width={ringSize} height={ringSize} viewBox={`0 0 ${ringSize} ${ringSize}`} aria-hidden="true">
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={r}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={stroke}
                  className="text-primary/14"
                />
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={r}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={c}
                  strokeDashoffset={offset}
                  transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
                  className="text-primary transition-all duration-700"
                />
              </svg>
              <span className="pointer-events-none absolute inset-0 grid place-items-center font-display text-[13px] font-bold tabular-nums text-foreground">
                {levelPct}%
              </span>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <Link
              to="/learn"
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:opacity-92 active:scale-[0.985]"
            >
              <span>{started ? "متابعة التعلّم" : "ابدأ أول مرحلة"}</span>
              <ArrowLeft className="size-4" />
            </Link>
            <Link
              to="/guide"
              onMouseEnter={() => prefetchRoute("/guide")}
              className="flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full bg-muted px-4 text-xs font-semibold text-foreground transition hover:bg-secondary active:scale-95"
            >
              <Compass className="size-4 text-primary" />
              <span>دلّيني</span>
            </Link>
          </div>

          <div className="mt-3.5 flex items-center justify-between border-t border-border/70 pt-3 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={onToggleNiHidden}
              className="transition hover:text-foreground"
            >
              {niHidden ? "إظهار المساعد" : "إخفاء المساعد"}
            </button>
            <Link to="/settings?open=langs" className="font-medium transition hover:text-foreground">
              تغيير اللغة
            </Link>
          </div>
        </div>

        {!user && <GoogleSyncBar onGoogleSignIn={onGoogleSignIn} className="rounded-[20px]" />}
      </section>
    );
  }

  // =========================================================================
  // 2. DUOLINGO TACTILE (Playful 3D Push-Buttons & Energetic Daily Path)
  // =========================================================================
  if (designId === "duolingo") {
    return (
      <section className="animate-rise space-y-3 pt-1">
        {/* Clean Gamified Top Strip */}
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <Link
              to="/settings?open=langs"
              className="flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-border bg-card px-3 text-xs font-extrabold text-foreground transition active:translate-y-[1px]"
            >
              <span className="text-base leading-none" aria-hidden="true">{langFlag}</span>
              <span>{levelCode}</span>
            </Link>
            <div className="flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-border bg-card px-3 text-xs font-extrabold tabular-nums text-foreground">
              <Flame className="size-4 text-[#FF9600]" strokeWidth={2.4} />
              <span>{completedStagesCount}</span>
            </div>
            <div className="flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-border bg-card px-3 text-xs font-extrabold tabular-nums text-foreground">
              <Trophy className="size-4 text-[#FFC800]" strokeWidth={2.4} />
              <span>{learnedWordsCount}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isDeveloper && (
              <button
                type="button"
                onClick={onOpenCustomize}
                aria-label="تخصيص التصميم"
                className="grid size-10 place-items-center rounded-2xl border-2 border-border bg-card text-foreground transition active:translate-y-[1px]"
              >
                <SlidersHorizontal className="size-4" />
              </button>
            )}
            <Link
              to="/profile"
              aria-label="الملف الشخصي"
              className="shrink-0 overflow-hidden rounded-2xl border-2 border-border transition active:scale-95"
            >
              {user && profile?.avatarSrc ? (
                <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-10 rounded-xl" />
              ) : (
                <span className="grid size-10 place-items-center bg-[#1CB0F6] font-display text-sm font-extrabold text-white">
                  {initialLetter}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Vibrant Tactile 3D Quest Hero */}
        <div className="hero-card relative overflow-hidden rounded-[24px] p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold opacity-90">
                {activeLangName} · {levelCode} {levelName}
              </p>
              <h1 className="mt-1 text-xl font-extrabold leading-tight sm:text-2xl">
                {started ? `${stageLabel} جاهزة لك!` : "ابدأ مغامرة التعلّم"}
              </h1>
            </div>
            <span className="shrink-0 rounded-2xl bg-black/15 px-3 py-1.5 font-display text-sm font-extrabold tabular-nums">
              {levelPct}%
            </span>
          </div>

          {/* Chunky Duolingo Progress Track */}
          <div className="mt-4 h-3.5 w-full overflow-hidden rounded-full bg-black/18 p-0.5">
            <div
              className="h-full rounded-full bg-[#FFC800] transition-all duration-700"
              style={{ width: `${Math.max(8, levelPct)}%` }}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <Link
              to="/learn"
              className="duo-push-white flex h-12 min-w-[160px] flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-extrabold text-[#3F9200]"
            >
              <span>{started ? "واصل الدرس الآن" : "ابدأ أول درس"}</span>
              <ArrowLeft className="size-4" strokeWidth={2.5} />
            </Link>
            <Link
              to="/guide"
              onMouseEnter={() => prefetchRoute("/guide")}
              className="flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-black/16 px-4 text-xs font-extrabold text-white transition hover:bg-black/22 active:translate-y-[1px]"
            >
              <Compass className="size-4" />
              <span>دلّيني</span>
            </Link>
          </div>
        </div>

        {!user && (
          <GoogleSyncBar
            onGoogleSignIn={onGoogleSignIn}
            className="rounded-2xl border-2 shadow-[0_3px_0_0_var(--border)]"
          />
        )}
      </section>
    );
  }

  // =========================================================================
  // 3. LINEAR CRAFT (Precision Dark Obsidian Engineering)
  // =========================================================================
  if (designId === "linear") {
    return (
      <section className="animate-rise space-y-3 pt-1">
        {/* Precision Workspace Bar */}
        <div className="flex items-center justify-between gap-3 px-0.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to="/profile"
              aria-label="الملف الشخصي"
              className="shrink-0 overflow-hidden rounded-lg border border-border transition hover:border-foreground/30"
            >
              {user && profile?.avatarSrc ? (
                <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-8 rounded-md" />
              ) : (
                <span className="grid size-8 place-items-center bg-secondary font-display text-xs font-bold text-foreground">
                  {initialLetter}
                </span>
              )}
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <span className="truncate">{displayName}</span>
                <span className="text-muted-foreground">/</span>
                <Link to="/settings?open=langs" className="truncate text-muted-foreground hover:text-foreground">
                  {activeLangName}
                </Link>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Link
              to="/guide"
              onMouseEnter={() => prefetchRoute("/guide")}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 text-[11px] font-medium text-muted-foreground transition hover:border-foreground/25 hover:text-foreground"
            >
              <Compass className="size-3.5 text-primary" />
              <span>دلّيني</span>
            </Link>
            {isDeveloper && (
              <button
                type="button"
                onClick={onOpenCustomize}
                aria-label="تخصيص الواجهة"
                className="grid size-8 place-items-center rounded-lg border border-border bg-card text-muted-foreground transition hover:border-foreground/25 hover:text-foreground"
              >
                <SlidersHorizontal className="size-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Specular Precision Hero Panel */}
        <div className="hero-card overflow-hidden rounded-xl p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="font-display text-[11px] font-medium tracking-wide text-muted-foreground">
                {levelCode} · {levelName} · {stageLabel}
              </p>
              <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                {started ? "تابع مسارك بدقة وتركيز" : "ابدأ مسار التعلّم المنظّم"}
              </h1>
            </div>
            <Link
              to="/learn"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition hover:brightness-110 active:scale-[0.98]"
            >
              <span>{started ? "متابعة" : "ابدأ الآن"}</span>
              <ArrowLeft className="size-3.5" />
            </Link>
          </div>

          {/* Crisp Hairline Progress */}
          <div className="mt-4 flex items-center gap-3">
            <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-foreground/10">
              <span
                className="block h-full rounded-full bg-bar transition-all duration-700"
                style={{ width: `${Math.max(3, levelPct)}%` }}
              />
            </span>
            <span className="font-display text-xs font-semibold tabular-nums text-foreground">
              {levelPct}%
            </span>
          </div>

          {/* Precision Tabular Telemetry Row */}
          <div className="mt-4 grid grid-cols-4 divide-x divide-x-reverse divide-border border-t border-border pt-3.5 text-center">
            <div>
              <p className="font-display text-sm font-semibold tabular-nums text-foreground">{levelCode}</p>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">المستوى</p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold tabular-nums text-foreground">{completedStagesCount}</p>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">مراحل</p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold tabular-nums text-foreground">{learnedWordsCount}</p>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">كلمة</p>
            </div>
            <div>
              <p className="font-display text-sm font-semibold tabular-nums text-foreground">{todayMinutes}د</p>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">اليوم</p>
            </div>
          </div>
        </div>

        {!user && <GoogleSyncBar onGoogleSignIn={onGoogleSignIn} className="rounded-xl" />}
      </section>
    );
  }

  // =========================================================================
  // 4. NOTION PAPER (Archival Editorial Workspace)
  // =========================================================================
  if (designId === "notion") {
    return (
      <section className="animate-rise pt-2">
        {/* Quiet Document Meta Bar */}
        <div className="flex items-center justify-between gap-2 pb-3 text-xs text-muted-foreground">
          <div className="flex min-w-0 items-center gap-2">
            <Link to="/profile" className="truncate font-medium hover:text-foreground">
              {displayName}
            </Link>
            <span aria-hidden="true">/</span>
            <Link to="/settings?open=langs" className="inline-flex items-center gap-1 hover:text-foreground">
              <span>{activeLangName}</span>
              <span aria-hidden="true">{langFlag}</span>
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <Link to="/guide" className="transition hover:text-foreground">
              دلّيني
            </Link>
            {isDeveloper && (
              <button
                type="button"
                onClick={onOpenCustomize}
                aria-label="تخصيص المظهر"
                className="inline-flex items-center gap-1 transition hover:text-foreground"
              >
                <SlidersHorizontal className="size-3.5" />
                <span className="hidden sm:inline">تخصيص</span>
              </button>
            )}
          </div>
        </div>

        {/* Archival Editorial Title — sits directly on warm paper with zero box */}
        <div className="border-y border-border py-5">
          <h1 className="studio-serif text-3xl font-bold leading-snug text-foreground sm:text-4xl">
            {getTimeGreetingAr()}، {user ? displayName : "لنبدأ صفحة جديدة اليوم"}
          </h1>
          <p className="mt-1.5 text-xs text-muted-foreground tabular-nums">
            المستوى {levelCode} ({levelName}) · {stageLabel} · {completedStagesCount} مرحلة مكتملة · {learnedWordsCount} كلمة · {todayMinutes} دقيقة اليوم
          </p>

          {/* Clean Flat Document Callout */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground">الخطوة التالية في خطتك</p>
              <div className="mt-1 flex items-center gap-3">
                <span className="text-sm font-bold text-foreground">{stageLabel}</span>
                <span className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                  <span
                    className="block h-full rounded-full bg-bar transition-all duration-700"
                    style={{ width: `${Math.max(4, levelPct)}%` }}
                  />
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-muted-foreground">
                  {levelPct}%
                </span>
              </div>
            </div>
            <Link
              to="/learn"
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-foreground px-4 text-xs font-semibold text-background transition hover:opacity-88 active:scale-[0.98]"
            >
              <span>{started ? "متابعة القراءة والتعلّم" : "ابدأ الدرس الأول"}</span>
              <ArrowLeft className="size-3.5" />
            </Link>
          </div>
        </div>

        {!user && <GoogleSyncBar onGoogleSignIn={onGoogleSignIn} className="rounded-lg" />}
      </section>
    );
  }

  // =========================================================================
  // 5. SPOTIFY STAGE (Cinema Dark Media Studio + 2x3 Quick Jump Grid)
  // =========================================================================
  if (designId === "spotify") {
    const quickJumps = [
      { to: "/learn", title: stageLabel, icon: Play, tint: "bg-[#1DB954] text-[#071A0E]" },
      { to: "/stories", title: "القصص والروايات", icon: BookOpen, tint: "bg-[#E13300] text-white" },
      { to: "/podcasts", title: "البودكاست الصوتي", icon: Radio, tint: "bg-[#1E3264] text-white" },
      { to: "/vision-vocab", title: "عدسة الكاميرا", icon: Camera, tint: "bg-[#8D67AB] text-white" },
      { to: "/words", title: "القاموس الشامل", icon: Smartphone, tint: "bg-[#148A08] text-white" },
      { to: "/guide", title: "دلّيني", icon: Compass, tint: "bg-[#D84000] text-white" },
    ];

    return (
      <section className="animate-rise space-y-4 pt-1">
        {/* Authentic Spotify Mobile Top Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to="/profile"
              aria-label="الملف الشخصي"
              className="shrink-0 overflow-hidden rounded-full transition active:scale-95"
            >
              {user && profile?.avatarSrc ? (
                <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-9 rounded-full" />
              ) : (
                <span className="grid size-9 place-items-center rounded-full bg-primary font-display text-sm font-extrabold text-primary-foreground">
                  {initialLetter}
                </span>
              )}
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold tracking-tight text-foreground sm:text-xl">
                {getTimeGreetingAr()}
              </h1>
              <p className="truncate text-[11px] text-muted-foreground">
                {activeLangName} {langFlag} · {levelCode} · {todayMinutes} د اليوم
              </p>
            </div>
          </div>

          {isDeveloper && (
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenCustomize}
                aria-label="تخصيص الواجهة"
                className="grid size-9 place-items-center rounded-full bg-secondary text-foreground transition hover:bg-accent"
              >
                <SlidersHorizontal className="size-4" />
              </button>
            </div>
          )}
        </div>

        {/* Iconic Spotify 2-Column Quick-Jump Grid */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {quickJumps.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                onMouseEnter={() => prefetchRoute(item.to)}
                className="group flex h-14 items-center overflow-hidden rounded-lg bg-secondary/95 transition hover:bg-accent active:scale-[0.98]"
              >
                <span className={cn("grid size-14 shrink-0 place-items-center", item.tint)}>
                  <Icon className="size-5" strokeWidth={2.2} />
                </span>
                <span className="min-w-0 flex-1 truncate px-3 text-xs font-bold text-foreground">
                  {item.title}
                </span>
              </Link>
            );
          })}
        </div>

        {/* Featured Now-Learning Banner with Iconic Spotify Green Play CTA */}
        <div className="hero-card relative overflow-hidden rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-primary">واصل من حيث توقفت</p>
              <h2 className="mt-0.5 truncate text-lg font-extrabold text-foreground">
                {stageLabel} · {levelCode} {levelName}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                {completedStagesCount} مرحلة مكتملة · {learnedWordsCount} كلمة مكتسبة
              </p>
              <div className="mt-3 flex items-center gap-2.5">
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                  <span
                    className="block h-full rounded-full bg-primary transition-all duration-700"
                    style={{ width: `${Math.max(4, levelPct)}%` }}
                  />
                </span>
                <span className="font-display text-[11px] font-bold tabular-nums text-muted-foreground">
                  {levelPct}%
                </span>
              </div>
            </div>

            <Link
              to="/learn"
              aria-label={started ? "متابعة المسار" : "ابدأ أول مرحلة"}
              className="grid size-13 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition hover:scale-105 active:scale-95"
            >
              <Play className="size-5 fill-current" />
            </Link>
          </div>
        </div>

        {!user && <GoogleSyncBar onGoogleSignIn={onGoogleSignIn} className="rounded-xl" />}
      </section>
    );
  }

  // =========================================================================
  // 6. AIRBNB ATELIER (Gallery White + Floating Explore Pill + Icon Category Bar)
  // =========================================================================
  const isEnglishLang = activeLangCode === "en" || activeLangCode === "en-gb";
  const airbnbCategories = [
    { to: "/learn", label: "المسار", icon: Sparkles },
    { to: "/stories", label: "القصص", icon: BookOpen },
    ...(isEnglishLang ? [{ to: "/school", label: "المناهج", icon: GraduationCap }] : []),
    { to: "/vision-vocab", label: "الكاميرا", icon: Camera },
    { to: "/specialties", label: "التخصصات", icon: Stethoscope },
    { to: "/guide", label: "دلّيني", icon: Compass },
  ];

  return (
    <section className="animate-rise space-y-4 pt-1">
      {/* Authentic Airbnb Floating Search / Continue Pill + Filter Trigger */}
      <div className="flex items-center gap-2.5">
        <Link
          to="/learn"
          onMouseEnter={() => prefetchRoute("/learn")}
          className="flex min-h-[54px] min-w-0 flex-1 items-center gap-3 rounded-full border border-border bg-card px-4 py-2 shadow-[0_3px_14px_rgba(0,0,0,0.075)] transition hover:shadow-[0_6px_20px_rgba(0,0,0,0.11)] active:scale-[0.99]"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
            <Play className="size-4 fill-current" />
          </span>
          <span className="min-w-0 flex-1 text-start">
            <span className="block truncate text-xs font-extrabold text-foreground sm:text-[13px]">
              {started ? `واصل من ${stageLabel}` : "ابدأ أول مرحلة في المسار"}
            </span>
            <span className="block truncate text-[11px] text-muted-foreground tabular-nums">
              {activeLangName} {langFlag} · {levelCode} · إنجاز {levelPct}%
            </span>
          </span>
        </Link>

        {isDeveloper && (
          <button
            type="button"
            onClick={onOpenCustomize}
            aria-label="تخصيص شكل التطبيق"
            className="grid size-12 shrink-0 place-items-center rounded-full border border-border bg-card text-foreground shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition hover:bg-muted active:scale-95"
          >
            <SlidersHorizontal className="size-4" />
          </button>
        )}

        <Link
          to="/profile"
          aria-label="الملف الشخصي"
          className="shrink-0 overflow-hidden rounded-full border border-border shadow-[0_2px_8px_rgba(0,0,0,0.06)] transition active:scale-95"
        >
          {user && profile?.avatarSrc ? (
            <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-12 rounded-full" />
          ) : (
            <span className="grid size-12 place-items-center bg-foreground font-display text-sm font-bold text-background">
              {initialLetter}
            </span>
          )}
        </Link>
      </div>

      {/* Signature Airbnb Horizontal Icon-Above-Label Category Strip */}
      <div className="no-scrollbar flex items-center gap-5 overflow-x-auto border-b border-border px-1 pb-2.5">
        {airbnbCategories.map((cat, idx) => {
          const Icon = cat.icon;
          return (
            <Link
              key={cat.to}
              to={cat.to}
              onMouseEnter={() => prefetchRoute(cat.to)}
              className={cn(
                "group relative flex shrink-0 flex-col items-center gap-1.5 pb-1 text-center transition",
                idx === 0 ? "text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-5 transition-transform group-hover:-translate-y-0.5" strokeWidth={1.75} />
              <span className={cn("text-[11px] whitespace-nowrap", idx === 0 ? "font-bold" : "font-medium")}>
                {cat.label}
              </span>
              {idx === 0 && (
                <span aria-hidden="true" className="absolute inset-x-0 -bottom-2.5 h-[2px] bg-foreground" />
              )}
            </Link>
          );
        })}
      </div>

      {/* Warm Gallery Welcome & Progress Card */}
      <div className="hero-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-extrabold text-foreground sm:text-xl">
              {getTimeGreetingAr()}، {displayName}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground tabular-nums">
              <Link to="/settings?open=langs" className="font-semibold text-foreground hover:underline">
                {activeLangName} {langFlag}
              </Link>
              <span>·</span>
              <span>{completedStagesCount} مرحلة</span>
              <span>·</span>
              <span>{learnedWordsCount} كلمة</span>
              <span>·</span>
              <span>{todayMinutes} دقيقة</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/settings?open=ui-lang"
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-border bg-card px-2.5 text-[11px] font-semibold text-muted-foreground hover:text-foreground"
            >
              <span aria-hidden="true">{uiLangFlag}</span>
              <span data-no-ui-translate="true">{uiLangNative}</span>
            </Link>
          </div>
        </div>

        <div className="mt-3.5 flex items-center gap-3">
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full rounded-full bg-primary transition-all duration-700"
              style={{ width: `${Math.max(4, levelPct)}%` }}
            />
          </span>
          <span className="font-display text-xs font-bold tabular-nums text-foreground">
            {levelPct}%
          </span>
        </div>
      </div>

      {!user && <GoogleSyncBar onGoogleSignIn={onGoogleSignIn} className="rounded-2xl" />}
    </section>
  );
}
