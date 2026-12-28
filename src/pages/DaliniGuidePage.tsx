import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bone,
  BookmarkCheck,
  BookMarked,
  BookOpen,
  Bot,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  FilePenLine,
  Film,
  Flame,
  GitCompare,
  GraduationCap,
  Hand,
  Headphones,
  Home,
  Image as ImageIcon,
  Keyboard,
  Languages,
  Layers,
  Map as MapIcon,
  MapPin,
  MessageSquare,
  MessagesSquare,
  Mic,
  PenTool,
  PhoneCall,
  Radio,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Smile,
  Sparkles,
  SpellCheck,
  Star,
  Trophy,
  UserRound,
  Volume2,
  Wrench,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import {
  DALINI_CATEGORIES,
  DALINI_FAQS,
  DALINI_LOST_SCENARIOS,
  DALINI_SECTIONS,
  getDaliniSectionById,
  normalizeArabicSearchText,
  type DaliniCategoryId,
  type DaliniIconKey,
  type DaliniSectionGuide,
} from "../lib/daliniGuideData";
import { openNiChat } from "../lib/niCompanion";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";

type GuideTab = "simple" | "goals" | "sections" | "faq";

const SHORT_CATEGORY_LABELS: Record<DaliniCategoryId, string> = {
  start: "البداية",
  paths: "المسارات والحفظ",
  speaking: "المختبرات والتحدث",
  media: "القصص والاستماع",
  ai_tools: "الذكاء والكاميرا",
  specialty_school: "التخصصات والمناهج",
  sign_kids: "الإشارة والأطفال",
  account: "الحساب والمنافسة",
};

function DaliniIcon({
  name,
  className = "size-4",
}: {
  name: DaliniIconKey;
  className?: string;
}) {
  switch (name) {
    case "home":
      return <Home className={className} />;
    case "compass":
      return <Compass className={className} />;
    case "sliders":
      return <SlidersHorizontal className={className} />;
    case "map":
      return <MapIcon className={className} />;
    case "book-open":
      return <BookOpen className={className} />;
    case "oxford":
      return <GraduationCap className={className} />;
    case "words":
      return <BookMarked className={className} />;
    case "message":
      return <MessageSquare className={className} />;
    case "grammar":
      return <Layers className={className} />;
    case "tracing":
      return <PenTool className={className} />;
    case "spelling":
      return <SpellCheck className={className} />;
    case "review-today":
      return <RotateCcw className={className} />;
    case "review-hard":
      return <Star className={className} />;
    case "notebook":
      return <BookmarkCheck className={className} />;
    case "verbs":
      return <Flame className={className} />;
    case "survival":
      return <MessageSquare className={className} />;
    case "confusables":
      return <GitCompare className={className} />;
    case "dictation":
      return <Keyboard className={className} />;
    case "places":
      return <MapPin className={className} />;
    case "roleplay":
      return <MessagesSquare className={className} />;
    case "idioms":
      return <Sparkles className={className} />;
    case "builder":
      return <Wrench className={className} />;
    case "stories":
      return <BookOpen className={className} />;
    case "writer":
      return <FilePenLine className={className} />;
    case "illustrated":
      return <ImageIcon className={className} />;
    case "listening":
      return <Volume2 className={className} />;
    case "podcasts":
      return <Radio className={className} />;
    case "cartoons":
      return <Film className={className} />;
    case "translate":
      return <Languages className={className} />;
    case "vision":
      return <Camera className={className} />;
    case "ai-coach":
      return <Mic className={className} />;
    case "ni-call":
      return <PhoneCall className={className} />;
    case "ni-bot":
      return <Bot className={className} />;
    case "specialties":
      return <Headphones className={className} />;
    case "anatomy":
      return <Bone className={className} />;
    case "school":
      return <GraduationCap className={className} />;
    case "sign":
      return <Hand className={className} />;
    case "kids":
      return <Smile className={className} />;
    case "top300":
      return <Trophy className={className} />;
    case "profile":
      return <UserRound className={className} />;
    case "settings":
      return <SlidersHorizontal className={className} />;
  }
}

