import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Link2,
  LoaderCircle,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserCheck,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AdminUserInspectorSheet } from "../components/AdminUserInspectorSheet";
import { UserAvatar } from "../components/UserAvatar";
import { Button } from "../components/ui/button";
import { getLearningSummary } from "../lib/achievements";
import { getTodayDateKey, useAppUserStats } from "../lib/analytics";
import { useAuth } from "../lib/auth";
import { isDeveloperAdmin } from "../lib/communityStories";
import { getCurrentUiLang, getLangInfo, getLocalizedLangName } from "../lib/prefs";
import {
  fetchTodayTop300,
  fetchTop300ForDate,
  fetchTop300ForPeriod,
  formatLeaderboardHours,
  getDominantStudyCategory,
  getPreviousDateKey,
  pulseLearningActivity,
  resolvePublicDisplayName,
  STUDY_CATEGORY_LABELS,
  STUDY_CATEGORY_SHORT_LABELS,
  subscribeTodayTop300,
  useRealStudyTrackerState,
  useTop300PrivacyPrefs,
  type LeaderboardEntry,
  type LeaderboardPeriod,
  type StudyBreakdown,
  type StudyCategoryKey,
} from "../lib/realStudyTracker";
import { FREE_KEYS_CAP, MAX_KEYS, syncTop300RankRewards, useStageKeys } from "../lib/stageKeys";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import { cn } from "../lib/utils";

const PERIOD_TABS: Array<{ id: LeaderboardPeriod; label: string; heading: string; subtitle: string; emptyTitle: string; usageLabel: string }> = [
  {
    id: "daily",
    label: "اليومي",
    heading: "التوب ١٠٠ اليوم",
    subtitle: "مباشر وحقيقي",
    emptyTitle: "القائمة بانتظار أول الحسابات النشطة اليوم",
    usageLabel: "أكثر الحسابات نشاطاً وتعلّماً اليوم",
  },
  {
    id: "weekly",
    label: "الأسبوعي",
    heading: "التوب ١٠٠ الأسبوعي",
    subtitle: "آخر ٧ أيام · حقيقي",
    emptyTitle: "لا توجد بيانات نشاط خلال هذا الأسبوع بعد",
    usageLabel: "أكثر الحسابات نشاطاً خلال آخر ٧ أيام",
  },
  {
    id: "monthly",
    label: "الشهري",
    heading: "التوب ١٠٠ الشهري",
    subtitle: "آخر ٣٠ يوماً · حقيقي",
    emptyTitle: "لا توجد بيانات نشاط خلال هذا الشهر بعد",
    usageLabel: "أكثر الحسابات نشاطاً خلال آخر ٣٠ يوماً",
  },
];

const CATEGORY_ORDER: StudyCategoryKey[] = [
  "lessons",
  "stories",
  "vocab",
  "specialties",
  "appUsage",
];

function formatCompactDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  if (s < 60) return `${s}ث`;
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h === 0) return `${m}د`;
  return remM === 0 ? `${h}س` : `${h}س ${remM}د`;
}

