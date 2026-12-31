import React, { useState } from "react";
import {
  AlignRight,
  Bone,
  BookmarkCheck,
  BookMarked,
  BookOpen,
  Box,
  CalendarCheck,
  Camera,
  Compass,
  Crown,
  Film,
  Flame,
  GitCompare,
  GraduationCap,
  Hand,
  Keyboard,
  Lock,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  MessagesSquare,
  PenTool,
  Radio,
  Smile,
  Sparkles,
  Star,
  Stethoscope,
  Trophy,
  Volume2,
  Wrench,
  Youtube,
} from "lucide-react";
import { Link } from "react-router-dom";
import { canAccessYoutubeVideos } from "../data/youtubeCoursesData";
import { useAuth } from "../lib/auth";
import { useDevUserPreview, useNirPassVisibility } from "../lib/communityStories";
import type { HomeItemId } from "../lib/customization";
import { useLevelProgress } from "../lib/levelSystem";
import { getRequiredLevelForPath } from "../lib/levelUnlocks";
import { useNirPass } from "../lib/nirPass";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";

export type LearnHubTabId = "start" | "read_listen" | "practice" | "tracks";

interface HubItemDef {
  id: string;
  homeItemId?: HomeItemId;
  to: string;
  title: string;
  sub: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  badge?: number;
}

const HUB_TABS: Array<{ id: LearnHubTabId; label: string }> = [
  { id: "start", label: "ابدأ" },
  { id: "read_listen", label: "اقرأ واستمع" },
  { id: "practice", label: "تمرّن" },
  { id: "tracks", label: "مسارات" },
];

export interface LearnPracticeHubProps {
  todayTotalCount: number;
  todayUnreviewedCount: number;
  dueCount: number;
  totalCount: number;
  placementSummary?: string;
  hiddenItems: Set<HomeItemId>;
  hasWallpaper?: boolean;
}

