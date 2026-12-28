import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  ArrowLeftRight,
  Bone,
  BookmarkCheck,
  BookMarked,
  BookOpen,
  Box,
  CalendarCheck,
  Camera,
  ChevronLeft,
  Compass,
  Crown,
  Film,
  Flame,
  GitCompare,
  GraduationCap,
  Hand,
  Headphones,
  Keyboard,
  Languages,
  Lightbulb,
  Lock,
  MapPin,
  MessageSquare,
  MessagesSquare,
  Mic,
  PenTool,
  Radio,
  RotateCcw,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Smile,
  Sparkles,
  SpellCheck,
  Star,
  Swords,
  Target,
  Trophy,
  UserRound,
  Volume2,
  Wrench,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Suspense } from "react";
import { assetUrl } from "../lib/assetUrl";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import { lazyWithRetry } from "../lib/lazyRetry";
import { FeaturedSpotlightCard } from "../components/FeaturedSpotlightCard";
import { LearnPracticeHub } from "../components/LearnPracticeHub";
import { PersonalTasksCard } from "../components/PersonalTasksCard";
import { Goals } from "../components/Goals";

const LazyCustomizationSheet = lazyWithRetry(() =>
  import("../components/CustomizationSheet").then((m) => ({ default: m.CustomizationSheet })),
);
import { AudioCover } from "../components/AudioCover";
import { DailyStudyPlanCard } from "../components/DailyStudyPlanCard";
import { GreetingsHeroCarousel } from "../components/GreetingsHeroCarousel";
import { Icon3D, TileIcon3D } from "../components/Icon3D";
import { BroadcastNoticeBanner } from "../components/BroadcastNoticeBanner";
import { NotificationsBell } from "../components/NotificationsBell";
import { CorePathStepsCard } from "../components/CorePathStepsCard";
import { NovaMoreFeaturesShowcase } from "../components/NovaMoreFeaturesShowcase";
import { PodcastCapsulePlayer } from "../components/PodcastCapsulePlayer";
import { StoryCapsulePlayer } from "../components/StoryCapsulePlayer";
import { StoryCover } from "../components/StoryCover";
import { StudioHomeHero } from "../components/StudioHomeHeroes";
import { SpecialtyIcon3D } from "../components/TactileIcon3D";
import { FasAvatarBadge } from "../components/NovaCatMascot";
import { NiRobot } from "../components/NiRobot";
import { PathBuddyCompanion } from "../components/PathBuddyCompanion";
import { UserAvatar } from "../components/UserAvatar";
import { useAppUserStats } from "../lib/analytics";
import { useAuth } from "../lib/auth";
import { useDevUserPreview, useNirPassVisibility } from "../lib/communityStories";
import { useLevelProgress } from "../lib/levelSystem";
import {
  getFeatureRuleForPath,
  getRequiredLevelForPath,
  isRuleUnlockedWithOverrides,
  useUserFeatureOverrides,
} from "../lib/levelUnlocks";
import {
  DEFAULT_MEDICAL_SPECIALTIES,
  getLocalizedDomainLabel,
  getLocalizedSpecialtyName,
} from "../lib/medicalIcons";
import {
  openNiChat,
  readNiHidden,
  subscribeNiVisibility,
  writeNiHidden,
} from "../lib/niCompanion";
import { getCompletedStages, getLocalizedCefrLevel, parseNode, usePathProgress } from "../lib/path";
import { STORY_PATH_KEY_COST, useStoryPathState } from "../lib/storyPath";
import {
  getHomeDesignPreset,
  HOME_GROUP_LABELS,
  isStudioAppDesign,
  useCustomization,
  type HomeDesignPresetId,
  type HomeGroupId,
  type HomeItemId,
} from "../lib/customization";
import { usePlacementResult } from "../lib/placement";
import { useNirPass } from "../lib/nirPass";
import { useGoals } from "../lib/goals";
import {
  getLangInfo,
  getLocalizedLangName,
  getLocalizedStarterMeaning,
  usePrefs,
} from "../lib/prefs";
import { medicalSpecialtiesQuery, podcastsListQuery, storiesQuery } from "../lib/queries";
import {
  formatLeaderboardHours,
  useRealStudyMinuteSummary,
  useRealStudyTrackerState,
} from "../lib/realStudyTracker";
import { useReviewStore, useTodayStudiedStore } from "../lib/reviewStore";
import { prefetchRoute } from "../lib/routePrefetch";
import { useActiveSpecialty } from "../lib/activeSpecialty";
import { computeConsecutiveStreak, readActivityDays } from "../lib/studyActivity";
import { getUiLangInfo } from "../lib/uiLanguages";
import { cn, runWithViewTransition } from "../lib/utils";
import { HowToUseButton } from "../components/SectionHowToUseGuide";

type HomeTabId = "stories" | "learn" | "school" | "vocab" | "sentences" | "routine" | "top300";

const HOME_TABS: Array<{ id: HomeTabId; label: string }> = [
  { id: "stories", label: "القصص" },
  { id: "learn", label: "تعلّم" },
  { id: "school", label: "المناهج (22 دولة)" },
  { id: "vocab", label: "المفردات" },
  { id: "sentences", label: "الجمل" },
  { id: "routine", label: "المهام" },
  { id: "top300", label: "التوب ١٠٠" },
];

const QUICK_ARAB_COUNTRIES = [
  { id: "iq", flag: "🇮🇶", nameAr: "العراق" },
  { id: "sa", flag: "🇸🇦", nameAr: "السعودية" },
  { id: "eg", flag: "🇪🇬", nameAr: "مصر" },
  { id: "ae", flag: "🇦🇪", nameAr: "الإمارات" },
  { id: "jo", flag: "🇯🇴", nameAr: "الأردن" },
  { id: "kw", flag: "🇰🇼", nameAr: "الكويت" },
  { id: "ma", flag: "🇲🇦", nameAr: "المغرب" },
  { id: "dz", flag: "🇩🇿", nameAr: "الجزائر" },
] as const;

function formatDailyHoursNumeric(seconds: number | null): string {
  const safeSec = Math.max(0, Math.floor(seconds ?? 0));
  const hours = safeSec / 3600;
  return hours.toLocaleString("en-US", {
    minimumFractionDigits: hours >= 100 ? 0 : 1,
    maximumFractionDigits: hours >= 100 ? 0 : 1,
  });
}

function getTimeGreetingAr(): string {
  const h = new Date().getHours();
  if (h < 12) return "صباح الخير";
  if (h < 18) return "طاب يومك";
  return "مساء الخير";
}