export function Top300Page() {
  const navigate = useNavigate();
  const { user, profile, signInWithGoogle } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const tracker = useRealStudyTrackerState();
  const appStats = useAppUserStats();
  const [privacy, updatePrivacy] = useTop300PrivacyPrefs();
  const stageKeys = useStageKeys(tracker.activeLang);

  const [period, setPeriod] = useState<LeaderboardPeriod>("daily");
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [myEntry, setMyEntry] = useState<LeaderboardEntry | null>(null);
  const [dateKey, setDateKey] = useState(tracker.dateKey);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [langFilter, setLangFilter] = useState<string>("all");
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState(privacy.customNickname);
  const [inspectTarget, setInspectTarget] = useState<{
    userId: string;
    displayName: string;
    avatarUrl?: string;
  } | null>(null);

  const [authBusy, setAuthBusy] = useState(false);

  const activePeriodMeta = useMemo(
    () => PERIOD_TABS.find((t) => t.id === period) ?? PERIOD_TABS[0],
    [period],
  );

  const settleClosedDayRewards = useCallback(() => {
    const todayKey = getTodayDateKey();
    const yesterdayKey = getPreviousDateKey(todayKey);
    void fetchTop300ForDate(yesterdayKey)
      .then((res) => {
        const reward = syncTop300RankRewards(res.dateKey, res.myEntry?.rank, todayKey);
        if (!reward) return;
        if (reward.goldenGranted > 0) {
          toast.success(
            `مبروك المركز #${reward.rank} في توب ١٠٠ أمس! حصلت على +${reward.goldenGranted} مفتاح ذهبي (كل مفتاح يفتح مرحلة)`,
          );
        } else if (reward.normalGranted > 0) {
          toast.success(
            `مبروك المركز #${reward.rank} في توب ١٠٠ أمس! حصلت على +${reward.normalGranted} مفاتيح للمسار`,
          );
        }
      })
      .catch(() => {});
  }, []);

  const loadLeaderboard = useCallback(
    async (isManual = false, targetPeriod: LeaderboardPeriod = period) => {
      if (isManual && !isDev) return;
      if (isManual) {
        pulseLearningActivity();
        setRefreshing(true);
      }
      try {
        if (targetPeriod === "daily") {
          const res = await fetchTodayTop300({ forceCloud: isManual && isDev });
          setEntries(res.entries);
          setMyEntry(res.myEntry);
          setDateKey(res.dateKey);
          settleClosedDayRewards();
        } else {
          const res = await fetchTop300ForPeriod(targetPeriod, {
            forceCloud: isManual && isDev,
          });
          setEntries(res.entries);
          setMyEntry(res.myEntry);
          setDateKey(res.dateKey);
        }
      } catch {
        if (isManual) toast.error("تعذر تحديث القائمة حالياً");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [period, settleClosedDayRewards, isDev],
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLangFilter("all");

    const loadingSafetyTimer = window.setTimeout(() => {
      if (active) setLoading(false);
    }, 4500);

    if (period === "daily") {
      settleClosedDayRewards();
      const unsubscribe = subscribeTodayTop300((res) => {
        if (!active) return;
        window.clearTimeout(loadingSafetyTimer);
        setEntries(res.entries);
        setMyEntry(res.myEntry);
        setDateKey(res.dateKey);
        setLoading(false);
      });
      return () => {
        active = false;
        window.clearTimeout(loadingSafetyTimer);
        unsubscribe();
      };
    }

    void fetchTop300ForPeriod(period)
      .then((res) => {
        if (!active) return;
        setEntries(res.entries);
        setMyEntry(res.myEntry);
        setDateKey(res.dateKey);
      })
      .catch(() => {
        if (!active) return;
        setEntries([]);
        setMyEntry(null);
      })
      .finally(() => {
        window.clearTimeout(loadingSafetyTimer);
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      window.clearTimeout(loadingSafetyTimer);
    };
  }, [period, settleClosedDayRewards]);

  useEffect(() => {
    if (privacyOpen) {
      setNicknameDraft(privacy.customNickname);
    }
  }, [privacyOpen, privacy.customNickname]);

  const availableLangFilters = useMemo(() => {
    const codes = new Set<string>();
    for (const item of entries) {
      if (item.learningLang) codes.add(item.learningLang);
    }
    return Array.from(codes);
  }, [entries]);

  const visibleEntries = useMemo(() => {
    if (langFilter === "all") return entries;
    return entries.filter((e) => e.learningLang === langFilter);
  }, [entries, langFilter]);

  const isRegistered = Boolean(user && user.id !== "guest");
  const myLangInfo = getLangInfo(tracker.activeLang);
  const myPublicName = resolvePublicDisplayName(profile?.name, privacy);
  const mySeconds = Math.max(tracker.todayActiveSeconds, myEntry?.activeSeconds ?? 0);

  const myBreakdown: StudyBreakdown = useMemo(() => {
    const local = tracker.breakdown;
    const remote = myEntry?.breakdown;
    if (!remote) return local;
    return {
      lessons: Math.max(local.lessons, remote.lessons),
      stories: Math.max(local.stories, remote.stories),
      vocab: Math.max(local.vocab, remote.vocab),
      specialties: Math.max(local.specialties, remote.specialties),
      appUsage: Math.max(local.appUsage, remote.appUsage),
    };
  }, [tracker.breakdown, myEntry?.breakdown]);

  const activeBreakdownItems = useMemo(
    () =>
      CATEGORY_ORDER.map((key) => ({
        key,
        label: STUDY_CATEGORY_SHORT_LABELS[key],
        seconds: myBreakdown[key],
      })).filter((item) => item.seconds > 0),
    [myBreakdown],
  );

  const accountLearningSummary = useMemo(
    () => getLearningSummary(tracker.activeLang),
    [tracker.activeLang, mySeconds],
  );

  const handleGoogleSignIn = async () => {
    pulseLearningActivity();
    setAuthBusy(true);
    const err = await signInWithGoogle();
    setAuthBusy(false);
    if (err) {
      toast.error(err);
    } else {
      toast.success("تم ربط حساب Google وتثبيت وقتك في التوب ١٠٠");
      void loadLeaderboard(false);
    }
  };

  const myPeriodSeconds =
    period === "daily"
      ? Math.max(tracker.todayActiveSeconds, myEntry?.activeSeconds ?? 0)
      : (myEntry?.activeSeconds ?? 0);

  return (
    <main className="mx-auto min-h-screen max-w-md bg-[#FAF6EE] px-4 pb-20 pt-3 sm:max-w-2xl sm:px-5 lg:max-w-4xl">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-20 -mx-4 flex h-13 items-center justify-between border-b border-[#C9A27C]/35 bg-[#FAF6EE]/92 px-4 backdrop-blur-md sm:-mx-5 sm:px-5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="رجوع"
          className="flex size-10 items-center justify-center rounded-full text-[#3B2518] transition hover:bg-[#EFE2CB] active:scale-95"
        >
          <ArrowRight className="size-5" />
        </button>

        <div className="min-w-0 text-center">
          <h1 className="truncate font-display text-[15px] font-extrabold leading-tight text-[#3B2518]">
            {activePeriodMeta.heading}
          </h1>
          <p className="font-display flex items-center justify-center gap-1.5 text-[10.5px] tabular-nums text-[#755B4A]">
            <span
              className={cn(
                "inline-block size-1.5 rounded-full bg-emerald-600",
                period === "daily" && "animate-pulse",
              )}
            />
            <span>
              {dateKey} · {activePeriodMeta.subtitle}
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            pulseLearningActivity();
            setPrivacyOpen(true);
          }}
          aria-label="إعدادات الخصوصية"
          className="flex size-10 items-center justify-center rounded-full text-[#3B2518] transition hover:bg-[#EFE2CB] active:scale-95"
        >
          <ShieldCheck className="size-5 text-[#9E6E46]" />
        </button>
      </header>

      {/* Collapsible Top Bar for BOTH Account Summary & Key Rewards */}
      <section aria-label="ملخص حسابك وجوائز المفاتيح" className="mt-2.5">
        <button
          type="button"
          onClick={() => setSummaryOpen((v) => !v)}
          aria-expanded={summaryOpen}
          className="flex w-full items-center justify-between gap-2 rounded-2xl border border-[#C9A27C]/60 bg-[#F7F1E3] px-3 py-2 text-right shadow-[0_6px_14px_-12px_rgba(59,37,24,0.35)] transition hover:border-[#9E6E46] active:scale-[0.99]"
        >
          <div className="flex min-w-0 items-center gap-2">
            <div className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full border border-[#9E6E46]/70 bg-[#FAF6EE]">
              <UserAvatar
                src={privacy.hideAvatarInTop300 ? undefined : profile?.avatarSrc}
                name={myPublicName}
                className="size-full"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-[11.5px] font-extrabold leading-tight text-[#3B2518]">
                {myEntry ? `#${myEntry.rank} · ` : ""}
                {formatLeaderboardHours(myPeriodSeconds)}
              </p>
              <p className="truncate text-[10px] font-medium text-[#755B4A]">
                {isRegistered ? myPublicName : "ملخص حسابك وجوائز المفاتيح"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 text-[10.5px] font-bold tabular-nums">
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#C9A27C]/45 bg-[#FAF6EE] px-2 py-0.5 text-[#9E6E46]">
              <img src={REWARD_ASSETS.keyGolden} alt="ذهبي" className="size-3.5 object-contain" />
              <span>{stageKeys.goldenKeys}</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#C9A27C]/45 bg-[#FAF6EE] px-2 py-0.5 text-[#4A3222]">
              <img src={REWARD_ASSETS.keyNormal} alt="عادي" className="size-3.5 object-contain" />
              <span>
                {stageKeys.keys}/{stageKeys.keys > FREE_KEYS_CAP ? MAX_KEYS : FREE_KEYS_CAP}
              </span>
            </span>
            <span className="inline-flex items-center gap-0.5 text-[#3B2518]">
              <span className="hidden sm:inline">{summaryOpen ? "إخفاء" : "التفاصيل"}</span>
              <ChevronDown
                className={cn(
                  "size-4 text-[#9E6E46] transition-transform duration-200",
                  summaryOpen && "rotate-180",
                )}
              />
            </span>
          </div>
        </button>

        {summaryOpen && (
          <div className="mt-2.5 space-y-2.5 animate-rise">
            {/* Personal Real-Time Account Card */}
            <div className="rounded-2xl border border-[#C9A27C]/55 bg-[#F7F1E3] p-4 shadow-[0_8px_18px_-14px_rgba(59,37,24,0.3)]">
          {isRegistered ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <UserAvatar
                    src={privacy.hideAvatarInTop300 ? undefined : profile?.avatarSrc}
                    name={myPublicName}
                    className="size-12 shrink-0 ring-1 ring-border"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-foreground">{myPublicName}</p>
                      {tracker.isCloudVerified ? (
                        <span className="shrink-0 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                          · Google سحابي
                        </span>
                      ) : tracker.isCloudSynced ? (
                        <span className="shrink-0 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                          · متزامن سحابياً للجميع
                        </span>
                      ) : (
                        <span className="shrink-0 text-[10px] font-medium text-amber-600 dark:text-amber-400">
                          · محلي
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {myLangInfo.flag} {myLangInfo.name}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-left">
                  <p className="font-display text-sm font-bold tabular-nums text-foreground">
                    {formatLeaderboardHours(mySeconds)}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                    {!privacy.showInTop300
                      ? "مخفي بالخصوصية"
                      : myEntry
                        ? `#${myEntry.rank} · ${myEntry.tierLabel}`
                        : mySeconds > 0
                          ? entries.length >= 300
                            ? "خارج أول 300 حالياً"
                            : "تم التسجيل · يظهر الآن"
                          : "تفاعل في أي قسم للبدء"}
                  </p>
                </div>
              </div>

              {/* Live Category Breakdown + Account Progress (Proving it is NOT restricted to levels) */}
              {(activeBreakdownItems.length > 0 || accountLearningSummary.wordsLearned > 0) && (
                <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border/60 pt-3 text-[11px] sm:grid-cols-3">
                  {activeBreakdownItems.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-center justify-between rounded-xl border border-border/60 bg-background/60 px-2.5 py-1.5"
                    >
                      <span className="truncate text-muted-foreground">{item.label}</span>
                      <span className="font-display font-bold tabular-nums text-foreground">
                        {formatCompactDuration(item.seconds)}
                      </span>
                    </div>
                  ))}
                  {accountLearningSummary.wordsLearned > 0 && (
                    <div className="flex items-center justify-between rounded-xl border border-border/60 bg-background/60 px-2.5 py-1.5">
                      <span className="truncate text-muted-foreground">كلمات الحساب</span>
                      <span className="font-display font-bold tabular-nums text-primary">
                        {accountLearningSummary.wordsLearned.toLocaleString("en-US")}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Live Anti-Idle Status + Google Cloud Upgrade Prompt if Local Account */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className={cn(
                      "inline-block size-2 rounded-full",
                      tracker.isTrackingNow ? "bg-emerald-500" : "bg-amber-500",
                    )}
                  />
                  <span>{getLeaderboardPauseSummary(tracker.pauseReason, tracker.activeCategory)}</span>
                </span>
                <div className="flex items-center gap-3">
                  {!tracker.isCloudVerified && (
                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void handleGoogleSignIn()}
                      className="font-semibold text-primary underline underline-offset-2"
                    >
                      ربط سحابي بـ Google
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      pulseLearningActivity();
                      setPrivacyOpen(true);
                    }}
                    className="font-semibold text-foreground/80 underline underline-offset-2"
                  >
                    {privacy.showInTop300 ? "الخصوصية" : "مخفي"}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <UserCheck className="size-4 shrink-0 text-primary" />
                    <span>
                      {myEntry
                        ? `أنت ظاهر الآن في التوب ١٠٠ (#${myEntry.rank}) باسم «${myPublicName}»`
                        : "أضف اسمك ليظهر بدلاً من الرمز المؤقت"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {mySeconds > 0
                      ? `تم احتساب ${formatLeaderboardHours(mySeconds)} تلقائياً بدون خمول — اكتب اسمك أدناه أو اربط Google ليظهر اسمك الحقيقي بدلاً من «${myPublicName}».`
                      : "يُحسب وقتك الفعلي من الدروس والقصص والقاموس والكرتون والمساعد الذكي والتفاعل النشط تلقائياً، وبإمكانك إضافة اسمك الحقيقي في أي وقت."}
                  </p>
                </div>
                {mySeconds > 0 && (
                  <div className="shrink-0 rounded-xl border border-primary/30 bg-primary/10 px-2.5 py-1.5 text-center">
                    <span className="block text-[10px] text-muted-foreground">
                      {myEntry ? `ترتيبك #${myEntry.rank}` : "رصيدك الآن"}
                    </span>
                    <span className="font-display text-xs font-bold tabular-nums text-primary">
                      {formatLeaderboardHours(mySeconds)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleGoogleSignIn()}
                  className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-google-border bg-google px-3 text-xs font-semibold text-google-foreground transition active:scale-[0.98] disabled:opacity-60"
                >
                  {authBusy ? (
                    <LoaderCircle className="size-4 animate-spin" />
                  ) : (
                    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                    </svg>
                  )}
                  <span>دخول وربط عبر Google</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Top 300 Key & Golden Key Rewards */}
        <div className="rounded-2xl border border-[#C9A27C]/55 bg-[#F7F1E3] p-3.5 shadow-[0_8px_18px_-14px_rgba(59,37,24,0.3)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#3B2518]">
              <img src={REWARD_ASSETS.keyGolden} alt="" className="size-4.5 object-contain" />
              <span>جوائز المفاتيح لأوائل التوب ١٠٠</span>
            </div>
            <div className="flex items-center gap-2.5 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 text-[#9E6E46]">
                <img src={REWARD_ASSETS.keyGolden} alt="ذهبي" className="size-4 object-contain" />
                <span className="font-display tabular-nums">{stageKeys.goldenKeys}</span> ذهبي
              </span>
              <span className="inline-flex items-center gap-1 text-[#4A3222]">
                <img src={REWARD_ASSETS.keyNormal} alt="عادي" className="size-4 object-contain" />
                <span className="font-display tabular-nums">
                  {stageKeys.keys}/{stageKeys.keys > FREE_KEYS_CAP ? MAX_KEYS : FREE_KEYS_CAP}
                </span>
              </span>
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px] sm:grid-cols-4">
            <div className="rounded-xl border border-[#9E6E46]/35 bg-[#EFE2CB]/65 px-2.5 py-1.5">
              <span className="font-bold text-[#9E6E46]">المركز #١</span>
              <p className="mt-0.5 text-[#755B4A]">٣ مفاتيح ذهبية</p>
            </div>
            <div className="rounded-xl border border-[#9E6E46]/30 bg-[#EFE2CB]/45 px-2.5 py-1.5">
              <span className="font-bold text-[#9E6E46]">المركز #٢</span>
              <p className="mt-0.5 text-[#755B4A]">مفتاحان ذهبيان</p>
            </div>
            <div className="rounded-xl border border-[#C9A27C]/45 bg-[#FAF6EE] px-2.5 py-1.5">
              <span className="font-bold text-[#3B2518]">المركز #٣</span>
              <p className="mt-0.5 text-[#755B4A]">مفتاح ذهبي ١</p>
            </div>
            <div className="rounded-xl border border-[#C9A27C]/45 bg-[#FAF6EE] px-2.5 py-1.5">
              <span className="font-bold text-[#3B2518]">المراكز ٤–١٠</span>
              <p className="mt-0.5 text-[#755B4A]">٥ مفاتيح (الحد ١٥)</p>
            </div>
          </div>
          <p className="mt-2 text-[10.5px] leading-relaxed text-[#755B4A]">
            تُوزّع الجوائز الساعة 12 ليلاً عند إغلاق اليوم لأصحاب المراكز النهائية فقط (إذا سبقك شخص قبل 12 ليلاً تسقط عنك جائزة ذلك المركز). الحد المجاني {FREE_KEYS_CAP} مفاتيح (والجوائز تصل حتى {MAX_KEYS}).
          </p>
        </div>
          </div>
        )}
      </section>

      {/* Period Switcher: اليومي | الأسبوعي | الشهري */}
      <div
        role="tablist"
        aria-label="الفترة الزمنية للتوب ١٠٠"
        className="mt-3 grid grid-cols-3 gap-1.5 rounded-2xl border border-[#C9A27C]/55 bg-[#EFE2CB]/65 p-1"
      >
        {PERIOD_TABS.map((tab) => {
          const active = period === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                pulseLearningActivity();
                setPeriod(tab.id);
              }}
              className={cn(
                "h-9 rounded-xl font-display text-xs font-extrabold transition active:scale-[0.98]",
                active
                  ? "bg-[#3B2518] text-[#FAF6EE] shadow-sm"
                  : "text-[#4A3222] hover:bg-[#FAF6EE]/70",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Toolbar: Language Filter + Real Active Count + Global Daily Usage + Refresh */}
      <section className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#755B4A]">
          <Trophy className="size-3.5 text-[#9E6E46]" />
          <span className="font-bold text-[#3B2518]">{activePeriodMeta.usageLabel}</span>
          <span className="text-[#C9A27C]">·</span>
          <span className="font-display font-bold tabular-nums text-[#4A3222]">
            {langFilter === "all"
              ? `${entries.length.toLocaleString("en-US")} متعلّم حقيقي (من 100)`
              : `${visibleEntries.length.toLocaleString("en-US")} من أصل ${entries.length.toLocaleString("en-US")}`}
          </span>
          {isDev && (
            <>
              <span className="text-[#C9A27C]">·</span>
              <span
                className="font-display rounded-md border border-[#C9A27C]/45 bg-[#F7F1E3] px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums text-[#4A3222]"
                title="العدد الكلي للمستخدمين المسجلين في التطبيق"
              >
                المسجّلون:{" "}
                {(appStats.totalUsers ?? 0).toLocaleString("en-US")}
              </span>
              {period === "daily" && (
                <>
                  <span className="text-[#C9A27C]">·</span>
                  <span
                    className="font-display rounded-md border border-[#C9A27C]/45 bg-[#F7F1E3] px-1.5 py-0.5 text-[10.5px] font-bold tabular-nums text-[#4A3222]"
                    title="إجمالي ساعات استخدام التطبيق اليوم لكل المستخدمين"
                  >
                    الجميع اليوم:{" "}
                    {((Math.max(0, Math.floor(appStats.dailyUsageSeconds ?? 0))) / 3600).toLocaleString(
                      "en-US",
                      { minimumFractionDigits: 1, maximumFractionDigits: 1 },
                    )}{" "}
                    س
                  </span>
                </>
              )}
            </>
          )}
        </div>

        {isDev ? (
          <button
            type="button"
            onClick={() => void loadLeaderboard(true, period)}
            disabled={refreshing}
            className="inline-flex min-h-[32px] items-center gap-1.5 rounded-xl border border-[#C9A27C]/60 bg-[#F7F1E3] px-2.5 text-[11px] font-bold text-[#3B2518] transition hover:bg-[#EFE2CB] active:scale-95 disabled:opacity-60"
          >
            <RefreshCw className={cn("size-3.5 text-[#9E6E46]", refreshing && "animate-spin")} />
            <span>تحديث</span>
          </button>
        ) : (
          <span className="text-[10.5px] font-semibold text-[#755B4A]">
            تحديث تلقائي كل ساعة
          </span>
        )}
      </section>

      {availableLangFilters.length > 1 && (
        <div
          role="tablist"
          aria-label="تصفية حسب اللغة"
          className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={langFilter === "all"}
            onClick={() => {
              pulseLearningActivity();
              setLangFilter("all");
            }}
            className={cn(
              "min-h-[32px] shrink-0 rounded-xl border px-2.5 text-[11px] font-bold transition active:scale-95",
              langFilter === "all"
                ? "border-[#3B2518] bg-[#3B2518] text-[#FAF6EE]"
                : "border-[#C9A27C]/50 bg-[#F7F1E3] text-[#4A3222] hover:bg-[#EFE2CB]",
            )}
          >
            كل اللغات
          </button>
          {availableLangFilters.map((code) => {
            const info = getLangInfo(code);
            const active = langFilter === code;
            return (
              <button
                key={code}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  pulseLearningActivity();
                  setLangFilter(code);
                }}
                className={cn(
                  "min-h-[32px] shrink-0 rounded-xl border px-2.5 text-[11px] font-bold transition active:scale-95",
                  active
                    ? "border-[#3B2518] bg-[#3B2518] text-[#FAF6EE]"
                    : "border-[#C9A27C]/50 bg-[#F7F1E3] text-[#4A3222] hover:bg-[#EFE2CB]",
                )}
              >
                {info.flag} {info.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Rectangular Leaderboard List */}
      <section aria-label="قائمة التوب 100" className="mt-2.5">
        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 7 }).map((_, idx) => (
              <div
                key={idx}
                className="h-[62px] animate-pulse rounded-[17px] border border-[#C9A27C]/35 bg-[#EFE2CB]/55"
              />
            ))}
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="rounded-2xl border border-[#C9A27C]/50 bg-[#F7F1E3] px-5 py-9 text-center">
            <div className="mx-auto grid size-11 place-items-center rounded-2xl bg-[#EFE2CB] text-[#9E6E46]">
              <Clock className="size-5" />
            </div>
            <h2 className="mt-3 text-sm font-extrabold text-[#3B2518]">{activePeriodMeta.emptyTitle}</h2>
            <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-[#755B4A]">
              يُحتسب الوقت الحقيقي من أي قسم في التطبيق: القصص، القاموس، الدروس، التخصصات، الكرتون، أو المحادثة مع NI — دون احتساب الخمول.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <Link
                to="/stories"
                className="inline-flex h-10 items-center justify-center rounded-xl bg-[#3B2518] px-4 text-xs font-bold text-[#FAF6EE] transition active:scale-[0.98]"
              >
                اقرأ قصة
              </Link>
              <Link
                to="/words"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-[#9E6E46]/55 bg-[#FAF6EE] px-4 text-xs font-bold text-[#3B2518] transition active:scale-[0.98]"
              >
                القاموس
              </Link>
              <Link
                to="/learn"
                className="inline-flex h-10 items-center justify-center rounded-xl border border-[#9E6E46]/55 bg-[#FAF6EE] px-4 text-xs font-bold text-[#3B2518] transition active:scale-[0.98]"
              >
                المراحل
              </Link>
            </div>
          </div>
        ) : (
          <ol className="space-y-2">
            {visibleEntries.map((entry) => (
              <LeaderboardRectangleRow
                key={entry.userId}
                entry={entry}
                isMe={Boolean(user && entry.userId === user.id)}
                isDev={isDev}
                onInspect={
                  isDev
                    ? () =>
                        setInspectTarget({
                          userId: entry.userId,
                          displayName: entry.displayName,
                          avatarUrl: entry.avatarUrl,
                        })
                    : undefined
                }
              />
            ))}
          </ol>
        )}
      </section>

      {/* Anti-Idle & Multi-Area Scope Footnote */}
      <div className="mt-5 flex items-start gap-2 rounded-2xl border border-border/70 bg-card/60 px-3.5 py-3 text-[11px] leading-relaxed text-muted-foreground">
        <Lock className="mt-0.5 size-3.5 shrink-0 text-primary" />
        <p>
          يُحتسب الوقت الحقيقي للحسابات المسجّلة عبر جميع أقسام التطبيق (القصص، القاموس، الجمل، المراحل، التخصصات، الكرتون، والمحادثة مع NI)، ويتوقف تلقائياً عند الخمول أو ترك الشاشة دون تفاعل، مع إخفاء البريد الإلكتروني بالكامل.
        </p>
      </div>

      {/* Privacy & Anti-Idle Rules Sheet */}
      {privacyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="الخصوصية ومراقب التعلّم"
          className="fixed inset-0 z-50 flex items-end justify-center bg-background/75 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setPrivacyOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface w-full max-w-md animate-rise rounded-t-3xl p-5 sm:rounded-3xl"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-muted-foreground/40 sm:hidden" />
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-primary" />
                <h2 className="text-base font-bold">الخصوصية والتحكّم بالظهور</h2>
              </div>
              <button
                type="button"
                onClick={() => setPrivacyOpen(false)}
                aria-label="إغلاق"
                className="grid size-10 place-items-center rounded-full bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border/70 bg-background/50">
              <PrivacySwitchRow
                title="الظهور في قائمة التوب ١٠٠"
                subtitle="عند الإيقاف يُحذف اسمك من القائمة العامة فوراً مع استمرار احتساب وقتك لحسابك"
                checked={privacy.showInTop300}
                onChange={(val) => {
                  updatePrivacy({ showInTop300: val });
                  toast.success(
                    val ? "تم تفعيل ظهورك في التوب ١٠٠" : "تم إخفاء ظهورك من القائمة العامة",
                  );
                  void loadLeaderboard(false);
                }}
              />
              <PrivacySwitchRow
                title="إخفاء صورتي الشخصية"
                subtitle="استبدال صورتك بأيقونة حيادية في القائمة العامة"
                checked={privacy.hideAvatarInTop300}
                onChange={(val) => {
                  updatePrivacy({ hideAvatarInTop300: val });
                  toast.success(val ? "تم إخفاء صورتك في التوب ١٠٠" : "تم إظهار صورتك في القائمة");
                  void loadLeaderboard(false);
                }}
              />
              <PrivacySwitchRow
                title="اختصار الاسم للخصوصية"
                subtitle="عرض الاسم الأول والحرف الأول فقط (مثال: عباس ك.)"
                checked={privacy.shortNameMode}
                onChange={(val) => {
                  updatePrivacy({ shortNameMode: val });
                  void loadLeaderboard(false);
                }}
              />
            </div>

            <div className="mt-4">
              <label
                htmlFor="privacy-nickname"
                className="block text-xs font-medium text-muted-foreground"
              >
                اسم مستعار عام (اختياري بدل الاسم الشخصي)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="privacy-nickname"
                  type="text"
                  maxLength={35}
                  value={nicknameDraft}
                  onChange={(e) => setNicknameDraft(e.target.value)}
                  placeholder="مثال: قارئ مثابر"
                  className="h-11 flex-1 rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-primary"
                />
                <Button
                  type="button"
                  className="h-11 rounded-xl px-4 text-xs font-semibold"
                  onClick={() => {
                    updatePrivacy({ customNickname: nicknameDraft.trim() });
                    toast.success("تم تحديث اسم الظهور العام");
                    void loadLeaderboard(false);
                  }}
                >
                  حفظ
                </Button>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-border/70 bg-muted/50 p-3.5 text-[11px] leading-relaxed text-muted-foreground">
              <p className="flex items-center gap-1.5 font-semibold text-foreground">
                <Sparkles className="size-3.5 text-primary" />
                <span>ضمان الخصوصية والعدالة</span>
              </p>
              <ul className="mt-1 space-y-1">
                <li>• بريدك الإلكتروني لا يُخزّن ولا يظهر في القائمة العامة إطلاقاً.</li>
                <li>• يتوقف الحساب الذكي إذا تركت التطبيق أو القراءة دون تفاعل فعلي.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {inspectTarget && isDev && (
        <AdminUserInspectorSheet
          initialUserId={inspectTarget.userId}
          initialHint={{
            displayName: inspectTarget.displayName,
            avatarUrl: inspectTarget.avatarUrl,
          }}
          onClose={() => setInspectTarget(null)}
        />
      )}
    </main>
  );
}

function LeaderboardRectangleRow({
  entry,
  isMe,
  isDev,
  onInspect,
}: {
  entry: LeaderboardEntry;
  isMe: boolean;
  isDev?: boolean;
  onInspect?: () => void;
}) {
  const langInfo = getLangInfo(entry.learningLang);
  const dominantCategory = getDominantStudyCategory(entry.breakdown);

  return (
    <li
      dir="ltr"
      role={isDev && onInspect ? "button" : undefined}
      tabIndex={isDev && onInspect ? 0 : undefined}
      onClick={isDev ? onInspect : undefined}
      onKeyDown={
        isDev && onInspect
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onInspect();
              }
            }
          : undefined
      }
      title={isDev ? `فتح حساب ${entry.displayName}` : undefined}
      className={cn(
        "relative flex min-h-[62px] items-stretch overflow-hidden rounded-[17px] border-[1.5px] bg-[#362014] shadow-[0_8px_18px_-14px_rgba(59,37,24,0.45)] transition-transform duration-200 hover:-translate-y-0.5 sm:min-h-[68px]",
        isMe
          ? "border-[#E5B87B] ring-2 ring-[#C99B63]/45"
          : "border-[#9E6E46]/65",
        isDev && onInspect && "cursor-pointer active:scale-[0.99]",
      )}
    >
      {/* Left Cream Diagonal Section: Rank + Compact Circular Avatar + Smaller Name */}
      <div className="relative z-10 w-[44%] shrink-0 sm:w-[36%]">
        <svg
          aria-hidden="true"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 size-full"
        >
          <polygon points="0,0 100,0 78,100 0,100" fill="#F7F1E3" />
          <line
            x1="100"
            y1="0"
            x2="78"
            y2="100"
            stroke="#FAF6EE"
            strokeWidth="2.2"
            vectorEffect="non-scaling-stroke"
          />
          <line
            x1="96.5"
            y1="0"
            x2="74.5"
            y2="100"
            stroke="#9E6E46"
            strokeOpacity="0.6"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div className="relative z-10 flex h-full items-center gap-2 py-1.5 pl-2.5 pr-6 sm:gap-2.5 sm:pl-3 sm:pr-8">
          <div className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full border-[1.5px] border-[#3B2518]/80 bg-[#FAF6EE] shadow-xs sm:size-9">
            <UserAvatar
              src={entry.avatarUrl}
              name={entry.displayName}
              className="size-full"
            />
          </div>

          <div className="min-w-0 flex-1 text-left leading-tight">
            <span className="block font-display text-[9.5px] font-black text-[#9E6E46] sm:text-[10px]">
              المركز {entry.rank.toLocaleString("en-US")}
            </span>
            <p
              dir="auto"
              className="mt-0.5 max-w-full truncate font-display text-[10px] font-extrabold text-[#3B2518] sm:text-[11px]"
            >
              {entry.displayName}
              {isMe ? " · أنت" : ""}
            </p>
          </div>
        </div>
      </div>

      {/* Right Deep Espresso Half: Compact Live Hours • Tier & Language */}
      <div
        dir="rtl"
        className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-3 py-1.5 text-center text-[#FAF6EE] sm:px-5"
      >
        <p className="font-display text-[13.5px] font-black leading-tight tracking-tight text-[#FAF6EE] tabular-nums sm:text-[16px]">
          <span>{formatLeaderboardHours(entry.activeSeconds)}</span>
          <span className="mx-1.5 text-[#C99B63]">•</span>
          <span className="text-[#F4D3A3]">{entry.tierLabel}</span>
        </p>
        <p className="truncate text-[10px] font-semibold text-[#E8D5BC]/85">
          {langInfo.flag} {getLocalizedLangName(entry.learningLang, getCurrentUiLang())}
          {dominantCategory && (
            <span> · {STUDY_CATEGORY_SHORT_LABELS[dominantCategory]}</span>
          )}
        </p>
      </div>
    </li>
  );
}

function PrivacySwitchRow({
  title,
  subtitle,
  checked,
  onChange,
}: {
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-right transition active:bg-muted/60"
    >
      <div className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground">{title}</span>
        <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
          {subtitle}
        </span>
      </div>
      <span
        className={cn(
          "relative h-7 w-12 shrink-0 rounded-full transition",
          checked ? "bg-primary" : "bg-muted",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-6 rounded-full transition-all",
            checked ? "right-0.5 bg-primary-foreground" : "right-[22px] bg-muted-foreground",
          )}
        />
      </span>
    </button>
  );
}

export function getLeaderboardPauseSummary(
  reason: string | null,
  activeCategory: StudyCategoryKey = "appUsage",
): string {
  switch (reason) {
    case "idle":
      return "متوقف مؤقتاً (لا يوجد تفاعل نشط)";
    case "hidden":
      return "متوقف مؤقتاً (الصفحة في الخلفية)";
    case "not_signed_in":
      return "سجّل حسابك لتثبيت وقتك في التوب ١٠٠";
    default:
      return `يُحتسب الآن: ${STUDY_CATEGORY_LABELS[activeCategory]}`;
  }
}