export function LearnPracticeHub({
  todayTotalCount,
  todayUnreviewedCount,
  dueCount,
  totalCount,
  placementSummary,
  hiddenItems,
  hasWallpaper = false,
}: LearnPracticeHubProps) {
  const { user, profile } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const canSeeYoutubeVideos = canAccessYoutubeVideos(user, isDev, profile?.name);
  const { visible: showNirPass } = useNirPassVisibility(user);
  const { level } = useLevelProgress();
  const [activeTab, setActiveTab] = useState<LearnHubTabId>("start");
  const nirPass = useNirPass();

  const todayBadge =
    todayUnreviewedCount > 0
      ? todayUnreviewedCount
      : todayTotalCount > 0
        ? todayTotalCount
        : undefined;

  const tabsData: Record<LearnHubTabId, HubItemDef[]> = {
    start: [
      ...(showNirPass
        ? [
            {
              id: "nir-pass",
              to: "/nir-pass",
              title: "نير باس المجاني · 30 محطة",
              sub:
                nirPass.claimableCount > 0
                  ? `${nirPass.claimableCount} جائزة جاهزة للاستلام الآن`
                  : nirPass.claimableMissionsCount > 0
                    ? `${nirPass.claimableMissionsCount} مهمة مكتملة (+${nirPass.claimableMissionsPoints} نقطة)`
                    : `المحطة ${nirPass.currentTier}/30 · مهام يومية وأسبوعية (${nirPass.totalSeasonDays} يوماً)`,
              icon: Crown,
              badge:
                nirPass.claimableCount + nirPass.claimableMissionsCount > 0
                  ? nirPass.claimableCount + nirPass.claimableMissionsCount
                  : undefined,
            },
          ]
        : []),
      {
        id: "events",
        to: "/events",
        title: "الأحداث والفعاليات اليومية",
        sub: "مهام وتحديات موسمية بجوائز ومفاتيح وهدايا",
        icon: Trophy,
      },
      ...(isDev
        ? [
            {
              id: "courses-dev",
              to: "/courses",
              title: "الكورسات التعليمية (للمطوّر فقط)",
              sub: "تجربة الكورسات ومشغّل الفيديو الخارجي",
              icon: GraduationCap,
            },
          ]
        : []),
      ...(canSeeYoutubeVideos
        ? [
            {
              id: "youtube-videos-dev",
              to: "/youtube-videos",
              title: "مقاطع يوتيوب",
              sub: "قناة Miss Fatima Qasim (@study_en04)",
              icon: Youtube,
            },
          ]
        : []),
      {
        id: "level_zero",
        homeItemId: "level_zero",
        to: "/level-zero",
        title: "المستوى صفر",
        sub: "من أول حرف للمبتدئين",
        icon: Box,
      },
      {
        id: "grammar",
        homeItemId: "grammar",
        to: "/grammar",
        title: "القواعد الشاملة",
        sub: "اللغة واللفظ والكلام (A1 إلى C2)",
        icon: BookMarked,
      },
      {
        id: "tracing",
        homeItemId: "tracing",
        to: "/tracing",
        title: "التدريب على الخط",
        sub: "تتبّع الحروف والكلمات",
        icon: PenTool,
      },
      {
        id: "spelling",
        homeItemId: "spelling",
        to: "/spelling",
        title: "التدريب على الإملاء",
        sub: "إملاء فوري بالكيبورد واليد",
        icon: AlignRight,
      },
      {
        id: "guide",
        homeItemId: "guide",
        to: "/guide",
        title: "دلّيني",
        sub: "دليل التائهين بخطوة خطوة",
        icon: MapIcon,
      },
      {
        id: "words",
        homeItemId: "words",
        to: "/words",
        title: "القاموس الشامل",
        sub: "أكثر من 25,000 كلمة بالنطق والأمثلة",
        icon: BookOpen,
      },
      {
        id: "sentences",
        homeItemId: "sentences",
        to: "/sentences",
        title: "مكتبة الجمل",
        sub: "15,000 جملة منطوقة بكل المستويات",
        icon: MessageSquare,
      },
      {
        id: "vision_vocab",
        homeItemId: "vision_vocab",
        to: "/specialties",
        title: "التخصصات المهنية والأكاديمية",
        sub: "مصطلحات الطب والهندسة والتقنية والأعمال",
        icon: Stethoscope,
      },
    ],
    read_listen: [
      {
        id: "stories",
        homeItemId: "stories",
        to: "/stories",
        title: "مكتبة القصص والروايات",
        sub: "قصص متدرجة (صفر · A1–C2) وروايات بالصوت والمعنى",
        icon: BookOpen,
      },
      {
        id: "listening",
        homeItemId: "listening",
        to: "/listening",
        title: "إستماع",
        sub: "50 مقطع محادثة يومية واضحة",
        icon: Volume2,
      },
      {
        id: "podcasts",
        homeItemId: "podcasts",
        to: "/podcasts",
        title: "البودكاست الصوتي",
        sub: "180 حلقة صوتية متدرّجة (A1 إلى C2)",
        icon: Radio,
      },
      {
        id: "cartoons",
        homeItemId: "cartoons",
        to: "/cartoons",
        title: "المقاطع الكرتونية",
        sub: "كرتونات عالمية 3–5 دقائق · كل دقيقة مشهد",
        icon: Film,
      },
    ],
    practice: [
      {
        id: "review_today",
        homeItemId: "review_today",
        to: "/review?mode=today",
        title: "مراجعة ما درسته اليوم",
        sub:
          todayTotalCount > 0
            ? todayUnreviewedCount > 0
              ? `${todayUnreviewedCount} بانتظار المراجعة الآن`
              : `راجعت ${todayTotalCount} عنصراً اليوم`
            : "كلمات وجمل دروسك اليوم",
        icon: CalendarCheck,
        badge: todayBadge,
      },
      {
        id: "review_hard",
        homeItemId: "review_hard",
        to: "/review",
        title: "مراجعة الكلمات الصعبة",
        sub:
          dueCount > 0
            ? `${dueCount} كلمة مستحقة للمراجعة`
            : totalCount > 0
              ? `${totalCount} كلمة محفوظة للمراجعة`
              : "أخطاء الدروس والكلمات الصعبة",
        icon: Star,
        badge: dueCount > 0 ? dueCount : undefined,
      },
      {
        id: "placement",
        homeItemId: "placement",
        to: "/placement",
        title: "اختبار تحديد المستوى",
        sub: placementSummary || "حدّد مستواك بدقة من A1 إلى C2",
        icon: Compass,
      },
      {
        id: "verbs-lab",
        to: "/verbs-lab",
        title: "مختبر الأفعال والأزمنة",
        sub: "الأفعال الشاذة وأزمنة وتصريف كل لغة",
        icon: Flame,
      },
      {
        id: "survival",
        to: "/survival",
        title: "جمل مهمة يومية",
        sub: "1,000 جملة أساسية بلغة تعلّمك",
        icon: MessageSquare,
      },
      {
        id: "confusables",
        to: "/confusables",
        title: "المتشابهات والفروقات",
        sub: "أدق الفروقات في المعنى والنطق والإملاء",
        icon: GitCompare,
      },
      {
        id: "dictation",
        to: "/dictation",
        title: "إملاء الجمل السريع",
        sub: "استماع وكتابة أو ترتيب 1,000 جملة",
        icon: Keyboard,
      },
      {
        id: "places",
        to: "/places",
        title: "مفردات الأماكن",
        sub: "+12,900 مفردة و 6,000 جملة في 20 مكاناً",
        icon: MapPin,
      },
      {
        id: "roleplay",
        to: "/roleplay",
        title: "مواقف المحادثة ومقابلات العمل",
        sub: "30 موقفاً تفاعلياً و 256 سؤال مقابلة",
        icon: MessagesSquare,
      },
      {
        id: "idioms",
        to: "/idioms",
        title: "التعابير الاصطلاحية ولغة الشارع",
        sub: "+440 تعبيراً عامياً واصطلاحياً لكل اللغات",
        icon: Sparkles,
      },
      {
        id: "sentence-builder",
        to: "/sentence-builder",
        title: "مصنع الجمل وأدوات الربط",
        sub: "1,800 جملة في 6 مستويات حسب القواعد",
        icon: Wrench,
      },
    ],
    tracks: [
      {
        id: "school",
        homeItemId: "school",
        to: "/school",
        title: "المناهج الدراسية العربية",
        sub: "22 دولة عربية · كل الصفوف واللغات",
        icon: GraduationCap,
      },
      {
        id: "specialties",
        to: "/specialties",
        title: "التخصصات المهنية والأكاديمية",
        sub: "300 تخصص متنوع: طب، هندسة، قانون، فنون، حرف ورياضة",
        icon: Stethoscope,
      },
      {
        id: "oxford-path",
        to: "/oxford-path",
        title: "مسار أوكسفورد (الرئيسي)",
        sub: "5,000 كلمة متدرّجة (A1–B2) مفتوحة بالكامل",
        icon: BookMarked,
      },
      {
        id: "anatomy",
        homeItemId: "anatomy",
        to: "/anatomy",
        title: "التشريح ثلاثي الأبعاد",
        sub: "العظام والعضلات والأعصاب بتقنية 3D",
        icon: Bone,
      },
      {
        id: "sign_language",
        homeItemId: "sign_language",
        to: "/sign-language",
        title: "لغة الإشارة الشاملة",
        sub: "الأبجدية، الإشارات اليومية، والترجمة الفورية",
        icon: Hand,
      },
      {
        id: "kids",
        homeItemId: "kids",
        to: "/kids",
        title: "علّم طفلك",
        sub: "حروف وكلمات وقصص تفاعلية للأطفال",
        icon: Smile,
      },
      {
        id: "notebook",
        to: "/notebook",
        title: "دفتر كلماتي المحفوظة",
        sub: "كلماتك من القصص وملاحظاتك والبطاقات",
        icon: BookmarkCheck,
      },
    ],
  };

  const [expanded, setExpanded] = useState(false);

  const visibleList = tabsData[activeTab].filter(
    (item) => !item.homeItemId || !hiddenItems.has(item.homeItemId),
  );
  const DEFAULT_LIMIT = 4;
  const hasMore = visibleList.length > DEFAULT_LIMIT;
  const shownList = expanded ? visibleList : visibleList.slice(0, DEFAULT_LIMIT);
  const hiddenCount = visibleList.length - DEFAULT_LIMIT;

  return (
    <section
      aria-label="تمرّن وتعلّم"
      className={cn(
        "mt-5",
        hasWallpaper && "rounded-2xl bg-background/84 p-3.5 backdrop-blur-md",
      )}
    >
      {/* Clean Compact Section Header */}
      <div className="mb-3 flex items-baseline justify-between gap-3 px-0.5">
        <h2 className="font-display text-[19px] font-extrabold leading-tight tracking-tight text-foreground sm:text-[20px]">
          تمرّن وتعلّم
        </h2>
        <span className="rounded-full border border-foreground bg-secondary px-2.5 py-0.5 text-[11px] font-extrabold text-foreground tabular-nums">
          {visibleList.length} أقسام
        </span>
      </div>

      {/* Capsule Segmented Tab Switcher */}
      <div
        role="tablist"
        aria-label="تصنيفات التعلم والتدريب"
        className="grid grid-cols-4 gap-1 rounded-full border-[1.5px] border-foreground p-1"
        style={{ backgroundColor: "var(--seg-track)" }}
      >
        {HUB_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveTab(tab.id);
                setExpanded(false);
              }}
              className={cn(
                "min-h-[38px] rounded-full px-1.5 py-1.5 text-center text-[12px] transition-all duration-150 whitespace-nowrap sm:text-[13px]",
                isActive ? "font-extrabold" : "font-semibold hover:opacity-90",
              )}
              style={
                isActive
                  ? {
                      backgroundColor: "var(--seg-active-bg)",
                      color: "var(--seg-active-fg)",
                    }
                  : {
                      color: "var(--seg-muted-fg)",
                    }
              }
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Framed Blobs-Style Feature List */}
      <div role="tabpanel" className="surface mt-3 overflow-hidden rounded-[26px]">
        {shownList.map((item, idx) => {
          const Icon = item.icon;
          const showBorder = idx < shownList.length - 1 || hasMore;
          const requiredLevel = getRequiredLevelForPath(item.to);
          const isLocked = !isDev && requiredLevel > level;
          return (
            <Link
              key={item.id}
              to={item.to}
              onMouseEnter={() => prefetchRoute(item.to)}
              onTouchStart={() => prefetchRoute(item.to)}
              onFocus={() => prefetchRoute(item.to)}
              className={cn(
                "group flex min-h-[58px] items-center gap-3 px-3.5 py-2.5 text-start transition-colors duration-150",
                isLocked
                  ? "bg-slate-200/55 hover:bg-slate-200/75 dark:bg-slate-800/45 dark:hover:bg-slate-800/60"
                  : "hover:bg-secondary/45 active:bg-secondary/70",
                showBorder && "border-b",
              )}
              style={showBorder ? { borderColor: "var(--list-divider)" } : undefined}
            >
              {/* Ink-Outlined Icon Tile */}
              <span
                className={cn(
                  "relative grid size-10 shrink-0 place-items-center rounded-[13px] border-[1.5px] transition-transform duration-150 group-hover:scale-[1.04] group-active:scale-95",
                  isLocked
                    ? "border-slate-400/75 bg-slate-300/75 text-slate-600 dark:border-slate-600 dark:bg-slate-700/80 dark:text-slate-300"
                    : "border-foreground bg-accent text-foreground",
                )}
              >
                {isLocked ? (
                  <Lock className="size-[17px]" strokeWidth={2.2} />
                ) : (
                  <Icon className="size-[18px]" strokeWidth={1.9} />
                )}
              </span>

              {/* Crisp Compact Stacked Typography */}
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    "flex items-center gap-1.5 truncate text-[14px] font-extrabold leading-snug",
                    isLocked ? "text-slate-600 dark:text-slate-300" : "text-foreground",
                  )}
                >
                  <span className="truncate">{item.title}</span>
                </span>
                <span
                  className={cn(
                    "mt-0.5 block truncate text-[11.5px] font-medium leading-snug",
                    isLocked ? "text-slate-500 dark:text-slate-400" : "text-muted-foreground",
                  )}
                >
                  {isLocked ? `مغلق · يُفتح في المستوى ${requiredLevel}` : item.sub}
                </span>
              </span>

              {isLocked ? (
                <span className="shrink-0 rounded-full border border-slate-400/60 bg-slate-300/65 px-2 py-0.5 text-[10px] font-extrabold text-slate-700 tabular-nums dark:border-slate-600 dark:bg-slate-700/70 dark:text-slate-200">
                  م{requiredLevel}
                </span>
              ) : item.badge !== undefined && item.badge > 0 ? (
                <span className="shrink-0 rounded-full border border-foreground bg-primary px-2.5 py-0.5 font-display text-[11.5px] font-extrabold text-primary-foreground tabular-nums">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}

        {hasMore && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 bg-secondary/40 py-2 text-[12px] font-extrabold text-foreground transition hover:bg-secondary active:opacity-80"
          >
            <span>
              {expanded ? "عرض أقل" : `عرض المزيد من الأقسام (+${hiddenCount})`}
            </span>
          </button>
        )}
      </div>
    </section>
  );
}

