import { useMemo, useState } from "react";
import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  Heart,
  LayoutGrid,
  List,
  Search,
  Share2,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { STORY_LEVEL_CODES, StoryCover } from "./StoryCover";
import { type CommunityStorySummary } from "../lib/communityStories";
import { getLocalizedLangName } from "../lib/prefs";
import {
  removeStoryFromLibrary,
  setStoryReadingStatus,
  shareStoryLink,
  STORY_SOURCE_LABELS,
  STORY_STATUS_LABELS,
  toggleStoryLibraryFlag,
  type StoryLibraryEntry,
  type StoryLibraryMeta,
  type StoryReadingStatus,
  type StoryShelfFilter,
  type StorySourceKind,
} from "../lib/storyLibrary";
import { cn } from "../lib/utils";

export interface AutoCompletedStoryFallback {
  key: string;
  id: string;
  kind: Exclude<StorySourceKind, "community">;
  title: string;
  arabicTitle?: string;
  cefrCode: string;
  levelIndex: number;
  wordCount: number;
  to: string;
  coverPreset?: string;
  parts?: number;
  metaText?: string;
  aiArtId?: string;
  mood?: string;
  subject?: string;
}

interface MergedShelfItem {
  key: string;
  meta: StoryLibraryMeta;
  liked: boolean;
  favorite: boolean;
  saved: boolean;
  status: StoryReadingStatus | null;
  autoCompleted: boolean;
  inManualLibrary: boolean;
  updatedAt: number;
  coverImage?: string;
  metaText?: string;
}

interface ProfileStoryShelfProps {
  libraryEntries: StoryLibraryEntry[];
  autoCompletedStories: AutoCompletedStoryFallback[];
  communityMap: Map<string, CommunityStorySummary>;
  activeLang: string;
  uiLang: string;
}

const SHELF_VIEW_KEY = "nearfa-profile-shelf-view";

const STATUS_STYLE: Record<
  StoryReadingStatus,
  { badge: string; dot: string; label: string }
> = {
  completed: {
    badge: "bg-emerald-600/90 text-white",
    dot: "text-emerald-600 dark:text-emerald-400",
    label: "تمت القراءة",
  },
  reading: {
    badge: "bg-primary/90 text-primary-foreground",
    dot: "text-primary",
    label: "أقرؤها حالياً",
  },
  read_later: {
    badge: "bg-sky-600/90 text-white",
    dot: "text-sky-600 dark:text-sky-400",
    label: "أقرؤها لاحقاً",
  },
};

