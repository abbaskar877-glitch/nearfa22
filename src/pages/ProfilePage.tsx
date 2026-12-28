import React, { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  CalendarClock,
  Camera,
  Check,
  Copy,
  Crown,
  Feather,
  Flame,
  GraduationCap,
  Heart,
  ImagePlus,
  LoaderCircle,
  Palette,
  Pencil,
  Plus,
  Settings,
  Sparkles,
  Star,
  Trash2,
  Trophy,
  UserPlus,
  X,
  Zap,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Suspense } from "react";
import { sanitizeUserFacingErrorAr } from "../lib/firebase";
import { lazyWithRetry } from "../lib/lazyRetry";

const LazyWardrobeSheet = lazyWithRetry(() =>
  import("../components/CompanionWardrobeSheet").then((m) => ({
    default: m.CompanionWardrobeSheet,
  })),
);
import { ProfileStoryShelf, type AutoCompletedStoryFallback } from "../components/ProfileStoryShelf";
import { STORY_LEVEL_CODES, StoryCover } from "../components/StoryCover";
import { UserAvatar } from "../components/UserAvatar";
import { LevelProgressBanner } from "../components/LevelProgressBanner";
import { useLevelProgress } from "../lib/levelSystem";
import { useNirPass } from "../lib/nirPass";
import { Button } from "../components/ui/button";
import {
  ACHIEVEMENT_TIERS,
  useAchievements,
  type AchievementIconKind,
} from "../lib/achievements";
import { useAuth } from "../lib/auth";
import {
  isCommunityStoryAuthor,
  isDeveloperAdmin,
  listCommunityStories,
  useNirPassVisibility,
  type CommunityStorySummary,
} from "../lib/communityStories";
import { useGoals } from "../lib/goals";
import {
  illustratedStoriesQuery,
  useIllustratedStoryProgress,
} from "../lib/illustratedStories";
import { useNotebookEntries } from "../lib/notebookStore";
import { oxfordStoriesQuery, useOxfordProgress } from "../lib/oxfordData";
import {
  getCompletedStages,
  getPerfectPathStagesCount,
  getTotalPathStars,
  usePathProgress,
} from "../lib/path";
import { usePlacementResult } from "../lib/placement";
import { getLocalizedLangName, usePrefs } from "../lib/prefs";
import {
  buildActivityHeatmap,
  collectAllLanguagesMastery,
  collectReadNovelStoryIds,
  formatStudyDurationAr,
} from "../lib/profileStats";
import { pathStoriesQuery, storiesQuery } from "../lib/queries";
import { useRealStudyTrackerState } from "../lib/realStudyTracker";
import { useReviewStore } from "../lib/reviewStore";
import { prefetchRoute } from "../lib/routePrefetch";
import { useStoryLibrary } from "../lib/storyLibrary";
import { cn } from "../lib/utils";

type ProfileTab = "overview" | "read" | "published" | "achievements";

function buildUniqueUsername(userId?: string | null, displayName?: string | null): string {
  const safeId = (userId || "").trim();
  if (!safeId || safeId === "guest") return "@guest_nearfa";
  const storageKey = `nearfa-handle-v1:${safeId}`;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved && /^@[a-z0-9_.-]+$/i.test(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  // Deterministic unique 6-char base36 hash derived strictly from userId (never exposes email)
  let h1 = 2166136261;
  let h2 = 5381;
  for (let i = 0; i < safeId.length; i++) {
    const ch = safeId.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619);
    h2 = (h2 * 33) ^ ch;
  }
  const suffix = `${((h1 >>> 0) % 1296).toString(36).padStart(2, "0")}${((h2 >>> 0) % 46656).toString(36).padStart(3, "0")}`.slice(0, 5);
  const rawBase = (displayName || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 8);
  const prefix = rawBase.length >= 2 ? rawBase : "u";
  const handle = `@${prefix}_${suffix}`;
  try {
    localStorage.setItem(storageKey, handle);
  } catch {
    // ignore storage errors
  }
  return handle;
}



function renderBadgeIcon(kind: AchievementIconKind, className?: string) {
  switch (kind) {
    case "sparkles":
      return <Sparkles className={className} />;
    case "flame":
      return <Flame className={className} />;
    case "trophy":
      return <Trophy className={className} />;
    case "book":
      return <BookOpen className={className} />;
    case "award":
      return <Award className={className} />;
    case "star":
      return <Star className={className} />;
    case "briefcase":
      return <Briefcase className={className} />;
    case "graduation":
      return <GraduationCap className={className} />;
    case "zap":
      return <Zap className={className} />;
  }
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" className="shrink-0">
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
  );
}

