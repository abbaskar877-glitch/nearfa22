import React, { useEffect, useMemo, useState } from "react";
import {
  AudioLines,
  Baby,
  Bell,
  BookCopy,
  BookMarked,
  BookOpen,
  BookText,
  Bone,
  Bot,
  CalendarHeart,
  Compass,
  FileText,
  FlaskConical,
  GitCompare,
  GraduationCap,
  Hand,
  Headphones,
  HelpCircle,
  Keyboard,
  LampDesk,
  Languages,
  Layers,
  ListChecks,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquareText,
  MessagesSquare,
  Mic,
  NotebookPen,
  Orbit,
  Palette,
  PenTool,
  PhoneCall,
  Puzzle,
  Quote,
  RotateCcw,
  Route,
  School,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
  SpellCheck,
  Stethoscope,
  Swords,
  Target,
  Ticket,
  Tv,
  UserRound,
  Video,
  X,
  Youtube,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { canAccessYoutubeVideos } from "../data/youtubeCoursesData";
import { useAuth } from "../lib/auth";
import { useKidsMode } from "../lib/kidsMode";
import { useDevUserPreview, useNirPassVisibility } from "../lib/communityStories";
import {
  DEVELOPER_CHAT_PAUSED_FOR_USERS,
  DEVELOPER_CHAT_PAUSED_MESSAGE,
} from "../lib/developerChat";
import { useLevelProgress } from "../lib/levelSystem";
import {
  getFeatureRuleForPath,
  getRequiredLevelForPath,
  isRuleUnlockedWithOverrides,
  useUserFeatureOverrides,
} from "../lib/levelUnlocks";
import { usePrefs } from "../lib/prefs";
import { prefetchRoute } from "../lib/routePrefetch";
import { useInboxUnreadCount } from "../lib/unreadBadge";
import { canAccessRoomBuilder } from "../data/roomBuilderData";
import { cn } from "../lib/utils";
import { DeveloperChatSheet } from "./DeveloperChatSheet";
import { NotificationsBell } from "./NotificationsBell";
import { ThemePickerSheet } from "./ThemePickerSheet";

interface DirectoryItem {
  to: string;
  label: string;
  labelEn: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  keywords?: string;
  devOnly?: boolean;
  englishOnly?: boolean;
  nirPassOnly?: boolean;
  roomBuilderOnly?: boolean;
  youtubeVideosOnly?: boolean;
}

interface DirectoryGroup {
  id: string;
  title: string;
  titleEn: string;
  items: DirectoryItem[];
}

const DIRECTORY_GROUPS: DirectoryGroup[] = [
  {
    id: "paths",
    title: "المسارات والتعلم",
    titleEn: "Paths & Learning",
    items: [
      { to: "/paths", label: "المسارات", labelEn: "Paths", Icon: Orbit, keywords: "path مسار مسارات رحلة" },
      { to: "/oxford-path", label: "مسار أوكسفورد", labelEn: "Oxford", Icon: GraduationCap, keywords: "oxford أوكسفورد" },
      { to: "/learn", label: "مسار التعلم", labelEn: "Learn", Icon: Route, keywords: "learn تعلم دروس" },
      { to: "/stories-path", label: "مسار القصص", labelEn: "Story Path", Icon: Compass, keywords: "stories path قصص" },
      { to: "/specialties", label: "التخصصات", labelEn: "Specialties", Icon: Stethoscope, keywords: "medical تخصص طب هندسة" },
      { to: "/level-zero", label: "المستوى صفر", labelEn: "Level 0", Icon: Sparkles, keywords: "zero beginner مبتدئ صفر" },
      { to: "/placement", label: "اختبار المستوى", labelEn: "Placement", Icon: ListChecks, keywords: "test placement اختبار مستوى" },
      { to: "/sign-language", label: "لغة الإشارة", labelEn: "Sign Lang", Icon: Hand, keywords: "sign إشارة" },
    ],
  },
  {
    id: "media",
    title: "القراءة والاستماع والمشاهدة",
    titleEn: "Reading, Listening & Video",
    items: [
      { to: "/reading-listening", label: "قراءة واستماع", labelEn: "Read & Listen", Icon: Layers, keywords: "reading listening قراءة استماع" },
      { to: "/cartoons", label: "الكرتون", labelEn: "Cartoons", Icon: Tv, keywords: "cartoons كرتون ماشا مقاطع" },
      { to: "/stories", label: "القصص والروايات", labelEn: "Stories", Icon: BookOpen, keywords: "stories novels قصص روايات" },
      { to: "/listening", label: "الاستماع", labelEn: "Listening", Icon: Headphones, keywords: "listening audio استماع صوت" },
      { to: "/podcasts", label: "البودكاست", labelEn: "Podcasts", Icon: Mic, keywords: "podcast بودكاست حلقات" },
      { to: "/speaking-videos", label: "فيديوهات التحدث", labelEn: "Speaking", Icon: Video, keywords: "speaking video تحدث فيديو" },
      { to: "/kids", label: "علّم طفلك", labelEn: "For Kids", Icon: Baby, keywords: "kids طفل أطفال" },
      { to: "/school", label: "المناهج", labelEn: "School", Icon: School, keywords: "school مناهج دراسية", englishOnly: true },
    ],
  },
  {
    id: "vocab",
    title: "المفردات والجمل والتدريب",
    titleEn: "Vocabulary, Sentences & Practice",
    items: [
      { to: "/vocab-sentences", label: "المفردات والجمل", labelEn: "Vocab Hub", Icon: BookText, keywords: "vocab sentences مفردات جمل" },
      { to: "/words", label: "الكلمات", labelEn: "Words", Icon: Languages, keywords: "words dictionary كلمات قاموس" },
      { to: "/sentences", label: "الجمل", labelEn: "Sentences", Icon: MessageSquareText, keywords: "sentences جمل عبارات" },
      { to: "/review", label: "المراجعة", labelEn: "Review", Icon: RotateCcw, keywords: "review srs مراجعة تكرار" },
      { to: "/notebook", label: "ملاحظاتي", labelEn: "Notebook", Icon: NotebookPen, keywords: "notebook notes ملاحظات دفتر" },
      { to: "/grammar", label: "القواعد", labelEn: "Grammar", Icon: BookMarked, keywords: "grammar قواعد أزمنة" },
      { to: "/dictation", label: "إملاء الجمل", labelEn: "Dictation", Icon: AudioLines, keywords: "dictation إملاء جمل" },
      { to: "/sentence-builder", label: "مصنع الجمل", labelEn: "Builder", Icon: Puzzle, keywords: "builder مصنع جمل" },
      { to: "/room-builder", label: "متحف البازل", labelEn: "Art Puzzle", Icon: LampDesk, keywords: "room builder بناء الغرفة متحف البازل لوحات puzzle", roomBuilderOnly: true },
      { to: "/spelling", label: "الإملاء", labelEn: "Spelling", Icon: SpellCheck, keywords: "spelling إملاء كتابة" },
      { to: "/tracing", label: "التتبع والخط", labelEn: "Tracing", Icon: PenTool, keywords: "tracing writing خط كتابة" },
      { to: "/roleplay", label: "المحادثة", labelEn: "Roleplay", Icon: MessagesSquare, keywords: "roleplay conversation محادثة مواقف" },
      { to: "/idioms", label: "التعابير", labelEn: "Idioms", Icon: Quote, keywords: "idioms تعابير أمثال" },
      { to: "/verbs-lab", label: "مختبر الأفعال", labelEn: "Verbs Lab", Icon: FlaskConical, keywords: "verbs أفعال تصريف" },
      { to: "/confusables", label: "المتشابهات", labelEn: "Confusables", Icon: GitCompare, keywords: "confusables متشابهات فروقات" },
      { to: "/survival", label: "عبارات الطوارئ", labelEn: "Survival", Icon: Keyboard, keywords: "survival phrases عبارات سفر" },
      { to: "/top-300", label: "أهم 300 كلمة", labelEn: "Top 300", Icon: FileText, keywords: "top 300 أهم كلمات" },
    ],
  },
  {
    id: "more",
    title: "الأدوات والحساب",
    titleEn: "Tools & Account",
    items: [
      { to: "/places", label: "الأماكن", labelEn: "Places", Icon: MapPin, keywords: "places أماكن مطار مطعم" },
      { to: "/goals", label: "الأهداف", labelEn: "Goals", Icon: Target, keywords: "goals أهداف يومية" },
      { to: "/events", label: "الفعاليات", labelEn: "Events", Icon: CalendarHeart, keywords: "events فعاليات تحديات" },
      { to: "/courses", label: "الدورات", labelEn: "Courses", Icon: BookCopy, keywords: "courses دورات" },
      { to: "/youtube-videos", label: "مقاطع يوتيوب", labelEn: "YouTube Videos", Icon: Youtube, keywords: "youtube يوتيوب مقاطع fatima study_en04", youtubeVideosOnly: true },
      { to: "/guide", label: "دلّيني", labelEn: "Guide", Icon: HelpCircle, keywords: "guide دليل مساعدة" },
      { to: "/profile", label: "حسابي", labelEn: "Profile", Icon: UserRound, keywords: "profile حساب ملف شخصي" },
      { to: "/settings", label: "الإعدادات", labelEn: "Settings", Icon: Settings, keywords: "settings إعدادات لغة مظهر" },
      { to: "/nir-pass", label: "نير باس", labelEn: "Nir Pass", Icon: Ticket, keywords: "nir pass نير باس", nirPassOnly: true },
      { to: "/ai-coach", label: "المعلم الذكي", labelEn: "AI Coach", Icon: Bot, keywords: "ai coach معلم ذكي", devOnly: true },
      { to: "/translate", label: "المترجم", labelEn: "Translator", Icon: Languages, keywords: "translate مترجم ترجمة", devOnly: true },
      { to: "/ni-na-call", label: "مكالمة نا وني", labelEn: "Ni & NA Call", Icon: PhoneCall, keywords: "call مكالمة صوتية", devOnly: true },
      { to: "/duel", label: "المبارزة", labelEn: "Duel", Icon: Swords, keywords: "duel مبارزة منافسة", devOnly: true },
      { to: "/anatomy", label: "التشريح 3D", labelEn: "Anatomy 3D", Icon: Bone, keywords: "anatomy تشريح", devOnly: true },
      { to: "/store", label: "المتجر", labelEn: "Store", Icon: ShoppingBag, keywords: "store متجر", devOnly: true },
    ],
  },
];

export interface AppDirectoryDrawerProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Full sculptural app directory drawer styled with floating 3D soft-neumorphic
 * white circular discs, angled diagonal shadows, and bespoke monoline icons
 * mapped directly to each real app feature.
 */
export function AppDirectoryDrawer({ open, onClose }: AppDirectoryDrawerProps) {
  const navigate = useNavigate();
  const { isKidsMode, enterKidsMode, openExitGate } = useKidsMode();
  const { user, profile } = useAuth();
  const { isRealDev, previewingAsUser, isDev, togglePreview } = useDevUserPreview(user);
  const canSeeYoutubeVideos = canAccessYoutubeVideos(user, isDev, profile?.name);
  const { level } = useLevelProgress();
  const featureOverrides = useUserFeatureOverrides();
  const { visible: showNirPass } = useNirPassVisibility(user);
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const isEnglishLang = prefs.active === "en" || prefs.active.startsWith("en-");
  const [query, setQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  const {
    unseenBroadcastCount,
    unreadDevCount,
    markAllBroadcastsRead,
    refresh: refreshInbox,
  } = useInboxUnreadCount(user, prefs.uiLang || "ar", isAr ? "العربية" : "English");

  useEffect(() => {
    if (!open) {
      setQuery("");
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DIRECTORY_GROUPS.map((group) => {
      const items = group.items.filter((item) => {
        if (item.devOnly && !isDev) return false;
        if (item.englishOnly && !isEnglishLang) return false;
        if (item.nirPassOnly && !showNirPass) return false;
        if (item.roomBuilderOnly && !canAccessRoomBuilder(user?.id, isDev)) return false;
        if (item.youtubeVideosOnly && !canSeeYoutubeVideos) return false;
        if (!q) return true;
        return (
          item.label.toLowerCase().includes(q) ||
          item.labelEn.toLowerCase().includes(q) ||
          (item.keywords?.toLowerCase().includes(q) ?? false)
        );
      });
      return { ...group, items };
    }).filter((g) => g.items.length > 0);
  }, [canSeeYoutubeVideos, isDev, isEnglishLang, query, showNirPass, user?.id]);

  const hasAnyModalOpen = notificationsOpen || chatOpen || themeOpen;
  if (!open && !hasAnyModalOpen) return null;

  const isLockedPath = (to: string) => {
    if (isDev) return false;
    const rule = getFeatureRuleForPath(to);
    return !isRuleUnlockedWithOverrides(
      rule?.id ?? null,
      level,
      rule?.requiredLevel ?? 1,
      featureOverrides,
    );
  };

  const handleOpenNotifications = () => {
    markAllBroadcastsRead();
    onClose();
    setNotificationsOpen(true);
  };

  const handleOpenChat = () => {
    if (!isDev && DEVELOPER_CHAT_PAUSED_FOR_USERS) {
      toast(DEVELOPER_CHAT_PAUSED_MESSAGE);
      return;
    }
    onClose();
    setChatOpen(true);
  };

  const handleOpenTheme = () => {
    onClose();
    setThemeOpen(true);
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-[120] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? "كل أقسام التطبيق" : "All App Sections"}
          dir={isAr ? "rtl" : "ltr"}
        >
          {/* Fast zero-blur dimmed backdrop scrim */}
          <button
            type="button"
            aria-label={isAr ? "إغلاق القائمة" : "Close menu"}
            onClick={onClose}
            className="absolute inset-0 bg-[#14100C]/58"
          />

          {/* Zero-lag GPU-composited drawer shell (scrolls inner content independently) */}
          <aside className="glass-drawer-surface relative z-10 flex h-full w-full max-w-[440px] flex-col overflow-hidden bg-[linear-gradient(155deg,#EFEFED_0%,#E8E8E6_55%,#E2E2E0_100%)] text-[#2A2F38] shadow-[0_20px_50px_-14px_rgba(20,22,26,0.42)] animate-in slide-in-from-left duration-150 dark:bg-[linear-gradient(160deg,#1B2336_0%,#111726_100%)] dark:text-[#FFF6E5]">
            <div className="flex-1 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 pb-2.5 pt-5">
              <div className="min-w-0">
                <h2 className="font-display text-[19px] font-black tracking-tight text-[#252A33] dark:text-[#FFF6E5]">
                  {isAr ? "قائمة نيرفا" : "Nearfa Menu"}
                </h2>
                {isRealDev && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = togglePreview();
                      toast.success(next ? "تم التحويل إلى نسخة المستخدم" : "تم الرجوع إلى نسخة المطوّر");
                    }}
                    className="glass-pill mt-1 inline-flex h-6 items-center gap-1 rounded-full border border-[#9E6E46]/40 bg-[#FAF6EE] px-2.5 text-[10px] font-extrabold text-[#3B2518] transition active:scale-95 dark:text-[#FDE8B0]"
                  >
                    <UserRound className="size-3" />
                    <span>{previewingAsUser ? "الرجوع للمطوّر" : "معاينة كمستخدم"}</span>
                  </button>
                )}
              </div>

              {/* 3D Soft Circular Close Disc */}
              <button
                type="button"
                onClick={onClose}
                aria-label={isAr ? "إغلاق" : "Close"}
                className="glass-3d-disc grid size-11 shrink-0 place-items-center rounded-full border border-white/95 bg-[radial-gradient(circle_at_30%_24%,#FFFFFF_0%,#F6F6F5_60%,#E9E9E7_100%)] text-[#2C313A] shadow-[0_6px_0_#CFCFCC,0_12px_20px_-6px_rgba(38,41,48,0.28),inset_1.5px_1.5px_3px_rgba(255,255,255,0.95)] transition active:translate-y-1 active:shadow-[0_2px_0_#CFCFCC] dark:border-white/25 dark:bg-[radial-gradient(circle_at_30%_24%,#3A4A6B_0%,#222C42_62%,#161D2E_100%)] dark:text-[#FFF6E5] dark:shadow-[0_5px_0_#0D121F,0_12px_20px_-6px_rgba(0,0,0,0.55),inset_1px_1px_2px_rgba(255,255,255,0.25)]"
              >
                <X className="size-5" strokeWidth={1.9} />
              </button>
            </div>

            {/* TOP 3D QUICK ACTION DOCK: Row 1 = Alerts + Colors | Row 2 = Wide Support + Compact Square Store */}
            <div className="px-4 pb-3 pt-1 sm:px-5">
              <div className="glass-soft-panel space-y-2.5 rounded-[24px] border border-white/85 bg-white/55 p-3 shadow-[0_6px_0_rgba(180,174,165,0.45),0_14px_26px_-10px_rgba(30,32,38,0.22),inset_0_1.5px_0_rgba(255,255,255,0.9)] dark:border-white/15 dark:bg-white/[0.06] dark:shadow-[0_6px_0_rgba(8,12,22,0.7),0_14px_26px_-10px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.18)]">
                {/* Row 1: Alerts + Colors (unchanged balanced split) */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleOpenNotifications}
                    className="glass-3d-tile group relative flex h-[54px] w-full items-center gap-2.5 rounded-[18px] border border-white/90 bg-[linear-gradient(180deg,#FFFFFF_0%,#F2EFE9_100%)] px-3 text-start text-[#2A1D13] shadow-[0_5px_0_#D2C9BC,0_10px_18px_-8px_rgba(35,24,14,0.26),inset_0_1.5px_0_#FFFFFF] transition active:translate-y-[3px] active:shadow-[0_2px_0_#D2C9BC] dark:border-white/25 dark:bg-[linear-gradient(180deg,rgba(72,92,132,0.72)_0%,rgba(34,46,72,0.78)_100%)] dark:text-[#FFF6E5] dark:shadow-[0_5px_0_#101727,0_10px_18px_-8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.32)]"
                  >
                    <span className="relative grid size-9 shrink-0 place-items-center rounded-[12px] bg-[linear-gradient(180deg,#FFE29E_0%,#E09B2D_100%)] text-[#3B2105] shadow-[0_3px_0_#A96D12,inset_0_1px_0_rgba(255,255,255,0.75)]">
                      <Bell className={cn("size-4", unseenBroadcastCount > 0 && "bell-shake")} strokeWidth={2.3} />
                      {unseenBroadcastCount > 0 && (
                        <span className="absolute -end-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#E53935] px-1 text-[9.5px] font-black text-white shadow-sm ring-2 ring-white">
                          {unseenBroadcastCount > 99 ? "99+" : unseenBroadcastCount}
                        </span>
                      )}
                    </span>
                    <span className="truncate text-[12.5px] font-black">
                      {isAr ? "الإشعارات" : "Alerts"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenTheme}
                    className="glass-3d-tile group relative flex h-[54px] w-full items-center gap-2.5 rounded-[18px] border border-white/90 bg-[linear-gradient(180deg,#FFFFFF_0%,#F2EFE9_100%)] px-3 text-start text-[#2A1D13] shadow-[0_5px_0_#D2C9BC,0_10px_18px_-8px_rgba(35,24,14,0.26),inset_0_1.5px_0_#FFFFFF] transition active:translate-y-[3px] active:shadow-[0_2px_0_#D2C9BC] dark:border-white/25 dark:bg-[linear-gradient(180deg,rgba(72,92,132,0.72)_0%,rgba(34,46,72,0.78)_100%)] dark:text-[#FFF6E5] dark:shadow-[0_5px_0_#101727,0_10px_18px_-8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.32)]"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-[linear-gradient(180deg,#C8B5FF_0%,#7C5CE6_100%)] text-[#FFF9FF] shadow-[0_3px_0_#4F34AC,inset_0_1px_0_rgba(255,255,255,0.65)]">
                      <Palette className="size-4" strokeWidth={2.3} />
                    </span>
                    <span className="truncate text-[12.5px] font-black">
                      {isAr ? "الألوان" : "Colors"}
                    </span>
                  </button>
                </div>

                {/* Row 2: Extended Message Developer + Compact Square Store Icon */}
                <div className="flex items-stretch gap-2.5">
                  <button
                    type="button"
                    onClick={handleOpenChat}
                    className="glass-3d-tile group relative flex h-[54px] min-w-0 flex-1 items-center gap-3 rounded-[18px] border border-white/90 bg-[linear-gradient(180deg,#FFFFFF_0%,#F2EFE9_100%)] px-3.5 text-start text-[#2A1D13] shadow-[0_5px_0_#D2C9BC,0_10px_18px_-8px_rgba(35,24,14,0.26),inset_0_1.5px_0_#FFFFFF] transition active:translate-y-[3px] active:shadow-[0_2px_0_#D2C9BC] dark:border-white/25 dark:bg-[linear-gradient(180deg,rgba(72,92,132,0.72)_0%,rgba(34,46,72,0.78)_100%)] dark:text-[#FFF6E5] dark:shadow-[0_5px_0_#101727,0_10px_18px_-8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.32)]"
                  >
                    <span className="relative grid size-9 shrink-0 place-items-center rounded-[12px] bg-[linear-gradient(180deg,#86E6C6_0%,#1FA180_100%)] text-[#07382B] shadow-[0_3px_0_#116B54,inset_0_1px_0_rgba(255,255,255,0.7)]">
                      <MessageCircle className="size-4" strokeWidth={2.3} />
                      {unreadDevCount > 0 && (
                        <span className="absolute -end-1.5 -top-1.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#E53935] px-1 text-[9.5px] font-black text-white shadow-sm ring-2 ring-white">
                          {unreadDevCount}
                        </span>
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-black leading-tight">
                        {isAr ? "راسل المطور" : "Message Support"}
                      </span>
                      <span className="block truncate text-[10px] font-semibold text-[#6F665C] dark:text-[#CBD5E1]">
                        {isAr ? "تواصل مباشر وسريع" : "Direct & fast chat"}
                      </span>
                    </div>
                  </button>

                  {isDev ? (
                    <Link
                      to="/store"
                      onClick={onClose}
                      onMouseEnter={() => prefetchRoute("/store")}
                      aria-label={isAr ? "المتجر" : "Store"}
                      title={isAr ? "المتجر" : "Store"}
                      className="glass-3d-tile group relative grid size-[54px] shrink-0 place-items-center rounded-[18px] border border-white/90 bg-[linear-gradient(180deg,#FFFFFF_0%,#F2EFE9_100%)] text-[#2A1D13] shadow-[0_5px_0_#D2C9BC,0_10px_18px_-8px_rgba(35,24,14,0.26),inset_0_1.5px_0_#FFFFFF] transition active:translate-y-[3px] active:shadow-[0_2px_0_#D2C9BC] dark:border-white/25 dark:bg-[linear-gradient(180deg,rgba(72,92,132,0.72)_0%,rgba(34,46,72,0.78)_100%)] dark:text-[#FFF6E5] dark:shadow-[0_5px_0_#101727,0_10px_18px_-8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.32)]"
                    >
                      <span className="grid size-9 place-items-center rounded-[12px] bg-[linear-gradient(180deg,#FFD3BA_0%,#E37B54_100%)] text-[#4A1C0A] shadow-[0_3px_0_#A64B29,inset_0_1px_0_rgba(255,255,255,0.75)]">
                        <ShoppingBag className="size-4" strokeWidth={2.3} />
                      </span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        toast.info("قريباً · سيتم إطلاق المتجر قريباً");
                      }}
                      aria-label={isAr ? "المتجر (قريباً)" : "Store (Coming Soon)"}
                      title={isAr ? "المتجر" : "Store"}
                      className="glass-3d-tile group relative grid size-[54px] shrink-0 place-items-center rounded-[18px] border border-white/90 bg-[linear-gradient(180deg,#FFFFFF_0%,#F2EFE9_100%)] text-[#2A1D13] shadow-[0_5px_0_#D2C9BC,0_10px_18px_-8px_rgba(35,24,14,0.26),inset_0_1.5px_0_#FFFFFF] transition active:translate-y-[3px] active:shadow-[0_2px_0_#D2C9BC] dark:border-white/25 dark:bg-[linear-gradient(180deg,rgba(72,92,132,0.72)_0%,rgba(34,46,72,0.78)_100%)] dark:text-[#FFF6E5] dark:shadow-[0_5px_0_#101727,0_10px_18px_-8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.32)]"
                    >
                      <span className="grid size-9 place-items-center rounded-[12px] bg-[linear-gradient(180deg,#FFD3BA_0%,#E37B54_100%)] text-[#4A1C0A] shadow-[0_3px_0_#A64B29,inset_0_1px_0_rgba(255,255,255,0.75)]">
                        <ShoppingBag className="size-4" strokeWidth={2.3} />
                      </span>
                    </button>
                  )}
                </div>

                {/* Row 3 (First under Message Developer, Developer-only): Kids Mode */}
                {isDev && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      if (isKidsMode) {
                        openExitGate();
                      } else {
                        enterKidsMode();
                        navigate("/", { replace: true });
                      }
                    }}
                    className="glass-3d-tile group relative flex h-[56px] w-full items-center gap-3 rounded-[18px] border border-amber-200/90 bg-[linear-gradient(180deg,#FFFDF6_0%,#FFF0C8_100%)] px-3.5 text-start text-[#3A2408] shadow-[0_5px_0_#D8B467,0_10px_18px_-8px_rgba(120,76,12,0.22),inset_0_1.5px_0_#FFFFFF] transition active:translate-y-[3px] active:shadow-[0_2px_0_#D8B467] dark:border-amber-300/30 dark:bg-[linear-gradient(180deg,rgba(120,88,28,0.68)_0%,rgba(74,52,16,0.78)_100%)] dark:text-[#FFF6E5] dark:shadow-[0_5px_0_#291B07,0_10px_18px_-8px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.25)]"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-[12px] bg-[linear-gradient(180deg,#FFE27A_0%,#F59E0B_100%)] text-[#3F2103] shadow-[0_3px_0_#B45309,inset_0_1px_0_rgba(255,255,255,0.75)]">
                      <Baby className="size-4.5" strokeWidth={2.3} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-black leading-tight">
                        {isAr ? "وضع الأطفال" : "Kids Mode"}
                      </span>
                      <span className="block truncate text-[10px] font-semibold text-[#7A5416] dark:text-[#FDE68A]/85">
                        {isAr
                          ? "تحويل التطبيق بالكامل لتعلّم الأطفال"
                          : "Switch the entire app to kids learning"}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] font-extrabold text-[#9A5B06] dark:text-[#FCD34D]">
                      {isKidsMode ? (isAr ? "مُفعّل" : "Active") : isAr ? "تشغيل" : "Start"}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Soft recessed search bar (scrolls naturally upward with the drawer) */}
            <div className="px-4 pb-4 sm:px-5">
              <div className="relative flex items-center">
                <Search
                  className="pointer-events-none absolute start-3.5 size-4 text-[#6B7280] dark:text-[#B9C4D8]"
                  strokeWidth={1.8}
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isAr ? "ابحث في مميزات التطبيق..." : "Search any feature..."}
                  className="h-10 w-full rounded-2xl border border-white/80 bg-[#E3E3E0]/85 pe-4 ps-10 text-[12.5px] font-medium text-[#252A33] placeholder:text-[#727985] shadow-[inset_3px_3px_7px_rgba(38,41,48,0.09),inset_-2px_-2px_6px_rgba(255,255,255,0.85)] outline-none transition focus:border-[#9E6E46]/60 focus:ring-2 focus:ring-[#9E6E46]/15 dark:border-white/15 dark:bg-black/30 dark:text-[#FFF6E5] dark:placeholder:text-[#98A6C2]"
                />
              </div>
            </div>

            {/* 3D Circular Disc Grid (App Features) */}
            <div className="px-4 pb-12 pt-1 sm:px-5">
              {filteredGroups.length === 0 ? (
                <div className="py-16 text-center text-[13px] font-semibold text-[#5E6570] dark:text-[#B9C4D8]">
                  {isAr ? "لا توجد نتائج مطابقة" : "No matching sections"}
                </div>
              ) : (
                <div className="space-y-6">
                  {filteredGroups.map((group) => (
                    <section
                      key={group.id}
                      aria-label={isAr ? group.title : group.titleEn}
                      className="[content-visibility:auto] [contain-intrinsic-size:260px]"
                    >
                      <div className="mb-3.5 flex items-center gap-2.5 px-1">
                        <h3 className="font-display text-[13px] font-extrabold text-[#2F3540] dark:text-[#FDE8B0]">
                          {isAr ? group.title : group.titleEn}
                        </h3>
                        <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#2F3540]/14 to-[#2F3540]/20 dark:via-white/15 dark:to-white/25" />
                      </div>

                      <div className="grid grid-cols-4 gap-x-2.5 gap-y-5">
                        {group.items.map((item) => {
                          const { Icon } = item;
                          const locked = isLockedPath(item.to);
                          const reqLv = getRequiredLevelForPath(item.to);
                          return (
                            <Link
                              key={item.to}
                              to={item.to}
                              onClick={onClose}
                              onMouseEnter={() => prefetchRoute(item.to)}
                              className="group flex flex-col items-center gap-2 text-center focus-visible:outline-none"
                            >
                              {/* Fast 3D Circular Disc */}
                              <span
                                className={cn(
                                  "glass-3d-disc relative grid size-[60px] place-items-center rounded-full border border-white/95 bg-[radial-gradient(circle_at_28%_22%,#FFFFFF_0%,#F5F3EE_56%,#E6E0D6_100%)] text-[#2D333D] transition-transform duration-150 sm:size-[66px]",
                                  "dark:border-white/28 dark:bg-[radial-gradient(circle_at_28%_22%,rgba(92,116,164,0.82)_0%,rgba(42,56,88,0.86)_58%,rgba(22,30,50,0.92)_100%)] dark:text-[#FFF6E5]",
                                  "group-active:translate-y-0.5 group-active:scale-[0.95]",
                                  "group-focus-visible:ring-2 group-focus-visible:ring-[#9E6E46]",
                                  locked && "opacity-75 text-[#68707D] dark:text-[#98A6C2]",
                                )}
                              >
                                <Icon
                                  className="size-[25px] sm:size-[27px]"
                                  strokeWidth={1.65}
                                />
                                {locked && (
                                  <span
                                    aria-label={isAr ? `مستوى ${reqLv}` : `Level ${reqLv}`}
                                    className="absolute -bottom-0.5 -end-0.5 grid size-5 place-items-center rounded-full border border-white bg-[#4F5663] text-white shadow-sm"
                                  >
                                    <Lock className="size-2.5" strokeWidth={2.4} />
                                  </span>
                                )}
                              </span>

                              <span className="max-w-[76px] line-clamp-2 text-[10.5px] font-bold leading-tight text-[#2E3440] dark:text-[#EFE8DC] sm:text-[11px]">
                                {isAr ? item.label : item.labelEn}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </div>
            </div>
          </aside>
        </div>
      )}

      {/* Real Notifications modal triggered from top-right 3D button */}
      <NotificationsBell
        hideTrigger
        externalOpen={notificationsOpen}
        onExternalClose={() => {
          setNotificationsOpen(false);
          void refreshInbox(false);
        }}
        uiLang={prefs.uiLang || "ar"}
        uiLangName={isAr ? "العربية" : "English"}
      />

      {/* Real Developer Chat Sheet triggered from 3D button */}
      {chatOpen && (
        <DeveloperChatSheet
          onClose={() => {
            setChatOpen(false);
            void refreshInbox(true);
          }}
          onStatusSync={() => void refreshInbox(true)}
        />
      )}

      {/* Real Colors / Theme Picker Sheet triggered from 3D button */}
      <ThemePickerSheet open={themeOpen} onClose={() => setThemeOpen(false)} />
    </>
  );
}
