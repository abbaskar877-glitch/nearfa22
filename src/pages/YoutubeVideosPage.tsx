import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Compass,
  ExternalLink,
  Eye,
  Heart,
  ListMusic,
  Menu,
  Play,
  Plus,
  RefreshCw,
  Search,
  StickyNote,
  ThumbsUp,
  Trash2,
  X,
  Youtube,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  YoutubeCoursesGuard,
  useYoutubeCoursesAccess,
} from "../components/youtube/YoutubeCoursesGuard";
import {
  addCustomYoutubeVideo,
  createYoutubePlaylist,
  deleteYoutubeNote,
  deleteYoutubePlaylist,
  formatYtCount,
  formatYtDateAr,
  removeCustomYoutubeVideo,
  toggleYoutubeListItem,
  useYoutubeCoursesCatalog,
  YOUTUBE_CATEGORIES,
  type YoutubeVideoCategory,
  type YoutubeVideoItem,
} from "../data/youtubeCoursesData";
import { useAuth } from "../lib/auth";
import { getLocalizedLangName, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

type YoutubeView = "my_videos" | "private" | "discover" | "notes";
type PrivateFilter = "watchLater" | "favorites" | "playlists";

function getInitials(name?: string | null): string {
  const clean = (name || "").replace(/^(أ\.|د\.|Miss)\s*/gi, "").trim();
  if (!clean) return "ن";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}

export function YoutubeVideosPage() {
  return (
    <YoutubeCoursesGuard>
      <YoutubeVideosPageInner />
    </YoutubeCoursesGuard>
  );
}

function YoutubeVideosPageInner() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { isDev } = useYoutubeCoursesAccess();
  const [prefs] = usePrefs();
  const { channel, videos, saved, watchedCount, percent, refreshing, refreshFeed } =
    useYoutubeCoursesCatalog();

  const [view, setView] = useState<YoutubeView>("my_videos");
  const [privateFilter, setPrivateFilter] = useState<PrivateFilter>("watchLater");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<YoutubeVideoCategory>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [newPlaylistName, setNewPlaylistName] = useState("");
  const [avatarBroken, setAvatarBroken] = useState(false);
  const [channelAvatarBroken, setChannelAvatarBroken] = useState(false);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  // Add custom YouTube video modal (dev / exempted personal additions)
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCat, setNewCat] = useState<Exclude<YoutubeVideoCategory, "all">>("tips");

  const displayName = profile?.name?.trim() || "متعلّم nearfa";
  const activeLangLabel = getLocalizedLangName(prefs.active, "ar") || "الإنجليزية";

  const watchLaterVideos = useMemo(
    () =>
      saved.watchLater
        .map((id) => videos.find((v) => v.id === id))
        .filter((v): v is YoutubeVideoItem => Boolean(v)),
    [saved.watchLater, videos],
  );

  const favoriteVideos = useMemo(
    () =>
      saved.favorites
        .map((id) => videos.find((v) => v.id === id))
        .filter((v): v is YoutubeVideoItem => Boolean(v)),
    [saved.favorites, videos],
  );

  const continueVideo = useMemo(() => {
    if (saved.lastWatchedId) {
      const found = videos.find((v) => v.id === saved.lastWatchedId);
      if (found) return found;
    }
    return videos.find((v) => !saved.watchedIds.includes(v.id)) ?? videos[0] ?? null;
  }, [saved.lastWatchedId, saved.watchedIds, videos]);

  const filteredDiscover = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videos.filter((v) => {
      if (categoryFilter !== "all" && v.category !== categoryFilter) return false;
      if (!q) return true;
      return `${v.title} ${v.description} ${v.tags.join(" ")}`.toLowerCase().includes(q);
    });
  }, [videos, categoryFilter, searchQuery]);

  const totalViews = useMemo(
    () => videos.reduce((acc, v) => acc + (v.views || 0), 0),
    [videos],
  );

  const handleToggle = (list: "watchLater" | "favorites", video: YoutubeVideoItem) => {
    const added = toggleYoutubeListItem(list, video.id);
    if (list === "favorites") {
      toast.success(added ? "تمت الإضافة للمفضلة" : "أُزيل من المفضلة");
    } else {
      toast.success(added ? "تم الحفظ للمشاهدة لاحقاً" : "أُزيل من قائمة المشاهدة لاحقاً");
    }
  };

  const handleAddCustomVideo = (e: React.FormEvent) => {
    e.preventDefault();
    const added = addCustomYoutubeVideo({
      url: newUrl,
      title: newTitle,
      description: newDesc,
      category: newCat,
    });
    if (!added) {
      toast.error("أدخل رابط يوتيوب صحيح (watch أو shorts أو youtu.be).");
      return;
    }
    setNewUrl("");
    setNewTitle("");
    setNewDesc("");
    setAddModalOpen(false);
    toast.success("تمت إضافة المقطع بنجاح");
  };

  const renderThumbnail = (video: YoutubeVideoItem, className = "size-full object-cover") => {
    if (brokenThumbs[video.id]) {
      return (
        <div className="grid size-full place-items-center bg-gradient-to-br from-[#3D291E] to-[#1E140F] text-[#F5CCA6]">
          <Youtube className="size-6 opacity-80" />
        </div>
      );
    }
    return (
      <img
        src={video.thumbnailUrl}
        alt={video.title}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setBrokenThumbs((prev) => ({ ...prev, [video.id]: true }))}
        className={className}
      />
    );
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F6EFE6] text-[#231914] dark:bg-[#140E0A] dark:text-[#FAF4EC]"
    >
      <main className="mx-auto w-full max-w-2xl overflow-x-clip px-4 pb-24 pt-4 sm:max-w-4xl sm:px-6 sm:pt-6">
        {/* ============================================================
         * TOP HEADER BAR (Matches CoursesPage 100%)
         * ============================================================ */}
        <header className="flex items-center justify-between gap-3 pb-4">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="flex min-w-0 items-center gap-3 text-right transition active:scale-[0.99]"
          >
            <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-white bg-[#2B1F19] text-sm font-extrabold text-[#EFC8A2] shadow-sm dark:border-[#3E2C22]">
              {profile?.avatarSrc && !avatarBroken ? (
                <img
                  src={profile.avatarSrc}
                  alt={displayName}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarBroken(true)}
                  className="size-full object-cover"
                />
              ) : (
                <span>{getInitials(displayName)}</span>
              )}
            </span>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-extrabold leading-tight">
                مقاطع يوتيوب
              </p>
              <p className="mt-0.5 truncate text-xs font-medium text-[#7D6655] dark:text-[#C5AE98]">
                {channel.name} · {activeLangLabel}
              </p>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label="التحديثات"
              className="relative grid size-10 place-items-center rounded-full text-[#2A1F19] transition hover:bg-black/5 active:scale-95 dark:text-[#F1E4D5] dark:hover:bg-white/10"
            >
              <Bell className="size-5" strokeWidth={1.8} />
              <span
                aria-hidden="true"
                className="absolute right-2 top-2 size-2 rounded-full bg-[#C86E3E]"
              />
            </button>

            <a
              href={channel.channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="افتح قناة يوتيوب"
              className="relative grid size-10 place-items-center rounded-full text-[#CC2929] transition hover:bg-red-500/10 active:scale-95 dark:text-[#FF6B6B]"
            >
              <Youtube className="size-5.5" strokeWidth={1.9} />
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="قائمة مقاطع يوتيوب"
              className="grid size-10 place-items-center rounded-full text-[#2A1F19] transition hover:bg-black/5 active:scale-95 dark:text-[#F1E4D5] dark:hover:bg-white/10"
            >
              <Menu className="size-5.5" strokeWidth={1.8} />
            </button>
          </div>
        </header>

        <div className="mb-4 h-px w-full bg-[#E5D8C8] dark:bg-[#2F221A]" />

        {/* ============================================================
         * ACTION PILLS ROW: مقاطعي | خاصتي   ...   استكشف >
         * ============================================================ */}
        <div className="mb-5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView("my_videos")}
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-full px-5 text-[13px] font-extrabold transition active:scale-95 whitespace-nowrap",
                view === "my_videos"
                  ? "bg-[#231914] text-[#FAF4EC] shadow-[0_8px_18px_-8px_rgba(35,25,20,0.65)] dark:bg-[#FAF4EC] dark:text-[#231914]"
                  : "border border-[#E4D6C4] bg-white text-[#2C1F19] hover:bg-[#FAF4EC] dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#E9DACB]",
              )}
            >
              مقاطعي
            </button>

            <button
              type="button"
              onClick={() => setView("private")}
              className={cn(
                "inline-flex h-10 items-center justify-center rounded-full px-5 text-[13px] font-extrabold transition active:scale-95 whitespace-nowrap",
                view === "private"
                  ? "bg-[#231914] text-[#FAF4EC] shadow-[0_8px_18px_-8px_rgba(35,25,20,0.65)] dark:bg-[#FAF4EC] dark:text-[#231914]"
                  : "border border-[#E4D6C4] bg-white text-[#2C1F19] hover:bg-[#FAF4EC] dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#E9DACB]",
              )}
            >
              خاصتي
            </button>
          </div>

          <button
            type="button"
            onClick={() => setView("discover")}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-l from-[#C46B3C] to-[#DE8D58] px-4 text-[13px] font-extrabold text-white shadow-[0_10px_20px_-10px_rgba(196,107,60,0.85)] transition hover:opacity-95 active:scale-95 whitespace-nowrap",
              view === "discover" && "ring-2 ring-[#231914]/25 dark:ring-white/40",
            )}
          >
            <Compass className="size-4" />
            <span>استكشف</span>
            <ChevronLeft className="size-3.5" />
          </button>
        </div>

        {/* Notifications Popover */}
        {notifOpen && (
          <div className="mb-4 rounded-3xl border border-[#E2D4C3] bg-white p-4 shadow-lg dark:border-[#3A2B22] dark:bg-[#231914]">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-extrabold">حالة القناة</h3>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="text-[11px] font-bold text-[#9E522B]"
              >
                إغلاق
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  void refreshFeed(true).then(() => toast.success("تم تحديث مقاطع القناة"));
                }}
                className="flex w-full items-center justify-between rounded-2xl bg-[#FAF6F0] px-3 py-2.5 text-right dark:bg-[#2D2019]"
              >
                <span>مزامنة أحدث مقاطع قناة {channel.handle} الآن</span>
                <RefreshCw className={cn("size-4 text-[#B86A3D]", refreshing && "animate-spin")} />
              </button>
              <a
                href={channel.channelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-between rounded-2xl bg-[#FAF6F0] px-3 py-2.5 text-right dark:bg-[#2D2019]"
              >
                <span>زيارة القناة الرسمية على يوتيوب ({videos.length} مقاطع)</span>
                <ExternalLink className="size-4 text-[#B86A3D]" />
              </a>
            </div>
          </div>
        )}

        {/* ============================================================
         * VIEW 1: مقاطعي (Exact CoursesPage Hero + 3 Gradient Cards + Episode List)
         * ============================================================ */}
        {view === "my_videos" && (
          <div className="space-y-6">
            {/* Hero Channel Card (Dark Radial Gradient matching CoursesPage) */}
            <section aria-label="القناة المميزة">
              <article
                onClick={() => {
                  if (continueVideo) navigate(`/youtube-videos/${continueVideo.id}`);
                }}
                className="relative w-full cursor-pointer overflow-hidden rounded-[28px] border border-[#443126] bg-[radial-gradient(circle_at_15%_15%,#52392B_0%,#2E2018_48%,#1E140F_100%)] p-5 text-[#FAF4EC] shadow-[0_22px_44px_-24px_rgba(30,20,15,0.72)] transition hover:scale-[1.003] sm:p-6"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -left-8 -top-12 size-44 rounded-full border border-[#E5B885]/12"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-16 left-10 size-48 rounded-full bg-[#B86A3D]/18 blur-2xl"
                />

                <div className="relative z-10 flex items-start gap-3.5">
                  {/* Channel Avatar with Verified Check */}
                  <div className="relative shrink-0">
                    <div className="grid size-14 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-[#B86A3D] to-[#7C3E1C] text-sm font-extrabold text-[#FFF1E5] ring-2 ring-[#FAF4EC]/85 shadow-md sm:size-16">
                      {!channelAvatarBroken ? (
                        <img
                          src={channel.avatarUrl}
                          alt={channel.name}
                          referrerPolicy="no-referrer"
                          onError={() => setChannelAvatarBroken(true)}
                          className="size-full object-cover"
                        />
                      ) : (
                        <span>FQ</span>
                      )}
                    </div>
                    <span className="absolute -bottom-0.5 -left-0.5 grid size-5 place-items-center rounded-full bg-[#231914] text-[#E5B885] ring-2 ring-[#231914]">
                      <BadgeCheck className="size-4 fill-[#E5B885] text-[#231914]" />
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 pt-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate font-display text-lg font-extrabold leading-snug text-white sm:text-xl">
                        {channel.name}
                      </h2>
                      <span
                        dir="ltr"
                        className="rounded-full bg-white/12 px-2.5 py-0.5 font-mono text-[10.5px] font-bold text-[#F3D1AE]"
                      >
                        {channel.handle}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs font-medium text-[#E6D4C2]/80">
                      {channel.roleAr}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-[#D6BFA9] tabular-nums">
                      {videos.length} مقاطع تعليمية
                      <span className="mx-1.5 opacity-60">·</span>
                      {formatYtCount(totalViews)} مشاهدة
                    </p>
                  </div>
                </div>

                {/* Progress Row + Pill Button */}
                <div className="relative z-10 mt-6 flex items-end justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="mb-1.5 text-[11.5px] font-bold text-[#EFE1D2]">
                      أكملت <span className="tabular-nums">{percent}%</span>{" "}
                      <span className="font-normal text-[#DFCCB8]/75">
                        ({watchedCount}/{videos.length})
                      </span>
                    </p>
                    <div className="h-[5px] w-full overflow-hidden rounded-full bg-white/18">
                      <div
                        className="h-full rounded-full bg-gradient-to-l from-[#E8A36D] to-[#C2713E] transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (continueVideo) navigate(`/youtube-videos/${continueVideo.id}`);
                    }}
                    className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-[#A4724E]/65 bg-[#3A281E]/90 px-5 text-xs font-extrabold text-[#FAF4EC] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:bg-[#B86A3D] active:scale-95"
                  >
                    <span>ادرس</span>
                    <ArrowLeft className="size-3.5" />
                  </button>
                </div>
              </article>
            </section>

            {/* Section: نشاطي الحالي (Exact 3 Vivid Gradient Cards!) */}
            <section>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-extrabold">نشاطي الحالي</h2>
                <button
                  type="button"
                  onClick={() => setView("private")}
                  className="text-xs font-semibold text-[#7A6353] transition hover:text-[#231914] dark:text-[#C8B19B]"
                >
                  افتح القائمة
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
                {/* Teal: المشاهدة لاحقاً */}
                <button
                  type="button"
                  onClick={() => {
                    setPrivateFilter("watchLater");
                    setView("private");
                  }}
                  className="group relative flex aspect-[1/1.05] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#64AAA2] via-[#539890] to-[#3E7C74] p-3 text-right text-white shadow-[0_14px_26px_-16px_rgba(62,124,116,0.75)] transition hover:-translate-y-0.5 active:scale-[0.98] sm:p-4"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-6 -top-6 size-24 rounded-full bg-white/15 blur-xl"
                  />
                  <div className="relative z-10 flex items-start justify-end">
                    <div className="relative grid size-10 place-items-center rounded-2xl bg-white/20 backdrop-blur-xs sm:size-11">
                      <Bookmark className="size-5 fill-white/80 text-white" />
                      <Clock className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full bg-[#3E7C74] p-0.5 text-white" />
                    </div>
                  </div>
                  <div className="relative z-10">
                    <p className="font-display text-[13px] font-extrabold leading-tight sm:text-sm">
                      المشاهدة لاحقاً
                    </p>
                    <p className="mt-1 text-[10px] font-semibold text-white/85 tabular-nums sm:text-[11px]">
                      {watchLaterVideos.length} مقاطع متبقية
                    </p>
                  </div>
                </button>

                {/* Coral-Pink: المفضلة */}
                <button
                  type="button"
                  onClick={() => {
                    setPrivateFilter("favorites");
                    setView("private");
                  }}
                  className="group relative flex aspect-[1/1.05] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#F19885] via-[#E37C6D] to-[#CC5F57] p-3 text-right text-white shadow-[0_14px_26px_-16px_rgba(204,95,87,0.75)] transition hover:-translate-y-0.5 active:scale-[0.98] sm:p-4"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-6 top-2 size-24 rounded-full bg-white/20 blur-xl"
                  />
                  <div className="relative z-10 flex items-start justify-end">
                    <div className="grid size-10 place-items-center rounded-2xl bg-white/22 backdrop-blur-xs sm:size-11">
                      <Heart className="size-5.5 fill-white text-white drop-shadow-xs" />
                    </div>
                  </div>
                  <div className="relative z-10">
                    <p className="font-display text-[13px] font-extrabold leading-tight sm:text-sm">
                      المفضلة
                    </p>
                    <p className="mt-1 text-[10px] font-semibold text-white/85 tabular-nums sm:text-[11px]">
                      {favoriteVideos.length} مقطع محفوظ
                    </p>
                  </div>
                </button>

                {/* Warm Gold: آخر مقطع */}
                <button
                  type="button"
                  onClick={() => {
                    if (continueVideo) navigate(`/youtube-videos/${continueVideo.id}`);
                  }}
                  className="group relative flex aspect-[1/1.05] flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#EBC476] via-[#D8A54B] to-[#BC862C] p-3 text-right text-white shadow-[0_14px_26px_-16px_rgba(188,134,44,0.78)] transition hover:-translate-y-0.5 active:scale-[0.98] sm:p-4"
                >
                  <div className="relative z-10 flex items-center justify-between gap-1">
                    <div className="flex h-7 items-center gap-[3px]" aria-hidden="true">
                      {[10, 18, 26, 14, 22, 16, 24, 12, 19].map((h, i) => (
                        <span
                          key={i}
                          className="w-[2.5px] rounded-full bg-white/75"
                          style={{ height: `${h}px` }}
                        />
                      ))}
                    </div>
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/30 backdrop-blur-xs ring-1 ring-white/40 transition group-hover:scale-110 sm:size-10">
                      <Play className="size-4 translate-x-[-1px] fill-white text-white" />
                    </span>
                  </div>

                  <div className="relative z-10">
                    <p className="font-display text-[13px] font-extrabold leading-tight sm:text-sm">
                      آخر مقطع
                    </p>
                    <p className="mt-1 truncate text-[10px] font-semibold text-white/90 sm:text-[11px]">
                      {continueVideo?.title ?? "ابدأ المشاهدة"}
                    </p>
                  </div>
                </button>
              </div>
            </section>

            {/* Quick Hub Strip (matching CoursesPage strip) */}
            <section aria-label="أدوات القناة">
              <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
                <a
                  href={channel.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-w-[132px] shrink-0 items-center gap-2.5 rounded-2xl border border-[#E7DAC9] bg-[#FCF8F3] px-3.5 py-2.5 text-right shadow-xs transition hover:border-[#CC2929]/50 active:scale-95 dark:border-[#34251C] dark:bg-[#211813]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-red-500/12 text-[#CC2929] dark:text-[#FF7B7B]">
                    <Youtube className="size-4" />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-[11.5px] font-extrabold">القناة الرسمية</p>
                    <p className="text-[10px] text-muted-foreground" dir="ltr">
                      {channel.handle}
                    </p>
                  </div>
                </a>

                <button
                  type="button"
                  onClick={() => setView("notes")}
                  className="flex min-w-[118px] shrink-0 items-center gap-2.5 rounded-2xl border border-[#E7DAC9] bg-[#FCF8F3] px-3.5 py-2.5 text-right shadow-xs transition hover:border-[#B86A3D] active:scale-95 dark:border-[#34251C] dark:bg-[#211813]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#B86A3D]/14 text-[#9E522B] dark:text-[#E5B885]">
                    <StickyNote className="size-4" />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-[11.5px] font-extrabold">ملاحظاتي</p>
                    <p className="text-[10px] text-muted-foreground tabular-nums">
                      {saved.notes.length} ملاحظات
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    void refreshFeed(true).then(() => toast.success("تم فحص أحدث مقاطع القناة"));
                  }}
                  className="flex min-w-[126px] shrink-0 items-center gap-2.5 rounded-2xl border border-[#E7DAC9] bg-[#FCF8F3] px-3.5 py-2.5 text-right shadow-xs transition hover:border-[#B86A3D] active:scale-95 dark:border-[#34251C] dark:bg-[#211813]"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-[#3E7C74]/14 text-[#3E7C74] dark:text-[#7FD3C9]">
                    <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
                  </span>
                  <div className="min-w-0 leading-tight">
                    <p className="truncate text-[11.5px] font-extrabold">تحديث المقاطع</p>
                    <p className="text-[10px] text-muted-foreground">مزامنة تلقائية</p>
                  </div>
                </button>

                {isDev && (
                  <button
                    type="button"
                    onClick={() => setAddModalOpen(true)}
                    className="flex min-w-[124px] shrink-0 items-center gap-2.5 rounded-2xl border border-[#E7DAC9] bg-[#FCF8F3] px-3.5 py-2.5 text-right shadow-xs transition hover:border-[#B86A3D] active:scale-95 dark:border-[#34251C] dark:bg-[#211813]"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-300">
                      <Plus className="size-4" />
                    </span>
                    <div className="min-w-0 leading-tight">
                      <p className="truncate text-[11.5px] font-extrabold">إضافة مقطع</p>
                      <p className="text-[10px] text-muted-foreground">رابط يوتيوب</p>
                    </div>
                  </button>
                )}
              </div>
            </section>

            {/* Section: مقاطع Miss Fatima Qasim (Stacked warm cream rows matching CoursesPage!) */}
            <section>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="truncate font-display text-lg font-extrabold">
                  مقاطع {channel.name}
                </h2>
                <button
                  type="button"
                  onClick={() => setView("discover")}
                  className="shrink-0 text-xs font-semibold text-[#7A6353] transition hover:text-[#231914] dark:text-[#C8B19B]"
                >
                  عرض الكل
                </button>
              </div>

              <div className="space-y-2.5">
                {videos.map((video, idx) => {
                  const isFav = saved.favorites.includes(video.id);
                  const isWL = saved.watchLater.includes(video.id);
                  const isWatched = saved.watchedIds.includes(video.id);
                  return (
                    <article
                      key={video.id}
                      onClick={() => navigate(`/youtube-videos/${video.id}`)}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#E9DCCB] bg-[#FCF8F3] px-3 py-3 shadow-[0_6px_18px_-14px_rgba(35,25,20,0.28)] transition hover:border-[#C9A98A] dark:border-[#34251C] dark:bg-[#211813] sm:px-4"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-[#2A1F19] ring-1 ring-[#E5D8C8] dark:ring-[#3A2B22]">
                          {renderThumbnail(video)}
                          {isWatched && (
                            <span className="absolute right-1 top-1 grid size-4.5 place-items-center rounded-full bg-emerald-600 text-white shadow">
                              <CheckCircle2 className="size-3" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="line-clamp-1 text-[13px] font-extrabold text-[#231914] dark:text-[#FAF4EC]">
                            {idx + 1}. {video.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[10.5px] font-semibold text-[#7A6353] tabular-nums dark:text-[#C5AE98]">
                            {video.views > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <Eye className="size-3" />
                                {formatYtCount(video.views)}
                              </span>
                            )}
                            {video.likes > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <ThumbsUp className="size-3" />
                                {formatYtCount(video.likes)}
                              </span>
                            )}
                            {video.publishedAt && <span>{formatYtDateAr(video.publishedAt)}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-center gap-1">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggle("watchLater", video);
                            }}
                            aria-label="المشاهدة لاحقاً"
                            className="grid size-8 place-items-center rounded-full text-[#9E8774] transition hover:bg-[#4B9088]/12 hover:text-[#4B9088]"
                          >
                            <Bookmark
                              className={cn(
                                "size-3.5",
                                isWL && "fill-[#4B9088] text-[#4B9088]",
                              )}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggle("favorites", video);
                            }}
                            aria-label="إضافة للمفضلة"
                            className="grid size-8 place-items-center rounded-full text-[#9E8774] transition hover:bg-rose-500/10 hover:text-rose-500"
                          >
                            <Heart
                              className={cn(
                                "size-3.5",
                                isFav && "fill-rose-500 text-rose-500",
                              )}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/youtube-videos/${video.id}`);
                            }}
                            className="inline-flex h-8 items-center justify-center rounded-full bg-[#231914] px-3.5 text-[11.5px] font-extrabold text-[#FAF4EC] transition hover:bg-[#3A291F] active:scale-95 dark:bg-[#B86A3D] dark:text-white"
                          >
                            ادرس
                          </button>
                        </div>
                        <span className="text-[10px] font-semibold text-[#846C5A] dark:text-[#B9A28D]">
                          {video.isShort ? "Short" : "فيديو"}
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ============================================================
         * VIEW 2: خاصتي (Watch Later, Favorites, Custom Playlists)
         * ============================================================ */}
        {view === "private" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold">مكتبتي الخاصة</h2>
              <div className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#E2D4C3] bg-white p-1 dark:border-[#3A2B22] dark:bg-[#231914]">
                {(
                  [
                    {
                      id: "watchLater",
                      label: `لاحقاً (${watchLaterVideos.length})`,
                      icon: Bookmark,
                      bg: "bg-[#4B9088] text-white",
                    },
                    {
                      id: "favorites",
                      label: `المفضلة (${favoriteVideos.length})`,
                      icon: Heart,
                      bg: "bg-[#DC6B61] text-white",
                    },
                    {
                      id: "playlists",
                      label: `قوائمي (${saved.playlists.length})`,
                      icon: ListMusic,
                      bg: "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]",
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPrivateFilter(item.id)}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-extrabold transition whitespace-nowrap",
                        privateFilter === item.id
                          ? item.bg
                          : "text-[#6D5546] dark:text-[#C5AE98]",
                      )}
                    >
                      <Icon className="size-3.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {privateFilter === "playlists" ? (
              <div className="space-y-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newPlaylistName.trim()) return;
                    createYoutubePlaylist(newPlaylistName);
                    setNewPlaylistName("");
                    toast.success("تم إنشاء قائمة المشاهدة");
                  }}
                  className="flex gap-2"
                >
                  <input
                    value={newPlaylistName}
                    onChange={(e) => setNewPlaylistName(e.target.value)}
                    placeholder="اسم قائمة جديدة (مثال: مراجعة المحادثة)..."
                    className="h-11 flex-1 rounded-2xl border border-[#E2D4C3] bg-white px-4 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#231914]"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-11 items-center gap-1 rounded-2xl bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D]"
                  >
                    <Plus className="size-4" />
                    <span>إنشاء</span>
                  </button>
                </form>
                {saved.playlists.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-[#DFCEBA] bg-white p-8 text-center dark:border-[#3A2B22] dark:bg-[#231914]">
                    <ListMusic className="mx-auto size-9 text-[#B86A3D]" />
                    <p className="mt-2 text-sm font-extrabold">لا توجد قوائم بعد</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      أنشئ قائمة وأضف إليها المقاطع من داخل صفحة المشاهدة.
                    </p>
                  </div>
                ) : (
                  saved.playlists.map((pl) => (
                    <article
                      key={pl.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#E9DCCB] bg-[#FCF8F3] p-4 dark:border-[#34251C] dark:bg-[#211813]"
                    >
                      <div>
                        <p className="text-sm font-extrabold">{pl.name}</p>
                        <p className="text-[11px] text-muted-foreground tabular-nums">
                          {pl.videoIds.length} مقاطع محفوظة
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {pl.videoIds[0] && (
                          <button
                            type="button"
                            onClick={() => navigate(`/youtube-videos/${pl.videoIds[0]}`)}
                            className="h-9 rounded-full bg-[#231914] px-4 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D]"
                          >
                            فتح
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            deleteYoutubePlaylist(pl.id);
                            toast.info("تم حذف القائمة");
                          }}
                          aria-label="حذف القائمة"
                          className="grid size-9 place-items-center rounded-full bg-muted text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            ) : (
              (() => {
                const list =
                  privateFilter === "watchLater" ? watchLaterVideos : favoriteVideos;
                if (list.length === 0) {
                  return (
                    <div className="rounded-3xl border border-dashed border-[#DFCEBA] bg-white p-10 text-center dark:border-[#3A2B22] dark:bg-[#231914]">
                      {privateFilter === "watchLater" ? (
                        <BookmarkCheck className="mx-auto size-10 text-[#4B9088]" />
                      ) : (
                        <Heart className="mx-auto size-10 text-[#DC6B61]" />
                      )}
                      <p className="mt-3 text-sm font-extrabold">القائمة فارغة حالياً</p>
                      <p className="mt-1 text-xs text-[#7D6655] dark:text-[#C2AB94]">
                        اضغط على أيقونة القلب أو الحفظ بجانب أي مقطع لتجده هنا بسهولة.
                      </p>
                    </div>
                  );
                }
                return (
                  <div className="space-y-2.5">
                    {list.map((video) => (
                      <article
                        key={video.id}
                        onClick={() => navigate(`/youtube-videos/${video.id}`)}
                        className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[#E9DCCB] bg-[#FCF8F3] p-3 shadow-xs transition hover:border-[#C9A98A] dark:border-[#34251C] dark:bg-[#211813]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-[#2A1F19]">
                            {renderThumbnail(video)}
                          </div>
                          <div className="min-w-0">
                            <p className="line-clamp-1 text-[13px] font-extrabold">{video.title}</p>
                            <p className="mt-0.5 text-[11px] text-muted-foreground">
                              {channel.name}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggle(privateFilter, video);
                          }}
                          className="shrink-0 rounded-full border border-[#E2D4C3] px-3 py-1.5 text-[11px] font-bold text-[#7A6353] hover:text-destructive dark:border-[#3A2B22] dark:text-[#C5AE98]"
                        >
                          إزالة
                        </button>
                      </article>
                    ))}
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* ============================================================
         * VIEW 3: استكشف (Search, Categories & Full Channel Profile Card)
         * ============================================================ */}
        {view === "discover" && (
          <div className="space-y-5">
            {/* Search & Filters */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8C7463]" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث داخل مقاطع القناة..."
                  className="h-11 w-full rounded-2xl border border-[#E2D4C3] bg-white pr-10 pl-4 text-xs font-medium outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#231914]"
                />
              </div>

              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                {YOUTUBE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={cn(
                      "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition whitespace-nowrap",
                      categoryFilter === cat.id
                        ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                        : "border border-[#E4D6C4] bg-white text-[#5E493C] dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#D5C0AA]",
                    )}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Channel Bio Card */}
            <section className="rounded-[26px] border border-[#E6D8C6] bg-[#FCF8F3] p-5 shadow-xs dark:border-[#34251C] dark:bg-[#211813]">
              <div className="flex items-start gap-3.5">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-full ring-2 ring-[#E5B885]/70">
                  {!channelAvatarBroken ? (
                    <img
                      src={channel.avatarUrl}
                      alt={channel.name}
                      referrerPolicy="no-referrer"
                      onError={() => setChannelAvatarBroken(true)}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="grid size-full place-items-center bg-[#2B1F19] text-sm font-extrabold text-[#F5CCA6]">
                      FQ
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="font-display text-base font-extrabold">{channel.name}</h3>
                    <BadgeCheck className="size-4 fill-[#B86A3D] text-white" />
                  </div>
                  <p className="text-[11px] font-mono text-[#8A705E]" dir="ltr">
                    {channel.handle}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#5E493C] dark:text-[#D9C7B4]">
                    {channel.bioAr}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={channel.channelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#CC2929] px-4 text-xs font-extrabold text-white transition hover:opacity-95 active:scale-95"
                >
                  <Youtube className="size-4" />
                  <span>اشترك في القناة</span>
                </a>
                {channel.telegramUrl && (
                  <a
                    href={channel.telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DFCEBA] bg-white px-3.5 text-[11.5px] font-bold text-[#2C1F19] dark:border-[#3A2B22] dark:bg-[#2A1E18] dark:text-[#F0E1D1]"
                  >
                    <span>تليغرام</span>
                    <ExternalLink className="size-3" />
                  </a>
                )}
                {channel.instagramUrl && (
                  <a
                    href={channel.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DFCEBA] bg-white px-3.5 text-[11.5px] font-bold text-[#2C1F19] dark:border-[#3A2B22] dark:bg-[#2A1E18] dark:text-[#F0E1D1]"
                  >
                    <span>إنستغرام</span>
                    <ExternalLink className="size-3" />
                  </a>
                )}
                {channel.tiktokUrl && (
                  <a
                    href={channel.tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DFCEBA] bg-white px-3.5 text-[11.5px] font-bold text-[#2C1F19] dark:border-[#3A2B22] dark:bg-[#2A1E18] dark:text-[#F0E1D1]"
                  >
                    <span>تيك توك</span>
                    <ExternalLink className="size-3" />
                  </a>
                )}
                {channel.whatsappUrl && (
                  <a
                    href={channel.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DFCEBA] bg-white px-3.5 text-[11.5px] font-bold text-[#2C1F19] dark:border-[#3A2B22] dark:bg-[#2A1E18] dark:text-[#F0E1D1]"
                  >
                    <span>واتساب</span>
                    <ExternalLink className="size-3" />
                  </a>
                )}
              </div>
            </section>

            {/* Video Grid */}
            {filteredDiscover.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#DFCEBA] bg-white p-10 text-center dark:border-[#3A2B22] dark:bg-[#231914]">
                <Search className="mx-auto size-9 text-[#9E8774]" />
                <p className="mt-2 text-sm font-extrabold">لا توجد نتائج مطابقة</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {filteredDiscover.map((video) => {
                  const isWatched = saved.watchedIds.includes(video.id);
                  return (
                    <article
                      key={video.id}
                      onClick={() => navigate(`/youtube-videos/${video.id}`)}
                      className="group flex cursor-pointer flex-col overflow-hidden rounded-[24px] border border-[#E6D8C6] bg-[#FCF8F3] shadow-xs transition hover:border-[#B86A3D] dark:border-[#34251C] dark:bg-[#211813]"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#231914]">
                        {renderThumbnail(
                          video,
                          "size-full object-cover transition duration-300 group-hover:scale-[1.03]",
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                        <span className="absolute bottom-3 left-3 grid size-10 place-items-center rounded-full bg-white/90 text-[#231914] shadow-md transition group-hover:scale-105">
                          <Play className="size-4 translate-x-[-1px] fill-[#231914]" />
                        </span>
                        {isWatched && (
                          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                            <CheckCircle2 className="size-3" />
                            <span>تمت المشاهدة</span>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <h3 className="line-clamp-2 font-display text-sm font-extrabold leading-snug">
                            {video.title}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-[#6E5748] dark:text-[#C8B19B]">
                            {video.description}
                          </p>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#ECE1D3] pt-2.5 text-[11px] text-[#7D6655] tabular-nums dark:border-[#34251C] dark:text-[#B9A28D]">
                          <div className="flex items-center gap-2.5">
                            {video.views > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <Eye className="size-3.5" />
                                {formatYtCount(video.views)}
                              </span>
                            )}
                            {video.likes > 0 && (
                              <span className="inline-flex items-center gap-1">
                                <ThumbsUp className="size-3.5" />
                                {formatYtCount(video.likes)}
                              </span>
                            )}
                          </div>
                          {video.isCustom && isDev && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeCustomYoutubeVideo(video.id);
                                toast.info("تم حذف المقطع المضاف");
                              }}
                              className="text-destructive hover:underline"
                            >
                              حذف
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
         * VIEW 4: ملاحظاتي
         * ============================================================ */}
        {view === "notes" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-extrabold">ملاحظاتي على المقاطع</h2>
              <button
                type="button"
                onClick={() => setView("my_videos")}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#9E522B]"
              >
                <ArrowRight className="size-3.5" />
                <span>رجوع</span>
              </button>
            </div>
            {saved.notes.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#DFCEBA] bg-white p-10 text-center dark:border-[#3A2B22] dark:bg-[#231914]">
                <StickyNote className="mx-auto size-10 text-[#B86A3D]" />
                <p className="mt-3 text-sm font-extrabold">لا توجد ملاحظات بعد</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  افتح أي مقطع يوتيوب واكتب العبارات المهمة في تبويب «ملاحظاتي».
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {saved.notes.map((note) => {
                  const vid = videos.find((v) => v.id === note.videoId);
                  return (
                    <article
                      key={note.id}
                      className="rounded-2xl border border-[#E9DCCB] bg-[#FCF8F3] p-4 dark:border-[#34251C] dark:bg-[#211813]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/youtube-videos/${note.videoId}`)}
                          className="line-clamp-1 text-right text-xs font-extrabold text-[#9E522B] hover:underline dark:text-[#E5B885]"
                        >
                          {vid?.title ?? "مقطع يوتيوب"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteYoutubeNote(note.id);
                            toast.info("تم حذف الملاحظة");
                          }}
                          className="text-muted-foreground hover:text-destructive"
                          aria-label="حذف الملاحظة"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed">
                        {note.text}
                      </p>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Slide-over Navigation Drawer (matches CoursesPage) */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-start bg-black/45 backdrop-blur-[2px]"
          onClick={() => setMenuOpen(false)}
        >
          <aside
            dir="rtl"
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-72 max-w-[85vw] flex-col justify-between border-l border-[#E4D6C4] bg-[#F6EFE6] p-5 shadow-2xl dark:border-[#34251C] dark:bg-[#19120D]"
          >
            <div>
              <div className="mb-5 flex items-center justify-between">
                <span className="font-display text-base font-extrabold">مقاطع يوتيوب</span>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  className="grid size-9 place-items-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                  aria-label="إغلاق القائمة"
                >
                  <X className="size-5" />
                </button>
              </div>
              <nav className="space-y-1.5 text-sm font-bold">
                {(
                  [
                    { id: "my_videos", label: "مقاطعي", icon: Youtube },
                    { id: "private", label: "خاصتي والقوائم", icon: Bookmark },
                    { id: "discover", label: "استكشف القناة", icon: Compass },
                    { id: "notes", label: "ملاحظاتي", icon: StickyNote },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setView(item.id);
                        setMenuOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-right transition",
                        view === item.id
                          ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                          : "hover:bg-black/5 dark:hover:bg-white/5",
                      )}
                    >
                      <Icon className="size-4.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
                <div className="my-3 h-px bg-[#E2D4C3] dark:bg-[#34251C]" />
                {isDev && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setAddModalOpen(true);
                    }}
                    className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-right text-[#9E522B] hover:bg-[#B86A3D]/10 dark:text-[#E5B885]"
                  >
                    <Plus className="size-4.5" />
                    <span>إضافة مقطع يوتيوب</span>
                  </button>
                )}
                <Link
                  to="/courses"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-right hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <ArrowLeft className="size-4.5" />
                  <span>قسم الكورسات</span>
                </Link>
                <Link
                  to="/"
                  onClick={() => setMenuOpen(false)}
                  className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-right hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <ArrowRight className="size-4.5" />
                  <span>العودة للرئيسية</span>
                </Link>
              </nav>
            </div>
            <p className="text-[11px] text-muted-foreground">
              القناة: {channel.name} ({channel.handle})
            </p>
          </aside>
        </div>
      )}

      {/* Add Custom Video Modal (Dev only) */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-[2px]"
          onClick={() => setAddModalOpen(false)}
        >
          <form
            dir="rtl"
            onSubmit={handleAddCustomVideo}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-3 rounded-[26px] border border-[#E2D4C3] bg-[#FCF8F3] p-5 shadow-2xl dark:border-[#3A2B22] dark:bg-[#1E1611]"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-extrabold">إضافة مقطع يوتيوب</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="grid size-8 place-items-center rounded-full hover:bg-black/5"
                aria-label="إغلاق"
              >
                <X className="size-4.5" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold">رابط المقطع</label>
              <input
                required
                dir="ltr"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://youtube.com/shorts/..."
                className="h-10 w-full rounded-xl border border-[#DFCEBA] bg-white px-3 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#271C16]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold">العنوان</label>
              <input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="عنوان واضح للمقطع..."
                className="h-10 w-full rounded-xl border border-[#DFCEBA] bg-white px-3 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#271C16]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold">التصنيف</label>
              <select
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as Exclude<YoutubeVideoCategory, "all">)}
                className="h-10 w-full rounded-xl border border-[#DFCEBA] bg-white px-3 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#271C16]"
              >
                {YOUTUBE_CATEGORIES.filter((c) => c.id !== "all").map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold">وصف قصير (اختياري)</label>
              <textarea
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="ملخص سريع..."
                className="w-full rounded-xl border border-[#DFCEBA] bg-white p-3 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#271C16]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="h-10 rounded-full border border-[#DFCEBA] px-4 text-xs font-bold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="h-10 rounded-full bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D]"
              >
                إضافة
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