export function HomePage() {
  const [prefs] = usePrefs();
  const { user, profile, signInWithGoogle } = useAuth();
  const { isRealDev, previewingAsUser, isDev, togglePreview } = useDevUserPreview(user);
  const { visible: showNirPass } = useNirPassVisibility(user);
  const { level: accountLevel } = useLevelProgress();
  const featureOverrides = useUserFeatureOverrides();
  const isLockedPath = (to: string) => {
    if (isDev) return false;
    const rule = getFeatureRuleForPath(to);
    return !isRuleUnlockedWithOverrides(rule?.id ?? null, accountLevel, rule?.requiredLevel ?? 1, featureOverrides);
  };
  const langInfo = getLangInfo(prefs.active);
  const uiLangInfo = getUiLangInfo(prefs.uiLang);
  const { progress } = usePathProgress(prefs.active);
  const { dueCount, totalCount } = useReviewStore(prefs.active);
  const { todayTotalCount, todayUnreviewedCount } = useTodayStudiedStore(prefs.active);
  const placementResult = usePlacementResult(prefs.active);
  const studyTracker = useRealStudyMinuteSummary();
  const appStats = useAppUserStats();
  const { customization } = useCustomization();
  const [activeTab, setActiveTab] = useState<HomeTabId>("stories");
  const [niHidden, setNiHidden] = useState(() => readNiHidden());
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [nirComingSoonOpen, setNirComingSoonOpen] = useState(false);
  const [factIdx, setFactIdx] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(() =>
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches),
  );

  const designId: HomeDesignPresetId = customization.homeLayout.designId ?? "nova";
  const activeDesignMeta = getHomeDesignPreset(designId);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduceMotion(mq.matches);
    onChange();
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    return subscribeNiVisibility(setNiHidden);
  }, []);

  const currentNode = Math.min(progress.next, 935);
  const nodeInfo = parseNode(currentNode);
  const levelInfo = getLocalizedCefrLevel(nodeInfo.level, prefs.uiLang);
  const activeLangName = getLocalizedLangName(prefs.active, prefs.uiLang);
  const levelDone = Math.max(0, Math.min(156, progress.next - nodeInfo.level * 156));
  const levelPct = Math.round((levelDone / 156) * 100);
  const started = progress.next > 0;
  const completedStages = getCompletedStages(progress);
  const learnedWordsCount = completedStages.length * 10;
  const todayMinutes = studyTracker.todayMinutes;
  const hasWallpaper = Boolean(customization.wallpaper.dataUrl);
  const goals = useGoals(prefs.active);
  const activityStreak = useMemo(
    () => computeConsecutiveStreak(readActivityDays(prefs.active)),
    [prefs.active],
  );

  const userPathLevel = Math.max(0, Math.min(5, nodeInfo.level));
  const storiesLevelQ = useQuery(storiesQuery(prefs.active, userPathLevel, ""));
  const storiesFallbackQ = useQuery({
    ...storiesQuery(prefs.active, -1, ""),
    enabled: !storiesLevelQ.isPending && (storiesLevelQ.data?.length ?? 0) === 0,
  });
  const storiesQ =
    (storiesLevelQ.data?.length ?? 0) > 0 || storiesLevelQ.isPending
      ? storiesLevelQ
      : storiesFallbackQ;
  const featuredStories = useMemo(
    () => (storiesQ.data ?? []).slice(0, 14),
    [storiesQ.data],
  );
  const { unlockedSet: storyUnlockedSet, progressByStory: storyProgressById } =
    useStoryPathState(prefs.active);

  const [activeSpecialtyId] = useActiveSpecialty(prefs.active);
  const activeSpecialtyMetaQ = useQuery({
    ...medicalSpecialtiesQuery("all", prefs.active, prefs.uiLang),
    enabled: Boolean(activeSpecialtyId),
  });
  const activeSpecialtyMeta = activeSpecialtyId
    ? (activeSpecialtyMetaQ.data ?? []).find((s) => s.id === activeSpecialtyId)
    : undefined;

  const podcastsLevelQ = useQuery({
    ...podcastsListQuery(userPathLevel, "", 0, 30, prefs.active, prefs.uiLang),
    enabled: designId === "nova",
  });
  const podcastsFallbackQ = useQuery({
    ...podcastsListQuery(-1, "", 0, 30, prefs.active, prefs.uiLang),
    enabled:
      designId === "nova" &&
      !podcastsLevelQ.isPending &&
      (podcastsLevelQ.data?.items?.length ?? 0) === 0,
  });
  const podcastsQ =
    (podcastsLevelQ.data?.items?.length ?? 0) > 0 || podcastsLevelQ.isPending
      ? podcastsLevelQ
      : podcastsFallbackQ;
  const podcastPool = useMemo(
    () => podcastsQ.data?.items ?? [],
    [podcastsQ.data?.items],
  );
  const featuredPodcasts = useMemo(
    () => podcastPool.slice(0, 10),
    [podcastPool],
  );

  const COMING_SOON_ITEM_IDS = useMemo(
    () => (isDev ? new Set<HomeItemId>() : new Set<HomeItemId>(["translate", "ai_coach", "ni_na_call"])),
    [isDev],
  );

  const itemDefinitions = useMemo<
    Record<
      HomeItemId,
      {
        to?: string;
        icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
        title: string;
        sub: string;
        badge?: number;
        comingSoon?: boolean;
        onPress?: () => void;
      }
    >
  >(
    () => ({
      review_today: {
        to: "/review?mode=today",
        icon: CalendarCheck,
        title: "مراجعة ما درسته اليوم",
        sub:
          todayTotalCount > 0
            ? todayUnreviewedCount > 0
              ? `${todayUnreviewedCount} بانتظار المراجعة`
              : `راجعت ${todayTotalCount} عنصراً اليوم`
            : "كلمات وجمل دروسك اليوم",
        badge:
          todayUnreviewedCount > 0
            ? todayUnreviewedCount
            : todayTotalCount > 0
              ? todayTotalCount
              : undefined,
      },
      review_hard: {
        to: "/review",
        icon: Star,
        title: "مراجعة الكلمات الصعبة",
        sub:
          dueCount > 0
            ? `${dueCount} مستحقة للمراجعة`
            : totalCount > 0
              ? `${totalCount} محفوظة للمراجعة`
              : "أخطاء الدروس والكلمات الصعبة",
        badge: dueCount > 0 ? dueCount : undefined,
      },
      placement: {
        to: "/placement",
        icon: Compass,
        title: "اختبار تحديد المستوى",
        sub: placementResult
          ? `مستواك: ${placementResult.cefrCode} (${placementResult.levelName})`
          : "حدد مستواك A1–C2",
      },
      translate: isDev
        ? {
            to: "/translate",
            icon: Languages,
            title: "المترجم الشامل",
            sub: "صور، ملفات PDF، فيديو ونصوص",
          }
        : {
            icon: Languages,
            title: "المترجم الشامل",
            sub: "صور، ملفات PDF، فيديو ونصوص",
            comingSoon: true,
            onPress: () => toast.info("المترجم الشامل سيتوفر قريباً"),
          },
      vision_vocab: {
        to: "/specialties",
        icon: GraduationCap,
        title: "التخصصات المهنية والأكاديمية",
        sub: "مصطلحات الطب والهندسة والتقنية والأعمال",
      },
      guide: {
        to: "/guide",
        icon: Compass,
        title: "دلّيني · دليل التائهين",
        sub: "شرح كل قسم وزر وميزة بالتطبيق خطوة بخطوة",
      },
      level_zero: {
        to: "/level-zero",
        icon: Box,
        title: "المستوى صفر (اختياري)",
        sub: "من أول حرف للمبتدئين",
      },
      words: {
        to: "/words",
        icon: Smartphone,
        title: "القاموس",
        sub: "أكثر من 25,000 كلمة",
      },
      sentences: {
        to: "/sentences",
        icon: MessageSquare,
        title: "الجمل",
        sub: "15,000 جملة بكل المستويات",
      },
      grammar: {
        to: "/grammar",
        icon: BookMarked,
        title: "القواعد الشاملة",
        sub: "قواعد اللغة واللفظ والكلام (A1–C2)",
      },
      tracing: {
        to: "/tracing",
        icon: PenTool,
        title: "التدريب على الخط والتتبع",
        sub: "تتبع الحروف والكلمات",
      },
      spelling: {
        to: "/spelling",
        icon: SpellCheck,
        title: "التدريب على الإملاء",
        sub: "إملاء فوري بالكيبورد واليد",
      },
      stories: {
        to: "/stories",
        icon: BookOpen,
        title: "القصص والروايات",
        sub: "قصص متدرجة (صفر · A1–C2) وروايات بالصوت",
      },
      listening: {
        to: "/listening",
        icon: Volume2,
        title: "إستماع",
        sub: "50 مقطع محادثة يومية",
      },
      podcasts: {
        to: "/podcasts",
        icon: Radio,
        title: "البودكاست الصوتي",
        sub: "180 حلقة صوتية (A1–C2)",
      },
      cartoons: {
        to: "/cartoons",
        icon: Film,
        title: "المقاطع الكرتونية",
        sub: "كرتونات عالمية 3–5 دقائق · كل دقيقة مشهد",
      },
      ai_coach: isDev
        ? {
            to: "/ai-coach",
            icon: Sparkles,
            title: "المعلم الذكي للقراءة",
            sub: "قراءة صوتية وتصحيح نطق",
          }
        : {
            icon: Sparkles,
            title: "المعلم الذكي للقراءة",
            sub: "قراءة صوتية وتصحيح نطق",
            comingSoon: true,
            onPress: () => toast.info("المعلم الذكي سيتوفر قريباً"),
          },
      ni_na_call: isDev
        ? {
            to: "/ni-na-call",
            icon: Headphones,
            title: "حوار مع Ni, NA",
            sub: "مكالمة تعليمية أو ونسة صوتية",
          }
        : {
            icon: Headphones,
            title: "حوار مع Ni, NA",
            sub: "مكالمة تعليمية أو ونسة صوتية",
            comingSoon: true,
            onPress: () => toast.info("المكالمة الصوتية ستتوفر قريباً"),
          },
      anatomy: {
        to: "/anatomy",
        icon: Bone,
        title: "التشريح ثلاثي الأبعاد",
        sub: "العظام والعضلات والأعصاب 3D",
      },
      school: {
        to: "/school",
        icon: GraduationCap,
        title: "المناهج الدراسية العربية",
        sub: "22 دولة عربية · كل الصفوف واللغات",
      },
      kids: {
        to: "/kids",
        icon: Smile,
        title: "علّم طفلك",
        sub: "حروف وكلمات وقصص للأطفال",
      },
      sign_language: {
        to: "/sign-language",
        icon: Hand,
        title: "لغة الإشارة الشاملة",
        sub: "الأبجدية والإشارات اليومية",
      },
    }),
    [todayTotalCount, todayUnreviewedCount, dueCount, totalCount, placementResult, isDev],
  );

  const visibleBlocks = useMemo(() => {
    const hidden = new Set(customization.homeLayout.hiddenSections);
    return customization.homeLayout.sectionOrder.filter((id) => !hidden.has(id));
  }, [customization.homeLayout.hiddenSections, customization.homeLayout.sectionOrder]);

  const isEnglishLang = prefs.active === "en" || prefs.active === "en-gb";
  const nirPass = useNirPass();

  const hiddenItemSet = useMemo(() => {
    const s = new Set(customization.homeLayout.hiddenItems);
    s.add("anatomy");
    if (!isEnglishLang) {
      s.add("school");
    }
    return s;
  }, [customization.homeLayout.hiddenItems, isEnglishLang]);

  const renderItemsCollection = (
    items: Array<{
      id: string;
      to?: string;
      icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
      title: string;
      sub?: string;
      badge?: number;
      comingSoon?: boolean;
      onPress?: () => void;
    }>,
    layoutHint: "group" | "everyday",
    groupId?: HomeGroupId,
  ) => {
    // === 8 Flagship Full-App Studio Designs ===
    if (designId === "raycast") {
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {items.map((def, idx) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              indexNum={idx + 1}
              variant="raycast"
            />
          ))}
        </div>
      );
    }

    if (designId === "stripe") {
      return (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {items.map((def, idx) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              indexNum={idx + 1}
              variant="stripe"
            />
          ))}
        </div>
      );
    }

    if (designId === "cupertino") {
      return (
        <div className="surface divide-y divide-border/70 overflow-hidden rounded-[22px]">
          {items.map((def) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              variant="cupertino"
            />
          ))}
        </div>
      );
    }

    if (designId === "duolingo") {
      return (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {items.map((def, idx) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              indexNum={idx + 1}
              variant="duolingo"
            />
          ))}
        </div>
      );
    }

    if (designId === "linear") {
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {items.map((def, idx) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              indexNum={idx + 1}
              variant="linear"
            />
          ))}
        </div>
      );
    }

    if (designId === "notion") {
      return (
        <div className="divide-y divide-border border-y border-border">
          {items.map((def) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              variant="notion"
            />
          ))}
        </div>
      );
    }

    if (designId === "spotify") {
      return (
        <div className="no-scrollbar flex snap-x gap-3 overflow-x-auto pb-1.5">
          {items.map((def, idx) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              indexNum={idx + 1}
              variant="spotify"
            />
          ))}
        </div>
      );
    }

    if (designId === "airbnb") {
      return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((def, idx) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              indexNum={idx + 1}
              variant="airbnb"
            />
          ))}
        </div>
      );
    }

    if (designId === "classic") {
      return (
        <div
          className={cn(
            "surface divide-y divide-border overflow-hidden rounded-2xl",
            hasWallpaper && layoutHint === "everyday" && "bg-card/88 backdrop-blur-md",
          )}
        >
          {items.map((def) => (
            <SectionRow
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
            />
          ))}
        </div>
      );
    }

    if (designId === "bento") {
      return (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {items.map((def, idx) => {
            const featured = idx === 0 && items.length % 2 === 1;
            return (
              <HomeTileCard
                key={def.id}
                to={def.to}
                icon={def.icon}
                title={def.title}
                sub={def.sub}
                badge={def.badge}
                comingSoon={def.comingSoon}
                onPress={def.onPress}
                variant={featured ? "bento-wide" : "bento"}
              />
            );
          })}
        </div>
      );
    }

    if (designId === "tiles") {
      return (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((def) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              variant="tiles"
            />
          ))}
        </div>
      );
    }

    if (designId === "compact") {
      return (
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {items.map((def) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              variant="compact"
            />
          ))}
        </div>
      );
    }

    if (designId === "focus") {
      return (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((def) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              variant="focus"
            />
          ))}
        </div>
      );
    }

    if (designId === "dock") {
      return (
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
          {items.map((def) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              variant="dock"
            />
          ))}
        </div>
      );
    }

    if (designId === "magazine") {
      return (
        <div className="grid grid-cols-2 gap-2.5">
          {items.map((def, idx) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              indexNum={idx + 1}
              variant={idx === 0 ? "magazine-lead" : "magazine-item"}
            />
          ))}
        </div>
      );
    }

    if (designId === "capsule") {
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {items.map((def) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              variant="capsule"
            />
          ))}
        </div>
      );
    }

    if (designId === "dashboard") {
      return (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {items.map((def, idx) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              indexNum={idx + 1}
              variant="dashboard"
            />
          ))}
        </div>
      );
    }

    if (designId === "showcase") {
      return (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((def) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              variant="showcase"
            />
          ))}
        </div>
      );
    }

    if (designId === "minimal") {
      return (
        <div className="divide-y divide-border/60 border-t border-b border-border/60">
          {items.map((def) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              variant="minimal"
            />
          ))}
        </div>
      );
    }

    // editorial
    const useShelf =
      layoutHint === "everyday" || groupId === "start" || groupId === "media";
    if (useShelf) {
      return (
        <div className="no-scrollbar flex snap-x gap-2.5 overflow-x-auto pb-1.5">
          {items.map((def) => (
            <HomeTileCard
              key={def.id}
              to={def.to}
              icon={def.icon}
              title={def.title}
              sub={def.sub}
              badge={def.badge}
              comingSoon={def.comingSoon}
              onPress={def.onPress}
              variant="editorial-shelf"
            />
          ))}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items.map((def) => (
          <HomeTileCard
            key={def.id}
            to={def.to}
            icon={def.icon}
            title={def.title}
            sub={def.sub}
            badge={def.badge}
            comingSoon={def.comingSoon}
            onPress={def.onPress}
            variant="editorial-box"
          />
        ))}
      </div>
    );
  };

  const renderGroupSection = (groupId: HomeGroupId) => {
    const itemIds = (customization.homeLayout.groupItems[groupId] ?? []).filter(
      (id) => !hiddenItemSet.has(id) && !COMING_SOON_ITEM_IDS.has(id),
    );
    if (itemIds.length === 0) return null;

    const resolvedItems = itemIds
      .map((itemId) => {
        const def = itemDefinitions[itemId];
        return def ? { id: itemId, ...def } : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    return (
      <section key={`group:${groupId}`}>
        <h2
          className={cn(
            "mb-2 inline-block px-2 py-0.5 text-xs font-semibold text-muted-foreground",
            (designId === "focus" ||
              designId === "magazine" ||
              designId === "showcase" ||
              designId === "stripe" ||
              designId === "cupertino" ||
              designId === "duolingo" ||
              designId === "spotify" ||
              designId === "airbnb") &&
              "px-1 text-[15px] font-bold text-foreground",
            designId === "notion" &&
              "studio-serif mb-2.5 px-0 text-lg font-bold text-foreground",
            (designId === "linear" || designId === "raycast") &&
              "px-0.5 font-display text-[11px] font-semibold tracking-wider text-muted-foreground",
            designId === "minimal" &&
              "px-0 text-[11px] font-semibold tracking-wide text-muted-foreground",
            hasWallpaper && "rounded-full bg-background/80 backdrop-blur-sm text-foreground",
          )}
        >
          {HOME_GROUP_LABELS[groupId]}
        </h2>
        {renderItemsCollection(resolvedItems, "group", groupId)}
      </section>
    );
  };

  const renderQuickTabsBlock = () => (
    <div key="quickTabs" className="mt-4">
      <nav
        aria-label="أقسام سريعة"
        className={cn(
          "no-scrollbar flex items-center gap-5 overflow-x-auto border-b border-border px-2",
          hasWallpaper && "rounded-t-2xl bg-background/80 pt-1.5 backdrop-blur-sm",
        )}
      >
        {HOME_TABS.filter((t) => isEnglishLang || t.id !== "school").map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => runWithViewTransition(() => setActiveTab(t.id))}
              aria-pressed={isActive}
              className={cn(
                "relative shrink-0 whitespace-nowrap pb-2.5 pt-1 text-[13px] transition-colors",
                isActive
                  ? "font-bold text-foreground"
                  : "font-medium text-muted-foreground hover:text-foreground",
              )}
            >
              <span>{t.label}</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-foreground"
                />
              )}
            </button>
          );
        })}
      </nav>

      <section className="mt-3.5">
        {activeTab === "stories" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-1 pt-0.5">
              <Link
                to="/stories"
                className="text-xs font-bold text-foreground transition hover:text-primary whitespace-nowrap"
              >
                مكتبة القصص والروايات
              </Link>
              <Link
                to="/stories"
                className="text-[11px] font-semibold text-primary hover:underline whitespace-nowrap shrink-0"
              >
                عرض الكل
              </Link>
            </div>

            {storiesQ.isPending ? (
              <div className="flex gap-2.5 overflow-hidden">
                {[0, 1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-[130px] w-[98px] shrink-0 animate-pulse rounded-xl bg-muted sm:h-[144px] sm:w-[108px]"
                  />
                ))}
              </div>
            ) : featuredStories.length > 0 ? (
              <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
                {featuredStories.map((story) => {
                  const isUnlocked =
                    isDev ||
                    storyUnlockedSet.has(story.id) ||
                    Boolean(storyProgressById[story.id]);
                  return (
                    <Link
                      key={story.id}
                      to={`/story/${story.id}`}
                      className="group relative shrink-0 transition active:scale-[0.98]"
                    >
                      <StoryCover
                        id={story.id}
                        title={story.title}
                        level={story.level}
                        alt={story.arabicTitle}
                        lang={prefs.active}
                        wordCount={story.wordCount}
                        parts={story.parts}
                        variant="card"
                        size="sm"
                        className={cn(
                          "w-[98px] transition-transform duration-200 group-hover:scale-[1.015] sm:w-[108px]",
                          !isUnlocked && "brightness-[0.72] saturate-[0.55]",
                        )}
                      />
                      {!isUnlocked && (
                        <span
                          aria-label={`مقفولة (${STORY_PATH_KEY_COST} مفاتيح)`}
                          className="pointer-events-none absolute right-1.5 top-1.5 z-20 inline-flex items-center gap-0.5 rounded-full bg-[#3A2212]/90 px-1.5 py-0.5 text-[9.5px] font-bold text-[#FAF6EE] shadow-sm"
                        >
                          <Lock className="size-2.5" />
                          <span>{STORY_PATH_KEY_COST}</span>
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ) : (
              <Link
                to="/stories"
                className="surface flex items-center justify-between rounded-2xl px-4 py-4 transition hover:bg-muted/40"
              >
                <div>
                  <p className="text-sm font-bold">القصص والروايات</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">اقرأ واستمع مع المعنى</p>
                </div>
                <ArrowLeft className="size-4 text-muted-foreground" />
              </Link>
            )}
          </div>
        )}

        {activeTab === "learn" && (
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/oxford-path"
              className="surface flex items-center justify-between gap-2 rounded-2xl border-primary/40 bg-primary/[0.04] px-3 py-3 transition active:scale-[0.99]"
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] font-semibold text-primary">A1 – B2 · الرئيسي</p>
                <p className="mt-0.5 truncate text-xs font-bold sm:text-sm">مسار أوكسفورد</p>
                <p className="mt-0.5 truncate text-[10px] text-muted-foreground sm:text-[11px]">
                  5000 كلمة · مفتوح بالكامل
                </p>
              </div>
              <ArrowLeft className="size-3.5 shrink-0 text-primary" />
            </Link>
            <Link
              to="/learn"
              className="surface flex items-center justify-between gap-2 rounded-2xl px-3 py-3 transition active:scale-[0.99]"
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-muted-foreground">
                  {levelInfo.code} · {levelInfo.name}
                </p>
                <p className="mt-0.5 truncate text-xs font-bold sm:text-sm">مسار التعلّم</p>
                <p className="mt-0.5 truncate text-[10px] text-muted-foreground sm:text-[11px]">
                  {nodeInfo.kind === "stage"
                    ? `المرحلة ${nodeInfo.number}`
                    : `المراجعة ${nodeInfo.number}`}{" "}
                  · مسار منفصل
                </p>
              </div>
              <ArrowLeft className="size-3.5 shrink-0 text-muted-foreground" />
            </Link>
            <Link
              to={activeSpecialtyId ? `/medical/${encodeURIComponent(activeSpecialtyId)}` : "/medical"}
              className="surface flex items-center justify-between gap-2 rounded-2xl px-3 py-3 transition active:scale-[0.99]"
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-muted-foreground">
                  {activeSpecialtyMeta ? "تخصصك المختار" : "اختياري"}
                </p>
                <p className="mt-0.5 truncate text-xs font-bold sm:text-sm">
                  {activeSpecialtyMeta ? `مسار ${activeSpecialtyMeta.nameAr}` : "مسار التخصص"}
                </p>
                <p className="mt-0.5 truncate text-[10px] text-muted-foreground sm:text-[11px]">
                  {activeSpecialtyMeta ? "متابعة دروس تخصصك" : "اختر تخصصك إن رغبت"}
                </p>
              </div>
              <ArrowLeft className="size-3.5 shrink-0 text-muted-foreground" />
            </Link>
            <Link
              to="/grammar"
              className="surface flex items-center justify-between gap-2 rounded-2xl px-3 py-3 transition active:scale-[0.99]"
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-muted-foreground">A1 – C2</p>
                <p className="mt-0.5 truncate text-xs font-bold sm:text-sm">القواعد الشاملة</p>
                <p className="mt-0.5 truncate text-[10px] text-muted-foreground sm:text-[11px]">
                  قواعد اللغة · اللفظ · الكلام
                </p>
              </div>
              <ArrowLeft className="size-3.5 shrink-0 text-muted-foreground" />
            </Link>
            {isEnglishLang && (
              <Link
                to="/school"
                onMouseEnter={() => prefetchRoute("/school")}
                onTouchStart={() => prefetchRoute("/school")}
                className="surface flex items-center justify-between gap-2 rounded-2xl px-3 py-3 transition active:scale-[0.99]"
              >
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-medium text-primary">22 دولة عربية</p>
                  <p className="mt-0.5 truncate text-xs font-bold sm:text-sm">المناهج الدراسية</p>
                  <p className="mt-0.5 truncate text-[10px] text-muted-foreground sm:text-[11px]">
                    العراق والدول العربية · كل الصفوف
                  </p>
                </div>
                <ArrowLeft className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
            )}
            <Link
              to={showNirPass ? "/nir-pass" : "#"}
              onClick={(e) => {
                if (!showNirPass) {
                  e.preventDefault();
                  setNirComingSoonOpen(true);
                }
              }}
              onMouseEnter={() => {
                if (showNirPass) prefetchRoute("/nir-pass");
              }}
              className="surface flex items-center justify-between gap-2 rounded-2xl px-3 py-3 transition active:scale-[0.99]"
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-reward tabular-nums">
                  {!showNirPass
                    ? "قريباً"
                    : nirPass.claimableCount > 0
                      ? `${nirPass.claimableCount} جائزة جاهزة`
                      : nirPass.claimableMissionsCount > 0
                        ? `${nirPass.claimableMissionsCount} مهمة مكتملة`
                        : `المحطة ${nirPass.currentTier}/30`}
                </p>
                <p className="mt-0.5 truncate text-xs font-bold sm:text-sm">نير باس المجاني</p>
                <p className="mt-0.5 truncate text-[10px] text-muted-foreground sm:text-[11px]">
                  {showNirPass ? "30 محطة · جوائز الموسم" : "الموسم الأول · ترقّب الإطلاق"}
                </p>
              </div>
              <ArrowLeft className="size-3.5 shrink-0 text-muted-foreground" />
            </Link>
          </div>
        )}

        {activeTab === "school" && isEnglishLang && (
          <div className="space-y-2.5">
            <Link
              to="/school"
              onMouseEnter={() => prefetchRoute("/school")}
              onTouchStart={() => prefetchRoute("/school")}
              className="surface flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 transition hover:bg-muted/40 active:scale-[0.99]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
                  <GraduationCap className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-foreground">
                    المناهج الدراسية لجميع الدول العربية (22 دولة)
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">
                    الابتدائي والمتوسط والإعدادي · دروس، إنشاءات، قطع، وأنشطة لكل اللغات
                  </p>
                </div>
              </div>
              <ArrowLeft className="size-4 shrink-0 text-muted-foreground" />
            </Link>
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-4">
              {QUICK_ARAB_COUNTRIES.map((c) => (
                <Link
                  key={c.id}
                  to={`/school?country=${c.id}`}
                  className="surface flex items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold text-foreground transition hover:bg-muted/50 active:scale-95"
                >
                  <span aria-hidden="true">{c.flag}</span>
                  <span className="truncate">{c.nameAr}</span>
                </Link>
              ))}
            </div>
            <Link
              to="/school"
              className="block text-center text-[11px] font-semibold text-primary hover:underline"
            >
              عرض جميع الـ 22 دولة عربية والصفوف الدراسية
            </Link>
          </div>
        )}

        {activeTab === "vocab" && (
          <div className="space-y-2.5">
            <WordOfMoment
              key={langInfo.code}
              words={langInfo.words}
              native={langInfo.native}
              uiLang={prefs.uiLang}
            />
            <Link
              to="/words"
              className="surface flex items-center justify-between rounded-2xl px-4 py-3.5 transition active:scale-[0.99]"
            >
              <div>
                <p className="text-sm font-bold">القاموس الشامل</p>
                <p className="text-xs text-muted-foreground">أكثر من 25,000 كلمة بالنطق</p>
              </div>
              <ArrowLeft className="size-4 text-muted-foreground" />
            </Link>
            <Link
              to="/specialties"
              className="surface flex items-center justify-between rounded-2xl px-4 py-3.5 transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <GraduationCap className="size-4 text-primary shrink-0" />
                <div>
                  <p className="text-sm font-bold">التخصصات المهنية والأكاديمية</p>
                  <p className="text-xs text-muted-foreground">مصطلحات الطب والهندسة والتقنية والأعمال بدروس مركّزة</p>
                </div>
              </div>
              <ArrowLeft className="size-4 text-muted-foreground" />
            </Link>
            <Link
              to="/notebook"
              className="surface flex items-center justify-between rounded-2xl px-4 py-3.5 transition active:scale-[0.99]"
            >
              <div className="flex items-center gap-3">
                <BookmarkCheck className="size-4 text-primary shrink-0" />
                <div>
                  <p className="text-sm font-bold">دفتر كلماتي المحفوظة</p>
                  <p className="text-xs text-muted-foreground">كلماتك من القصص وملاحظاتك والبطاقات</p>
                </div>
              </div>
              <ArrowLeft className="size-4 text-muted-foreground" />
            </Link>
          </div>
        )}

        {activeTab === "sentences" && (
          <Link
            to="/sentences"
            className="surface flex items-center justify-between rounded-2xl px-4 py-4 transition active:scale-[0.99]"
          >
            <div>
              <p className="text-sm font-bold">مكتبة الجمل اليومية</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                15,000 جملة منطوقة (A1–C2)
              </p>
            </div>
            <ArrowLeft className="size-4 text-muted-foreground" />
          </Link>
        )}

        {activeTab === "routine" && <PersonalTasksCard />}

        {activeTab === "top300" && (
          <Top300HomeCard
            globalDailyUsageSeconds={appStats.dailyUsageSeconds}
            showGlobalUsage={isDev}
            onGoogleSignIn={signInWithGoogle}
          />
        )}
      </section>
    </div>
  );

  const everydayItems = useMemo(
    () => [
      {
        id: "verbs-lab",
        to: "/verbs-lab",
        icon: Flame,
        title: "مختبر الأفعال والأزمنة",
        sub: "كل الأفعال الشاذة وأزمنة وتصريف كل لغة",
      },
      {
        id: "survival",
        to: "/survival",
        icon: MessageSquare,
        title: "جمل مهمة يومية",
        sub: "1,000 جملة يومية بلغة تعلّمك",
      },
      {
        id: "confusables",
        to: "/confusables",
        icon: GitCompare,
        title: "المتشابهات والفروقات",
        sub: "أدق الفروقات في المعنى والنطق والإملاء",
      },
      {
        id: "dictation",
        to: "/dictation",
        icon: Keyboard,
        title: "إملاء الجمل السريع",
        sub: "استماع وكتابة أو ترتيب 1000 جملة",
      },
      {
        id: "places",
        to: "/places",
        icon: MapPin,
        title: "مفردات الأماكن",
        sub: "+12,900 مفردة · ~6,000 جملة في 20 مكاناً",
      },
      {
        id: "roleplay",
        to: "/roleplay",
        icon: MessagesSquare,
        title: "مواقف المحادثة ومقابلات العمل",
        sub: "30 موقفاً تفاعلياً · 256 سؤال مقابلة لكل اللغات",
      },
      {
        id: "idioms",
        to: "/idioms",
        icon: Sparkles,
        title: "التعابير الاصطلاحية ولغة الشارع",
        sub: "+440 تعبيراً عامياً واصطلاحياً لجميع اللغات",
      },
      {
        id: "sentence-builder",
        to: "/sentence-builder",
        icon: Wrench,
        title: "مصنع الجمل وأدوات الربط",
        sub: "1,800 جملة في 6 مستويات حسب قواعد كل لغة",
      },
    ],
    [],
  );

  const renderEverydaySection = () => (
    <section key="everyday" aria-label="أدوات التحدث اليومي" className="mt-6">
      <h2
        className={cn(
          "mb-2 inline-block px-2 py-0.5 text-xs font-semibold text-muted-foreground",
          (designId === "focus" ||
            designId === "magazine" ||
            designId === "showcase" ||
            designId === "stripe" ||
            designId === "cupertino" ||
            designId === "duolingo" ||
            designId === "spotify" ||
            designId === "airbnb") &&
            "px-1 text-[15px] font-bold text-foreground",
          designId === "notion" &&
            "studio-serif mb-2.5 px-0 text-lg font-bold text-foreground",
          (designId === "linear" || designId === "raycast") &&
            "px-0.5 font-display text-[11px] font-semibold tracking-wider text-muted-foreground",
          hasWallpaper && "rounded-full bg-background/80 backdrop-blur-sm text-foreground",
        )}
      >
        التحدث والأفعال اليومية
      </h2>
      {renderItemsCollection(everydayItems, "everyday")}
    </section>
  );

  const renderEntries: Array<
    | { kind: "single"; blockId: "quickTabs" | "goals" | "everyday" | "specialties" }
    | { kind: "groupGrid"; groups: HomeGroupId[] }
  > = [];

  for (const blockId of visibleBlocks) {
    if (blockId.startsWith("group:")) {
      const gid = blockId.replace("group:", "") as HomeGroupId;
      const last = renderEntries[renderEntries.length - 1];
      if (last && last.kind === "groupGrid") {
        last.groups.push(gid);
      } else {
        renderEntries.push({ kind: "groupGrid", groups: [gid] });
      }
    } else if (
      blockId === "quickTabs" ||
      blockId === "goals" ||
      blockId === "everyday" ||
      blockId === "specialties"
    ) {
      renderEntries.push({ kind: "single", blockId });
    }
  }

  if (designId === "nova") {
    const displayName = user ? (profile?.name?.trim() || "nearfa") : "nearfa";
    const initialLetter = (profile?.name?.[0] || "N").toUpperCase();
    const stageLabel =
      nodeInfo.kind === "stage" ? `المرحلة ${nodeInfo.number}` : `المراجعة ${nodeInfo.number}`;
    const wordPairs = langInfo.words.length > 0 ? langInfo.words : [["Pillow", "مخدة"] as [string, string]];
    const activePair = wordPairs[factIdx % wordPairs.length];
    const factMeaning = getLocalizedStarterMeaning(activePair[1], prefs.uiLang);

    const trackRight = [
      { num: "01", title: "القصص والروايات", to: "/stories", active: true, shift: "ps-1" },
      { num: "02", title: "القاموس", to: "/words", active: false, shift: "ps-5" },
      { num: "03", title: "الجمل", to: "/sentences", active: false, shift: "ps-1" },
    ];
    const trackLeft = [
      { num: "04", title: "القواعد", to: "/grammar", active: false, shift: "ps-5" },
      { num: "05", title: "لغة الإشارة", to: "/sign-language", active: false, shift: "ps-1" },
      { num: "06", title: "التخصصات", to: "/specialties", active: false, shift: "ps-5" },
    ];

    return (
      <main className="mx-auto min-h-screen w-full max-w-xl overflow-x-clip px-4 pb-24 pt-3 md:max-w-3xl lg:max-w-5xl lg:px-8">
        {/* 1. Minimal Top Header: User Avatar + Name | Compact Language Pill | Dev-Only Vouchers & Gems */}
        <header
          style={{ "--stagger-idx": 0 } as React.CSSProperties}
          className="stagger-in mb-4 flex items-center justify-between gap-2"
        >
          {/* User Photo & Name Only */}
          <Link
            to="/profile"
            onMouseEnter={() => prefetchRoute("/profile")}
            onTouchStart={() => prefetchRoute("/profile")}
            aria-label="الملف الشخصي"
            className="group flex min-w-0 items-center gap-2 transition active:scale-95"
          >
            <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full border border-[#9E6E46]/45 bg-[#4A3222] text-[#FAF6EE] shadow-sm transition group-hover:border-[#9E6E46]">
              {user && profile?.avatarSrc ? (
                <UserAvatar
                  src={profile.avatarSrc}
                  name={profile.name}
                  className="size-full rounded-full"
                />
              ) : (
                <span className="font-display text-sm font-extrabold">{initialLetter}</span>
              )}
            </span>
            <span className="truncate font-display text-[13.5px] font-extrabold text-[#3B2518]">
              {displayName}
            </span>
          </Link>

          {/* Compact Language + Dev/User Switcher + Vouchers & Gems */}
          <div className="flex shrink-0 items-center gap-1.5">
            {!niHidden && (
              <div className="pointer-events-none hidden items-center gap-1 sm:flex">
                <div data-na-home="true" aria-hidden="true" className="h-[26px] w-[34px]" />
                <div data-ni-home="true" aria-hidden="true" className="h-[26px] w-[34px]" />
              </div>
            )}

            {isRealDev && (
              <button
                type="button"
                onClick={() => {
                  const next = togglePreview();
                  toast.success(next ? "تم التحويل إلى نسخة المستخدم" : "تم الرجوع إلى نسخة المطوّر");
                }}
                aria-label={previewingAsUser ? "الرجوع لوضع المطوّر" : "معاينة نسخة المستخدم"}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[10.5px] font-extrabold shadow-xs transition active:scale-95 whitespace-nowrap",
                  previewingAsUser
                    ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                    : "border-[#9E6E46]/45 bg-[#FAF6EE] text-[#3B2518] hover:border-[#4A3222]",
                )}
              >
                <UserRound className="size-3" />
                <span>{previewingAsUser ? "للمطوّر" : "كمستخدم"}</span>
              </button>
            )}

            {isDev ? (
              <Link
                to="/store"
                onMouseEnter={() => prefetchRoute("/store")}
                aria-label="المتجر (للمطوّر فقط)"
                className="keep-cream-ink inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#9E6E46]/55 bg-[#F7F1E3] px-3 text-[11px] font-extrabold text-[#3B2518] shadow-xs transition hover:border-[#4A3222] active:scale-95 whitespace-nowrap"
              >
                <span aria-hidden="true" className="text-[12px] leading-none">
                  🛍️
                </span>
                <span>المتجر</span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => toast.info("قريباً · سيتم إطلاق المتجر قريباً")}
                aria-label="متجر قريباً"
                className="keep-cream-ink inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#9E6E46]/40 bg-[#F7F1E3] px-3 text-[11px] font-extrabold text-[#3B2518] shadow-xs transition hover:border-[#9E6E46] active:scale-95 whitespace-nowrap"
              >
                <span aria-hidden="true" className="text-[12px] leading-none">
                  🛍️
                </span>
                <span>متجر · قريباً</span>
              </button>
            )}
            <NotificationsBell />
          </div>
        </header>

        {/* 2. Interactive 5-Scene Warm Espresso Greetings Hero Card */}
        <section
          aria-label="لوحة التحكم ومسار اليوم"
          style={{ "--stagger-idx": 1 } as React.CSSProperties}
          className="stagger-in mb-5"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
            <h1 className="font-display text-[15px] font-extrabold tracking-tight text-[#3B2518]">
              لوحة التحكم ومسار اليوم
            </h1>
            <Link
              to="/settings?open=langs"
              onMouseEnter={() => prefetchRoute("/settings")}
              aria-label="تغيير اللغة التي تتعلمها"
              className="keep-cream-ink inline-flex h-8 items-center gap-1.5 rounded-full border border-[#9E6E46]/40 bg-[#F7F1E3]/95 px-3 text-[11px] font-bold text-[#3B2518] shadow-xs transition hover:border-[#4A3222] active:scale-95 whitespace-nowrap"
            >
              <span aria-hidden="true" className="text-xs leading-none">
                {langInfo.flag}
              </span>
              <span>{activeLangName}</span>
            </Link>
          </div>

          <GreetingsHeroCarousel
            lessonHref="/oxford-path"
            reduceMotion={reduceMotion}
            showDailyCheckIn={true}
          />

          {!user && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl border border-[#9E6E46]/30 bg-[#F7F1E3] px-3.5 py-2.5 shadow-[0_6px_18px_-14px_rgba(59,37,24,0.3)]">
              <span className="min-w-0 truncate text-[11px] font-medium text-[#755B4A]">
                سجّل بحسابك لحفظ تقدّمك ومزامنته على كل أجهزتك
              </span>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    const err = await signInWithGoogle();
                    if (err) toast.error(err);
                    else toast.success("تم ربط حساب Google ومزامنة تقدّمك");
                  }}
                  className="inline-flex h-8 items-center rounded-full border border-[#9E6E46]/35 bg-[#FAF6EE] px-3 text-[11px] font-bold text-[#3B2518] transition hover:border-[#9E6E46] active:scale-95"
                >
                  Google
                </button>
                <Link
                  to="/settings"
                  className="inline-flex h-8 items-center rounded-full bg-[#4A3222] px-3 text-[11px] font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-95"
                >
                  دخول
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* 3. Slightly Wavy Box-Free 6-Feature Learning Path ("مسار التعلّم") */}
        <section
          aria-label="مسار التعلّم"
          style={{ "--stagger-idx": 2 } as React.CSSProperties}
          className="stagger-in mb-5"
        >
          <BroadcastNoticeBanner />
          <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
            <h2 className="font-display text-[15px] font-extrabold tracking-tight text-[#3B2518]">
              مسار التعلّم
            </h2>
            <HowToUseButton sectionId="learning-path" />
          </div>
          <div className="grid grid-cols-2 gap-x-4 px-1">
            {[trackRight, trackLeft].map((col, cIdx) => (
              <div key={cIdx} className="relative space-y-1.5 py-0.5">
                {/* Gentle S-Wave Connecting Path */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 44 156"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute top-0 bottom-0 start-0 h-full w-11 rtl:-scale-x-100"
                >
                  <path
                    d={
                      cIdx === 0
                        ? "M 14 25 C 23 44, 30 56, 30 78 C 30 100, 23 112, 14 131"
                        : "M 30 25 C 21 44, 14 56, 14 78 C 14 100, 21 112, 30 131"
                    }
                    fill="none"
                    stroke="rgba(158,110,70,0.42)"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                  />
                </svg>
                {col.map((node) => {
                  const locked = isLockedPath(node.to);
                  const reqLv = getRequiredLevelForPath(node.to);
                  return (
                    <Link
                      key={node.num}
                      to={node.to}
                      onMouseEnter={() => prefetchRoute(node.to)}
                      onTouchStart={() => prefetchRoute(node.to)}
                      className={cn(
                        "group relative flex min-h-[46px] items-center gap-2.5 rounded-xl px-1.5 py-1.5 transition active:scale-[0.98]",
                        node.shift,
                        locked && "bg-[#ECEFF2]/85 ring-1 ring-[#94A0AD]/45",
                      )}
                    >
                      <span
                        className={cn(
                          "relative z-10 grid size-5 shrink-0 place-items-center rounded-full border transition",
                          locked
                            ? "border-[#94A0AD] bg-[#DCE1E7]"
                            : node.active
                              ? "border-[#4A3222] bg-[#FAF6EE] shadow-[0_0_10px_rgba(158,110,70,0.4)]"
                              : "border-[#9E6E46]/55 bg-[#FAF6EE] group-hover:border-[#4A3222]",
                        )}
                      >
                        {locked ? (
                          <Lock className="size-2.5 text-[#475569]" strokeWidth={2.5} />
                        ) : (
                          <span
                            className={cn(
                              "size-2 rounded-full transition",
                              node.active ? "bg-[#4A3222]" : "bg-[#9E6E46]/45 group-hover:bg-[#4A3222]",
                            )}
                          />
                        )}
                      </span>
                      <span
                        className={cn(
                          "truncate text-[12.5px] font-bold transition",
                          locked
                            ? "text-[#475569]"
                            : "text-[#3B2518] group-hover:text-[#4A3222]",
                        )}
                      >
                        <span
                          className={cn(
                            "me-1 font-mono text-[11px]",
                            locked ? "text-[#64748B]" : "text-[#9E6E46]",
                          )}
                        >
                          {node.num}.
                        </span>
                        {node.title}
                        {locked && (
                          <span className="ms-1.5 inline-flex items-center rounded-full bg-[#DCE1E7] px-1.5 py-[1px] text-[9.5px] font-extrabold text-[#475569]">
                            م{reqLv}
                          </span>
                        )}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        {/* 4. Daily Study Plan Progress Bar */}
        <div
          style={{ "--stagger-idx": 3 } as React.CSSProperties}
          className="stagger-in mb-5"
        >
          <DailyStudyPlanCard goals={goals} />
        </div>

        {/* 4.5. Original Nir Pass Artwork Banner moved cleanly ABOVE «هل تعلم» */}
        <section aria-label="نير باس" className="mb-4">
          {showNirPass ? (
            <Link
              to="/nir-pass"
              onMouseEnter={() => prefetchRoute("/nir-pass")}
              onTouchStart={() => prefetchRoute("/nir-pass")}
              aria-label="الموسم الأول - نير باس المجاني"
              className="group relative block min-h-[124px] overflow-hidden rounded-[22px] border border-[#C99B63]/65 bg-[#3B2518] shadow-[0_18px_36px_-18px_rgba(59,37,24,0.48)] transition duration-150 hover:border-[#E5CB8A] active:scale-[0.985]"
            >
              <img
                src={assetUrl("/assets/aistudio/1797797604019_99c51323.jpg")}
                alt="الموسم الأول - نير باس المجاني"
                decoding="async"
                fetchPriority="high"
                className="block h-auto w-full transition-transform duration-200 group-hover:scale-[1.01]"
              />
              {(nirPass.currentTier > 0 || nirPass.claimableCount > 0) && (
                <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#F1CFA0]/65 bg-[#2A180E]/88 px-2.5 py-1 text-[10.5px] font-extrabold text-[#F4D3A3]">
                  {nirPass.claimableCount > 0 ? (
                    <span>{nirPass.claimableCount} جائزة جاهزة</span>
                  ) : (
                    <span dir="ltr" className="font-mono tabular-nums">
                      {nirPass.currentTier}/30
                    </span>
                  )}
                </div>
              )}
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setNirComingSoonOpen(true)}
              aria-label="الموسم الأول - نير باس المجاني (قريباً)"
              className="group relative block min-h-[124px] w-full overflow-hidden rounded-[22px] border border-[#C99B63]/65 bg-[#3B2518] text-start shadow-[0_18px_36px_-18px_rgba(59,37,24,0.48)] transition duration-150 active:scale-[0.985]"
            >
              <img
                src={assetUrl("/assets/aistudio/1797797604019_99c51323.jpg")}
                alt="الموسم الأول - نير باس المجاني"
                decoding="async"
                fetchPriority="high"
                className="block h-auto w-full"
              />
              <span className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-[#F1CFA0]/75 bg-[#2A180E]/90 px-2.5 py-1 text-[10.5px] font-extrabold text-[#F4D3A3]">
                قريباً
              </span>
            </button>
          )}

          {/* Direct Public Launch Banner for Events */}
          <Link
            to="/events"
            onMouseEnter={() => prefetchRoute("/events")}
            onTouchStart={() => prefetchRoute("/events")}
            className="mt-2.5 flex items-center justify-between gap-3 rounded-[18px] border border-[#9E6E46]/35 bg-[#F7F1E3] px-3.5 py-2.5 text-[#3B2518] shadow-[0_8px_18px_-14px_rgba(59,37,24,0.32)] transition hover:border-[#9E6E46]/70 hover:bg-[#FAF6EE] active:scale-[0.985]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#4A3222] text-[#F3C37A]">
                <Trophy className="size-4.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-[12.5px] font-extrabold text-[#3B2518]">
                  الأحداث والفعاليات الموسمية
                </p>
                <p className="truncate text-[10.5px] font-semibold text-[#755B4A]">
                  مهام وتحديات يومية · اربح مفاتيح وصناديق مجاناً حتى 2/1
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#4A3222] px-2.5 py-1 text-[10.5px] font-extrabold text-[#FAF6EE]">
              <span>مفتوح</span>
              <ChevronLeft className="size-3" />
            </span>
          </Link>
        </section>

        {nirComingSoonOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="نير باس قريباً"
            onClick={() => setNirComingSoonOpen(false)}
            className="fixed inset-0 z-[130] flex items-center justify-center bg-[#2A1B12]/55 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xs rounded-[26px] border border-[#C99B63]/65 bg-[#FAF6EE] p-6 text-center text-[#3B2518] shadow-xl"
            >
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#4A3222] text-[#F3C37A]">
                <Crown className="size-7" />
              </span>
              <h3 className="mt-3 font-display text-lg font-black">نير باس — قريباً!</h3>
              <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#755B4A]">
                نعمل الآن على تجهيز جوائز ومهام الموسم الأول لتكون بأفضل شكل. ترقّب الإطلاق قريباً!
              </p>
              <button
                type="button"
                onClick={() => setNirComingSoonOpen(false)}
                className="mt-5 h-10 w-full rounded-full bg-[#4A3222] text-xs font-extrabold text-[#FAF6EE] active:scale-95"
              >
                حسناً
              </button>
            </div>
          </div>
        )}

        {/* 5. Exact "تعلّم بأن" Scalloped Cloud Banner with Attached Girl Illustration */}
        <section
          aria-label="هل تعلم"
          style={{ "--stagger-idx": 4 } as React.CSSProperties}
          className="stagger-in mb-5"
        >
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(new Event("nearfa-learning-pulse"));
              setFactIdx((prev) => prev + 1);
            }}
            aria-label="اعرض معلومة وكلمة جديدة"
            className="group relative flex w-full items-center justify-between gap-2 overflow-visible py-2 text-start text-[#3B2518] transition active:scale-[0.985]"
          >
            {/* Dynamic Scalloped Speech Cloud on the Right (RTL Start) */}
            <div className="relative z-0 flex min-h-[128px] min-w-0 flex-1 items-center justify-center px-6 py-6 text-center sm:min-h-[150px] sm:px-10">
              <svg
                aria-hidden="true"
                viewBox="0 0 440 164"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 size-full overflow-visible"
              >
                <path
                  d="M 46,128 C 16,128 4,106 12,78 C 4,50 24,22 58,26 C 78,6 116,6 138,22 C 164,4 204,4 230,20 C 258,4 298,4 322,22 C 344,6 380,10 396,30 C 424,28 438,56 426,84 C 434,112 414,132 384,130 C 360,148 320,148 294,134 C 266,150 224,150 196,134 C 168,150 128,150 102,134 C 78,146 58,142 46,128 Z"
                  fill="#FAF6EE"
                  stroke="#3B2518"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M 46,128 C 16,128 4,106 12,78 C 4,50 24,22 58,26 C 78,6 116,6 138,22 C 164,4 204,4 230,20 C 258,4 298,4 322,22 C 344,6 380,10 396,30 C 424,28 438,56 426,84 C 434,112 414,132 384,130 C 360,148 320,148 294,134 C 266,150 224,150 196,134 C 168,150 128,150 102,134 C 78,146 58,142 46,128 Z"
                  transform="translate(220 80) scale(0.955 0.90) translate(-220 -80)"
                  fill="none"
                  stroke="#9E6E46"
                  strokeOpacity="0.65"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>

              {/* Sparkle star accents echoing the reference art */}
              <Sparkles
                aria-hidden="true"
                className="pointer-events-none absolute top-5 right-6 size-4 text-[#C99B63] sm:right-9"
              />
              <Sparkles
                aria-hidden="true"
                className="pointer-events-none absolute bottom-5 left-6 size-3.5 text-[#9E6E46] sm:left-9"
              />

              <div className="relative z-10">
                <p className="font-display text-[13px] font-black text-[#4A3222] sm:text-[15px]">
                  {(prefs.uiLang || "ar").split("-")[0] === "ar" ? "تعلّم بأن:" : "Learn that:"}
                </p>
                <p className="mt-1 font-display text-[16px] font-black leading-snug text-[#3B2518] sm:text-[20px]">
                  <span className="font-black text-[#3B2518]">
                    {factMeaning.trim().toLowerCase() === activePair[0].trim().toLowerCase()
                      ? activePair[1]
                      : factMeaning}
                  </span>{" "}
                  <span className="text-[#755B4A]">
                    {(prefs.uiLang || "ar").split("-")[0] === "ar" ? "معناها" : "means"}
                  </span>{" "}
                  <span
                    dir="ltr"
                    className="inline-block font-display font-black text-[#4A3222] underline decoration-[#9E6E46]/70 decoration-2 underline-offset-4"
                  >
                    {activePair[0]}
                  </span>
                </p>
                <p className="mt-1 text-[10px] font-bold text-[#9E6E46]">
                  {(prefs.uiLang || "ar").split("-")[0] === "ar"
                    ? "اضغط لكلمة أخرى"
                    : "Tap for another word"}
                </p>
              </div>
            </div>

            {/* Exact Attached Girl Illustration (Cropped cleanly, seamless multiply on Warm Cream) */}
            <div className="relative z-10 -ms-5 h-[116px] w-[112px] shrink-0 transition-transform duration-200 group-hover:-translate-y-0.5 sm:-ms-7 sm:h-[146px] sm:w-[140px]">
              <svg
                viewBox="46 540 796 920"
                className="size-full mix-blend-multiply"
                role="img"
                aria-label="فتاة تشير إلى سحابة المعلومة"
              >
                <image
                  href={assetUrl("/assets/aistudio/1797783901977_a9cfbf8e.jpg")}
                  x="0"
                  y="0"
                  width="2304"
                  height="1728"
                  preserveAspectRatio="none"
                />
              </svg>
            </div>
          </button>
        </section>

        {/* 6. Colorful Level-Adaptive Shelf: Stories ("القصص") */}
        <section
          aria-label="القصص"
          style={{ "--stagger-idx": 6 } as React.CSSProperties}
          className="stagger-in mb-5"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-0.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h2 className="font-display text-[15px] font-extrabold text-[#3B2518]">القصص</h2>
              <span
                dir="ltr"
                className="rounded-full border border-[#9E6E46]/35 bg-[#F7F1E3] px-2 py-0.5 font-display text-[10px] font-bold tracking-wide text-[#4A3222]"
              >
                {levelInfo.code}
              </span>
              {isLockedPath("/stories") && (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#9E6E46]">
                  <Lock className="size-3" />
                  <span>يُفتح في المستوى ٢</span>
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <HowToUseButton sectionId="stories" />
              <Link
                to="/stories"
                onMouseEnter={() => prefetchRoute("/stories")}
                className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-[#755B4A] transition hover:text-[#3B2518]"
              >
                <span>عرض الكل</span>
                <ChevronLeft className="size-3.5" />
              </Link>
            </div>
          </div>

          {storiesQ.isPending ? (
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="aspect-[3/4] w-[114px] shrink-0 animate-pulse rounded-xl bg-[#E8DDCB] sm:w-[124px]"
                />
              ))}
            </div>
          ) : featuredStories.length > 0 ? (
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2.5 pt-0.5">
              {featuredStories.slice(0, 10).map((story, idx) => {
                const isUnlocked =
                  isDev ||
                  storyUnlockedSet.has(story.id) ||
                  Boolean(storyProgressById[story.id]);
                return (
                  <Link
                    key={story.id}
                    to={`/story/${story.id}`}
                    onMouseEnter={() => prefetchRoute(`/story/${story.id}`)}
                    className="group relative shrink-0 rounded-xl transition hover:-translate-y-0.5 active:scale-[0.98]"
                  >
                    <StoryCover
                      id={story.id}
                      title={story.title}
                      level={story.level}
                      alt={story.arabicTitle || story.title}
                      lang={prefs.active}
                      uiLang={prefs.uiLang}
                      wordCount={story.wordCount}
                      parts={story.parts}
                      variant="card"
                      size="sm"
                      className={cn(
                        "w-[114px] shadow-[0_10px_22px_-12px_rgba(59,37,24,0.45)] sm:w-[124px]",
                        !isUnlocked && "brightness-[0.72] saturate-[0.55]",
                      )}
                    />
                    {!isUnlocked ? (
                      <span
                        aria-label={`مقفولة (${STORY_PATH_KEY_COST} مفاتيح)`}
                        className="pointer-events-none absolute right-2 top-2 z-20 inline-flex items-center gap-0.5 rounded-full bg-[#3A2212]/90 px-1.5 py-0.5 text-[9.5px] font-bold text-[#FAF6EE] shadow-sm"
                      >
                        <Lock className="size-2.5" />
                        <span>{STORY_PATH_KEY_COST}</span>
                      </span>
                    ) : idx === 0 ? (
                      <span
                        dir="ltr"
                        className="pointer-events-none absolute left-2 top-2 z-20 rounded-full bg-[#4A3222] px-1.5 py-0.5 font-mono text-[9px] font-extrabold text-[#FAF6EE] shadow-sm"
                      >
                        +25 XP
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ) : (
            <Link
              to="/stories"
              className="flex min-h-[68px] items-center justify-between rounded-[16px] border border-[#9E6E46]/30 bg-[#F7F1E3] px-4 py-3 text-[#3B2518] transition hover:border-[#9E6E46]/60 active:scale-[0.99]"
            >
              <div>
                <p className="text-xs font-extrabold">مكتبة القصص والروايات</p>
                <p className="mt-0.5 text-[11px] text-[#755B4A]">قصص متدرجة بالصوت والترجمة</p>
              </div>
              <ChevronLeft className="size-4 text-[#9E6E46]" />
            </Link>
          )}
        </section>

        {/* Animated Capsule Story Listening Player matched to user's Path level */}
        {featuredStories.length > 0 && (
          <div
            style={{ "--stagger-idx": 6 } as React.CSSProperties}
            className="stagger-in"
          >
            <StoryCapsulePlayer
              stories={featuredStories}
              userLevel={userPathLevel}
              lang={prefs.active}
              uiLang={prefs.uiLang}
              reduceMotion={reduceMotion}
            />
          </div>
        )}

        {/* 8. Colorful Level-Adaptive Shelf: Podcasts ("البودكاست") */}
        <section
          aria-label="البودكاست"
          style={{ "--stagger-idx": 7 } as React.CSSProperties}
          className="stagger-in mb-4"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 px-0.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <h2 className="font-display text-[15px] font-extrabold text-[#3B2518]">البودكاست</h2>
              <span
                dir="ltr"
                className="rounded-full border border-[#9E6E46]/35 bg-[#F7F1E3] px-2 py-0.5 font-display text-[10px] font-bold tracking-wide text-[#4A3222]"
              >
                {levelInfo.code}
              </span>
              {isLockedPath("/podcasts") && (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#9E6E46]">
                  <Lock className="size-3" />
                  <span>يُفتح في المستوى ٤</span>
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <HowToUseButton sectionId="podcasts" />
              <Link
                to="/podcasts"
                onMouseEnter={() => prefetchRoute("/podcasts")}
                className="inline-flex items-center gap-0.5 text-[11.5px] font-bold text-[#755B4A] transition hover:text-[#3B2518]"
              >
                <span>عرض الكل</span>
                <ChevronLeft className="size-3.5" />
              </Link>
            </div>
          </div>

          {podcastsQ.isPending ? (
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="aspect-[3/4] w-[116px] shrink-0 animate-pulse rounded-[8px] bg-[#E8DDCB] sm:w-[126px]"
                />
              ))}
            </div>
          ) : featuredPodcasts.length > 0 ? (
            <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
              {featuredPodcasts.map((ep) => (
                <Link
                  key={ep.id}
                  to={`/podcasts/${ep.id}`}
                  className="group shrink-0 rounded-[8px] transition hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <AudioCover
                    id={ep.id}
                    title={ep.title}
                    arabicTitle={ep.arabicTitle}
                    cefrCode={ep.cefrCode}
                    episodeNumber={ep.episodeNumber}
                    durationSec={ep.durationSec}
                    uiLang={prefs.uiLang}
                    variant="card"
                    size="sm"
                    className="w-[116px] shadow-[0_10px_22px_-12px_rgba(59,37,24,0.45)] sm:w-[126px]"
                  />
                </Link>
              ))}
            </div>
          ) : (
            <Link
              to="/podcasts"
              className="flex min-h-[68px] items-center justify-between rounded-[16px] border border-[#9E6E46]/30 bg-[#F7F1E3] px-4 py-3 text-[#3B2518] transition hover:border-[#9E6E46]/60 active:scale-[0.99]"
            >
              <div>
                <p className="text-xs font-extrabold">البودكاست الصوتي</p>
                <p className="mt-0.5 text-[11px] text-[#755B4A]">180 حلقة صوتية متدرجة</p>
              </div>
              <ChevronLeft className="size-4 text-[#9E6E46]" />
            </Link>
          )}
        </section>

        {/* Animated Capsule Podcast Player matched to user's Path level */}
        {podcastPool.length > 0 && (
          <div
            style={{ "--stagger-idx": 7 } as React.CSSProperties}
            className="stagger-in"
          >
            <PodcastCapsulePlayer
              episodes={podcastPool}
              userLevel={userPathLevel}
              lang={prefs.active}
              uiLang={prefs.uiLang}
              reduceMotion={reduceMotion}
            />
          </div>
        )}

        {/* 8b. Core Path Steps Card (replaces old Today's Review slot under Stories & Path) */}
        <div
          style={{ "--stagger-idx": 7 } as React.CSSProperties}
          className="stagger-in mb-5"
        >
          <CorePathStepsCard placementCefr={placementResult?.cefrCode ?? null} />
        </div>

        {/* 10. All Remaining App Features — Hand-Crafted Editorial Showcase */}
        <NovaMoreFeaturesShowcase
          nirPassTier={nirPass.currentTier}
          nirPassClaimable={nirPass.claimableCount}
          isEnglishLang={isEnglishLang}
          reduceMotion={reduceMotion}
        />

        {/* 11. Coming Soon Features at the Very Bottom (unlocked exclusively in Developer Mode) */}
        <section
          aria-label={isDev ? "مختبرات التطوير المفتوحة للمطوّر" : "قريباً"}
          style={{ "--stagger-idx": 10 } as React.CSSProperties}
          className="stagger-in mt-6 space-y-3 border-t border-[#9E6E46]/25 pt-5"
        >
          <div className="flex items-center justify-between px-0.5">
            <h2 className="font-display text-[14px] font-extrabold text-[#3B2518]">
              {isDev ? "أقسام قيد التطوير" : "قريباً"}
            </h2>
            <span className="rounded-full border border-[#9E6E46]/40 bg-[#9E6E46]/12 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#4A3222]">
              {isDev ? "مفتوح للمطوّر" : "قيد التطوير"}
            </span>
          </div>

          {isDev ? (
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                to="/ai-coach"
                onMouseEnter={() => prefetchRoute("/ai-coach")}
                className="group flex min-h-[76px] min-w-0 items-center gap-2.5 overflow-hidden rounded-2xl border border-[#9E6E46]/35 bg-[#F7F1E3] px-3 py-2.5 text-start shadow-[0_6px_16px_-14px_rgba(59,37,24,0.28)] transition hover:border-[#9E6E46]/70 active:scale-[0.98]"
              >
                <TileIcon3D name="ai-coach" size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-[12px] font-bold text-[#3B2518]">المعلم الذكي</span>
                    <ArrowLeft className="size-3.5 shrink-0 text-[#9E6E46]" />
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] text-[#755B4A]">
                    الذكاء الاصطناعي · قراءة وتصحيح نطق
                  </span>
                </span>
              </Link>

              <Link
                to="/translate"
                onMouseEnter={() => prefetchRoute("/translate")}
                className="group flex min-h-[76px] min-w-0 items-center gap-2.5 overflow-hidden rounded-2xl border border-[#9E6E46]/35 bg-[#F7F1E3] px-3 py-2.5 text-start shadow-[0_6px_16px_-14px_rgba(59,37,24,0.28)] transition hover:border-[#9E6E46]/70 active:scale-[0.98]"
              >
                <TileIcon3D name="translate" size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-[12px] font-bold text-[#3B2518]">المترجم</span>
                    <ArrowLeft className="size-3.5 shrink-0 text-[#9E6E46]" />
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] text-[#755B4A]">
                    نصوص · صور · ملفات
                  </span>
                </span>
              </Link>

              <button
                type="button"
                onClick={() => openNiChat()}
                className="group flex min-h-[76px] min-w-0 items-center gap-2.5 overflow-hidden rounded-2xl border border-[#9E6E46]/35 bg-[#F7F1E3] px-3 py-2.5 text-start shadow-[0_6px_16px_-14px_rgba(59,37,24,0.28)] transition hover:border-[#9E6E46]/70 active:scale-[0.98]"
              >
                <TileIcon3D name="ni-na-chat" size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-[12px] font-bold text-[#3B2518]">المحادثة مع نا وني</span>
                    <ArrowLeft className="size-3.5 shrink-0 text-[#9E6E46]" />
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] text-[#755B4A]">
                    دردشة وخطة ذكية مع Ni و NA
                  </span>
                </span>
              </button>

              <Link
                to="/ni-na-call"
                onMouseEnter={() => prefetchRoute("/ni-na-call")}
                className="group flex min-h-[76px] min-w-0 items-center gap-2.5 overflow-hidden rounded-2xl border border-[#9E6E46]/35 bg-[#F7F1E3] px-3 py-2.5 text-start shadow-[0_6px_16px_-14px_rgba(59,37,24,0.28)] transition hover:border-[#9E6E46]/70 active:scale-[0.98]"
              >
                <TileIcon3D name="ni-na-call" size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-[12px] font-bold text-[#3B2518]">المكالمة الصوتية</span>
                    <ArrowLeft className="size-3.5 shrink-0 text-[#9E6E46]" />
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] text-[#755B4A]">
                    حوار صوتي مباشر مع نا وني
                  </span>
                </span>
              </Link>

              <Link
                to="/duel"
                onMouseEnter={() => prefetchRoute("/duel")}
                className="group col-span-2 flex min-h-[72px] min-w-0 items-center gap-2.5 overflow-hidden rounded-2xl border border-[#9E6E46]/35 bg-[#F7F1E3] px-3 py-2.5 text-start shadow-[0_6px_16px_-14px_rgba(59,37,24,0.28)] transition hover:border-[#9E6E46]/70 active:scale-[0.98]"
              >
                <TileIcon3D name="zap" size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-[12px] font-bold text-[#3B2518]">مبارزة اللغة (١ ضد ١)</span>
                    <ArrowLeft className="size-3.5 shrink-0 text-[#9E6E46]" />
                  </span>
                  <span className="mt-0.5 block truncate text-[10px] text-[#755B4A]">
                    ساحة التحديات المباشرة واللعب ضد البوت أو الأصدقاء
                  </span>
                </span>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {([
                {
                  id: "ai-coach",
                  title: "المعلم الذكي",
                  sub: "الذكاء الاصطناعي · قراءة وتصحيح نطق",
                  iconName: "ai-coach",
                },
                {
                  id: "translate",
                  title: "المترجم",
                  sub: "نصوص · صور · ملفات",
                  iconName: "translate",
                },
                {
                  id: "ni-na-chat",
                  title: "المحادثة مع نا وني",
                  sub: "دردشة وخطة ذكية مع Ni و NA",
                  iconName: "ni-na-chat",
                },
                {
                  id: "ni-na-call",
                  title: "المكالمة الصوتية",
                  sub: "حوار صوتي مباشر مع نا وني",
                  iconName: "ni-na-call",
                },
              ] as const).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toast.info(`${item.title} ستتوفر قريباً`)}
                  className="group flex min-h-[76px] min-w-0 items-center gap-2.5 overflow-hidden rounded-2xl border border-[#9E6E46]/30 bg-[#F7F1E3] px-3 py-2.5 text-start shadow-[0_6px_16px_-14px_rgba(59,37,24,0.28)] transition hover:border-[#9E6E46]/60 active:scale-[0.98]"
                >
                  <TileIcon3D name={item.iconName} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-1.5">
                      <span className="truncate text-[12px] font-bold text-[#3B2518]">
                        {item.title}
                      </span>
                      <span className="shrink-0 text-[9.5px] font-extrabold text-[#9E6E46]">
                        قريباً
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-[#755B4A]">
                      {item.sub}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {customizeOpen && (
          <Suspense fallback={null}>
            <LazyCustomizationSheet
              open={customizeOpen}
              onClose={() => setCustomizeOpen(false)}
              initialTab="layout"
            />
          </Suspense>
        )}
      </main>
    );
  }

  if (designId === "signature") {
    const placementSummary = placementResult
      ? `مستواك الحالي: ${placementResult.cefrCode} (${placementResult.levelName})`
      : undefined;

    const safeLevelPct = Number.isFinite(levelPct) ? levelPct : 0;
    const clampedLevelPct = Math.max(0, Math.min(100, safeLevelPct));
    const displayName = user ? (profile?.name ?? "nearfa") : "nearfa";
    const greeting = getTimeGreetingAr();

    const nowDate = new Date();
    const todayDow = nowDate.getDay();
    const weekStart = new Date(nowDate);
    weekStart.setDate(nowDate.getDate() - todayDow);
    const ARABIC_SHORT_DAYS = ["أحد", "إثن", "ثلا", "أرب", "خمي", "جمع", "سبت"];
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return {
        key: i,
        label: ARABIC_SHORT_DAYS[i],
        num: d.getDate(),
        isToday: i === todayDow,
      };
    });

    const nirTotalBadge = nirPass.claimableCount + nirPass.claimableMissionsCount;

    return (
      <main className="mx-auto min-h-screen w-full max-w-xl overflow-x-clip px-4 pb-16 pt-0 md:max-w-3xl lg:max-w-6xl lg:px-8">
        {/* 1. Full-Bleed Dark Ink Top Header (#1D1C2B) with Organic Scalloped SVG Wave */}
        <header
          style={{ "--stagger-idx": 0 } as React.CSSProperties}
          className="stagger-in relative -mx-4 overflow-hidden bg-[#1D1C2B] px-4 pb-14 pt-4 text-white lg:-mx-8 lg:px-8"
        >
          {/* Compact Top Navigation Bar: Languages + Hidden NI/NA Anchors + Customization */}
          <div className="mx-auto flex max-w-xl items-center justify-between gap-2 md:max-w-3xl lg:max-w-6xl">
            <div className="flex min-w-0 items-center gap-1.5">
              <Link
                to="/settings?open=langs"
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 text-[11.5px] font-bold text-white transition hover:bg-white/20 whitespace-nowrap"
              >
                <span aria-hidden="true">{langInfo.flag}</span>
                <span className="truncate max-w-[110px]">{activeLangName}</span>
              </Link>
              <Link
                to="/settings?open=ui-lang"
                aria-label="تغيير لغة التطبيق"
                className="inline-flex min-h-[34px] items-center rounded-full border border-white/20 px-2.5 text-[11px] font-semibold text-white/85 transition hover:bg-white/10 whitespace-nowrap"
              >
                <span data-no-ui-translate="true">{uiLangInfo.native}</span>
              </Link>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {!niHidden && (
                <div className="pointer-events-none hidden items-center gap-1 sm:flex">
                  <div data-na-home="true" aria-hidden="true" className="h-[26px] w-[34px]" />
                  <div data-ni-home="true" aria-hidden="true" className="h-[26px] w-[34px]" />
                </div>
              )}
              <button
                type="button"
                onClick={() => writeNiHidden(!niHidden)}
                aria-label={niHidden ? "إظهار ني ونا" : "إخفاء ني ونا"}
                className="inline-flex min-h-[34px] items-center rounded-full border border-white/20 px-2.5 text-[11px] font-semibold text-white/80 transition hover:bg-white/10 whitespace-nowrap"
              >
                {niHidden ? "إظهار ني ونا" : "إخفاء"}
              </button>
              {isRealDev && (
                <button
                  type="button"
                  onClick={() => {
                    const next = togglePreview();
                    toast.success(next ? "تم التحويل إلى نسخة المستخدم" : "تم الرجوع إلى نسخة المطوّر");
                  }}
                  className={cn(
                    "inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 text-[11px] font-bold transition whitespace-nowrap",
                    previewingAsUser
                      ? "border-[#F7B986] bg-[#F7B986] text-[#1D1C2B]"
                      : "border-white/25 bg-white/10 text-white hover:bg-white/20",
                  )}
                >
                  <UserRound className="size-3" />
                  <span>{previewingAsUser ? "للمطوّر" : "كمستخدم"}</span>
                </button>
              )}
              {isDev && (
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(true)}
                  aria-label="تخصيص المظهر والواجهة"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-white/25 bg-[#F7B986] px-3 text-[11.5px] font-extrabold text-[#1D1C2B] transition hover:opacity-95 active:scale-95 whitespace-nowrap"
                >
                  <SlidersHorizontal className="size-3.5" strokeWidth={2.2} />
                  <span>التخصيص</span>
                </button>
              )}
            </div>
          </div>

          {/* Center Editorial Identity Banner */}
          <div className="mx-auto mt-4 max-w-xl text-center">
            <p className="text-[11.5px] font-semibold text-white/70">
              {greeting}، <span className="font-extrabold text-[#F7B986]">{displayName}</span>
            </p>
            <h1 className="font-display mt-1 text-[23px] font-extrabold tracking-tight text-white sm:text-[26px]">
              مسار {activeLangName} · {levelInfo.code}
            </h1>
            <p className="mt-0.5 text-[11.5px] font-medium text-white/65">
              {levelInfo.name} · رفيقاك Ni و NA معك خطوة بخطوة
            </p>
          </div>

          {/* Signature Scalloped Organic Wave Seam */}
          <svg
            aria-hidden="true"
            viewBox="0 0 390 28"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 -bottom-px h-7 w-full"
            style={{ color: "var(--background)" }}
          >
            <path
              fill="currentColor"
              d="M0,12 C32,26 62,2 96,14 C128,26 160,2 195,14 C230,26 262,2 296,14 C330,26 360,4 390,14 L390,28 L0,28 Z"
            />
          </svg>
        </header>

        {/* 2. White-Ringed User Avatar Medallion Overlapping the Wave */}
        <div
          style={{ "--stagger-idx": 1 } as React.CSSProperties}
          className="stagger-in relative z-10 -mt-10 mb-5 flex items-end justify-center"
        >
          {/* Center User Avatar Medallion */}
          <Link
            to="/profile"
            onMouseEnter={() => prefetchRoute("/profile")}
            onTouchStart={() => prefetchRoute("/profile")}
            aria-label="الملف الشخصي"
            className="group flex flex-col items-center gap-1 transition active:scale-95"
          >
            <span className="relative grid size-[82px] place-items-center overflow-hidden rounded-full border-[3.5px] border-white bg-white ring-[1.5px] ring-[#1D1C2B] transition-transform duration-200 group-hover:-translate-y-0.5">
              {user && profile?.avatarSrc ? (
                <UserAvatar
                  src={profile.avatarSrc}
                  name={profile.name}
                  className="size-full rounded-full"
                />
              ) : (
                <span className="grid size-full place-items-center bg-[#FCEBD8] font-display text-2xl font-extrabold text-[#1D1C2B]">
                  {(profile?.name?.[0] || "N").toUpperCase()}
                </span>
              )}
            </span>
            <span className="max-w-[100px] truncate rounded-full border border-foreground bg-white px-2.5 py-0.5 font-display text-[10.5px] font-extrabold text-[#1D1C2B]">
              {displayName}
            </span>
          </Link>
        </div>

        {/* 3. Crisp Horizontal Capsule Shortcut Strip */}
        <nav
          aria-label="اختصارات سريعة"
          style={{ "--stagger-idx": 2 } as React.CSSProperties}
          className="stagger-in no-scrollbar mb-6 flex items-center gap-2 overflow-x-auto pb-1 lg:justify-center"
        >
          <Link
            to="/oxford-path"
            onMouseEnter={() => prefetchRoute("/oxford-path")}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-foreground bg-primary px-4 text-[12px] font-extrabold text-primary-foreground transition active:scale-95 whitespace-nowrap"
          >
            <span>المسار</span>
          </Link>
          {showNirPass && (
            <Link
              to="/nir-pass"
              onMouseEnter={() => prefetchRoute("/nir-pass")}
              className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-foreground bg-card px-3.5 text-[12px] font-extrabold text-foreground transition hover:bg-secondary active:scale-95 whitespace-nowrap"
            >
              <Crown className="size-3.5" strokeWidth={2.1} />
              <span>نير باس</span>
              {nirTotalBadge > 0 && (
                <span className="rounded-full bg-[#1D1C2B] px-1.5 py-0.5 text-[10px] font-extrabold text-[#F7B986] tabular-nums">
                  {nirTotalBadge}
                </span>
              )}
            </Link>
          )}
          <Link
            to="/stories"
            onMouseEnter={() => prefetchRoute("/stories")}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-foreground bg-card px-3.5 text-[12px] font-extrabold text-foreground transition hover:bg-secondary active:scale-95 whitespace-nowrap"
          >
            <BookOpen className="size-3.5" strokeWidth={2.1} />
            <span>القصص</span>
          </Link>
          <Link
            to="/words"
            onMouseEnter={() => prefetchRoute("/words")}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-foreground bg-card px-3.5 text-[12px] font-extrabold text-foreground transition hover:bg-secondary active:scale-95 whitespace-nowrap"
          >
            <span>القاموس</span>
          </Link>
          <Link
            to="/events"
            onMouseEnter={() => prefetchRoute("/events")}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-foreground bg-card px-3.5 text-[12px] font-extrabold text-foreground transition hover:bg-secondary active:scale-95 whitespace-nowrap"
          >
            <Trophy className="size-3.5" strokeWidth={2.1} />
            <span>الفعاليات</span>
          </Link>
          {isDev && (
            <>
              <Link
                to="/courses"
                onMouseEnter={() => prefetchRoute("/courses")}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-foreground bg-card px-3.5 text-[12px] font-extrabold text-foreground transition hover:bg-secondary active:scale-95 whitespace-nowrap"
              >
                <GraduationCap className="size-3.5" strokeWidth={2.1} />
                <span>الكورسات (للمطوّر)</span>
              </Link>
              <Link
                to="/store"
                onMouseEnter={() => prefetchRoute("/store")}
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-foreground bg-card px-3.5 text-[12px] font-extrabold text-foreground transition hover:bg-secondary active:scale-95 whitespace-nowrap"
              >
                <ShoppingBag className="size-3.5" strokeWidth={2.1} />
                <span>المتجر (للمطوّر)</span>
              </Link>
            </>
          )}
          <Link
            to="/guide"
            onMouseEnter={() => prefetchRoute("/guide")}
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-foreground bg-card px-3.5 text-[12px] font-extrabold text-foreground transition hover:bg-secondary active:scale-95 whitespace-nowrap"
          >
            <Compass className="size-3.5" strokeWidth={2.1} />
            <span>دلّيني</span>
          </Link>
        </nav>

        {/* Primary Responsive Two-Column Blobs Architecture */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* Start Pane: Peeking Ni & NA Dark Week/Stage Card + 4-Tile Bento + Desktop Goals */}
          <div className="space-y-4 lg:sticky lg:top-6 lg:col-span-5">
            {/* Dark #1D1C2B Mid-Card with Peeking Ni & NA Characters */}
            <section
              aria-label="خطة الأسبوع والمسار الحالي"
              style={{ "--stagger-idx": 2 } as React.CSSProperties}
              className="stagger-in relative pt-4"
            >
              {/* Peeking Mini Ni & NA Above Card Edge */}
              <div
                aria-hidden="true"
                className="pointer-events-none relative z-10 -mb-3.5 flex items-end justify-end gap-0.5 px-6"
              >
                <div className="translate-y-0.5">
                  <NiRobot character="ni" mood="peek" size={38} />
                </div>
                <div className="translate-y-0.5">
                  <NiRobot character="na" mood="peek" size={38} />
                </div>
              </div>

              <div className="relative z-20 rounded-[28px] border-[1.5px] border-foreground bg-[#1D1C2B] p-5 text-white">
                {/* 7-Day Activity Calendar Strip */}
                <div className="mb-4 grid grid-cols-7 gap-1 text-center">
                  {weekDays.map((day) => (
                    <div
                      key={day.key}
                      className={cn(
                        "flex flex-col items-center justify-center rounded-[14px] py-1.5 transition-colors",
                        day.isToday
                          ? "bg-[#F7B986] text-[#1D1C2B]"
                          : "bg-white/[0.06] text-white/75",
                      )}
                    >
                      <span className="text-[9.5px] font-bold leading-none">{day.label}</span>
                      <span className="mt-1 font-display text-[13px] font-extrabold leading-none tabular-nums">
                        {day.num}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Current Stage Headline + Completion Pill */}
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-white/65">
                      المسار الأساسي · {levelInfo.code} {levelInfo.name}
                    </p>
                    <h2 className="font-display mt-0.5 text-[23px] font-extrabold leading-tight tracking-tight text-white">
                      {nodeInfo.kind === "stage"
                        ? `المرحلة ${nodeInfo.number}`
                        : `المراجعة ${nodeInfo.number}`}
                    </h2>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#FCEBD8] px-3 py-1 font-display text-[13px] font-extrabold text-[#1D1C2B] tabular-nums">
                    {clampedLevelPct}%
                  </span>
                </div>

                {/* White Summary Capsule Inside Dark Card (Blobs signature nested pill) */}
                <div className="mt-3.5 flex items-center justify-between gap-2 rounded-[18px] bg-white px-3.5 py-2.5 text-[#1D1C2B]">
                  <span className="text-[12px] font-extrabold tabular-nums">
                    {levelDone} / 156 بالمستوى
                  </span>
                  <span className="rounded-full bg-[#FCEBD8] px-2.5 py-0.5 text-[11px] font-extrabold tabular-nums">
                    {learnedWordsCount.toLocaleString("en")} كلمة
                  </span>
                </div>

                {/* Outlined Secondary Capsule Inside Dark Card */}
                <div className="mt-2 flex items-center justify-between gap-2 rounded-[18px] border border-white/25 px-3.5 py-2 text-[11.5px] text-white/85">
                  <span className="truncate font-semibold">
                    {dueCount > 0
                      ? `${dueCount} كلمة بانتظار المراجعة`
                      : `إجمالي المراحل: ${completedStages.length} / 936`}
                  </span>
                  <Link
                    to={dueCount > 0 ? "/review" : "/placement"}
                    className="shrink-0 font-extrabold text-[#F7B986] hover:underline"
                  >
                    {dueCount > 0 ? "راجع الآن" : "تحديد المستوى"}
                  </Link>
                </div>

                {/* Apricot Progress Track */}
                <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#F7B986] transition-all duration-700"
                    style={{ width: `${Math.max(started ? 5 : 0, clampedLevelPct)}%` }}
                  />
                </div>

                {/* Primary Apricot Capsule CTA */}
                <Link
                  to="/oxford-path"
                  onMouseEnter={() => prefetchRoute("/oxford-path")}
                  className="group mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#F7B986] px-5 text-[14px] font-extrabold text-[#1D1C2B] transition duration-150 hover:opacity-95 active:scale-[0.985]"
                >
                  <span>{started ? "متابعة المسار" : "ابدأ أول مرحلة"}</span>
                  <ArrowLeft className="size-4 transition-transform duration-150 group-hover:-translate-x-1" strokeWidth={2.2} />
                </Link>

                <PathBuddyCompanion anchorClassName="-top-10 left-5" size={52} />
              </div>
            </section>

            {/* 4-Card Ink-Framed Bento Grid */}
            <div
              style={{ "--stagger-idx": 3 } as React.CSSProperties}
              className="stagger-in grid grid-cols-2 gap-2.5"
            >
              {/* Bento 1: Nir Pass Season (Developer & Dev Environment Only) */}
              {showNirPass && (
                <Link
                  to="/nir-pass"
                  onMouseEnter={() => prefetchRoute("/nir-pass")}
                  onTouchStart={() => prefetchRoute("/nir-pass")}
                  className="surface surface-interactive group flex flex-col justify-between gap-2.5 rounded-[22px] p-3.5 text-start"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="grid size-9 place-items-center rounded-[12px] border-[1.5px] border-foreground bg-accent text-foreground">
                      <Crown className="size-[17px]" strokeWidth={1.95} />
                    </span>
                    <ArrowLeft
                      className="size-3.5 text-foreground/60 transition-transform duration-150 group-hover:-translate-x-1 group-hover:text-foreground"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-muted-foreground">نير باس المجاني</p>
                    <p className="font-display mt-0.5 truncate text-[14.5px] font-extrabold text-foreground tabular-nums">
                      {nirPass.claimableCount > 0
                        ? `${nirPass.claimableCount} جائزة جاهزة`
                        : `المحطة ${nirPass.currentTier}/30`}
                    </p>
                    <p className="mt-0.5 truncate text-[10.5px] font-bold text-foreground/75 tabular-nums">
                      {nirPass.claimableMissionsCount > 0
                        ? `${nirPass.claimableMissionsCount} مهمة مكتملة`
                        : `موسم ${nirPass.totalSeasonDays} يوماً · حتى 2/1`}
                    </p>
                  </div>
                </Link>
              )}

              {/* Bento 2: Words & Smart Review */}
              <Link
                to={dueCount > 0 ? "/review" : "/words"}
                onMouseEnter={() => prefetchRoute(dueCount > 0 ? "/review" : "/words")}
                onTouchStart={() => prefetchRoute(dueCount > 0 ? "/review" : "/words")}
                className="surface surface-interactive group flex flex-col justify-between gap-2.5 rounded-[22px] p-3.5 text-start"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="grid size-9 place-items-center rounded-[12px] border-[1.5px] border-foreground bg-accent text-foreground">
                    <Star className="size-[17px]" strokeWidth={1.95} />
                  </span>
                  <ArrowLeft
                    className="size-3.5 text-foreground/60 transition-transform duration-150 group-hover:-translate-x-1 group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-muted-foreground">
                    {dueCount > 0 ? "المراجعة المستحقة" : "حصيلة المفردات"}
                  </p>
                  <p className="font-display mt-0.5 truncate text-[14.5px] font-extrabold text-foreground tabular-nums">
                    {dueCount > 0 ? `${dueCount} كلمة الآن` : `${learnedWordsCount.toLocaleString("en")} كلمة`}
                  </p>
                  <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground tabular-nums">
                    {dueCount > 0
                      ? `${learnedWordsCount.toLocaleString("en")} كلمة مكتسبة`
                      : `${todayTotalCount} عنصراً اليوم`}
                  </p>
                </div>
              </Link>

              {/* Bento 3: Today's Study Time & Top 300 */}
              <Link
                to="/top-300"
                onMouseEnter={() => prefetchRoute("/top-300")}
                onTouchStart={() => prefetchRoute("/top-300")}
                className="surface surface-interactive group flex flex-col justify-between gap-2.5 rounded-[22px] p-3.5 text-start"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="grid size-9 place-items-center rounded-[12px] border-[1.5px] border-foreground bg-accent text-foreground">
                    <Flame className="size-[17px]" strokeWidth={1.95} />
                  </span>
                  <ArrowLeft
                    className="size-3.5 text-foreground/60 transition-transform duration-150 group-hover:-translate-x-1 group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-muted-foreground">التوب 100 اليومي</p>
                  <p className="font-display mt-0.5 truncate text-[14.5px] font-extrabold text-foreground tabular-nums">
                    {todayMinutes} د اليوم
                  </p>
                  {isDev && (
                    <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground tabular-nums">
                      نشاط المنصة {formatDailyHoursNumeric(appStats.dailyUsageSeconds)} س
                    </p>
                  )}
                </div>
              </Link>

              {/* Bento 4: Unified Stories Library */}
              <Link
                to="/stories"
                onMouseEnter={() => prefetchRoute("/stories")}
                onTouchStart={() => prefetchRoute("/stories")}
                className={cn(
                  "surface surface-interactive group flex flex-col justify-between gap-2.5 rounded-[22px] p-3.5 text-start",
                  isLockedPath("/stories") && "opacity-75",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="grid size-9 place-items-center rounded-[12px] border-[1.5px] border-foreground bg-accent text-foreground">
                    {isLockedPath("/stories") ? (
                      <Lock className="size-[17px]" strokeWidth={1.95} />
                    ) : (
                      <BookOpen className="size-[17px]" strokeWidth={1.95} />
                    )}
                  </span>
                  <ArrowLeft
                    className="size-3.5 text-foreground/60 transition-transform duration-150 group-hover:-translate-x-1 group-hover:text-foreground"
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-muted-foreground">مكتبة القصص</p>
                  <p className="font-display mt-0.5 truncate text-[14.5px] font-extrabold text-foreground">
                    {isLockedPath("/stories") ? "يُفتح في المستوى ٢" : "صفر إلى C2"}
                  </p>
                  <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">
                    قصص متدرجة وروايات
                  </p>
                </div>
              </Link>
            </div>

            {/* Daily Goals visible in sticky start column on desktop */}
            <div
              style={{ "--stagger-idx": 4 } as React.CSSProperties}
              className="stagger-in hidden lg:block"
            >
              <Goals />
            </div>
          </div>

          {/* Main Column: Learn & Practice Hub + Rotating Top-5 Spotlight */}
          <div
            style={{ "--stagger-idx": 3 } as React.CSSProperties}
            className="stagger-in space-y-6 lg:col-span-7"
          >
            <LearnPracticeHub
              todayTotalCount={todayTotalCount}
              todayUnreviewedCount={todayUnreviewedCount}
              dueCount={dueCount}
              totalCount={totalCount}
              placementSummary={placementSummary}
              hiddenItems={hiddenItemSet}
              hasWallpaper={hasWallpaper}
            />

            <FeaturedSpotlightCard />
          </div>
        </div>

        {/* Specialties 250+ & Arab School Curricula */}
        <div
          style={{ "--stagger-idx": 4 } as React.CSSProperties}
          className="stagger-in mt-7"
        >
          <SpecialtiesShowcase
            lang={prefs.active}
            uiLang={prefs.uiLang}
            uiDir={uiLangInfo.dir}
            hasWallpaper={hasWallpaper}
          />
        </div>

        {/* Editorial Rest Shelf: Featured Stories */}
        {featuredStories.length > 0 && (
          <section
            aria-label="القصص المختارة"
            style={{ "--stagger-idx": 5 } as React.CSSProperties}
            className="stagger-in mt-7"
          >
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 className="font-display text-[17px] font-extrabold tracking-tight text-foreground">
                القصص والروايات
              </h2>
              <Link
                to="/stories"
                onMouseEnter={() => prefetchRoute("/stories")}
                className="rounded-full border border-foreground bg-secondary px-3 py-0.5 text-[11.5px] font-extrabold text-foreground transition hover:bg-primary whitespace-nowrap shrink-0"
              >
                عرض الكل
              </Link>
            </div>
            <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1.5">
              {featuredStories.map((story) => {
                const isUnlocked =
                  isDev ||
                  storyUnlockedSet.has(story.id) ||
                  Boolean(storyProgressById[story.id]);
                return (
                  <Link
                    key={story.id}
                    to={`/story/${story.id}`}
                    className="group relative shrink-0 transition active:scale-[0.98]"
                  >
                    <StoryCover
                      id={story.id}
                      title={story.title}
                      level={story.level}
                      alt={story.arabicTitle}
                      lang={prefs.active}
                      wordCount={story.wordCount}
                      parts={story.parts}
                      variant="card"
                      size="sm"
                      className={cn(
                        "w-[96px] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:scale-[1.02] sm:w-[108px]",
                        !isUnlocked && "brightness-[0.72] saturate-[0.55]",
                      )}
                    />
                    {!isUnlocked && (
                      <span
                        aria-label={`مقفولة (${STORY_PATH_KEY_COST} مفاتيح)`}
                        className="pointer-events-none absolute right-1.5 top-1.5 z-20 inline-flex items-center gap-0.5 rounded-full bg-[#3A2212]/90 px-1.5 py-0.5 text-[9.5px] font-bold text-[#FAF6EE] shadow-sm"
                      >
                        <Lock className="size-2.5" />
                        <span>{STORY_PATH_KEY_COST}</span>
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Daily Goals on Mobile/Tablet */}
        <div
          style={{ "--stagger-idx": 6 } as React.CSSProperties}
          className="stagger-in mt-7 lg:hidden"
        >
          <Goals />
        </div>

        {/* Crisp Ink-Outlined Footer Customization Pill — Developer Only */}
        {isDev && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={() => setCustomizeOpen(true)}
              className="surface surface-interactive inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2 text-[12px] font-extrabold text-foreground"
            >
              <SlidersHorizontal className="size-3.5 text-foreground" strokeWidth={2.1} />
              <span>تخصيص الألوان وتصميم الواجهة · {activeDesignMeta.name}</span>
            </button>
          </div>
        )}

        {/* Coming Soon Features at the Very Bottom */}
        <section
          aria-label={isDev ? "أقسام قيد التطوير المفتوحة للمطوّر" : "قريباً"}
          style={{ "--stagger-idx": 7 } as React.CSSProperties}
          className="stagger-in mt-8 border-t border-foreground/15 pt-6"
        >
          <div className="mb-3 flex items-center justify-between px-0.5">
            <h2 className="font-display text-[17px] font-extrabold tracking-tight text-foreground">
              {isDev ? "أقسام قيد التطوير" : "قريباً"}
            </h2>
            <span className="rounded-full border border-foreground bg-secondary px-2.5 py-0.5 text-[11px] font-extrabold text-foreground">
              {isDev ? "مفتوح للمطوّر" : "قيد التطوير"}
            </span>
          </div>
          {isDev ? (
            <div className="surface divide-y overflow-hidden rounded-[26px]" style={{ borderColor: "var(--list-divider)" }}>
              <Link
                to="/ai-coach"
                onMouseEnter={() => prefetchRoute("/ai-coach")}
                className="flex min-h-[60px] w-full items-center gap-3 border-b px-3.5 py-2.5 text-start transition hover:bg-secondary/45 active:bg-secondary/70"
                style={{ borderColor: "var(--list-divider)" }}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-[13px] border-[1.5px] border-foreground bg-muted text-foreground">
                  <Sparkles className="size-[18px]" strokeWidth={1.9} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-extrabold text-foreground">المعلم الذكي</span>
                  <span className="mt-0.5 block truncate text-[11.5px] font-medium text-muted-foreground">
                    الذكاء الاصطناعي · قراءة وتصحيح نطق
                  </span>
                </span>
                <ArrowLeft className="size-4 shrink-0 text-muted-foreground" />
              </Link>
              <Link
                to="/translate"
                onMouseEnter={() => prefetchRoute("/translate")}
                className="flex min-h-[60px] w-full items-center gap-3 border-b px-3.5 py-2.5 text-start transition hover:bg-secondary/45 active:bg-secondary/70"
                style={{ borderColor: "var(--list-divider)" }}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-[13px] border-[1.5px] border-foreground bg-muted text-foreground">
                  <Languages className="size-[18px]" strokeWidth={1.9} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-extrabold text-foreground">المترجم الشامل</span>
                  <span className="mt-0.5 block truncate text-[11.5px] font-medium text-muted-foreground">
                    صور، ملفات PDF، فيديو ونصوص
                  </span>
                </span>
                <ArrowLeft className="size-4 shrink-0 text-muted-foreground" />
              </Link>
              <button
                type="button"
                onClick={() => openNiChat()}
                className="flex min-h-[60px] w-full items-center gap-3 border-b px-3.5 py-2.5 text-start transition hover:bg-secondary/45 active:bg-secondary/70"
                style={{ borderColor: "var(--list-divider)" }}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-[13px] border-[1.5px] border-foreground bg-muted text-foreground">
                  <MessagesSquare className="size-[18px]" strokeWidth={1.9} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-extrabold text-foreground">المحادثة مع نا وني</span>
                  <span className="mt-0.5 block truncate text-[11.5px] font-medium text-muted-foreground">
                    دردشة وخطة ذكية مع Ni و NA
                  </span>
                </span>
                <ArrowLeft className="size-4 shrink-0 text-muted-foreground" />
              </button>
              <Link
                to="/ni-na-call"
                onMouseEnter={() => prefetchRoute("/ni-na-call")}
                className="flex min-h-[60px] w-full items-center gap-3 border-b px-3.5 py-2.5 text-start transition hover:bg-secondary/45 active:bg-secondary/70"
                style={{ borderColor: "var(--list-divider)" }}
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-[13px] border-[1.5px] border-foreground bg-muted text-foreground">
                  <Headphones className="size-[18px]" strokeWidth={1.9} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-extrabold text-foreground">المكالمة الصوتية</span>
                  <span className="mt-0.5 block truncate text-[11.5px] font-medium text-muted-foreground">
                    حوار صوتي مباشر مع Ni و NA
                  </span>
                </span>
                <ArrowLeft className="size-4 shrink-0 text-muted-foreground" />
              </Link>
              <Link
                to="/duel"
                onMouseEnter={() => prefetchRoute("/duel")}
                className="flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2.5 text-start transition hover:bg-secondary/45 active:bg-secondary/70"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-[13px] border-[1.5px] border-foreground bg-muted text-foreground">
                  <Swords className="size-[18px]" strokeWidth={1.9} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-extrabold text-foreground">مبارزة اللغة (١ ضد ١)</span>
                  <span className="mt-0.5 block truncate text-[11.5px] font-medium text-muted-foreground">
                    تحدّيات مباشرة ضد البوت أو الأصدقاء
                  </span>
                </span>
                <ArrowLeft className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </div>
          ) : (
            <div className="surface divide-y overflow-hidden rounded-[26px]" style={{ borderColor: "var(--list-divider)" }}>
              {[
                {
                  id: "ai-coach",
                  title: "المعلم الذكي",
                  sub: "الذكاء الاصطناعي · قراءة وتصحيح نطق",
                  icon: Sparkles,
                },
                {
                  id: "translate",
                  title: "المترجم الشامل",
                  sub: "صور، ملفات PDF، فيديو ونصوص",
                  icon: Languages,
                },
                {
                  id: "ni-na-chat",
                  title: "المحادثة مع نا وني",
                  sub: "دردشة وخطة ذكية مع Ni و NA",
                  icon: MessagesSquare,
                },
                {
                  id: "ni-na-call",
                  title: "المكالمة الصوتية",
                  sub: "حوار صوتي مباشر مع Ni و NA",
                  icon: Headphones,
                },
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toast.info(`${item.title} ستتوفر قريباً`)}
                    className={cn(
                      "flex min-h-[60px] w-full items-center gap-3 px-3.5 py-2.5 text-start opacity-85 transition hover:bg-secondary/45 active:bg-secondary/70",
                      idx < 3 && "border-b",
                    )}
                    style={idx < 3 ? { borderColor: "var(--list-divider)" } : undefined}
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-[13px] border-[1.5px] border-foreground bg-muted text-muted-foreground">
                      <Icon className="size-[18px]" strokeWidth={1.9} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-extrabold text-foreground">
                        {item.title}
                      </span>
                      <span className="mt-0.5 block truncate text-[11.5px] font-medium text-muted-foreground">
                        {item.sub}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full border border-foreground bg-secondary px-2.5 py-0.5 text-[11px] font-extrabold text-foreground">
                      قريباً
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {isDev && customizeOpen && (
          <Suspense fallback={null}>
            <LazyCustomizationSheet
              open={customizeOpen}
              onClose={() => setCustomizeOpen(false)}
              initialTab="colors"
            />
          </Suspense>
        )}
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-md overflow-x-clip px-4 pb-10 pt-3 md:max-w-3xl lg:max-w-5xl lg:px-6">
      {/* Top Hero Header Card adapted to active Home Design Preset */}
      {isStudioAppDesign(designId) ? (
        <StudioHomeHero
          designId={designId}
          user={user}
          profile={profile}
          activeLangName={activeLangName}
          langFlag={langInfo.flag}
          uiLangFlag={uiLangInfo.flag}
          uiLangNative={uiLangInfo.native}
          levelCode={levelInfo.code}
          levelName={levelInfo.name}
          nodeKind={nodeInfo.kind}
          nodeNumber={nodeInfo.number}
          levelPct={levelPct}
          started={started}
          completedStagesCount={completedStages.length}
          learnedWordsCount={learnedWordsCount}
          todayMinutes={todayMinutes}
          dailyHoursFormatted={formatDailyHoursNumeric(appStats.dailyUsageSeconds)}
          niHidden={niHidden}
          onToggleNiHidden={() => writeNiHidden(!niHidden)}
          onOpenCustomize={() => {
            if (isDev) setCustomizeOpen(true);
          }}
          isDeveloper={isDev}
          onGoogleSignIn={signInWithGoogle}
        />
      ) : designId === "bento" ? (
        <section className="hero-card relative overflow-hidden rounded-3xl p-4 animate-rise">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                to="/profile"
                onMouseEnter={() => prefetchRoute("/profile")}
                aria-label="الملف الشخصي"
                className="shrink-0 rounded-2xl bg-[var(--s-bg)] ring-2 ring-border/70 transition active:scale-95"
              >
                {user && profile?.avatarSrc ? (
                  <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-12 rounded-2xl" />
                ) : (
                  <div className="grid size-12 place-items-center rounded-2xl bg-secondary font-display text-lg font-bold text-foreground">
                    {(profile?.name?.[0] || "N").toUpperCase()}
                  </div>
                )}
              </Link>
              <div className="min-w-0">
                <Link to="/profile" className="block truncate text-base font-bold text-foreground">
                  {user ? (profile?.name ?? "nearfa") : "nearfa"}
                </Link>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                  <Link to="/settings?open=langs" className="inline-flex items-center gap-1 hover:text-foreground">
                    <span>{activeLangName}</span>
                    <span aria-hidden="true">{langInfo.flag}</span>
                  </Link>
                  <span>·</span>
                  <span>
                    {levelInfo.code} {levelInfo.name}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                to="/guide"
                onMouseEnter={() => prefetchRoute("/guide")}
                className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-secondary/80 px-2.5 text-[11px] font-bold text-foreground transition hover:bg-secondary"
              >
                <Compass className="size-3.5 text-primary" />
                <span>دلّيني</span>
              </Link>
              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                aria-label="تغيير تصميم الشاشة"
                className="grid size-8 place-items-center rounded-xl border border-border bg-secondary/80 text-foreground transition hover:bg-secondary"
              >
                <SlidersHorizontal className="size-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-2">
            <Link
              to="/learn"
              className="col-span-2 flex flex-col justify-between rounded-2xl bg-primary p-3 text-primary-foreground shadow-xs transition hover:opacity-95 active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold">
                  {started ? "متابعة المسار" : "ابدأ أول مرحلة"}
                </span>
                <span className="font-display text-[11px] font-bold tabular-nums opacity-90">
                  {levelPct}%
                </span>
              </div>
              <div className="mt-2">
                <p className="text-[11px] opacity-85">
                  {nodeInfo.kind === "stage"
                    ? `المرحلة ${nodeInfo.number}`
                    : `المراجعة ${nodeInfo.number}`}{" "}
                  · {completedStages.length} مكتملة
                </p>
                <span className="mt-1.5 block h-1.5 w-full overflow-hidden rounded-full bg-primary-foreground/25">
                  <span
                    className="block h-full rounded-full bg-primary-foreground transition-all duration-700"
                    style={{ width: `${levelPct}%` }}
                  />
                </span>
              </div>
            </Link>
            <button
              type="button"
              onClick={() => writeNiHidden(!niHidden)}
              className="flex items-center justify-center rounded-2xl border border-border bg-secondary/75 px-2 text-[11px] font-semibold text-muted-foreground transition hover:text-foreground"
            >
              {niHidden ? "إظهار Ni·NA" : "إخفاء Ni·NA"}
            </button>
          </div>
          {!user && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-2xl border border-primary/25 bg-background/70 px-3 py-2">
              <span className="min-w-0 truncate text-[11px] font-medium text-foreground">
                سجّل بحسابك حتى ينحفظ تقدّمك دائماً
              </span>
              <button
                type="button"
                onClick={async () => {
                  const err = await signInWithGoogle();
                  if (err) toast.error(err);
                  else toast.success("تم ربط حساب Google ومزامنة تقدّمك");
                }}
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-google px-2.5 text-[11px] font-semibold text-google-foreground border border-google-border"
              >
                <span>Google</span>
              </button>
            </div>
          )}
        </section>
      ) : designId === "tiles" ? (
        <section className="hero-card relative overflow-hidden rounded-3xl p-4 text-center animate-rise">
          <div className="flex items-center justify-between">
            <Link
              to="/guide"
              onMouseEnter={() => prefetchRoute("/guide")}
              className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-secondary/80 px-2.5 text-[11px] font-bold text-foreground"
            >
              <Compass className="size-3.5 text-primary" />
              <span>دلّيني</span>
            </Link>
            <div className="flex items-center gap-1.5">
              <Link
                to="/settings?open=ui-lang"
                className="inline-flex h-8 items-center gap-1 rounded-xl border border-border bg-secondary/70 px-2 text-[10.5px] font-medium text-muted-foreground"
              >
                <span aria-hidden="true">{uiLangInfo.flag}</span>
                <span data-no-ui-translate="true">{uiLangInfo.native}</span>
              </Link>
              {isDev && (
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(true)}
                  aria-label="تخصيص الشاشة"
                  className="grid size-8 place-items-center rounded-xl border border-border bg-secondary/80 text-foreground"
                >
                  <SlidersHorizontal className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          <Link
            to="/profile"
            onMouseEnter={() => prefetchRoute("/profile")}
            className="mx-auto mt-1 inline-block rounded-full ring-4 ring-primary/15 transition active:scale-95"
          >
            {user && profile?.avatarSrc ? (
              <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-16 rounded-full" />
            ) : (
              <div className="grid size-16 place-items-center rounded-full bg-secondary font-display text-2xl font-bold text-foreground">
                {(profile?.name?.[0] || "N").toUpperCase()}
              </div>
            )}
          </Link>
          <h1 className="mt-2 truncate text-lg font-bold text-foreground">
            {user ? (profile?.name ?? "nearfa") : "nearfa"}
          </h1>
          <Link
            to="/settings?open=langs"
            className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <span>{activeLangName}</span>
            <span aria-hidden="true">{langInfo.flag}</span>
            <span>· {levelInfo.code}</span>
          </Link>

          <div className="mt-3 flex items-center gap-2">
            <Link
              to="/learn"
              className="flex h-10 flex-1 items-center justify-center rounded-2xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs transition hover:opacity-95"
            >
              {started ? "متابعة المسار" : "ابدأ أول مرحلة"} ({levelPct}%)
            </Link>
            <button
              type="button"
              onClick={() => writeNiHidden(!niHidden)}
              className="flex h-10 shrink-0 items-center justify-center rounded-2xl border border-border bg-secondary px-3 text-xs font-semibold text-muted-foreground"
            >
              {niHidden ? "إظهار" : "إخفاء"}
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 divide-x divide-x-reverse divide-border rounded-2xl bg-secondary/55 py-2 text-[11px] font-semibold tabular-nums">
            <span>{completedStages.length} مرحلة</span>
            <span>{learnedWordsCount} كلمة</span>
            <span>{todayMinutes} د اليوم</span>
          </div>
        </section>
      ) : designId === "compact" ? (
        <section className="hero-card relative overflow-hidden rounded-2xl p-3 animate-rise">
          <div className="flex items-center gap-2.5">
            <Link
              to="/profile"
              onMouseEnter={() => prefetchRoute("/profile")}
              aria-label="الملف الشخصي"
              className="shrink-0 rounded-full ring-2 ring-border"
            >
              {user && profile?.avatarSrc ? (
                <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-10 rounded-full" />
              ) : (
                <div className="grid size-10 place-items-center rounded-full bg-secondary font-display text-base font-bold text-foreground">
                  {(profile?.name?.[0] || "N").toUpperCase()}
                </div>
              )}
            </Link>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-sm font-bold text-foreground">
                  {user ? (profile?.name ?? "nearfa") : "nearfa"}
                </h1>
                <Link
                  to="/settings?open=langs"
                  className="shrink-0 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                >
                  {langInfo.flag} {activeLangName}
                </Link>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/12">
                  <span
                    className="block h-full rounded-full bg-bar transition-all duration-700"
                    style={{ width: `${levelPct}%` }}
                  />
                </span>
                <span className="font-display text-[10.5px] font-bold tabular-nums text-muted-foreground">
                  {levelInfo.code} · {levelPct}%
                </span>
              </div>
            </div>
            <Link
              to="/learn"
              className="flex h-8 shrink-0 items-center justify-center rounded-xl bg-primary px-3 text-[11px] font-bold text-primary-foreground whitespace-nowrap"
            >
              {started ? "متابعة" : "ابدأ"}
            </Link>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-border/60 pt-2 text-[10.5px] text-muted-foreground">
            <div className="flex items-center gap-2 tabular-nums">
              <span>{completedStages.length} مرحلة</span>
              <span>·</span>
              <span>{todayMinutes}د</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Link to="/guide" className="font-semibold text-primary hover:underline">
                دلّيني
              </Link>
              <span>·</span>
              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                className="font-semibold text-foreground hover:text-primary"
              >
                الشكل
              </button>
            </div>
          </div>
        </section>
      ) : designId === "dock" ? (
        <section className="hero-card relative overflow-hidden rounded-[26px] p-3.5 animate-rise">
          <div className="flex items-center justify-between gap-2.5">
            <Link to="/profile" className="flex min-w-0 items-center gap-2.5">
              {user && profile?.avatarSrc ? (
                <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-11 rounded-2xl" />
              ) : (
                <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-secondary font-display text-base font-bold text-foreground">
                  {(profile?.name?.[0] || "N").toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold text-foreground">
                  {user ? (profile?.name ?? "nearfa") : "nearfa"}
                </h1>
                <p className="truncate text-[11px] text-muted-foreground">
                  {langInfo.flag} {activeLangName} · {levelInfo.code}
                </p>
              </div>
            </Link>
            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                to="/guide"
                onMouseEnter={() => prefetchRoute("/guide")}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-secondary px-2.5 text-[11px] font-bold text-foreground"
              >
                <Compass className="size-3.5 text-primary" />
                <span>دلّيني</span>
              </Link>
              {isDev && (
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(true)}
                  aria-label="تخصيص الشاشة"
                  className="grid size-8 place-items-center rounded-full bg-secondary text-foreground"
                >
                  <SlidersHorizontal className="size-3.5" />
                </button>
              )}
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Link
              to="/learn"
              className="flex h-10 flex-1 items-center justify-between rounded-2xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs transition hover:opacity-95"
            >
              <span>{started ? `متابعة · المرحلة ${nodeInfo.number}` : "ابدأ أول مرحلة"}</span>
              <span className="font-display tabular-nums opacity-90">{levelPct}%</span>
            </Link>
          </div>
        </section>
      ) : designId === "magazine" ? (
        <section className="hero-card relative overflow-hidden rounded-2xl p-4 sm:p-5 animate-rise">
          <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-2.5 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-1.5 tabular-nums">
              <Link to="/settings?open=langs" className="font-semibold text-foreground hover:text-primary">
                {langInfo.flag} {activeLangName}
              </Link>
              <span>·</span>
              <span>{levelInfo.code} {levelInfo.name}</span>
              <span>·</span>
              <span>{todayMinutes} دقيقة اليوم</span>
            </div>
            <div className="flex items-center gap-2">
              <Link to="/guide" className="font-bold text-primary hover:underline">
                دلّيني
              </Link>
              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                aria-label="تغيير الشكل"
                className="text-muted-foreground hover:text-foreground"
              >
                <SlidersHorizontal className="size-3.5" />
              </button>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
                {user ? (profile?.name ?? "nearfa") : "nearfa"}
              </h1>
              <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                {completedStages.length} مرحلة مكتملة · {learnedWordsCount} كلمة مكتسبة
              </p>
            </div>
            <Link to="/profile" className="shrink-0">
              {user && profile?.avatarSrc ? (
                <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-13 rounded-2xl" />
              ) : (
                <div className="grid size-13 place-items-center rounded-2xl bg-secondary font-display text-lg font-bold text-foreground">
                  {(profile?.name?.[0] || "N").toUpperCase()}
                </div>
              )}
            </Link>
          </div>
          <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-foreground/10">
            <span
              className="block h-full rounded-full bg-primary transition-all duration-700"
              style={{ width: `${levelPct}%` }}
            />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Link
              to="/learn"
              className="flex h-10 flex-1 items-center justify-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition hover:opacity-95"
            >
              {started ? "متابعة القراءة والتعلّم" : "ابدأ أول مرحلة"} ({levelPct}%)
            </Link>
          </div>
        </section>
      ) : designId === "capsule" ? (
        <section className="hero-card relative overflow-hidden rounded-[32px] p-4 animate-rise">
          <div className="flex items-center gap-3">
            <Link to="/profile" className="shrink-0 rounded-full ring-2 ring-primary/25">
              {user && profile?.avatarSrc ? (
                <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-14 rounded-full" />
              ) : (
                <div className="grid size-14 place-items-center rounded-full bg-secondary font-display text-xl font-bold text-foreground">
                  {(profile?.name?.[0] || "N").toUpperCase()}
                </div>
              )}
            </Link>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-base font-bold text-foreground">
                {user ? (profile?.name ?? "nearfa") : "nearfa"}
              </h1>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                <Link to="/settings?open=langs" className="hover:text-foreground">
                  {langInfo.flag} {activeLangName}
                </Link>
                <span>·</span>
                <span className="tabular-nums">{levelInfo.code} · {levelPct}%</span>
              </div>
            </div>
            {isDev && (
              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                aria-label="تخصيص الشاشة"
                className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-secondary/80 text-foreground"
              >
                <SlidersHorizontal className="size-4" />
              </button>
            )}
          </div>
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <Link
              to="/learn"
              className="flex h-10 min-w-[140px] flex-1 items-center justify-center rounded-full bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs"
            >
              {started ? "متابعة التعلّم" : "ابدأ أول مرحلة"}
            </Link>
            <Link
              to="/guide"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-secondary px-3.5 text-xs font-bold text-foreground"
            >
              <Compass className="size-3.5 text-primary" />
              <span>دلّيني</span>
            </Link>
          </div>
        </section>
      ) : designId === "dashboard" ? (
        <section className="hero-card relative overflow-hidden rounded-2xl p-4 animate-rise">
          <div className="flex items-center justify-between gap-2">
            <Link to="/profile" className="flex min-w-0 items-center gap-2.5">
              {user && profile?.avatarSrc ? (
                <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-10 rounded-xl" />
              ) : (
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary font-display text-base font-bold text-foreground">
                  {(profile?.name?.[0] || "N").toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h1 className="truncate text-sm font-bold text-foreground">
                  {user ? (profile?.name ?? "nearfa") : "nearfa"}
                </h1>
                <p className="text-[11px] text-muted-foreground">
                  {langInfo.flag} {activeLangName} · المرحلة {nodeInfo.number}
                </p>
              </div>
            </Link>
            <div className="flex shrink-0 items-center gap-1.5">
              <Link
                to="/guide"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-secondary/70 px-2.5 text-[11px] font-bold text-foreground"
              >
                <Compass className="size-3.5 text-primary" />
                <span>دلّيني</span>
              </Link>
              {isDev && (
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(true)}
                  aria-label="تخصيص الشاشة"
                  className="grid size-8 place-items-center rounded-lg border border-border bg-secondary/70 text-foreground"
                >
                  <SlidersHorizontal className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-4 gap-2 text-center tabular-nums">
            <div className="rounded-xl border border-border/70 bg-background/60 px-2 py-2">
              <p className="font-display text-sm font-bold text-primary">{levelInfo.code}</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">المستوى</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/60 px-2 py-2">
              <p className="font-display text-sm font-bold text-foreground">{completedStages.length}</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">المراحل</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/60 px-2 py-2">
              <p className="font-display text-sm font-bold text-foreground">{learnedWordsCount}</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">الكلمات</p>
            </div>
            <div className="rounded-xl border border-border/70 bg-background/60 px-2 py-2">
              <p className="font-display text-sm font-bold text-foreground">{todayMinutes}د</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">اليوم</p>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <Link
              to="/learn"
              className="flex h-9 flex-1 items-center justify-center rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground"
            >
              {started ? "متابعة المسار" : "ابدأ أول مرحلة"} · {levelPct}%
            </Link>
          </div>
        </section>
      ) : designId === "showcase" ? (
        <section className="hero-card relative overflow-hidden rounded-3xl animate-rise">
          <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-primary/25 via-secondary to-accent/30 sm:h-48">
            {profile?.coverSrc ? (
              <img
                src={profile.coverSrc}
                alt={profile?.name ? `غلاف ${profile.name}` : "غلاف الملف الشخصي"}
                referrerPolicy="no-referrer"
                className="size-full object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="hero-stripes pointer-events-none absolute inset-0 opacity-90"
              />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10"
            />
            <div className="absolute inset-x-3 top-3 flex items-center justify-between">
              <Link
                to="/guide"
                className="inline-flex h-8 items-center gap-1 rounded-full bg-black/45 px-3 text-[11px] font-semibold text-white backdrop-blur-md ring-1 ring-white/20"
              >
                <Compass className="size-3.5" />
                <span>دلّيني</span>
              </Link>
              {isDev && (
                <button
                  type="button"
                  onClick={() => setCustomizeOpen(true)}
                  aria-label="تخصيص الشاشة"
                  className="grid size-8 place-items-center rounded-full bg-black/45 text-white backdrop-blur-md ring-1 ring-white/20"
                >
                  <SlidersHorizontal className="size-3.5" />
                </button>
              )}
            </div>
            <div className="absolute inset-x-4 bottom-3.5 flex items-end justify-between gap-3">
              <Link to="/profile" className="flex min-w-0 items-center gap-3">
                {user && profile?.avatarSrc ? (
                  <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-13 rounded-2xl ring-2 ring-white/70" />
                ) : (
                  <div className="grid size-13 shrink-0 place-items-center rounded-2xl bg-black/50 font-display text-lg font-bold text-white ring-2 ring-white/50">
                    {(profile?.name?.[0] || "N").toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 text-white">
                  <h1 className="truncate text-lg font-bold leading-tight">
                    {user ? (profile?.name ?? "nearfa") : "nearfa"}
                  </h1>
                  <p className="mt-0.5 text-xs text-white/85">
                    {langInfo.flag} {activeLangName} · {levelInfo.code} {levelInfo.name}
                  </p>
                </div>
              </Link>
              <span className="shrink-0 font-display text-xs font-bold tabular-nums text-white/90">
                {levelPct}%
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 p-3">
            <Link
              to="/learn"
              className="flex h-10 flex-1 items-center justify-center rounded-2xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs"
            >
              {started ? "متابعة الرحلة" : "ابدأ أول مرحلة"}
            </Link>
          </div>
        </section>
      ) : designId === "minimal" ? (
        <section className="border-b border-border/70 pb-4 pt-1 animate-rise">
          <div className="flex items-center justify-between gap-3">
            <Link to="/profile" className="flex min-w-0 items-center gap-2.5">
              {user && profile?.avatarSrc ? (
                <UserAvatar src={profile.avatarSrc} name={profile.name} className="size-10 rounded-full" />
              ) : (
                <div className="grid size-10 shrink-0 place-items-center rounded-full bg-muted font-display text-sm font-bold text-foreground">
                  {(profile?.name?.[0] || "N").toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h1 className="truncate text-base font-bold text-foreground">
                  {user ? (profile?.name ?? "nearfa") : "nearfa"}
                </h1>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {activeLangName} · {levelInfo.code} · {completedStages.length} مرحلة · {todayMinutes}د
                </p>
              </div>
            </Link>
            <Link
              to="/learn"
              className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground whitespace-nowrap"
            >
              {started ? "متابعة" : "ابدأ"}
            </Link>
          </div>
          <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-border">
            <span
              className="block h-full bg-primary transition-all duration-700"
              style={{ width: `${levelPct}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <Link to="/settings?open=langs" className="hover:text-foreground hover:underline">
              تغيير اللغة ({langInfo.flag})
            </Link>
            <div className="flex items-center gap-3">
              <Link to="/guide" className="font-semibold text-primary hover:underline">
                دلّيني
              </Link>
              <button
                type="button"
                onClick={() => setCustomizeOpen(true)}
                className="hover:text-foreground hover:underline"
              >
                الشكل
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section
          className={cn(
            "hero-card relative overflow-hidden animate-rise",
            designId === "focus" && "rounded-[28px]",
            designId === "editorial" && "rounded-xl",
            designId === "classic" && "rounded-3xl",
          )}
        >
          <PathBuddyCompanion anchorClassName="top-2.5 left-3" size={52} />
          {/* User Cover Banner */}
          <div
            className={cn(
              "relative w-full overflow-hidden bg-gradient-to-br from-primary/15 via-secondary to-accent/25",
              designId === "focus"
                ? "h-32 sm:h-36"
                : designId === "editorial"
                  ? "h-16 sm:h-20"
                  : "h-24 sm:h-28",
            )}
          >
            <Link
              to="/profile"
              onMouseEnter={() => prefetchRoute("/profile")}
              onTouchStart={() => prefetchRoute("/profile")}
              aria-label="الملف الشخصي الكامل"
              className="block size-full"
            >
              {profile?.coverSrc ? (
                <img
                  src={profile.coverSrc}
                  alt={profile?.name ? `غلاف ${profile.name}` : "غلاف الملف الشخصي"}
                  referrerPolicy="no-referrer"
                  className="size-full object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="hero-stripes pointer-events-none absolute inset-0 opacity-85"
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/35 to-transparent"
              />
              <span
                className={cn(
                  "pointer-events-none absolute bottom-2.5 left-3 inline-flex items-center gap-1 bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-md ring-1 ring-white/20",
                  designId === "editorial" ? "rounded-md" : "rounded-full",
                )}
              >
                <UserRound className="size-3" />
                <span>البروفايل</span>
              </span>
            </Link>
            {!niHidden && (
              <div className="pointer-events-none absolute left-3 top-2.5 hidden items-center gap-1 sm:flex">
                <div data-na-home="true" aria-hidden="true" className="h-[26px] w-[34px]" />
                <div data-ni-home="true" aria-hidden="true" className="h-[26px] w-[34px]" />
              </div>
            )}
            <Link
              to="/guide"
              onMouseEnter={() => prefetchRoute("/guide")}
              onTouchStart={() => prefetchRoute("/guide")}
              aria-label="دلّيني دليل التائهين"
              className={cn(
                "absolute bottom-2.5 right-3 z-10 inline-flex items-center gap-1 bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white/95 backdrop-blur-md ring-1 ring-white/20 transition hover:bg-black/65 active:scale-95",
                designId === "editorial" ? "rounded-md" : "rounded-full",
              )}
            >
              <Compass className="size-3" />
              <span>دلّيني</span>
            </Link>
          </div>

          <div
            className={cn(
              "relative z-10",
              designId === "focus" ? "px-5 pb-4" : "px-3.5 pb-3 sm:px-4 sm:pb-3.5",
            )}
          >
            {/* Overlapping User Avatar + Name & Language */}
            <div className="flex items-end gap-3">
              <Link
                to="/profile"
                onMouseEnter={() => prefetchRoute("/profile")}
                onTouchStart={() => prefetchRoute("/profile")}
                aria-label="الملف الشخصي"
                className={cn(
                  "shrink-0 bg-[var(--s-bg)] ring-[3px] ring-[var(--s-bg)] shadow-sm transition active:scale-95",
                  designId === "focus"
                    ? "-mt-10 rounded-full"
                    : designId === "editorial"
                      ? "-mt-6 rounded-xl"
                      : "-mt-8 rounded-full",
                )}
              >
                {user && profile?.avatarSrc ? (
                  <UserAvatar
                    src={profile.avatarSrc}
                    name={profile.name}
                    className={cn(
                      designId === "focus"
                        ? "size-20 rounded-full"
                        : designId === "editorial"
                          ? "size-14 rounded-xl"
                          : "size-16 rounded-full",
                    )}
                  />
                ) : (
                  <div
                    className={cn(
                      "grid place-items-center bg-secondary font-display font-bold text-foreground",
                      designId === "focus"
                        ? "size-20 rounded-full text-2xl"
                        : designId === "editorial"
                          ? "size-14 rounded-xl text-xl"
                          : "size-16 rounded-full text-2xl",
                    )}
                  >
                    {(profile?.name?.[0] || "N").toUpperCase()}
                  </div>
                )}
              </Link>
              <div className="min-w-0 flex-1 pt-1.5">
                <Link
                  to="/profile"
                  onMouseEnter={() => prefetchRoute("/profile")}
                  className="block min-w-0 transition hover:opacity-85"
                >
                  <h1
                    className={cn(
                      "truncate font-bold leading-tight text-foreground",
                      designId === "focus" ? "text-xl sm:text-2xl" : "text-lg sm:text-xl",
                    )}
                  >
                    {user ? (profile?.name ?? "nearfa") : "nearfa"}
                  </h1>
                </Link>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                  <Link
                    to="/settings?open=langs"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
                  >
                    <span>{activeLangName}</span>
                    <span aria-hidden="true">{langInfo.flag}</span>
                  </Link>
                  <span aria-hidden="true" className="text-[10px] text-muted-foreground/50">·</span>
                  <Link
                    to="/settings?open=ui-lang"
                    aria-label="تغيير لغة التطبيق"
                    className={cn(
                      "inline-flex items-center gap-1 border border-border/70 bg-secondary/70 px-2 py-0.5 text-[10.5px] font-medium text-muted-foreground transition hover:text-foreground",
                      designId === "editorial" ? "rounded-md" : "rounded-full",
                    )}
                  >
                    <span aria-hidden="true">{uiLangInfo.flag}</span>
                    <span data-no-ui-translate="true">{uiLangInfo.native}</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Stage progress bar */}
            <div className="relative z-10 mt-2.5 flex items-center gap-2.5">
              <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                {nodeInfo.kind === "stage"
                  ? `المرحلة ${nodeInfo.number}`
                  : `المراجعة ${nodeInfo.number}`}
              </span>
              <span className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-foreground/12">
                <span
                  className="block h-full rounded-full bg-bar transition-all duration-700"
                  style={{ width: `${levelPct}%` }}
                />
              </span>
              <span className="shrink-0 font-display text-[11px] font-medium tabular-nums text-muted-foreground">
                {levelPct}%
              </span>
            </div>

            {/* Action row */}
            <div className="relative z-10 mt-2.5 flex items-center gap-1.5">
              <Link
                to="/learn"
                className={cn(
                  "flex min-w-0 flex-1 items-center justify-center bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-xs transition hover:opacity-95 active:scale-[0.99] whitespace-nowrap",
                  designId === "focus"
                    ? "h-11 rounded-2xl text-sm"
                    : designId === "editorial"
                      ? "h-9 rounded-lg"
                      : "h-9 rounded-full",
                )}
              >
                {started ? "متابعة" : "ابدأ أول مرحلة"}
              </Link>
              <button
                type="button"
                onClick={() => writeNiHidden(!niHidden)}
                aria-label={niHidden ? "إظهار الروبوتين NI و NA" : "إخفاء الروبوتين NI و NA"}
                className={cn(
                  "flex shrink-0 items-center justify-center border border-border bg-secondary/90 px-3 text-[11px] font-semibold text-foreground transition hover:bg-secondary active:scale-95 whitespace-nowrap",
                  designId === "focus"
                    ? "h-11 rounded-2xl"
                    : designId === "editorial"
                      ? "h-9 rounded-lg"
                      : "h-9 rounded-full",
                )}
              >
                {niHidden ? "إظهار" : "إخفاء"}
              </button>
            </div>

            {/* Inline bottom stats strip */}
            {designId === "editorial" ? (
              <div className="mt-3 grid grid-cols-4 divide-x divide-x-reverse divide-border rounded-lg border border-border/70 bg-background/50 py-1.5 text-center text-[10.5px] font-medium text-muted-foreground tabular-nums">
                <span className="font-bold text-foreground">{levelInfo.code}</span>
                <span>{completedStages.length} مرحلة</span>
                <span>{learnedWordsCount} كلمة</span>
                <span>{todayMinutes}د اليوم</span>
              </div>
            ) : (
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10.5px] font-medium text-muted-foreground tabular-nums">
                <span className="text-foreground/90 font-semibold">
                  {levelInfo.code} {levelInfo.name}
                </span>
                <span>{completedStages.length} مراحل</span>
                <span>{learnedWordsCount} كلمات</span>
                <span>{todayMinutes} دقيقة</span>
                {isDev && (
                  <span>{formatDailyHoursNumeric(appStats.dailyUsageSeconds)} ساعة اليوم</span>
                )}
              </div>
            )}

            {!user && (
              <div
                className={cn(
                  "mt-2.5 flex items-center justify-between gap-2 border border-primary/25 bg-background/70 px-3 py-2",
                  designId === "editorial" ? "rounded-lg" : "rounded-2xl",
                )}
              >
                <span className="min-w-0 truncate text-[11px] font-medium text-foreground">
                  سجّل بحسابك حتى ينحفظ تقدّمك دائماً
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      const err = await signInWithGoogle();
                      if (err) toast.error(err);
                      else toast.success("تم ربط حساب Google ومزامنة تقدّمك");
                    }}
                    className="inline-flex h-7 items-center gap-1 rounded-full bg-google px-2.5 text-[11px] font-semibold text-google-foreground border border-google-border transition active:scale-95"
                  >
                    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                    </svg>
                    <span>Google</span>
                  </button>
                  <Link
                    to="/settings"
                    className="inline-flex h-7 items-center rounded-full border border-border bg-secondary px-2.5 text-[11px] font-semibold text-foreground transition active:scale-95"
                  >
                    بالبريد
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Dynamic Ordered Home Sections */}
      {renderEntries.map((entry, idx) => {
        if (entry.kind === "single") {
          if (entry.blockId === "quickTabs") return renderQuickTabsBlock();
          if (entry.blockId === "goals") {
            return (
              <div key="goals" className="mt-4">
                <Goals />
              </div>
            );
          }
          if (entry.blockId === "everyday") {
            return renderEverydaySection();
          }
          if (entry.blockId === "specialties") {
            return (
              <SpecialtiesShowcase
                key="specialties"
                lang={prefs.active}
                uiLang={prefs.uiLang}
                uiDir={uiLangInfo.dir}
                hasWallpaper={hasWallpaper}
              />
            );
          }
          return null;
        }

        const renderedGroups = entry.groups
          .map((gid) => renderGroupSection(gid))
          .filter(Boolean);
        if (renderedGroups.length === 0) return null;

        const twoColGroups =
          designId === "classic" ||
          designId === "compact" ||
          designId === "minimal" ||
          designId === "cupertino" ||
          designId === "notion";

        return (
          <div
            key={`grid-${idx}`}
            className={cn(
              "mt-6 grid grid-cols-1 gap-6",
              twoColGroups && "lg:grid-cols-2",
            )}
          >
            {renderedGroups}
          </div>
        );
      })}

      {/* Quick Live Home Customization Trigger — Developer Only */}
      {isDev && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => setCustomizeOpen(true)}
            className={cn(
              "surface inline-flex min-h-[42px] items-center gap-2 border border-border/70 px-4 py-2 text-xs font-semibold text-muted-foreground transition hover:text-foreground active:scale-95",
              designId === "editorial" ? "rounded-xl" : "rounded-full",
            )}
          >
            <SlidersHorizontal className="size-3.5 text-primary" />
            <span>تخصيص شكل وترتيب الرئيسية · {activeDesignMeta.name}</span>
          </button>
        </div>
      )}

      {/* Coming Soon Features at the Very Bottom */}
      <section aria-label={isDev ? "أقسام قيد التطوير المفتوحة للمطوّر" : "قريباً"} className="mt-8 border-t border-border/70 pt-5">
        <div className="mb-2.5 flex items-center justify-between px-0.5">
          <h2 className="text-sm font-bold text-foreground">
            {isDev ? "أقسام قيد التطوير" : "قريباً"}
          </h2>
          <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-[10.5px] font-semibold text-muted-foreground">
            {isDev ? "مفتوح للمطوّر" : "قيد التطوير"}
          </span>
        </div>
        {isDev ? (
          <div className="surface divide-y divide-border overflow-hidden rounded-2xl">
            <SectionRow
              to="/ai-coach"
              icon={Sparkles}
              title="المعلم الذكي"
              sub="الذكاء الاصطناعي · قراءة وتصحيح نطق"
            />
            <SectionRow
              to="/translate"
              icon={Languages}
              title="المترجم الشامل"
              sub="صور، ملفات PDF، فيديو ونصوص"
            />
            <SectionRow
              icon={MessagesSquare}
              title="المحادثة مع نا وني"
              sub="دردشة وخطة ذكية مع Ni و NA"
              onPress={() => openNiChat()}
            />
            <SectionRow
              to="/ni-na-call"
              icon={Headphones}
              title="المكالمة الصوتية"
              sub="حوار صوتي مباشر مع Ni و NA"
            />
            <SectionRow
              to="/duel"
              icon={Swords}
              title="مبارزة اللغة (١ ضد ١)"
              sub="تحدّيات مباشرة ضد البوت أو الأصدقاء"
            />
          </div>
        ) : (
          <div className="surface divide-y divide-border overflow-hidden rounded-2xl">
            <SectionRow
              icon={Sparkles}
              title="المعلم الذكي"
              sub="الذكاء الاصطناعي · قراءة وتصحيح نطق"
              comingSoon
              onPress={() => toast.info("المعلم الذكي سيتوفر قريباً")}
            />
            <SectionRow
              icon={Languages}
              title="المترجم الشامل"
              sub="صور، ملفات PDF، فيديو ونصوص"
              comingSoon
              onPress={() => toast.info("المترجم الشامل سيتوفر قريباً")}
            />
            <SectionRow
              icon={MessagesSquare}
              title="المحادثة مع نا وني"
              sub="دردشة وخطة ذكية مع Ni و NA"
              comingSoon
              onPress={() => toast.info("المحادثة مع نا وني ستتوفر قريباً")}
            />
            <SectionRow
              icon={Headphones}
              title="المكالمة الصوتية"
              sub="حوار صوتي مباشر مع Ni و NA"
              comingSoon
              onPress={() => toast.info("المكالمة الصوتية ستتوفر قريباً")}
            />
          </div>
        )}
      </section>

      {isDev && customizeOpen && (
        <Suspense fallback={null}>
          <LazyCustomizationSheet
            open={customizeOpen}
            onClose={() => setCustomizeOpen(false)}
            initialTab="layout"
          />
        </Suspense>
      )}
    </main>
  );
}

function SectionRow({
  to,
  onPress,
  icon: Icon,
  title,
  sub,
  badge,
  comingSoon,
}: {
  to?: string;
  onPress?: () => void;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  sub?: string;
  badge?: number;
  comingSoon?: boolean;
}) {
  const content = (
    <>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-border/70 bg-muted text-foreground">
        <Icon className="size-[19px]" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold text-foreground">{title}</span>
        {sub && (
          <span className="mt-0.5 block truncate text-[11.5px] text-muted-foreground">
            {sub}
          </span>
        )}
      </span>
      {comingSoon ? (
        <span className="shrink-0 rounded-full border border-border bg-muted px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground">
          قريباً
        </span>
      ) : badge !== undefined && badge > 0 ? (
        <span className="inline-flex min-w-[26px] items-center justify-center rounded-lg bg-[#D9468F] px-2 py-0.5 font-display text-[11px] font-bold text-white tabular-nums">
          {badge}
        </span>
      ) : (
        <ArrowLeft className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
      )}
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        onMouseEnter={() => prefetchRoute(to)}
        onTouchStart={() => prefetchRoute(to)}
        onFocus={() => prefetchRoute(to)}
        onClick={onPress}
        className="group flex min-h-[64px] items-center gap-3.5 px-3.5 py-3 text-start transition hover:bg-muted/45 active:bg-muted"
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onPress}
      className="group flex min-h-[64px] w-full items-center gap-3.5 px-3.5 py-3 text-start transition hover:bg-muted/45 active:bg-muted"
    >
      {content}
    </button>
  );
}

type HomeTileVariant =
  | "raycast"
  | "stripe"
  | "cupertino"
  | "duolingo"
  | "linear"
  | "notion"
  | "spotify"
  | "airbnb"
  | "bento"
  | "bento-wide"
  | "tiles"
  | "compact"
  | "focus"
  | "editorial-shelf"
  | "editorial-box"
  | "dock"
  | "magazine-lead"
  | "magazine-item"
  | "capsule"
  | "dashboard"
  | "showcase"
  | "minimal";

function HomeTileCard({
  to,
  onPress,
  icon: Icon,
  title,
  sub,
  badge,
  comingSoon,
  indexNum,
  variant,
}: {
  to?: string;
  onPress?: () => void;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  sub?: string;
  badge?: number;
  comingSoon?: boolean;
  indexNum?: number;
  variant: HomeTileVariant;
}) {
  const badgeNode = comingSoon ? (
    <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
      قريباً
    </span>
  ) : badge !== undefined && badge > 0 ? (
    <span className="inline-flex min-w-[24px] shrink-0 items-center justify-center rounded-lg bg-[#D9468F] px-1.5 py-0.5 font-display text-[11px] font-bold text-white tabular-nums">
      {badge}
    </span>
  ) : null;

  const formattedIdx =
    indexNum !== undefined ? String(indexNum).padStart(2, "0") : null;

  let containerClass = "";
  let body: React.ReactNode = null;

  if (variant === "raycast") {
    containerClass =
      "surface surface-interactive group flex min-h-[62px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-start";
    body = (
      <>
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-secondary/80 text-foreground/90 transition-colors group-hover:border-primary/40 group-hover:text-primary">
            <Icon className="size-[17px]" strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-bold text-foreground">{title}</p>
            {sub && (
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{sub}</p>
            )}
          </div>
        </div>
        {badgeNode ?? (
          <div className="flex shrink-0 items-center gap-2">
            {formattedIdx && (
              <span className="font-mono text-[10px] font-semibold text-muted-foreground/70 tabular-nums">
                {formattedIdx}
              </span>
            )}
            <ArrowLeft className="size-3.5 text-muted-foreground/60 transition-transform duration-150 group-hover:-translate-x-0.5 group-hover:text-primary" />
          </div>
        )}
      </>
    );
  } else if (variant === "stripe") {
    containerClass =
      "surface surface-interactive group flex min-h-[66px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-start";
    body = (
      <>
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-primary transition-transform duration-150 group-hover:scale-105">
            <Icon className="size-[19px]" strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-bold text-foreground">{title}</p>
            {sub && (
              <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">{sub}</p>
            )}
          </div>
        </div>
        {badgeNode ?? (
          <ArrowLeft className="size-4 shrink-0 text-muted-foreground/65 transition-transform duration-150 group-hover:-translate-x-0.5 group-hover:text-primary" />
        )}
      </>
    );
  } else if (variant === "cupertino") {
    containerClass =
      "group flex min-h-[60px] w-full items-center gap-3.5 px-4 py-3 text-start transition hover:bg-muted/45 active:bg-muted/70";
    body = (
      <>
        <span className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-primary/12 text-primary">
          <Icon className="size-[18px]" strokeWidth={1.9} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-semibold text-foreground">{title}</span>
          {sub && (
            <span className="mt-0.5 block truncate text-[11.5px] text-muted-foreground">
              {sub}
            </span>
          )}
        </span>
        {badgeNode ?? (
          <ArrowLeft className="size-4 shrink-0 text-muted-foreground/55 transition-transform group-hover:-translate-x-0.5" />
        )}
      </>
    );
  } else if (variant === "duolingo") {
    const duoColors = [
      "bg-[#58CC02] text-white",
      "bg-[#1CB0F6] text-white",
      "bg-[#FF9600] text-white",
      "bg-[#CE82FF] text-white",
      "bg-[#FF4B4B] text-white",
    ];
    const iconTone = duoColors[((indexNum ?? 1) - 1) % duoColors.length];
    containerClass =
      "surface group flex min-h-[72px] w-full items-center justify-between gap-3 rounded-2xl px-3.5 py-3 text-start transition hover:-translate-y-0.5 active:translate-y-[2px]";
    body = (
      <>
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "grid size-11 shrink-0 place-items-center rounded-xl shadow-[0_3px_0_0_rgba(0,0,0,0.16)]",
              iconTone,
            )}
          >
            <Icon className="size-5" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-extrabold text-foreground">{title}</p>
            {sub && (
              <p className="mt-0.5 truncate text-[11.5px] font-medium text-muted-foreground">
                {sub}
              </p>
            )}
          </div>
        </div>
        {badgeNode ?? (
          <ArrowLeft className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
        )}
      </>
    );
  } else if (variant === "linear") {
    containerClass =
      "surface group flex min-h-[60px] w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-start transition hover:border-foreground/20 active:scale-[0.99]";
    body = (
      <>
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-secondary/70 text-foreground/85 transition group-hover:text-primary">
            <Icon className="size-4" strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {formattedIdx && (
                <span className="font-display text-[10px] font-medium tabular-nums text-muted-foreground/75">
                  {formattedIdx}
                </span>
              )}
              <p className="truncate text-[13px] font-semibold text-foreground">{title}</p>
            </div>
            {sub && (
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{sub}</p>
            )}
          </div>
        </div>
        {badgeNode ?? (
          <ArrowLeft className="size-3.5 shrink-0 text-muted-foreground/60 transition-transform group-hover:-translate-x-0.5 group-hover:text-foreground" />
        )}
      </>
    );
  } else if (variant === "notion") {
    containerClass =
      "group flex min-h-[54px] w-full items-center justify-between gap-3 px-1.5 py-2.5 text-start transition hover:bg-muted/50 active:bg-muted/80";
    body = (
      <>
        <div className="flex min-w-0 items-center gap-3">
          <Icon className="size-[17px] shrink-0 text-muted-foreground transition group-hover:text-primary" strokeWidth={1.75} />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold text-foreground">{title}</p>
            {sub && (
              <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">{sub}</p>
            )}
          </div>
        </div>
        {badgeNode ?? (
          <ArrowLeft className="size-3.5 shrink-0 text-muted-foreground/55 transition-transform group-hover:-translate-x-0.5" />
        )}
      </>
    );
  } else if (variant === "spotify") {
    const coverPalettes = [
      "from-[#1DB954]/30 via-[#1E3A2A] to-[#141414]",
      "from-[#E13300]/30 via-[#3D1D14] to-[#141414]",
      "from-[#2D46B9]/35 via-[#1C2447] to-[#141414]",
      "from-[#8D67AB]/35 via-[#2C2038] to-[#141414]",
      "from-[#D88200]/30 via-[#3B2A14] to-[#141414]",
      "from-[#0D72EA]/30 via-[#162B47] to-[#141414]",
    ];
    const coverTone = coverPalettes[((indexNum ?? 1) - 1) % coverPalettes.length];
    containerClass =
      "surface group relative flex w-[144px] sm:w-[158px] shrink-0 snap-start flex-col overflow-hidden rounded-xl p-2.5 text-start transition hover:bg-secondary active:scale-[0.98]";
    body = (
      <>
        <div
          className={cn(
            "relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br",
            coverTone,
          )}
        >
          {badgeNode && <span className="absolute left-2 top-2">{badgeNode}</span>}
          <Icon className="size-8 text-white/92 transition-transform duration-200 group-hover:scale-110" strokeWidth={1.7} />
        </div>
        <div className="mt-2.5 min-w-0">
          <p className="line-clamp-1 text-[13px] font-bold text-foreground">{title}</p>
          {sub && (
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
              {sub}
            </p>
          )}
        </div>
      </>
    );
  } else if (variant === "airbnb") {
    containerClass =
      "surface group relative flex min-h-[132px] flex-col justify-between overflow-hidden rounded-2xl p-4 text-start transition hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-14px_rgba(0,0,0,0.16)] active:scale-[0.985]";
    body = (
      <>
        <div className="flex items-start justify-between gap-2">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-foreground transition group-hover:bg-primary/10 group-hover:text-primary">
            <Icon className="size-5" strokeWidth={1.8} />
          </span>
          {badgeNode ?? (
            <ArrowLeft className="size-4 text-muted-foreground/50 transition-transform group-hover:-translate-x-0.5 group-hover:text-primary" />
          )}
        </div>
        <div className="mt-3 min-w-0">
          <p className="line-clamp-2 text-[13.5px] font-bold leading-snug text-foreground">
            {title}
          </p>
          {sub && (
            <p className="mt-1 line-clamp-1 text-[11px] text-muted-foreground">{sub}</p>
          )}
        </div>
      </>
    );
  } else if (variant === "bento-wide") {
    containerClass =
      "surface col-span-2 sm:col-span-3 flex min-h-[76px] items-center justify-between gap-3 rounded-3xl p-4 text-start transition hover:bg-muted/40 active:scale-[0.99]";
    body = (
      <>
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary">
            <Icon className="size-5" strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground">{title}</p>
            {sub && (
              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{sub}</p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {badgeNode}
          <ArrowLeft className="size-4 text-muted-foreground" />
        </div>
      </>
    );
  } else if (variant === "bento") {
    containerClass =
      "surface flex min-h-[112px] flex-col justify-between gap-2 rounded-3xl p-3.5 text-start transition hover:bg-muted/40 active:scale-[0.98]";
    body = (
      <>
        <div className="flex items-start justify-between gap-2">
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Icon className="size-[19px]" strokeWidth={1.85} />
          </span>
          {badgeNode}
        </div>
        <div className="min-w-0">
          <p className="line-clamp-1 text-[13px] font-bold text-foreground">{title}</p>
          {sub && (
            <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{sub}</p>
          )}
        </div>
      </>
    );
  } else if (variant === "tiles") {
    containerClass =
      "surface relative flex min-h-[118px] flex-col items-center justify-center gap-2 rounded-2xl p-3 text-center transition hover:bg-muted/40 active:scale-[0.97]";
    body = (
      <>
        {badgeNode && <span className="absolute left-2.5 top-2.5">{badgeNode}</span>}
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary">
          <Icon className="size-5" strokeWidth={1.9} />
        </span>
        <div className="w-full min-w-0">
          <p className="truncate text-[13px] font-bold text-foreground">{title}</p>
          {sub && (
            <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">{sub}</p>
          )}
        </div>
      </>
    );
  } else if (variant === "compact") {
    containerClass =
      "surface flex min-h-[46px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-start transition hover:bg-muted/40 active:scale-[0.99]";
    body = (
      <>
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-foreground">
            <Icon className="size-4" strokeWidth={1.8} />
          </span>
          <span className="truncate text-[12.5px] font-bold text-foreground">{title}</span>
        </div>
        {badgeNode ?? <ArrowLeft className="size-3.5 shrink-0 text-muted-foreground/75" />}
      </>
    );
  } else if (variant === "focus") {
    containerClass =
      "surface flex min-h-[86px] items-center justify-between gap-3.5 rounded-[24px] p-4 text-start transition hover:bg-muted/40 active:scale-[0.99]";
    body = (
      <>
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Icon className="size-[22px]" strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold text-foreground">{title}</p>
            {sub && (
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                {sub}
              </p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {badgeNode}
          <ArrowLeft className="size-4 text-muted-foreground" />
        </div>
      </>
    );
  } else if (variant === "dock") {
    containerClass =
      "group relative flex min-h-[96px] flex-col items-center justify-start gap-2 rounded-[22px] px-1.5 py-2 text-center transition active:scale-95";
    body = (
      <>
        <span className="surface relative grid size-14 shrink-0 place-items-center rounded-[20px] text-primary transition group-hover:scale-105">
          <Icon className="size-6" strokeWidth={1.85} />
          {badgeNode && (
            <span className="absolute -left-1 -top-1">{badgeNode}</span>
          )}
        </span>
        <span className="line-clamp-2 w-full text-[11px] font-bold leading-snug text-foreground">
          {title}
        </span>
      </>
    );
  } else if (variant === "magazine-lead") {
    containerClass =
      "surface col-span-2 flex min-h-[96px] items-center justify-between gap-4 rounded-2xl p-4 text-start transition hover:bg-muted/40 active:scale-[0.99]";
    body = (
      <>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-primary">
            <span className="font-display tabular-nums">01</span>
            <span>·</span>
            <span>مميز في هذا القسم</span>
          </div>
          <p className="mt-1 truncate text-base font-extrabold text-foreground">{title}</p>
          {sub && (
            <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{sub}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <span className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-xs">
            <Icon className="size-5" strokeWidth={2} />
          </span>
          {badgeNode}
        </div>
      </>
    );
  } else if (variant === "magazine-item") {
    containerClass =
      "surface flex min-h-[104px] flex-col justify-between gap-2 rounded-2xl p-3.5 text-start transition hover:bg-muted/40 active:scale-[0.98]";
    body = (
      <>
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-xs font-bold tabular-nums text-muted-foreground">
            {formattedIdx}
          </span>
          <div className="flex items-center gap-1.5">
            {badgeNode}
            <Icon className="size-4 text-primary" strokeWidth={1.9} />
          </div>
        </div>
        <div className="min-w-0">
          <p className="line-clamp-2 text-[13px] font-bold leading-snug text-foreground">
            {title}
          </p>
          {sub && (
            <p className="mt-0.5 line-clamp-1 text-[10.5px] text-muted-foreground">{sub}</p>
          )}
        </div>
      </>
    );
  } else if (variant === "capsule") {
    containerClass =
      "surface flex min-h-[58px] items-center justify-between gap-3 rounded-full px-3 py-2 text-start transition hover:bg-muted/40 active:scale-[0.99]";
    body = (
      <>
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/12 text-primary">
            <Icon className="size-[18px]" strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-foreground">{title}</p>
            {sub && (
              <p className="truncate text-[11px] text-muted-foreground">{sub}</p>
            )}
          </div>
        </div>
        <span className="pl-1.5">
          {badgeNode ?? <ArrowLeft className="size-4 shrink-0 text-muted-foreground" />}
        </span>
      </>
    );
  } else if (variant === "dashboard") {
    containerClass =
      "surface flex min-h-[66px] items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-start transition hover:bg-muted/40 active:scale-[0.99]";
    body = (
      <>
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-secondary/70 text-primary">
            <Icon className="size-[18px]" strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {formattedIdx && (
                <span className="font-display text-[10px] font-bold tabular-nums text-muted-foreground">
                  {formattedIdx}
                </span>
              )}
              <p className="truncate text-[13px] font-bold text-foreground">{title}</p>
            </div>
            {sub && (
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{sub}</p>
            )}
          </div>
        </div>
        {badgeNode ?? <ArrowLeft className="size-3.5 shrink-0 text-muted-foreground" />}
      </>
    );
  } else if (variant === "showcase") {
    containerClass =
      "surface group relative flex min-h-[146px] flex-col overflow-hidden rounded-3xl text-start transition hover:-translate-y-0.5 active:scale-[0.98]";
    body = (
      <>
        <div className="relative flex flex-1 items-center justify-center bg-gradient-to-br from-primary/14 via-secondary/45 to-transparent p-4">
          {badgeNode && <span className="absolute left-2.5 top-2.5">{badgeNode}</span>}
          <span className="grid size-13 place-items-center rounded-2xl bg-card/90 text-primary shadow-xs transition group-hover:scale-105">
            <Icon className="size-6" strokeWidth={1.85} />
          </span>
        </div>
        <div className="border-t border-border/60 bg-card/80 px-3.5 py-2.5">
          <p className="truncate text-[13px] font-bold text-foreground">{title}</p>
          {sub && (
            <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">{sub}</p>
          )}
        </div>
      </>
    );
  } else if (variant === "minimal") {
    containerClass =
      "group flex min-h-[54px] w-full items-center justify-between gap-3 py-2.5 text-start transition hover:bg-muted/25 active:bg-muted/40";
    body = (
      <>
        <div className="flex min-w-0 items-center gap-3">
          <Icon className="size-[18px] shrink-0 text-primary" strokeWidth={1.85} />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground">{title}</p>
            {sub && (
              <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">{sub}</p>
            )}
          </div>
        </div>
        {badgeNode ?? (
          <ArrowLeft className="size-4 shrink-0 text-muted-foreground/70 transition-transform group-hover:-translate-x-0.5" />
        )}
      </>
    );
  } else if (variant === "editorial-shelf") {
    containerClass =
      "surface flex min-h-[126px] w-[162px] sm:w-[178px] shrink-0 snap-start flex-col justify-between gap-2 rounded-xl p-3.5 text-start transition hover:bg-muted/40 active:scale-[0.98]";
    body = (
      <>
        <div className="flex items-start justify-between gap-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border/70 bg-muted text-foreground">
            <Icon className="size-4" strokeWidth={1.85} />
          </span>
          {badgeNode ?? <ArrowLeft className="size-3.5 text-muted-foreground/70" />}
        </div>
        <div className="min-w-0">
          <p className="line-clamp-2 text-[13px] font-bold leading-snug text-foreground">
            {title}
          </p>
          {sub && (
            <p className="mt-1 line-clamp-1 text-[10.5px] text-muted-foreground">{sub}</p>
          )}
        </div>
      </>
    );
  } else {
    // editorial-box
    containerClass =
      "surface flex min-h-[58px] items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-start transition hover:bg-muted/40 active:scale-[0.99]";
    body = (
      <>
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border/70 bg-muted text-foreground">
            <Icon className="size-4" strokeWidth={1.8} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-foreground">{title}</p>
            {sub && (
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{sub}</p>
            )}
          </div>
        </div>
        {badgeNode ?? <ArrowLeft className="size-3.5 shrink-0 text-muted-foreground" />}
      </>
    );
  }

  if (to) {
    return (
      <Link
        to={to}
        onMouseEnter={() => prefetchRoute(to)}
        onTouchStart={() => prefetchRoute(to)}
        onFocus={() => prefetchRoute(to)}
        onClick={onPress}
        className={containerClass}
      >
        {body}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onPress} className={containerClass}>
      {body}
    </button>
  );
}

function SpecialtiesShowcase({
  lang,
  uiLang,
  uiDir,
  hasWallpaper,
}: {
  lang: string;
  uiLang: string;
  uiDir: "rtl" | "ltr";
  hasWallpaper?: boolean;
}) {
  const { data } = useQuery(medicalSpecialtiesQuery("all", lang, uiLang));
  const specialties = data?.length ? data : DEFAULT_MEDICAL_SPECIALTIES;
  const featuredSpecialties = useMemo(() => {
    const domains = ["medical", "engineering", "tech", "business", "sciences"] as const;
    const picked: typeof specialties = [];
    for (const dom of domains) {
      picked.push(...specialties.filter((s) => (s.domain ?? "medical") === dom).slice(0, 3));
    }
    return picked.length > 0 ? picked : specialties.slice(0, 15);
  }, [specialties]);

  return (
    <section aria-label="التخصصات والمناهج" className="space-y-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h2
            className={cn(
              "font-display text-[17px] font-extrabold tracking-tight text-foreground",
              hasWallpaper && "rounded-xl bg-background/80 px-2.5 py-0.5 backdrop-blur-sm",
            )}
          >
            التخصصات المهنية
          </h2>
          <span className="font-mono text-[11px] font-semibold text-muted-foreground tabular-nums">
            {specialties.length} تخصصاً
          </span>
        </div>
        <Link
          to="/specialties"
          onMouseEnter={() => prefetchRoute("/specialties")}
          onTouchStart={() => prefetchRoute("/specialties")}
          className="text-[12px] font-bold text-primary transition hover:underline whitespace-nowrap shrink-0"
        >
          عرض الكل
        </Link>
      </div>

      {/* Calm, Tactile Specialties Shelf */}
      <div
        dir={uiDir}
        className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1.5"
      >
        {featuredSpecialties.map((spec) => {
          const domain = spec.domain ?? "medical";
          const domainLabel = getLocalizedDomainLabel(domain, uiLang);
          const specTitle = getLocalizedSpecialtyName(spec, uiLang);
          return (
            <Link
              key={spec.id}
              to={`/specialties/${spec.id}`}
              className="group surface surface-interactive flex min-h-[108px] w-[104px] shrink-0 flex-col items-center justify-between rounded-[20px] border border-border/80 p-3 text-center sm:w-[112px]"
            >
              <span className="truncate text-[9.5px] font-semibold text-muted-foreground">
                {domainLabel}
              </span>
              <div className="my-0.5 transition-transform duration-200 group-hover:scale-110">
                <SpecialtyIcon3D specialtyId={spec.id} domain={domain} size="sm" />
              </div>
              <span className="w-full min-w-0">
                <span className="line-clamp-1 block text-[11.5px] font-extrabold leading-snug text-foreground">
                  {specTitle}
                </span>
                <span className="mt-0.5 block truncate text-[10px] text-muted-foreground tabular-nums">
                  {spec.totalCount.toLocaleString("en")} مادة
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      {/* Sleek Compact Quick-Entry Bar for 22 Arab School Curricula (English Only) */}
      {(lang === "en" || lang === "en-gb") && (
        <Link
          to="/school"
          onMouseEnter={() => prefetchRoute("/school")}
          onTouchStart={() => prefetchRoute("/school")}
          className="group surface surface-interactive flex items-center justify-between gap-3 rounded-[20px] border border-border/80 px-4 py-3"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="grid size-10 shrink-0 place-items-center rounded-[13px] border-[1.5px] border-foreground bg-accent text-foreground transition-transform duration-200 group-hover:scale-105">
              <GraduationCap className="size-5" strokeWidth={1.9} />
            </div>
            <div className="min-w-0 text-right">
              <span className="block truncate text-[13.5px] font-extrabold text-foreground">
                المناهج الدراسية العربية
              </span>
              <span className="block truncate text-[11.5px] text-muted-foreground">
                22 دولة عربية · من الأول الابتدائي حتى السادس الثانوي
              </span>
            </div>
          </div>
          <ArrowLeft className="size-4 shrink-0 text-muted-foreground/65 transition-transform duration-200 group-hover:-translate-x-1 group-hover:text-foreground" />
        </Link>
      )}
    </section>
  );
}

function Top300HomeCard({
  globalDailyUsageSeconds,
  showGlobalUsage = false,
  onGoogleSignIn,
}: {
  globalDailyUsageSeconds: number | null;
  showGlobalUsage?: boolean;
  onGoogleSignIn: () => Promise<string | null>;
}) {
  const { todayActiveSeconds, isRegisteredUser } = useRealStudyTrackerState();
  const [busy, setBusy] = useState(false);

  return (
    <div className="surface overflow-hidden rounded-2xl">
      <Link
        to="/top-300"
        className="flex items-center justify-between gap-3 px-4 py-3.5 text-start transition hover:bg-muted/40 active:scale-[0.99]"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold">التوب ١٠٠ اليوم</p>
            {showGlobalUsage && (
              <span className="font-display text-[11px] font-semibold tabular-nums text-muted-foreground">
                · {formatDailyHoursNumeric(globalDailyUsageSeconds)} س الكل
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {todayActiveSeconds > 0
              ? `وقتك الفعلي: ${formatLeaderboardHours(todayActiveSeconds)}${isRegisteredUser ? " · يظهر في التوب ١٠٠" : " · أضف اسمك للترتيب"}`
              : "تعلّم واستخدام فعلي مباشر عبر جميع أقسام التطبيق"}
          </p>
        </div>
        <ArrowLeft className="size-4 shrink-0 text-muted-foreground" />
      </Link>

      {!isRegisteredUser && todayActiveSeconds >= 5 && (
        <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/40 px-3 py-2">
          <span className="truncate text-[11px] font-medium text-muted-foreground">
            سجّل بحساب Google للظهور في التوب ١٠٠
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const err = await onGoogleSignIn();
              setBusy(false);
              if (err) toast.error(err);
              else toast.success("تم ربط Google بنجاح");
            }}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[11px] font-bold text-foreground transition active:scale-95 disabled:opacity-60"
          >
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
            </svg>
            <span>دخول عبر Google</span>
          </button>
        </div>
      )}
    </div>
  );
}

function WordOfMoment({
  words,
  native,
  uiLang,
}: {
  words: [string, string][];
  native: string;
  uiLang: string;
}) {
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const pair = words[idx % words.length];
  const localizedMeaning = getLocalizedStarterMeaning(pair[1], uiLang);

  return (
    <div className="surface rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">كلمة اللحظة</span>
        <button
          type="button"
          onClick={() => {
            window.dispatchEvent(new Event("nearfa-learning-pulse"));
            setFlipped(false);
            setIdx((i) => i + 1);
          }}
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <RotateCcw className="size-3" /> كلمة أخرى
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          window.dispatchEvent(new Event("nearfa-learning-pulse"));
          setFlipped((f) => !f);
        }}
        aria-label="اقلب البطاقة"
        className="mt-2.5 flex w-full items-center justify-between rounded-xl bg-muted/60 px-4 py-3.5 text-start transition active:scale-[0.99]"
      >
        <span key={`${idx}-${flipped}`} className="animate-rise text-lg font-bold" dir="auto">
          {flipped ? localizedMeaning : pair[0]}
        </span>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          {flipped ? (
            <span>المعنى</span>
          ) : (
            <>
              <span data-no-ui-translate="true">{native}</span>
              <span aria-hidden="true">·</span>
              <span>اضغط للمعنى</span>
            </>
          )}
        </span>
      </button>
    </div>
  );
}