export function ProfilePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [prefs, setPrefs] = usePrefs();
  const { user, profile, ready, signInWithGoogle, saveProfile } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const { visible: showNirPass } = useNirPassVisibility(user);
  const { progress: pathProgress } = usePathProgress(prefs.active);
  const totalPathStars = getTotalPathStars(pathProgress);
  const perfectPathStages = getPerfectPathStagesCount(pathProgress);
  const {
    progress: oxfordProgress,
    completedUnitCount: oxfordUnitsDone,
    totalStars: oxfordStars,
  } = useOxfordProgress(prefs.active);
  const illustratedDoneSet = useIllustratedStoryProgress(prefs.active);
  const achievements = useAchievements(prefs.active);
  const studyTracker = useRealStudyTrackerState();
  const goals = useGoals(prefs.active);
  const placementResult = usePlacementResult(prefs.active);
  const { totalCount: reviewTotalCount, dueCount: reviewDueCount } = useReviewStore(prefs.active);
  const notebookEntries = useNotebookEntries(prefs.active);

  const initialTab = searchParams.get("tab");
  const activeTab: ProfileTab =
    initialTab === "read" || initialTab === "published" || initialTab === "achievements"
      ? initialTab
      : "overview";

  const setActiveTab = (tab: ProfileTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === "overview") next.delete("tab");
    else next.set("tab", tab);
    setSearchParams(next, { replace: true });
  };

  const storyLibrary = useStoryLibrary();
  const [showAllLangs, setShowAllLangs] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  // Sync trigger counter for storage-backed multi-language stats
  const [syncTick, setSyncTick] = useState(0);
  useEffect(() => {
    const bump = () => setSyncTick((n) => n + 1);
    window.addEventListener("lugha-sync", bump);
    window.addEventListener("lugha-activity-change", bump);
    window.addEventListener("lugha-oxford-change", bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener("lugha-sync", bump);
      window.removeEventListener("lugha-activity-change", bump);
      window.removeEventListener("lugha-oxford-change", bump);
      window.removeEventListener("storage", bump);
    };
  }, []);

  const activeLangName = getLocalizedLangName(prefs.active, prefs.uiLang);
  const completedStages = getCompletedStages(pathProgress);
  const levelProgress = useLevelProgress();
  const nirPass = useNirPass();

  const langMasteries = useMemo(
    () => collectAllLanguagesMastery(prefs.learning, prefs.active, prefs.uiLang),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [prefs.learning, prefs.active, prefs.uiLang, syncTick],
  );

  const heatmap = useMemo(
    () => buildActivityHeatmap(prefs.active, prefs.learning, 12),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [prefs.active, prefs.learning, syncTick],
  );

  // Fetch story catalogs & community stories for real Read & Published libraries
  const pathStoriesQ = useQuery(pathStoriesQuery(prefs.active, -1, ""));
  const oxfordStoriesQ = useQuery(oxfordStoriesQuery(prefs.active, -1, ""));
  const illustratedStoriesQ = useQuery(illustratedStoriesQuery(prefs.active, prefs.uiLang, "all", ""));
  const novelsQ = useQuery(storiesQuery(prefs.active, -1, ""));
  const communityStoriesQ = useQuery({
    queryKey: ["community-stories", user?.id ?? "guest"],
    queryFn: () => listCommunityStories(user?.id),
    staleTime: 20_000,
  });

  const myCommunityStories = useMemo<CommunityStorySummary[]>(() => {
    const list = communityStoriesQ.data ?? [];
    if (!user) return [];
    return list.filter((s) => isCommunityStoryAuthor(s, user));
  }, [communityStoriesQ.data, user]);

  const myPublishedStories = useMemo(
    () => myCommunityStories.filter((s) => s.isPublished),
    [myCommunityStories],
  );
  const myDraftStories = useMemo(
    () => myCommunityStories.filter((s) => !s.isPublished),
    [myCommunityStories],
  );
  const myTotalLikes = useMemo(
    () => myCommunityStories.reduce((acc, s) => acc + (s.likesCount || 0), 0),
    [myCommunityStories],
  );
  const myTotalPublishedWords = useMemo(
    () => myPublishedStories.reduce((acc, s) => acc + (s.wordCount || 0), 0),
    [myPublishedStories],
  );

  const readNovelPositions = useMemo(
    () => collectReadNovelStoryIds(prefs.active),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [prefs.active, syncTick],
  );

  const communityMap = useMemo(() => {
    const map = new Map<string, CommunityStorySummary>();
    for (const s of communityStoriesQ.data ?? []) {
      map.set(s.storyId, s);
    }
    return map;
  }, [communityStoriesQ.data]);

  const readStories = useMemo<AutoCompletedStoryFallback[]>(() => {
    const items: AutoCompletedStoryFallback[] = [];

    // 1. Illustrated stories completed
    const illList = illustratedStoriesQ.data?.stories ?? [];
    for (const s of illList) {
      if (!illustratedDoneSet.has(s.id)) continue;
      items.push({
        key: `ill:${s.id}`,
        id: s.id,
        kind: "illustrated",
        title: s.title,
        arabicTitle: s.arabicTitle,
        cefrCode: s.level === "0" ? "مبتدئ" : s.level,
        levelIndex: s.level === "0" ? 0 : s.level === "A1" ? 0 : 1,
        wordCount: s.wordCount,
        to: `/illustrated-stories/${s.id}`,
        metaText: `${s.scenesCount} مقطعاً · ${s.wordCount} كلمة`,
      });
    }

    // 2. Path unit stories completed
    const pDone = pathProgress.storyDone ?? {};
    const pList = pathStoriesQ.data ?? [];
    for (const s of pList) {
      if (!pDone[s.unitId]) continue;
      items.push({
        key: `path:${s.unitId}`,
        id: s.id,
        kind: "path",
        title: s.title,
        arabicTitle: s.arabicTitle,
        cefrCode: s.cefrCode,
        levelIndex: s.level,
        wordCount: s.wordCount,
        to: `/path-story/${s.unitId}?from=profile`,
        coverPreset: s.coverPreset,
        parts: s.parts,
        metaText: `الوحدة ${s.unitNumber} · ${s.wordCount} كلمة`,
      });
    }

    // 3. Oxford stories completed
    const oxDone = oxfordProgress.completedStories ?? {};
    const oxList = oxfordStoriesQ.data ?? [];
    for (const s of oxList) {
      const doneKey = `${s.levelId}-g${s.groupIdx}`;
      if (!oxDone[doneKey]) continue;
      items.push({
        key: `ox:${doneKey}`,
        id: s.id,
        kind: "oxford",
        title: s.title,
        arabicTitle: s.arabicTitle,
        cefrCode: s.cefrCode,
        levelIndex: s.level,
        wordCount: s.wordCount,
        to: `/oxford/story/${encodeURIComponent(s.levelId)}/${s.groupIdx}?from=profile`,
        coverPreset: s.coverPreset,
        parts: s.parts,
        metaText: `وحدات ${s.unitStart}–${s.unitEnd} · ${s.wordCount} كلمة`,
      });
    }

    // 4. Library novels opened / read
    const novels = novelsQ.data ?? [];
    for (const n of novels) {
      const reachedLine = readNovelPositions[n.id];
      if (!reachedLine) continue;
      const cefr = STORY_LEVEL_CODES[n.level] ?? "A1";
      items.push({
        key: `novel:${n.id}`,
        id: n.id,
        kind: "novel",
        title: n.title,
        arabicTitle: n.arabicTitle,
        cefrCode: cefr,
        levelIndex: n.level,
        wordCount: n.wordCount,
        to: `/story/${n.id}`,
        parts: n.parts,
        metaText: `تم الوصول للسطر ${reachedLine} · ${n.wordCount} كلمة`,
      });
    }

    return items;
  }, [
    illustratedStoriesQ.data?.stories,
    illustratedDoneSet,
    pathProgress.storyDone,
    pathStoriesQ.data,
    oxfordProgress.completedStories,
    oxfordStoriesQ.data,
    novelsQ.data,
    readNovelPositions,
  ]);

  const totalShelfCount = useMemo(() => {
    const keys = new Set<string>();
    for (const item of storyLibrary) keys.add(item.key);
    for (const item of readStories) keys.add(item.key);
    return keys.size;
  }, [storyLibrary, readStories]);

  const displayName = user ? profile?.name || "متعلّم nearfa" : "متعلّم ضيف";
  const userHandle = useMemo(
    () => buildUniqueUsername(user?.id, user ? profile?.name : "guest"),
    [user?.id, user, profile?.name],
  );
  const [handleCopied, setHandleCopied] = useState(false);
  const displayedLangs = showAllLangs ? langMasteries : langMasteries.slice(0, 3);

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 pb-12 pt-3 sm:px-6">
      {/* Compact Top Navigation Bar */}
      <header className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            to="/"
            aria-label="العودة إلى الرئيسية"
            className="surface grid size-9 shrink-0 place-items-center rounded-xl transition hover:bg-muted active:scale-95 sm:size-10"
          >
            <ArrowRight className="size-4.5 text-foreground" />
          </Link>
          <h1 className="truncate text-sm font-extrabold tracking-tight text-foreground sm:text-lg">
            الملف الشخصي
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {user && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setEditorOpen(true)}
              className="h-9 rounded-xl px-2.5 text-[11px] font-bold whitespace-nowrap sm:h-10 sm:px-3 sm:text-xs"
            >
              <Pencil className="size-3.5" />
              <span>تعديل الحساب</span>
            </Button>
          )}
          <Link
            to="/settings"
            onMouseEnter={() => prefetchRoute("/settings")}
            aria-label="الإعدادات"
            className="surface inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-[11px] font-semibold text-foreground transition hover:bg-muted active:scale-95 whitespace-nowrap sm:h-10 sm:px-3 sm:text-xs"
          >
            <Settings className="size-4 text-muted-foreground" />
            <span>الإعدادات</span>
          </Link>
        </div>
      </header>

      {/* Profile Cover + Identity Hero Card */}
      <section className="surface overflow-hidden rounded-3xl animate-rise">
        <div className="relative h-36 w-full overflow-hidden bg-gradient-to-br from-primary/20 via-secondary to-accent/30 sm:h-48 lg:h-52">
          {profile?.coverSrc ? (
            <img
              src={profile.coverSrc}
              alt={profile?.name ? `غلاف ${profile.name}` : "غلاف الملف الشخصي"}
              referrerPolicy="no-referrer"
              className="size-full object-cover"
            />
          ) : (
            <div className="relative size-full overflow-hidden">
              <div
                aria-hidden="true"
                className="hero-stripes pointer-events-none absolute inset-0 opacity-90"
              />
            </div>
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/40 to-transparent"
          />
        </div>

        {/* Identity Row (Clean: only Avatar + Name; Email & photos edited via تعديل الحساب) */}
        <div className="px-4 pb-5 sm:px-6">
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-end gap-3.5">
              <div className="relative z-10 -mt-11 shrink-0 rounded-full bg-card ring-4 ring-card shadow-md sm:-mt-14">
                <UserAvatar
                  src={user ? profile?.avatarSrc : undefined}
                  name={displayName}
                  className="size-22 sm:size-26"
                />
              </div>

              <div className="min-w-0 pb-1 pt-1">
                <h2 className="truncate text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                  {displayName}
                </h2>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(userHandle);
                      setHandleCopied(true);
                      toast.success(`تم نسخ اسم المستخدم ${userHandle}`);
                      window.setTimeout(() => setHandleCopied(false), 1800);
                    } catch {
                      toast.error("تعذر النسخ تلقائياً");
                    }
                  }}
                  title="اضغط لنسخ اسم المستخدم"
                  className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/60 px-2.5 py-0.5 text-[11.5px] font-bold text-muted-foreground transition hover:border-primary/40 hover:text-foreground active:scale-95"
                >
                  <span dir="ltr" className="font-mono tracking-tight">
                    {userHandle}
                  </span>
                  {handleCopied ? (
                    <Check className="size-3 text-emerald-500" />
                  ) : (
                    <Copy className="size-3 opacity-75" />
                  )}
                </button>
              </div>
            </div>

            {(!user || user.id === "guest") && ready && (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  disabled={authBusy}
                  onClick={async () => {
                    setAuthBusy(true);
                    const err = await signInWithGoogle();
                    setAuthBusy(false);
                    if (err) toast.error(err);
                    else toast.success("تم ربط Google وحفظ تقدّمك بنجاح");
                  }}
                  className="h-10 rounded-xl bg-google px-3.5 text-xs font-bold text-google-foreground border border-google-border hover:opacity-95 whitespace-nowrap"
                >
                  {authBusy ? <LoaderCircle className="size-4 animate-spin" /> : <GoogleMark />}
                  <span>حفظ التقدّم بحساب Google</span>
                </Button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Unified Calm 4-Metric Strip */}
      <section
        aria-label="ملخص الإنجاز الشخصي"
        className="surface mt-4 grid grid-cols-2 divide-y divide-border overflow-hidden rounded-2xl sm:grid-cols-4 sm:divide-y-0 sm:divide-x sm:divide-x-reverse"
      >
        <a
          href="#level-system"
          className="p-3.5 text-center transition hover:bg-muted/40 sm:p-4"
        >
          <p className="font-display text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {levelProgress.totalXp.toLocaleString("en")}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">
            نقطة خبرة · مستوى {levelProgress.level}
          </p>
        </a>

        <div className="p-3.5 text-center sm:p-4">
          <p className="font-display text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {achievements.summary.streakDays}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">أيام سلسلة</p>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab("read")}
          className="p-3.5 text-center transition hover:bg-muted/40 sm:p-4"
        >
          <p className="font-display text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {totalShelfCount}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">في قائمتي</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("published")}
          className="p-3.5 text-center transition hover:bg-muted/40 sm:p-4"
        >
          <p className="font-display text-xl font-extrabold text-foreground tabular-nums sm:text-2xl">
            {myPublishedStories.length}
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-muted-foreground">قصة منشورة</p>
        </button>
      </section>

      {/* Steep XP Leveling System & Beast Tier Rank Ladder */}
      <LevelProgressBanner variant="full" className="mt-4" />

      {/* Nir Pass Seasonal Entry Bar (Developer & Dev Environment Only) */}
      {showNirPass && (
        <Link
          to="/nir-pass"
          onMouseEnter={() => prefetchRoute("/nir-pass")}
          className="surface mt-3 flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 transition hover:bg-muted/40 active:scale-[0.99]"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="grid size-10 shrink-0 place-items-center rounded-xl"
              style={{ backgroundColor: "rgba(234, 179, 8, 0.14)", color: "#EAB308" }}
            >
              <Crown className="size-5" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold text-foreground">
                نير باس · {nirPass.seasonRank.titleAr} ({nirPass.currentTier}/{nirPass.totalTiers})
              </p>
              <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground tabular-nums">
                {nirPass.claimableCount > 0
                  ? `${nirPass.claimableCount} جائزة جاهزة للاستلام الآن`
                  : nirPass.claimableMissionsCount > 0
                    ? `${nirPass.claimableMissionsCount} مهمة مكتملة (+${nirPass.claimableMissionsPoints} نقطة)`
                    : `متبقي ${nirPass.daysRemaining} يوم · ${nirPass.passPoints.toLocaleString("en-US")} نقطة`}
              </p>
            </div>
          </div>
          <ArrowLeft className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      )}

      {/* Courses Platform Entry Card (Developer Only, Directly Beneath Nir Pass) */}
      {isDev && (
        <Link
          to="/courses"
          onMouseEnter={() => prefetchRoute("/courses")}
          className="surface mt-3 flex items-center justify-between gap-3 rounded-2xl border-[#B86A3D]/25 px-4 py-3.5 transition hover:bg-[#FAF4EC]/70 active:scale-[0.99] dark:hover:bg-[#2A1F18]/70"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="grid size-10 shrink-0 place-items-center rounded-xl shadow-xs"
              style={{
                background: "linear-gradient(135deg, #231914 0%, #5B3824 100%)",
                color: "#F3C39C",
              }}
            >
              <GraduationCap className="size-5" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-extrabold text-foreground">
                  منصة الكورسات
                </p>
                <span className="shrink-0 rounded-full bg-[#B86A3D]/15 px-2 py-0.5 text-[9.5px] font-extrabold text-[#9E522B] dark:text-[#E5B885]">
                  للمطوّر
                </span>
              </div>
              <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                كورساتي، استكشف، نشاطي الحالي، ولوحة الأستاذ
              </p>
            </div>
          </div>
          <ArrowLeft className="size-4 shrink-0 text-[#B86A3D]" />
        </Link>
      )}

      {/* Clean Section Switcher */}
      <nav
        aria-label="أقسام الملف الشخصي"
        className="surface no-scrollbar mt-4 flex items-center gap-1 overflow-x-auto rounded-2xl p-1"
      >
        {(
          [
            { id: "overview", label: "نظرة عامة" },
            { id: "read", label: `قائمتي (${totalShelfCount})` },
            { id: "published", label: `المنشورة (${myCommunityStories.length})` },
            { id: "achievements", label: `الأوسمة (${achievements.unlockedCount}/${achievements.totalCount})` },
          ] as Array<{ id: ProfileTab; label: string }>
        ).map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "min-h-[40px] flex-1 shrink-0 rounded-xl px-3.5 text-xs font-bold transition whitespace-nowrap",
                active
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: OVERVIEW (Calm, Uncluttered 4-Card Bento) */}
      {activeTab === "overview" && (
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Languages Mastery */}
          <section className="surface rounded-2xl p-4 sm:p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-foreground">تقدّم اللغات</h2>
              <Link
                to="/settings?open=langs"
                className="text-xs font-bold text-primary hover:underline whitespace-nowrap"
              >
                إدارة اللغات
              </Link>
            </div>

            <div className="mt-3 divide-y divide-border">
              {displayedLangs.map((item) => (
                <div
                  key={item.code}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-base leading-none" aria-hidden="true">
                        {item.flag}
                      </span>
                      <span className="truncate font-bold text-foreground">{item.name}</span>
                      <span className="font-semibold text-primary tabular-nums">
                        · {item.cefrCode}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-500"
                          style={{
                            width: `${Math.max(item.completedStages > 0 ? 4 : 0, item.levelPct)}%`,
                          }}
                        />
                      </div>
                      <span className="w-8 text-end font-display text-[11px] font-semibold tabular-nums text-muted-foreground">
                        {item.levelPct}%
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 text-end">
                    {!item.isActive ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPrefs({ active: item.code });
                          toast.success(`تم التبديل إلى ${item.name}`);
                        }}
                        className="rounded-lg border border-border bg-secondary/70 px-2.5 py-1.5 text-[11px] font-semibold text-foreground transition hover:bg-secondary whitespace-nowrap"
                      >
                        تفعيل
                      </button>
                    ) : (
                      <span className="text-[11px] font-bold text-muted-foreground tabular-nums">
                        {item.xp.toLocaleString("en")} XP
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {langMasteries.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAllLangs((v) => !v)}
                className="mt-2 text-xs font-bold text-primary hover:underline"
              >
                {showAllLangs ? "عرض أقل" : `عرض جميع اللغات (${langMasteries.length})`}
              </button>
            )}
          </section>

          {/* 12-Week Activity Heatmap + Today's Time */}
          <section className="surface rounded-2xl p-4 sm:p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-foreground">سجل النشاط</h2>
              <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                اليوم: {formatStudyDurationAr(studyTracker.todayActiveSeconds)} ·{" "}
                {heatmap.totalDaysAllLangs} ي
              </span>
            </div>

            <div className="mt-4 overflow-x-auto pb-1">
              <div className="grid min-w-[260px] grid-cols-12 gap-1.5" dir="ltr">
                {heatmap.weeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                    {week.map((cell) => (
                      <div
                        key={cell.dateKey}
                        title={`${cell.label} (${cell.dateKey})`}
                        className={cn(
                          "aspect-square w-full rounded-[4px]",
                          cell.intensity === 0 && "bg-muted/80",
                          cell.intensity === 1 && "bg-primary/35",
                          cell.intensity === 2 && "bg-primary/70",
                          cell.intensity === 3 && "bg-primary",
                          cell.isToday && "ring-2 ring-foreground/60 ring-offset-1 ring-offset-card",
                        )}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground tabular-nums">
              <span>أطول سلسلة: {heatmap.bestStreakAllLangs} يوم</span>
              <Link to="/top-300" className="font-bold text-primary hover:underline">
                التوب ٣٠٠
              </Link>
            </div>
          </section>

          {/* Learning Tracks Summary */}
          <section className="surface rounded-2xl p-4 sm:p-5 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-foreground">
                المسارات ({activeLangName})
              </h2>
              <span className="text-[11px] font-semibold text-muted-foreground tabular-nums">
                هدف {goals.isWeekly ? "الأسبوع" : "اليوم"}: {goals.overallPct}%
              </span>
            </div>

            <div className="mt-3 divide-y divide-border text-xs">
              <Link
                to="/learn"
                className="flex items-center justify-between gap-2 py-2.5 transition hover:text-primary"
              >
                <span className="font-semibold text-foreground">المسار العام</span>
                <span className="inline-flex items-center gap-1.5 font-bold text-muted-foreground tabular-nums">
                  <span>{completedStages.length} / 780 مرحلة</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 text-[#B67A28]">
                    <Star className="size-3.5 fill-current" />
                    {totalPathStars}
                  </span>
                  {perfectPathStages > 0 && (
                    <span className="text-[10.5px] font-semibold text-muted-foreground">
                      ({perfectPathStages} مكتملة بـ3★)
                    </span>
                  )}
                </span>
              </Link>
              <Link
                to="/oxford-path"
                className="flex items-center justify-between py-2.5 transition hover:text-primary"
              >
                <span className="font-semibold text-foreground">مسار أوكسفورد 5,000</span>
                <span className="font-bold text-muted-foreground tabular-nums">
                  {oxfordUnitsDone} وحدة · {oxfordStars} نجمة
                </span>
              </Link>
              <Link
                to="/level-zero"
                className="flex items-center justify-between py-2.5 transition hover:text-primary"
              >
                <span className="font-semibold text-foreground">المستوى صفر</span>
                <span className="font-bold text-muted-foreground tabular-nums">
                  {achievements.summary.levelZeroDone} / 18 درس
                </span>
              </Link>
              <Link
                to="/school"
                className="flex items-center justify-between py-2.5 transition hover:text-primary"
              >
                <span className="font-semibold text-foreground">المنهج المدرسي والتخصصات</span>
                <span className="font-bold text-muted-foreground tabular-nums">
                  {achievements.summary.schoolMastered + achievements.summary.specialtyStages} منجز
                </span>
              </Link>
              <Link
                to="/notebook"
                className="flex items-center justify-between py-2.5 transition hover:text-primary"
              >
                <span className="font-semibold text-foreground">الدفتر والمراجعة</span>
                <span className="font-bold text-muted-foreground tabular-nums">
                  {notebookEntries.length} محفوظة · {reviewTotalCount} مراجعة
                  {reviewDueCount > 0 ? ` (${reviewDueCount} مستحقة)` : ""}
                </span>
              </Link>
              {placementResult && (
                <Link
                  to="/placement"
                  className="flex items-center justify-between py-2.5 transition hover:text-primary"
                >
                  <span className="font-semibold text-foreground">اختبار المستوى</span>
                  <span className="font-bold text-muted-foreground tabular-nums">
                    {placementResult.cefrCode} · {placementResult.score}/{placementResult.total}
                  </span>
                </Link>
              )}
            </div>
          </section>

          {/* Compact Achievements Preview */}
          <section className="surface rounded-2xl p-4 sm:p-5 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-foreground">
                الأوسمة ({achievements.unlockedCount}/{achievements.totalCount})
              </h2>
              <button
                type="button"
                onClick={() => setActiveTab("achievements")}
                className="text-xs font-bold text-primary hover:underline whitespace-nowrap"
              >
                عرض الكل
              </button>
            </div>

            <div className="mt-3.5 grid grid-cols-3 gap-2">
              {achievements.badges.slice(0, 6).map((b) => (
                <div
                  key={b.id}
                  className={cn(
                    "rounded-xl border p-2.5 text-center",
                    b.unlocked
                      ? "border-primary/35 bg-primary/8 text-foreground"
                      : "border-border bg-background/40 text-muted-foreground opacity-70",
                  )}
                >
                  <div className="mx-auto grid size-8 place-items-center rounded-lg bg-card">
                    {renderBadgeIcon(
                      b.icon,
                      cn("size-4", b.unlocked ? "text-primary" : "text-muted-foreground"),
                    )}
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-[10.5px] font-bold">{b.titleAr}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: MY STORY LIBRARY (Anime-Slayer Style Shelf) */}
      {activeTab === "read" && (
        <ProfileStoryShelf
          libraryEntries={storyLibrary}
          autoCompletedStories={readStories}
          communityMap={communityMap}
          activeLang={prefs.active}
          uiLang={prefs.uiLang}
        />
      )}

      {/* TAB 3: PUBLISHED COMMUNITY STORIES */}
      {activeTab === "published" && (
        <section className="mt-4 space-y-4">
          <div className="surface flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-foreground">
                قصصي ({myCommunityStories.length})
              </h2>
              <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                {myPublishedStories.length} منشورة · {myDraftStories.length} مسودة ·{" "}
                {myTotalLikes} إعجاب · {myTotalPublishedWords.toLocaleString("en")} كلمة
              </p>
            </div>
            <Link
              to="/stories/write"
              onMouseEnter={() => prefetchRoute("/stories/write")}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border bg-secondary px-2.5 text-[11px] font-bold text-foreground transition hover:bg-secondary/80 whitespace-nowrap"
            >
              <Plus className="size-3.5" />
              <span>قصة جديدة</span>
            </Link>
          </div>

          {communityStoriesQ.isPending ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[0, 1].map((i) => (
                <div key={i} className="surface h-32 animate-pulse rounded-2xl" />
              ))}
            </div>
          ) : myCommunityStories.length === 0 ? (
            <div className="surface rounded-2xl p-6 text-center">
              <Feather className="mx-auto size-8 text-muted-foreground/60" />
              <p className="mt-2.5 text-sm font-bold text-foreground">
                لا توجد قصص منشورة بعد
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                أي قصة تكتبها وتنشرها تظهر هنا وفي مكتبة قصص الأعضاء للجميع
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {myCommunityStories.map((story) => {
                const storyLangName = getLocalizedLangName(story.lang, prefs.uiLang);
                const cefr = STORY_LEVEL_CODES[story.level] ?? "A1";
                return (
                  <article
                    key={story.storyId}
                    className="surface flex flex-col justify-between gap-3 rounded-2xl p-3.5"
                  >
                    <div className="flex items-start gap-3.5">
                      <Link to={`/stories/community/${story.storyId}`} className="shrink-0">
                        <StoryCover
                          id={story.storyId}
                          title={story.title}
                          alt={story.arabicTitle || story.title}
                          level={story.level}
                          lang={story.lang}
                          wordCount={story.wordCount}
                          coverType={story.coverType}
                          coverPreset={story.coverPreset}
                          coverImage={story.coverImage}
                          coverShowTitle={story.coverShowTitle}
                          coverGlyph={story.coverGlyph}
                          variant="card"
                          size="sm"
                          className="w-20"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-bold">
                          <span
                            className={
                              story.isPublished ? "text-emerald-500" : "text-amber-500"
                            }
                          >
                            {story.isPublished ? "منشورة للجميع" : "مسودة خاصة"}
                          </span>
                          <span className="text-muted-foreground">
                            {" "}
                            · {storyLangName} · {cefr}
                          </span>
                        </p>
                        <Link
                          to={`/stories/community/${story.storyId}`}
                          className="mt-1 block truncate text-sm font-extrabold text-foreground hover:text-primary"
                        >
                          {story.arabicTitle || story.title}
                        </Link>
                        {story.synopsis && (
                          <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                            {story.synopsis}
                          </p>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-muted-foreground tabular-nums">
                          <span>{story.chaptersCount} فصول</span>
                          <span>{story.wordCount.toLocaleString("en")} كلمة</span>
                          <span className="inline-flex items-center gap-1">
                            <Heart className="size-3 text-rose-500" />
                            <span>{story.likesCount}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-t border-border pt-2.5">
                      <Link
                        to={`/stories/community/${story.storyId}`}
                        className="inline-flex h-9 flex-1 items-center justify-center rounded-xl bg-secondary text-xs font-bold text-foreground transition hover:bg-secondary/80"
                      >
                        قراءة القصة
                      </Link>
                      <Link
                        to={`/stories/write/${story.storyId}`}
                        className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-xl border border-border text-xs font-bold text-foreground transition hover:bg-muted/50"
                      >
                        <Pencil className="size-3" />
                        <span>تعديل الفصول</span>
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: 5-TIER PROGRESSIVE ACHIEVEMENTS & COMPANION REWARDS */}
      {activeTab === "achievements" && (
        <section className="mt-5 space-y-5">
          <div className="surface rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-foreground sm:text-base">
                  نظام الأوسمة الـ 5 مستويات ({achievements.unlockedCount}/{achievements.totalCount})
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  تدرّج من السهل حتى الأسطوري الصعب كلش — بدون أي تخصص إجباري، وكل وسام يفتح تخصيصاً حقيقياً لـ نا وني ({activeLangName}).
                </p>
              </div>
              <span className="font-display text-sm font-extrabold text-primary tabular-nums">
                {Math.round(
                  (achievements.unlockedCount / Math.max(1, achievements.totalCount)) * 100,
                )}
                % مكتمل
              </span>
            </div>

            {isDev && (
              <div className="mt-3.5 flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  onClick={() => setWardrobeOpen(true)}
                  className="h-10 rounded-xl px-4 text-xs font-bold"
                >
                  <Palette className="size-4" />
                  <span>خزانة تخصيص نا وني</span>
                </Button>
                <Link
                  to="/events"
                  onMouseEnter={() => prefetchRoute("/events")}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-secondary px-4 text-xs font-bold text-foreground transition hover:bg-secondary/80"
                >
                  <CalendarClock className="size-4 text-primary" />
                  <span>الأحداث والفعاليات</span>
                </Link>
              </div>
            )}
          </div>

          {ACHIEVEMENT_TIERS.map((tierMeta) => {
            const tierBadges = achievements.badges.filter((b) => b.tier === tierMeta.tier);
            const tierUnlocked = tierBadges.filter((b) => b.unlocked).length;
            return (
              <div key={tierMeta.tier} className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="size-3 rounded-full"
                      style={{ backgroundColor: tierMeta.accentHex }}
                    />
                    <h3 className="text-sm font-extrabold text-foreground">{tierMeta.titleAr}</h3>
                  </div>
                  <span className="text-xs font-bold text-muted-foreground tabular-nums">
                    {tierMeta.difficultyAr} · {tierUnlocked}/{tierBadges.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {tierBadges.map((badge) => {
                    const pct = Math.min(
                      100,
                      Math.round((badge.current / Math.max(1, badge.target)) * 100),
                    );
                    return (
                      <div
                        key={badge.id}
                        className={cn(
                          "surface flex flex-col justify-between rounded-2xl p-4 transition",
                          badge.unlocked && "border-primary/40 bg-primary/[0.04]",
                        )}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div
                              className={cn(
                                "grid size-11 shrink-0 place-items-center rounded-2xl border",
                                badge.unlocked
                                  ? "border-primary/30 bg-primary text-primary-foreground"
                                  : "border-border bg-muted text-muted-foreground",
                              )}
                            >
                              {renderBadgeIcon(badge.icon, "size-5")}
                            </div>
                            <span
                              className={cn(
                                "text-[11px] font-bold",
                                badge.unlocked ? "text-emerald-500" : "text-muted-foreground",
                              )}
                            >
                              {badge.unlocked ? (
                                <span className="inline-flex items-center gap-1">
                                  <Check className="size-3.5" /> مفتوح
                                </span>
                              ) : (
                                `${pct}%`
                              )}
                            </span>
                          </div>

                          <h4 className="mt-3 text-sm font-bold text-foreground">{badge.titleAr}</h4>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {badge.descriptionAr}
                          </p>
                          <p className="mt-2 rounded-xl border border-primary/20 bg-primary/8 px-2.5 py-1.5 text-[11px] font-bold text-primary">
                            {badge.rewardLabelAr}
                          </p>
                        </div>

                        <div className="mt-3">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground tabular-nums">
                            <span>التقدّم</span>
                            <span>
                              {Math.min(badge.current, badge.target).toLocaleString("en")} /{" "}
                              {badge.target.toLocaleString("en")} {badge.unitAr}
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                            <div
                              className={cn(
                                "h-full rounded-full transition-all duration-500",
                                badge.unlocked ? "bg-emerald-500" : "bg-primary",
                              )}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          {isDev && badge.unlocked && (
                            <button
                              type="button"
                              onClick={() => setWardrobeOpen(true)}
                              className="mt-2.5 inline-flex h-8 w-full items-center justify-center gap-1 rounded-xl border border-primary/35 bg-primary/10 text-[11px] font-bold text-primary transition hover:bg-primary/15"
                            >
                              <Palette className="size-3.5" />
                              <span>استخدم المكافأة الآن</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {isDev && wardrobeOpen && (
        <Suspense fallback={null}>
          <LazyWardrobeSheet open={wardrobeOpen} onClose={() => setWardrobeOpen(false)} />
        </Suspense>
      )}

      {/* Profile Editor Modal */}
      {editorOpen && user && (
        <ProfileEditorModal
          initialName={profile?.name ?? ""}
          initialEmail={user.email ?? ""}
          initialAvatarSrc={profile?.avatarSrc}
          initialCoverSrc={profile?.coverSrc}
          isGoogle={user.provider === "google" || user.provider === "email" || user.provider === "phone"}
          onUpgradeGoogle={async () => {
            const err = await signInWithGoogle();
            if (err) toast.error(err);
            else toast.success("تم ربط Google بحسابك");
          }}
          onSave={saveProfile}
          onClose={() => setEditorOpen(false)}
          onOpenSettings={() => {
            setEditorOpen(false);
            navigate("/settings");
          }}
        />
      )}
    </main>
  );
}

function ProfileEditorModal({
  initialName,
  initialEmail,
  initialAvatarSrc,
  initialCoverSrc,
  isGoogle,
  onUpgradeGoogle,
  onSave,
  onClose,
  onOpenSettings,
}: {
  initialName: string;
  initialEmail: string;
  initialAvatarSrc?: string;
  initialCoverSrc?: string;
  isGoogle: boolean;
  onUpgradeGoogle: () => Promise<void>;
  onSave: (input: {
    name: string;
    email?: string;
    avatarFile?: File;
    coverFile?: File;
    clearCover?: boolean;
  }) => Promise<void>;
  onClose: () => void;
  onOpenSettings: () => void;
}) {
  const [nameInput, setNameInput] = useState(initialName);
  const [emailInput, setEmailInput] = useState(initialEmail);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [clearCoverFlag, setClearCoverFlag] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [onClose, avatarPreview, coverPreview]);

  const handleFile = (kind: "avatar" | "cover", file?: File) => {
    if (!file) return;
    if (file.type && !file.type.startsWith("image/")) {
      toast.error("اختر صورة صالحة");
      return;
    }
    if (file.size > 15_728_640) {
      toast.error("حجم الصورة لازم يكون أقل من 15 ميغابايت");
      return;
    }
    if (kind === "avatar") {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    } else {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
      setClearCoverFlag(false);
      setCoverFile(file);
      setCoverPreview(URL.createObjectURL(file));
    }
  };

  const activeCoverDisplay = clearCoverFlag ? undefined : (coverPreview ?? initialCoverSrc);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="تعديل الملف الشخصي"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="surface max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-4 sm:rounded-3xl sm:p-5 animate-rise">
        <div className="flex items-center justify-between gap-2 pb-3">
          <h2 className="text-base font-extrabold text-foreground">تعديل الملف الشخصي</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-9 place-items-center rounded-xl bg-muted text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Cover & Avatar Editor */}
        <div className="overflow-hidden rounded-2xl border border-border">
          <div className="relative aspect-[16/7] w-full bg-gradient-to-br from-primary/20 via-secondary to-accent/25">
            {activeCoverDisplay ? (
              <img
                src={activeCoverDisplay}
                alt="معاينة الغلاف"
                className="size-full object-cover"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="hero-stripes size-full opacity-80" />
            )}
            <div className="absolute left-2.5 top-2.5 flex gap-1.5">
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-black/65 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur-sm transition hover:bg-black/80">
                <ImagePlus className="size-3.5" />
                <span>تغيير الغلاف</span>
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    handleFile("cover", e.target.files?.[0]);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
              {activeCoverDisplay && (
                <button
                  type="button"
                  onClick={() => {
                    if (coverPreview) URL.revokeObjectURL(coverPreview);
                    setCoverFile(null);
                    setCoverPreview(null);
                    setClearCoverFlag(true);
                  }}
                  aria-label="حذف الغلاف"
                  className="grid size-8 place-items-center rounded-xl bg-red-600/85 text-white hover:bg-red-600"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 bg-card px-3.5 pb-3.5">
            <label className="-mt-9 flex cursor-pointer items-end gap-3">
              <span className="relative block rounded-full ring-4 ring-card">
                <UserAvatar
                  src={avatarPreview ?? initialAvatarSrc}
                  name={nameInput || initialName}
                  className="size-20"
                />
                <span className="absolute -bottom-0.5 -left-0.5 grid size-7 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
                  <Camera className="size-3.5" />
                </span>
              </span>
              <span className="pb-1.5 text-xs font-bold text-primary">تغيير الصورة الشخصية</span>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  handleFile("avatar", e.target.files?.[0]);
                  e.currentTarget.value = "";
                }}
              />
            </label>
          </div>
        </div>

        <label className="mt-4 block text-xs font-semibold text-muted-foreground" htmlFor="prof-name">
          الاسم الكامل
        </label>
        <input
          id="prof-name"
          value={nameInput}
          maxLength={40}
          onChange={(e) => setNameInput(e.target.value)}
          className="mt-1.5 h-11 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-primary"
        />

        <p className="mt-2 text-[11px] text-muted-foreground">
          لضمان خصوصيتك وأمان حسابك، لا يُعرض البريد الإلكتروني داخل نافذة التعديل.
        </p>

        {!isGoogle && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void onUpgradeGoogle()}
            className="mt-3.5 flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-google-border bg-google text-xs font-bold text-google-foreground transition hover:opacity-95"
          >
            <GoogleMark />
            <span>ربط بحساب Google للمزامنة الدائمة</span>
          </button>
        )}

        <div className="mt-4 flex items-center gap-2">
          <Button
            type="button"
            disabled={busy}
            className="h-11 flex-1 rounded-xl text-xs font-bold"
            onClick={async () => {
              if (!nameInput.trim()) {
                toast.error("اكتب اسمك");
                return;
              }
              setBusy(true);
              try {
                await onSave({
                  name: nameInput,
                  email: emailInput,
                  avatarFile: avatarFile ?? undefined,
                  coverFile: coverFile ?? undefined,
                  clearCover: clearCoverFlag,
                });
                toast.success("تم تحديث الملف الشخصي");
                onClose();
              } catch (err) {
                toast.error(sanitizeUserFacingErrorAr(err, "تعذّر الحفظ"));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy && <LoaderCircle className="size-4 animate-spin" />}
            <span>حفظ التعديلات</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onOpenSettings}
            className="h-11 rounded-xl px-4 text-xs font-bold"
          >
            خيارات الحساب
          </Button>
        </div>
      </div>
    </div>
  );
}