export function DaliniGuidePage() {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const [activeTab, setActiveTab] = useState<GuideTab>("simple");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<DaliniCategoryId | "all">("all");
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const [expandedScenarioId, setExpandedScenarioId] = useState<string | null>(
    DALINI_LOST_SCENARIOS[0]?.id ?? null,
  );
  const [expandedFaqId, setExpandedFaqId] = useState<string | null>(
    DALINI_FAQS[0]?.id ?? null,
  );

  const normalizedQuery = useMemo(() => normalizeArabicSearchText(searchQuery), [searchQuery]);

  const filteredSections = useMemo(() => {
    return DALINI_SECTIONS.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = normalizeArabicSearchText(
        [
          item.title,
          item.tagline,
          item.bestFor,
          item.whereToFind,
          item.overview,
          ...item.features,
          ...item.howToSteps,
          ...item.proTips,
          ...item.keywords,
        ].join(" "),
      );
      return normalizedQuery
        .split(/\s+/)
        .filter(Boolean)
        .every((token) => haystack.includes(token));
    });
  }, [selectedCategory, normalizedQuery]);

  const groupedSections = useMemo(() => {
    const groups: Array<{
      category: (typeof DALINI_CATEGORIES)[number];
      items: DaliniSectionGuide[];
    }> = [];
    for (const cat of DALINI_CATEGORIES) {
      const items = filteredSections.filter((s) => s.category === cat.id);
      if (items.length > 0) {
        groups.push({ category: cat, items });
      }
    }
    return groups;
  }, [filteredSections]);

  const filteredFaqs = useMemo(() => {
    if (!normalizedQuery) return DALINI_FAQS;
    return DALINI_FAQS.filter((faq) => {
      const text = normalizeArabicSearchText(`${faq.question} ${faq.answer}`);
      return normalizedQuery
        .split(/\s+/)
        .filter(Boolean)
        .every((token) => text.includes(token));
    });
  }, [normalizedQuery]);

  const activeSectionIndex = useMemo(() => {
    if (!activeSectionId) return -1;
    return DALINI_SECTIONS.findIndex((s) => s.id === activeSectionId);
  }, [activeSectionId]);

  const activeSection = activeSectionIndex >= 0 ? DALINI_SECTIONS[activeSectionIndex] : null;

  useEffect(() => {
    if (!activeSection) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveSectionId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeSection]);

  return (
    <div className="min-h-screen bg-background pb-14">
      {/* Minimal Single-Row Header */}
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              to="/"
              aria-label="العودة للرئيسية"
              className="grid size-9 shrink-0 place-items-center rounded-xl border border-border/70 bg-card text-foreground transition hover:bg-muted active:scale-95"
            >
              <ArrowRight className="size-4" />
            </Link>
            <h1 className="truncate text-base font-bold text-foreground">
              دلّيني · دليل التطبيق
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setActiveSectionId(DALINI_SECTIONS[0]?.id ?? null)}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-secondary px-3 text-xs font-semibold text-foreground transition hover:bg-secondary/80 active:scale-95 whitespace-nowrap"
          >
            <Compass className="size-3.5 text-primary" />
            <span>جولة سريعة</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pt-4">
        {/* Calm Intro & Single Search Box */}
        <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
          التطبيق مليء بالأقسام، لكنك <strong className="text-foreground">لا تحتاج استخدام كل شيء معاً</strong>. ابدأ بـ ٣ خطوات بسيطة بالأسفل أو ابحث عن أي ميزة.
        </p>

        <div className="surface mt-3 flex items-center gap-2 rounded-2xl px-3.5 focus-within:ring-1 focus-within:ring-primary/50">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              const val = e.target.value;
              setSearchQuery(val);
              if (val.trim() && (activeTab === "simple" || activeTab === "goals")) {
                setActiveTab("sections");
              }
            }}
            placeholder="ابحث عن قسم أو ميزة (مثلاً: قصص، مفاتيح، تشريح، مناهج...)"
            aria-label="ابحث في دليل التطبيق"
            className="h-11 w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="مسح البحث"
              className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {/* Clean 4-Tab Bar */}
        <div
          role="tablist"
          aria-label="تبويبات الدليل"
          className="mt-3.5 grid grid-cols-4 gap-1 rounded-2xl bg-secondary/70 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "simple"}
            onClick={() => setActiveTab("simple")}
            className={cn(
              "min-h-[38px] rounded-xl px-1.5 text-[11.5px] font-bold transition whitespace-nowrap",
              activeTab === "simple"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            الزبدة السريعة
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "goals"}
            onClick={() => setActiveTab("goals")}
            className={cn(
              "min-h-[38px] rounded-xl px-1.5 text-[11.5px] font-bold transition whitespace-nowrap",
              activeTab === "goals"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            حسب هدفك
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "sections"}
            onClick={() => setActiveTab("sections")}
            className={cn(
              "min-h-[38px] rounded-xl px-1.5 text-[11.5px] font-bold transition whitespace-nowrap",
              activeTab === "sections"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            الأقسام ({DALINI_SECTIONS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "faq"}
            onClick={() => setActiveTab("faq")}
            className={cn(
              "min-h-[38px] rounded-xl px-1.5 text-[11.5px] font-bold transition whitespace-nowrap",
              activeTab === "faq"
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            أسئلة شائعة
          </button>
        </div>

        {/* TAB 0: SUPER SIMPLE QUICK START */}
        {activeTab === "simple" && (
          <div className="mt-4 space-y-4">
            {/* Hero Summary Card */}
            <section className="rounded-3xl border border-[#D4B896]/60 bg-gradient-to-br from-[#FAF6EE] to-[#EFE5D3] p-4 text-[#3B2518] dark:border-border dark:from-card dark:to-secondary/40 dark:text-foreground">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-xl bg-[#5B3A24] text-[#FAF6EE]">
                  <Sparkles className="size-4" />
                </span>
                <div>
                  <h2 className="text-sm font-extrabold">خطة اليوم في 3 خطوات فقط</h2>
                  <p className="text-[11px] text-[#755B4A] dark:text-muted-foreground">
                    10 دقائق يومياً تكفي بدون تشتت بين الأقسام الكثيرة
                  </p>
                </div>
              </div>

              <div className="mt-3.5 space-y-2">
                {[
                  {
                    step: "1",
                    title: "افتح درساً واحداً من المسار",
                    desc: "تعلّم 5 كلمات جديدة بالصوت والمعنى من مسار أوكسفورد أو المسار العام.",
                    to: "/oxford-path",
                    cta: "ابدأ الدرس",
                  },
                  {
                    step: "2",
                    title: "اقرأ قصة قصيرة أو اسمع مقطعاً",
                    desc: "اضغط على أي كلمة داخل القصة لتسمع نطقها فوراً وتحفظها.",
                    to: "/stories",
                    cta: "للـقصص",
                  },
                  {
                    step: "3",
                    title: "راجع ما درسته خلال دقيقتين",
                    desc: "مراجعة سريعة تثبّت الكلمات وتمنحك مفاتيح ونقاط XP يومية.",
                    to: "/review?mode=today",
                    cta: "راجع الآن",
                  },
                ].map((row) => (
                  <div
                    key={row.step}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#9E6E46]/25 bg-background/85 px-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-[#5B3A24] font-display text-xs font-extrabold text-[#FAF6EE]">
                        {row.step}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-foreground">{row.title}</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                          {row.desc}
                        </p>
                      </div>
                    </div>
                    <Link
                      to={row.to}
                      onMouseEnter={() => prefetchRoute(row.to)}
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-xl bg-primary px-3 text-[11px] font-bold text-primary-foreground transition hover:opacity-95 whitespace-nowrap"
                    >
                      <span>{row.cta}</span>
                      <ArrowLeft className="size-3" />
                    </Link>
                  </div>
                ))}
              </div>
            </section>

            {/* 4 Essential Rules to Never Feel Lost */}
            <section className="space-y-2">
              <h2 className="px-1 text-xs font-bold text-muted-foreground">
                أهم 4 أشياء تفهم بها كل التطبيق بدقيقة:
              </h2>
              <div className="surface divide-y divide-border/70 overflow-hidden rounded-2xl">
                {[
                  {
                    icon: "🗺️",
                    title: "المسار العام vs مسار أوكسفورد",
                    text: "ابدأ بأوكسفورد إذا تريد أهم كلمات الحياة والعمل مرتبة، أو المسار العام إذا تحب التدرج من الصفر (A1 ← C2).",
                  },
                  {
                    icon: "🔑",
                    title: "كيف تعمل المفاتيح؟",
                    text: "تُفتح المراحل والقصص الجديدة بـ 3 مفاتيح (والقصص التي فتحتها سابقاً تبقى مفتوحة دائماً). تكسب المفاتيح مجاناً من الدروس والمراجعة والأحداث.",
                  },
                  {
                    icon: "🎁",
                    title: "النير باس والأحداث (حتى 2/1)",
                    text: "تحديات يومية مجانية في الشاشة الرئيسية تمنحك مفاتيح وإكسير تقدم وجوائز موسمية بمجرد أن تتعلم كالمعتاد.",
                  },
                  {
                    icon: "✨",
                    title: "لا تقلق من كثرة المختبرات",
                    text: "الترجمة، الكاميرا، التشريح، والمناهج أدوات إضافية وقت الحاجة — ركّز فقط على الخطوات الثلاث بالأعلى.",
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-3 px-3.5 py-3">
                    <span className="mt-0.5 text-base leading-none">{item.icon}</span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-foreground">{item.title}</p>
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
                        {item.text}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Quick Pick Shortcuts */}
            <section className="space-y-2">
              <h2 className="px-1 text-xs font-bold text-muted-foreground">
                وين تروح هسة؟ اختر وضعك بنقرة:
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "أبدأ من الصفر", sub: "حروف ونطق وأساسيات", to: "/level-zero" },
                  { label: "مساري اليومي", sub: "أوكسفورد والمفردات", to: "/oxford-path" },
                  { label: "قصص وروايات", sub: "بالصوت والترجمة", to: "/stories" },
                  { label: "مناهج وتخصصات", sub: "مدارس وطب وهندسة", to: "/specialties" },
                  { label: "النير باس", sub: "مهام وجوائز حتى 2/1", to: "/nir-pass" },
                  { label: "الأحداث", sub: "تحديات الموسم المفتوحة", to: "/events" },
                ].map((card) => (
                  <Link
                    key={card.to}
                    to={card.to}
                    onMouseEnter={() => prefetchRoute(card.to)}
                    className="surface flex items-center justify-between gap-2 rounded-2xl p-3 transition hover:border-primary/40 active:scale-[0.98]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-foreground">{card.label}</p>
                      <p className="mt-0.5 truncate text-[10.5px] text-muted-foreground">{card.sub}</p>
                    </div>
                    <ArrowLeft className="size-3.5 shrink-0 text-primary" />
                  </Link>
                ))}
              </div>
            </section>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-secondary/60 px-3.5 py-2.5 text-xs">
              <span className="text-muted-foreground">تريد شرح كل ميزة بالتفصيل الممل؟</span>
              <button
                type="button"
                onClick={() => setActiveTab("sections")}
                className="font-bold text-primary hover:underline"
              >
                عرض كل الأقسام ({DALINI_SECTIONS.length}) ←
              </button>
            </div>
          </div>
        )}

        {/* TAB 1: CLEAN GROUPED DIRECTORY */}
        {activeTab === "sections" && (
          <div className="mt-4 space-y-5">
            {/* Single clean category strip */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={cn(
                  "min-h-[34px] shrink-0 rounded-full px-3 text-xs font-semibold transition whitespace-nowrap",
                  selectedCategory === "all"
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary/70 text-muted-foreground hover:text-foreground",
                )}
              >
                الكل
              </button>
              {DALINI_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    "min-h-[34px] shrink-0 rounded-full px-3 text-xs font-semibold transition whitespace-nowrap",
                    selectedCategory === cat.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary/70 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {SHORT_CATEGORY_LABELS[cat.id]}
                </button>
              ))}
            </div>

            {groupedSections.length === 0 ? (
              <div className="surface rounded-2xl p-8 text-center">
                <Search className="mx-auto size-7 text-muted-foreground/60" />
                <p className="mt-2.5 text-sm font-bold text-foreground">
                  لا توجد نتائج لـ «{searchQuery}»
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  جرّب كلمة أبسط مثل «تشريح»، «مناهج»، «قصص»، أو «ترجمة».
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedCategory("all");
                  }}
                  className="mt-4 inline-flex min-h-[40px] items-center justify-center rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground"
                >
                  إعادة عرض الكل
                </button>
              </div>
            ) : (
              groupedSections.map(({ category, items }) => (
                <section key={category.id} aria-label={category.label}>
                  <h2 className="mb-2 px-1 text-xs font-semibold text-muted-foreground">
                    {category.label}
                  </h2>
                  <div className="surface divide-y divide-border/70 overflow-hidden rounded-2xl">
                    {items.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveSectionId(item.id)}
                        className="flex min-h-[56px] w-full items-center gap-3 px-3.5 py-2.5 text-right transition hover:bg-muted/35 active:bg-muted/50"
                      >
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                          <DaliniIcon name={item.icon} className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-bold text-foreground">
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                            {item.tagline}
                          </p>
                        </div>
                        <ChevronLeft className="size-4 shrink-0 text-muted-foreground/75" />
                      </button>
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>
        )}

        {/* TAB 2: GOAL FINDER (CLEAN UNIFIED LIST) */}
        {activeTab === "goals" && (
          <div className="mt-4 space-y-2.5">
            <p className="px-1 text-xs font-semibold text-muted-foreground">
              اختر وضعك الحالي لنعطيك الخطوات المباشرة بدون لف ودوران
            </p>
            <div className="surface divide-y divide-border/70 overflow-hidden rounded-2xl">
              {DALINI_LOST_SCENARIOS.map((scenario) => {
                const open = expandedScenarioId === scenario.id;
                return (
                  <div key={scenario.id}>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() =>
                        setExpandedScenarioId(open ? null : scenario.id)
                      }
                      className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-right transition hover:bg-muted/30"
                    >
                      <div className="min-w-0">
                        <p className="text-[13px] font-bold text-foreground">
                          {scenario.title}
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                          {scenario.subtitle}
                        </p>
                      </div>
                      <ChevronDown
                        className={cn(
                          "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                          open && "rotate-180 text-primary",
                        )}
                      />
                    </button>

                    {open && (
                      <div className="border-t border-border/60 bg-background/50 px-4 py-3 space-y-2.5">
                        {scenario.recommendedSteps.map((step, idx) => {
                          const sec = getDaliniSectionById(step.sectionId);
                          if (!sec) return null;
                          return (
                            <div
                              key={step.sectionId}
                              className="flex items-start justify-between gap-3 rounded-xl bg-card p-3 border border-border/60"
                            >
                              <div className="flex min-w-0 items-start gap-2.5">
                                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-primary/12 font-display text-[11px] font-bold tabular-nums text-primary">
                                  {idx + 1}
                                </span>
                                <div className="min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => setActiveSectionId(sec.id)}
                                    className="text-right text-xs font-bold text-foreground hover:text-primary hover:underline"
                                  >
                                    {sec.title}
                                  </button>
                                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground">
                                    {step.reason}
                                  </p>
                                </div>
                              </div>
                              <Link
                                to={sec.route}
                                onMouseEnter={() => prefetchRoute(sec.route)}
                                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-primary px-2.5 text-[11px] font-bold text-primary-foreground transition hover:opacity-95 whitespace-nowrap"
                              >
                                <span>افتح</span>
                                <ArrowLeft className="size-3" />
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: CLEAN FAQ ACCORDION */}
        {activeTab === "faq" && (
          <div className="mt-4 space-y-2.5">
            <p className="px-1 text-xs font-semibold text-muted-foreground">
              أهم التوضيحات عن المفاتيح وحفظ التقدّم واللغات والصوت
            </p>
            {filteredFaqs.length === 0 ? (
              <div className="surface rounded-2xl p-6 text-center text-xs text-muted-foreground">
                لا توجد أسئلة مطابقة لـ «{searchQuery}»
              </div>
            ) : (
              <div className="surface divide-y divide-border/70 overflow-hidden rounded-2xl">
                {filteredFaqs.map((faq) => {
                  const open = expandedFaqId === faq.id || Boolean(normalizedQuery);
                  return (
                    <div key={faq.id}>
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setExpandedFaqId(open ? null : faq.id)}
                        className="flex min-h-[54px] w-full items-center justify-between gap-3 px-4 py-3 text-right transition hover:bg-muted/30"
                      >
                        <span className="text-[13px] font-bold text-foreground">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={cn(
                            "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                            open && "rotate-180 text-primary",
                          )}
                        />
                      </button>
                      {open && (
                        <div className="border-t border-border/60 bg-background/50 px-4 py-3">
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {faq.answer}
                          </p>
                          {faq.relatedRoute && (
                            <Link
                              to={faq.relatedRoute}
                              onMouseEnter={() => prefetchRoute(faq.relatedRoute!)}
                              className="mt-2.5 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                            >
                              <span>{faq.relatedLabel ?? "انتقل للقسم"}</span>
                              <ArrowLeft className="size-3.5" />
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Focused Section Detail Sheet (Clean, Spacious, Uncluttered) */}
      {activeSection && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeSection.title}
          onClick={() => setActiveSectionId(null)}
          className="fixed inset-0 z-50 flex items-end justify-center bg-background/75 backdrop-blur-sm sm:items-center sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface flex max-h-[88dvh] w-full max-w-lg animate-rise flex-col overflow-hidden rounded-t-3xl border border-border/80 shadow-2xl sm:rounded-3xl"
          >
            {/* Sheet Header */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
                  <DaliniIcon name={activeSection.icon} className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    {SHORT_CATEGORY_LABELS[activeSection.category]} ·{" "}
                    <span className="font-display tabular-nums">
                      {activeSectionIndex + 1}/{DALINI_SECTIONS.length}
                    </span>
                  </p>
                  <h2 className="truncate text-sm font-bold text-foreground sm:text-base">
                    {activeSection.title}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveSectionId(null)}
                aria-label="إغلاق"
                className="grid size-9 shrink-0 place-items-center rounded-xl bg-secondary text-foreground transition hover:bg-secondary/80"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Sheet Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {/* Overview */}
              <div>
                <p className="text-sm leading-relaxed text-foreground/90">
                  {activeSection.overview}
                </p>
                <p className="mt-2.5 text-xs text-muted-foreground">
                  <span className="font-bold text-foreground">أين تجده: </span>
                  {activeSection.whereToFind}
                </p>
              </div>

              {/* Steps */}
              <div className="border-t border-border/60 pt-4">
                <h3 className="text-xs font-bold text-muted-foreground">
                  كيف تستخدمه خطوة بخطوة
                </h3>
                <ol className="mt-2.5 space-y-2.5">
                  {activeSection.howToSteps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs leading-relaxed text-foreground">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-primary/12 font-display text-[11px] font-bold tabular-nums text-primary">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Key Highlights */}
              <div className="border-t border-border/60 pt-4">
                <h3 className="text-xs font-bold text-muted-foreground">أبرز المميزات</h3>
                <ul className="mt-2 space-y-1.5">
                  {activeSection.features.map((feat, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary/80"
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Single Pro Tip */}
              {activeSection.proTips[0] && (
                <div className="rounded-2xl bg-primary/8 px-3.5 py-2.5 text-xs leading-relaxed text-foreground/90">
                  <span className="font-bold text-primary">ملاحظة مفيدة: </span>
                  {activeSection.proTips[0]}
                </div>
              )}
            </div>

            {/* Sheet Footer: Prev / Open Route / Next */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border/70 bg-card/60 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
              <button
                type="button"
                disabled={activeSectionIndex <= 0}
                onClick={() =>
                  setActiveSectionId(DALINI_SECTIONS[activeSectionIndex - 1]?.id ?? null)
                }
                aria-label="القسم السابق"
                className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-secondary text-foreground transition hover:bg-secondary/80 disabled:opacity-35"
              >
                <ChevronRight className="size-4" />
              </button>

              <div className="flex min-w-0 flex-1 items-center justify-center gap-2">
                <Link
                  to={activeSection.route}
                  onMouseEnter={() => prefetchRoute(activeSection.route)}
                  onClick={() => setActiveSectionId(null)}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs transition hover:opacity-95 whitespace-nowrap"
                >
                  <span>افتح القسم الآن</span>
                  <ArrowLeft className="size-3.5 shrink-0" />
                </Link>
                {activeSection.opensNiCompanion && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isDev) {
                        toast.info("المحادثة مع نا وني ستتوفر قريباً");
                        return;
                      }
                      setActiveSectionId(null);
                      openNiChat();
                    }}
                    className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-xl border border-border bg-secondary px-3 text-xs font-bold text-foreground transition hover:bg-secondary/80 whitespace-nowrap"
                  >
                    {isDev ? "افتح Ni·NA" : "Ni·NA (قريباً)"}
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={activeSectionIndex >= DALINI_SECTIONS.length - 1}
                onClick={() =>
                  setActiveSectionId(DALINI_SECTIONS[activeSectionIndex + 1]?.id ?? null)
                }
                aria-label="القسم التالي"
                className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-secondary text-foreground transition hover:bg-secondary/80 disabled:opacity-35"
              >
                <ChevronLeft className="size-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
