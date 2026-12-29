import React, { useEffect, useMemo, useState } from "react";
import {
  AudioLines,
  Baby,
  BookCopy,
  BookMarked,
  BookOpen,
  BookText,
  Bone,
  Bot,
  CalendarHeart,
  Compass,
  FileText,
  Film,
  FlaskConical,
  GitCompare,
  GraduationCap,
  Hand,
  Headphones,
  HelpCircle,
  Keyboard,
  Languages,
  Layers,
  ListChecks,
  Lock,
  MapPin,
  MessageSquareText,
  MessagesSquare,
  Mic,
  NotebookPen,
  Orbit,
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
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { useDevUserPreview, useNirPassVisibility } from "../lib/communityStories";
import { useLevelProgress } from "../lib/levelSystem";
import {
  getFeatureRuleForPath,
  getRequiredLevelForPath,
  isRuleUnlockedWithOverrides,
  useUserFeatureOverrides,
} from "../lib/levelUnlocks";
import { usePrefs } from "../lib/prefs";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";

interface DirectoryItem {
  to: string;
  label: string;
  labelEn: string;
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  keywords?: string;
  devOnly?: boolean;
  englishOnly?: boolean;
  nirPassOnly?: boolean;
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
      { to: "/movies", label: "الأفلام", labelEn: "Movies", Icon: Film, keywords: "movies افلام سينما" },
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
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const { level } = useLevelProgress();
  const featureOverrides = useUserFeatureOverrides();
  const { visible: showNirPass } = useNirPassVisibility(user);
  const [prefs] = usePrefs();
  const isAr = (prefs.uiLang || "ar").split("-")[0] === "ar";
  const isEnglishLang = prefs.active === "en" || prefs.active.startsWith("en-");
  const [query, setQuery] = useState("");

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
        if (!q) return true;
        return (
          item.label.toLowerCase().includes(q) ||
          item.labelEn.toLowerCase().includes(q) ||
          (item.keywords?.toLowerCase().includes(q) ?? false)
        );
      });
      return { ...group, items };
    }).filter((g) => g.items.length > 0);
  }, [isDev, isEnglishLang, query, showNirPass]);

  if (!open) return null;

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

  return (
    <div
      className="fixed inset-0 z-[120] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? "كل أقسام التطبيق" : "All App Sections"}
      dir={isAr ? "rtl" : "ltr"}
    >
      {/* Dimmed sculptural backdrop */}
      <button
        type="button"
        aria-label={isAr ? "إغلاق القائمة" : "Close menu"}
        onClick={onClose}
        className="absolute inset-0 bg-[#1B1816]/45 backdrop-blur-[2px] transition-opacity"
      />

      {/* Sculptural Soft-Disc Drawer Surface matching the 3D disc reference */}
      <aside className="relative z-10 flex h-full w-full max-w-[440px] flex-col overflow-hidden bg-[linear-gradient(155deg,#EFEFED_0%,#E8E8E6_55%,#E2E2E0_100%)] text-[#2A2F38] shadow-[0_24px_60px_-12px_rgba(20,22,26,0.45)] animate-in slide-in-from-left duration-250">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5">
          <div className="min-w-0">
            <h2 className="font-display text-[19px] font-black tracking-tight text-[#252A33]">
              {isAr ? "كل أقسام نيرفا" : "All Nearfa Sections"}
            </h2>
            <p className="mt-0.5 text-[11.5px] font-medium text-[#5E6570]">
              {isAr
                ? "اختر القسم للانتقال مباشرةً مع أيقونة مخصّصة لكل ميزة"
                : "Jump straight into any feature"}
            </p>
          </div>

          {/* 3D Soft Circular Close Disc */}
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? "إغلاق" : "Close"}
            className="grid size-11 shrink-0 place-items-center rounded-full border border-white/95 bg-[radial-gradient(circle_at_30%_24%,#FFFFFF_0%,#F6F6F5_60%,#E9E9E7_100%)] text-[#2C313A] shadow-[8px_11px_18px_-5px_rgba(38,41,48,0.22),-3px_-3px_8px_rgba(255,255,255,0.85),inset_1.5px_1.5px_3px_rgba(255,255,255,0.95)] transition active:translate-y-0.5 active:scale-95"
          >
            <X className="size-5" strokeWidth={1.7} />
          </button>
        </div>

        {/* Soft recessed search bar */}
        <div className="px-5 pb-4">
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute start-3.5 size-4 text-[#6B7280]"
              strokeWidth={1.7}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isAr ? "ابحث عن أي قسم..." : "Search any feature..."}
              className="h-11 w-full rounded-2xl border border-white/80 bg-[#E3E3E0]/85 pe-4 ps-10 text-[13px] font-medium text-[#252A33] placeholder:text-[#727985] shadow-[inset_3px_3px_7px_rgba(38,41,48,0.09),inset_-2px_-2px_6px_rgba(255,255,255,0.85)] outline-none transition focus:border-[#9E6E46]/60 focus:ring-2 focus:ring-[#9E6E46]/15"
            />
          </div>
        </div>

        {/* Scrollable 3D White Circular Disc Grid */}
        <div className="flex-1 overflow-y-auto px-4 pb-10 pt-1 sm:px-5">
          {filteredGroups.length === 0 ? (
            <div className="py-16 text-center text-[13px] font-semibold text-[#5E6570]">
              {isAr ? "لا توجد نتائج مطابقة" : "No matching sections"}
            </div>
          ) : (
            <div className="space-y-6">
              {filteredGroups.map((group) => (
                <section key={group.id} aria-label={isAr ? group.title : group.titleEn}>
                  <div className="mb-3.5 flex items-center gap-2.5 px-1">
                    <h3 className="font-display text-[13px] font-extrabold text-[#2F3540]">
                      {isAr ? group.title : group.titleEn}
                    </h3>
                    <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#2F3540]/14 to-[#2F3540]/20" />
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
                          onTouchStart={() => prefetchRoute(item.to)}
                          className="group flex flex-col items-center gap-2 text-center focus-visible:outline-none"
                        >
                          {/* Sculptural 3D Soft-Neumorphic White Circular Disc */}
                          <span
                            className={cn(
                              "relative grid size-[60px] place-items-center rounded-full border border-white/95 bg-[radial-gradient(circle_at_28%_22%,#FFFFFF_0%,#F7F7F6_56%,#EAEAE8_100%)] text-[#2D333D] transition-all duration-200 sm:size-[66px]",
                              "shadow-[-9px_13px_20px_-5px_rgba(34,37,44,0.22),-3px_5px_9px_-2px_rgba(34,37,44,0.10),4px_-4px_10px_rgba(255,255,255,0.78),inset_2px_2px_4px_rgba(255,255,255,0.96),inset_-2px_-2px_5px_rgba(38,41,48,0.055)]",
                              "group-hover:-translate-y-1 group-hover:shadow-[-11px_16px_24px_-6px_rgba(34,37,44,0.26),-4px_6px_11px_-2px_rgba(34,37,44,0.12),4px_-4px_12px_rgba(255,255,255,0.88),inset_2px_2px_4px_rgba(255,255,255,1)]",
                              "group-active:translate-y-0.5 group-active:scale-[0.95] group-active:shadow-[-4px_6px_10px_-3px_rgba(34,37,44,0.18),inset_2px_2px_5px_rgba(38,41,48,0.08)]",
                              "group-focus-visible:ring-2 group-focus-visible:ring-[#9E6E46]",
                              locked && "opacity-75 text-[#68707D]",
                            )}
                          >
                            <Icon
                              className="size-[25px] transition-transform duration-200 group-hover:scale-105 sm:size-[27px]"
                              strokeWidth={1.45}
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

                          <span className="max-w-[76px] line-clamp-2 text-[10.5px] font-bold leading-tight text-[#2E3440] sm:text-[11px]">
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
      </aside>
    </div>
  );
}