export function ProfileStoryShelf({
  libraryEntries,
  autoCompletedStories,
  communityMap,
  activeLang,
  uiLang,
}: ProfileStoryShelfProps) {
  const [activeShelf, setActiveShelf] = useState<StoryShelfFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">(() => {
    try {
      return localStorage.getItem(SHELF_VIEW_KEY) === "list" ? "list" : "grid";
    } catch {
      return "grid";
    }
  });
  const [editingKey, setEditingKey] = useState<string | null>(null);

  const changeViewMode = (next: "grid" | "list") => {
    setViewMode(next);
    try {
      localStorage.setItem(SHELF_VIEW_KEY, next);
    } catch {
      // ignore
    }
  };

  // Merge user-curated library items with auto-completed stories without duplicates
  const mergedItems = useMemo<MergedShelfItem[]>(() => {
    const byKey = new Map<string, MergedShelfItem>();

    for (const entry of libraryEntries) {
      const community = entry.kind === "community" ? communityMap.get(entry.id) : undefined;
      byKey.set(entry.key, {
        key: entry.key,
        meta: {
          ...entry,
          coverType: community?.coverType ?? entry.coverType,
          coverPreset: community?.coverPreset ?? entry.coverPreset,
          coverGlyph: community?.coverGlyph ?? entry.coverGlyph,
          coverShowTitle: community?.coverShowTitle ?? entry.coverShowTitle,
          authorName: community?.authorName ?? entry.authorName,
        },
        liked: entry.liked,
        favorite: entry.favorite,
        saved: entry.saved,
        status: entry.status,
        autoCompleted: false,
        inManualLibrary: true,
        updatedAt: entry.updatedAt,
        coverImage: community?.coverImage,
      });
    }

    for (const auto of autoCompletedStories) {
      const existing = byKey.get(auto.key);
      if (existing) {
        existing.autoCompleted = true;
        if (!existing.status) existing.status = "completed";
        if (!existing.metaText && auto.metaText) existing.metaText = auto.metaText;
        if (!existing.meta.aiArtId && auto.aiArtId) {
          existing.meta = {
            ...existing.meta,
            aiArtId: auto.aiArtId,
            mood: auto.mood,
            subject: auto.subject,
          };
        }
      } else {
        byKey.set(auto.key, {
          key: auto.key,
          meta: {
            key: auto.key,
            id: auto.id,
            kind: auto.kind,
            title: auto.title,
            arabicTitle: auto.arabicTitle,
            lang: activeLang,
            level: auto.levelIndex,
            cefrCode: auto.cefrCode,
            wordCount: auto.wordCount,
            parts: auto.parts,
            to: auto.to,
            coverPreset: auto.coverPreset,
            aiArtId: auto.aiArtId,
            mood: auto.mood,
            subject: auto.subject,
          },
          liked: false,
          favorite: false,
          saved: false,
          status: "completed",
          autoCompleted: true,
          inManualLibrary: false,
          updatedAt: 0,
          metaText: auto.metaText,
        });
      }
    }

    return Array.from(byKey.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }, [libraryEntries, autoCompletedStories, communityMap, activeLang]);

  const counts = useMemo(() => {
    let favorite = 0;
    let saved = 0;
    let read_later = 0;
    let reading = 0;
    let completed = 0;
    let liked = 0;
    for (const item of mergedItems) {
      if (item.favorite) favorite += 1;
      if (item.saved) saved += 1;
      if (item.liked) liked += 1;
      if (item.status === "read_later") read_later += 1;
      else if (item.status === "reading") reading += 1;
      else if (item.status === "completed") completed += 1;
    }
    return {
      all: mergedItems.length,
      favorite,
      saved,
      read_later,
      reading,
      completed,
      liked,
    };
  }, [mergedItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return mergedItems.filter((item) => {
      if (activeShelf === "favorite" && !item.favorite) return false;
      if (activeShelf === "saved" && !item.saved) return false;
      if (activeShelf === "liked" && !item.liked) return false;
      if (activeShelf === "read_later" && item.status !== "read_later") return false;
      if (activeShelf === "reading" && item.status !== "reading") return false;
      if (activeShelf === "completed" && item.status !== "completed") return false;

      if (!q) return true;
      const haystack = `${item.meta.title} ${item.meta.arabicTitle ?? ""} ${item.meta.authorName ?? ""} ${STORY_SOURCE_LABELS[item.meta.kind]}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [mergedItems, activeShelf, searchQuery]);

  const shelfTabs: Array<{
    id: StoryShelfFilter;
    label: string;
    count: number;
    icon: typeof Star;
    activeClass: string;
  }> = [
    {
      id: "all",
      label: "الكل",
      count: counts.all,
      icon: LayoutGrid,
      activeClass: "bg-foreground text-background",
    },
    {
      id: "favorite",
      label: "المفضلة",
      count: counts.favorite,
      icon: Star,
      activeClass: "bg-amber-500 text-white",
    },
    {
      id: "saved",
      label: "المحفوظات",
      count: counts.saved,
      icon: Bookmark,
      activeClass: "bg-primary text-primary-foreground",
    },
    {
      id: "read_later",
      label: "أقرؤها لاحقاً",
      count: counts.read_later,
      icon: Clock,
      activeClass: "bg-sky-600 text-white",
    },
    {
      id: "reading",
      label: "أقرؤها حالياً",
      count: counts.reading,
      icon: BookOpen,
      activeClass: "bg-indigo-600 text-white",
    },
    {
      id: "completed",
      label: "تمت القراءة",
      count: counts.completed,
      icon: CheckCircle2,
      activeClass: "bg-emerald-600 text-white",
    },
    {
      id: "liked",
      label: "الإعجابات",
      count: counts.liked,
      icon: Heart,
      activeClass: "bg-rose-600 text-white",
    },
  ];

  const handleToggleFlag = (
    item: MergedShelfItem,
    flag: "liked" | "favorite" | "saved",
  ) => {
    const next = toggleStoryLibraryFlag(item.meta, flag);
    if (flag === "favorite") {
      toast.success(next ? "أُضيفت إلى المفضلة" : "أُزيلت من المفضلة");
    } else if (flag === "saved") {
      toast.success(next ? "تم الحفظ في قائمتك" : "أُزيلت من المحفوظات");
    } else {
      toast.success(next ? "أُضيفت إلى الإعجابات" : "أُزيلت من الإعجابات");
    }
  };

  const handleStatusChange = (
    item: MergedShelfItem,
    status: StoryReadingStatus,
  ) => {
    const next = setStoryReadingStatus(item.meta, status);
    if (!next) toast.success("تم إلغاء حالة القراءة");
    else toast.success(`تم التحديث إلى «${STORY_STATUS_LABELS[next]}»`);
  };

  const handleShare = async (item: MergedShelfItem) => {
    const res = await shareStoryLink({
      title: item.meta.title,
      arabicTitle: item.meta.arabicTitle,
      authorName: item.meta.authorName,
      to: item.meta.to,
    });
    if (res === "copied") toast.success("تم نسخ رابط القصة للمشاركة");
    else if (res === "failed") toast.error("تعذّر نسخ الرابط");
  };

  const handleRemove = (item: MergedShelfItem) => {
    removeStoryFromLibrary(item.key);
    setEditingKey((prev) => (prev === item.key ? null : prev));
    toast.success("تمت إزالة القصة من قائمتك");
  };

  const renderCover = (item: MergedShelfItem, compact?: boolean) => {
    return (
      <StoryCover
        id={item.meta.id}
        title={item.meta.title}
        alt={item.meta.arabicTitle || item.meta.title}
        level={item.meta.level}
        lang={item.meta.lang}
        wordCount={item.meta.wordCount}
        parts={item.meta.parts}
        coverType={item.meta.coverType}
        coverPreset={item.meta.coverPreset}
        coverImage={item.coverImage}
        coverShowTitle={item.meta.coverShowTitle}
        coverGlyph={item.meta.coverGlyph}
        authorName={item.meta.authorName}
        variant="card"
        size="sm"
        className={cn(
          "transition-transform duration-300 group-hover:scale-[1.02]",
          compact ? "w-[70px] shrink-0" : "w-full",
        )}
      />
    );
  };

  return (
    <section className="mt-4 space-y-3.5">
      {/* Anime-Slayer Style Header + Search + View Switcher */}
      <div className="surface rounded-2xl p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-foreground sm:text-base">
              قائمتي ومكتبتي الشخصية ({mergedItems.length})
            </h2>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground tabular-nums">
              {counts.favorite} مفضلة · {counts.saved} محفوظة · {counts.read_later} لاحقاً ·{" "}
              {counts.completed} مكتملة
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex rounded-xl border border-border bg-muted/60 p-0.5">
              <button
                type="button"
                onClick={() => changeViewMode("grid")}
                aria-label="عرض شبكي"
                title="عرض الأغلفة"
                className={cn(
                  "grid size-8 place-items-center rounded-lg transition",
                  viewMode === "grid"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutGrid className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => changeViewMode("list")}
                aria-label="عرض القائمة"
                title="عرض تفصيلي"
                className={cn(
                  "grid size-8 place-items-center rounded-lg transition",
                  viewMode === "list"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="size-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs (Anime-Slayer Shelf Tabs) */}
        <div
          role="tablist"
          aria-label="تصنيفات قائمتي"
          className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {shelfTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeShelf === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveShelf(tab.id)}
                className={cn(
                  "inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition whitespace-nowrap active:scale-[0.98]",
                  active
                    ? cn(tab.activeClass, "shadow-xs")
                    : "border border-border/80 bg-background/60 text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <Icon className={cn("size-3.5 shrink-0", active && (tab.id === "favorite" || tab.id === "saved" || tab.id === "liked") && "fill-current")} />
                <span>{tab.label}</span>
                <span className="tabular-nums opacity-80">({tab.count})</span>
              </button>
            );
          })}
        </div>

        {/* Instant Search */}
        {mergedItems.length > 3 && (
          <label className="mt-3 flex h-10 items-center gap-2 rounded-xl border border-border/80 bg-background/70 px-3">
            <Search className="size-3.5 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث داخل قائمتك بالعنوان أو الكاتب…"
              className="h-full min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground/75"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="مسح البحث"
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            )}
          </label>
        )}
      </div>

      {/* Empty State */}
      {filteredItems.length === 0 ? (
        <div className="surface rounded-3xl p-8 text-center">
          <BookOpen className="mx-auto size-10 text-muted-foreground/55" />
          <h3 className="mt-3 text-base font-bold text-foreground">
            {searchQuery.trim()
              ? "لا توجد نتائج مطابقة في قائمتك"
              : activeShelf === "all"
                ? "قائمتك فارغة حالياً"
                : `لا توجد قصص في «${shelfTabs.find((t) => t.id === activeShelf)?.label ?? ""}» بعد`}
          </h3>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
            افتح أي قصة أو رواية واضغط على «مفضلة» أو «حفظ» أو «أقرؤها لاحقاً» أو «تمت القراءة»
            لتُرتَّب هنا بسهولة وتعود لها بأي وقت
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link
              to="/stories"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground whitespace-nowrap"
            >
              تصفّح القصص والروايات
            </Link>
            <Link
              to="/stories?tab=community"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-secondary px-4 text-xs font-bold text-foreground whitespace-nowrap"
            >
              قصص المستخدمين
            </Link>
          </div>
        </div>
      ) : viewMode === "grid" ? (
        /* Anime-Slayer Poster Grid View */
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-3.5 lg:grid-cols-4">
          {filteredItems.map((item) => {
            const isEditing = editingKey === item.key;
            const statusStyle = item.status ? STATUS_STYLE[item.status] : null;
            const cefr = item.meta.cefrCode || STORY_LEVEL_CODES[item.meta.level] || "A1";
            return (
              <article
                key={item.key}
                className="surface group relative flex flex-col overflow-hidden rounded-2xl border border-border/80 transition hover:border-primary/35"
              >
                {/* Cover Poster with Status Ribbon */}
                <div className="relative p-2 pb-0">
                  <Link to={item.meta.to} className="relative block overflow-hidden rounded-xl">
                    {renderCover(item)}

                    {/* Status Ribbon at Bottom of Cover */}
                    {statusStyle && (
                      <span
                        className={cn(
                          "pointer-events-none absolute inset-x-1.5 bottom-1.5 truncate rounded-lg px-2 py-0.5 text-center text-[10px] font-extrabold backdrop-blur-xs",
                          statusStyle.badge,
                        )}
                      >
                        {statusStyle.label}
                      </span>
                    )}
                  </Link>

                  {/* Top Action Trigger (manage status / flags cleanly) */}
                  <button
                    type="button"
                    onClick={() => setEditingKey(isEditing ? null : item.key)}
                    aria-label="تعديل الحالة والقائمة"
                    title="تعديل الحالة"
                    className={cn(
                      "absolute left-3.5 top-3.5 grid size-8 place-items-center rounded-lg border backdrop-blur-md transition",
                      isEditing
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-white/25 bg-black/55 text-white hover:bg-black/75",
                    )}
                  >
                    {isEditing ? (
                      <X className="size-3.5" />
                    ) : (
                      <SlidersHorizontal className="size-3.5" />
                    )}
                  </button>
                </div>

                {/* Title & Unboxed Metadata */}
                <div className="flex flex-1 flex-col px-2.5 pb-2.5 pt-2">
                  <Link to={item.meta.to} className="block min-w-0">
                    <h3
                      dir="auto"
                      className="line-clamp-1 text-xs font-extrabold leading-snug text-foreground group-hover:text-primary"
                    >
                      {item.meta.arabicTitle || item.meta.title}
                    </h3>
                    <p className="mt-0.5 truncate text-[10.5px] font-medium text-muted-foreground">
                      {STORY_SOURCE_LABELS[item.meta.kind]} · {cefr}
                      {item.meta.authorName ? ` · ${item.meta.authorName}` : ""}
                    </p>
                  </Link>

                  {/* Quick Flags Indicator Row */}
                  <div className="mt-2 flex items-center justify-between gap-1 border-t border-border/50 pt-1.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleToggleFlag(item, "favorite")}
                        aria-label="مفضلة"
                        title="مفضلة"
                        className={cn(
                          "grid size-7 place-items-center rounded-lg transition",
                          item.favorite
                            ? "bg-amber-500/15 text-amber-500"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        <Star className={cn("size-3.5", item.favorite && "fill-current")} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleFlag(item, "saved")}
                        aria-label="حفظ"
                        title="حفظ"
                        className={cn(
                          "grid size-7 place-items-center rounded-lg transition",
                          item.saved
                            ? "bg-primary/15 text-primary"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        <Bookmark className={cn("size-3.5", item.saved && "fill-current")} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleFlag(item, "liked")}
                        aria-label="إعجاب"
                        title="إعجاب"
                        className={cn(
                          "grid size-7 place-items-center rounded-lg transition",
                          item.liked
                            ? "bg-rose-500/15 text-rose-500"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground",
                        )}
                      >
                        <Heart className={cn("size-3.5", item.liked && "fill-current")} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleShare(item)}
                      aria-label="مشاركة القصة"
                      title="مشاركة"
                      className="grid size-7 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                      <Share2 className="size-3.5" />
                    </button>
                  </div>

                  {/* Expanded Status & Remove Drawer inside Card */}
                  {isEditing && (
                    <div className="mt-2 space-y-1.5 border-t border-border/60 pt-2">
                      <div className="grid grid-cols-1 gap-1">
                        {(["read_later", "reading", "completed"] as StoryReadingStatus[]).map(
                          (st) => {
                            const active = item.status === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleStatusChange(item, st)}
                                className={cn(
                                  "flex h-7 items-center justify-between rounded-lg border px-2 text-[10.5px] font-bold transition",
                                  active
                                    ? "border-primary/40 bg-primary/12 text-primary"
                                    : "border-border/70 bg-background/60 text-muted-foreground hover:text-foreground",
                                )}
                              >
                                <span>{STORY_STATUS_LABELS[st]}</span>
                                {active && <CheckCircle2 className="size-3" />}
                              </button>
                            );
                          },
                        )}
                      </div>
                      {item.inManualLibrary && (
                        <button
                          type="button"
                          onClick={() => handleRemove(item)}
                          className="flex h-7 w-full items-center justify-center gap-1 rounded-lg border border-destructive/30 bg-destructive/8 text-[10.5px] font-bold text-destructive transition hover:bg-destructive/15"
                        >
                          <Trash2 className="size-3" />
                          <span>إزالة من القائمة</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Detailed List View */
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredItems.map((item) => {
            const cefr = item.meta.cefrCode || STORY_LEVEL_CODES[item.meta.level] || "A1";
            const langName = getLocalizedLangName(item.meta.lang, uiLang);
            return (
              <article
                key={item.key}
                className="surface flex flex-col justify-between gap-2.5 rounded-2xl border border-border/80 p-3"
              >
                <div className="flex items-start gap-3">
                  <Link to={item.meta.to} className="group shrink-0">
                    {renderCover(item, true)}
                  </Link>

                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-primary">
                      {STORY_SOURCE_LABELS[item.meta.kind]} · {cefr} · {langName}
                    </p>
                    <Link
                      to={item.meta.to}
                      dir="auto"
                      className="mt-0.5 line-clamp-1 block text-sm font-extrabold text-foreground hover:text-primary"
                    >
                      {item.meta.arabicTitle || item.meta.title}
                    </Link>
                    {item.meta.arabicTitle && item.meta.title !== item.meta.arabicTitle && (
                      <p dir="auto" className="truncate text-[11px] text-muted-foreground">
                        {item.meta.title}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] font-medium text-muted-foreground tabular-nums">
                      {item.metaText
                        ? item.metaText
                        : item.meta.authorName
                          ? `بقلم ${item.meta.authorName}${item.meta.wordCount ? ` · ${item.meta.wordCount} كلمة` : ""}`
                          : item.meta.wordCount
                            ? `${item.meta.wordCount} كلمة`
                            : "محفوظة في قائمتك"}
                    </p>
                  </div>
                </div>

                {/* Bottom Action & Status Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/55 pt-2">
                  <div className="flex flex-wrap items-center gap-1">
                    {(["read_later", "reading", "completed"] as StoryReadingStatus[]).map((st) => {
                      const active = item.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleStatusChange(item, st)}
                          className={cn(
                            "h-7 rounded-lg border px-2 text-[10.5px] font-bold transition whitespace-nowrap",
                            active
                              ? "border-primary/40 bg-primary/12 text-primary"
                              : "border-border/70 bg-background/60 text-muted-foreground hover:text-foreground",
                          )}
                        >
                          {STORY_STATUS_LABELS[st]}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleToggleFlag(item, "favorite")}
                      aria-label="مفضلة"
                      className={cn(
                        "grid size-7 place-items-center rounded-lg transition",
                        item.favorite
                          ? "bg-amber-500/15 text-amber-500"
                          : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      <Star className={cn("size-3.5", item.favorite && "fill-current")} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleFlag(item, "saved")}
                      aria-label="حفظ"
                      className={cn(
                        "grid size-7 place-items-center rounded-lg transition",
                        item.saved
                          ? "bg-primary/15 text-primary"
                          : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      <Bookmark className={cn("size-3.5", item.saved && "fill-current")} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleFlag(item, "liked")}
                      aria-label="إعجاب"
                      className={cn(
                        "grid size-7 place-items-center rounded-lg transition",
                        item.liked
                          ? "bg-rose-500/15 text-rose-500"
                          : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      <Heart className={cn("size-3.5", item.liked && "fill-current")} />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleShare(item)}
                      aria-label="مشاركة"
                      className="grid size-7 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                      <Share2 className="size-3.5" />
                    </button>
                    {item.inManualLibrary && (
                      <button
                        type="button"
                        onClick={() => handleRemove(item)}
                        aria-label="إزالة من القائمة"
                        className="grid size-7 place-items-center rounded-lg text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
