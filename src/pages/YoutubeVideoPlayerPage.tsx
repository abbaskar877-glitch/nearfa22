import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Eye,
  Heart,
  ListMusic,
  Maximize2,
  Minimize2,
  Play,
  Send,
  StickyNote,
  ThumbsUp,
  Trash2,
  Youtube,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { YoutubeCoursesGuard } from "../components/youtube/YoutubeCoursesGuard";
import {
  addYoutubeNote,
  deleteYoutubeNote,
  formatYtCount,
  formatYtDateAr,
  markYoutubeVideoWatched,
  setYoutubeLastWatched,
  toggleVideoInYoutubePlaylist,
  toggleYoutubeListItem,
  useYoutubeCoursesCatalog,
} from "../data/youtubeCoursesData";
import { cn } from "../lib/utils";

type PlayerTab = "episodes" | "notes" | "channel";

export function YoutubeVideoPlayerPage() {
  return (
    <YoutubeCoursesGuard>
      <YoutubeVideoPlayerInner />
    </YoutubeCoursesGuard>
  );
}

function YoutubeVideoPlayerInner() {
  const { videoId } = useParams<{ videoId: string }>();
  const navigate = useNavigate();
  const { channel, videos, saved } = useYoutubeCoursesCatalog();

  const currentIdx = useMemo(() => {
    const i = videos.findIndex((v) => v.id === videoId);
    return i >= 0 ? i : 0;
  }, [videos, videoId]);

  const video = videos[currentIdx] ?? null;
  const prevVideo = currentIdx > 0 ? videos[currentIdx - 1] : null;
  const nextVideo = currentIdx < videos.length - 1 ? videos[currentIdx + 1] : null;

  const [tab, setTab] = useState<PlayerTab>("episodes");
  const [portraitMode, setPortraitMode] = useState(false);
  const [noteInput, setNoteInput] = useState("");
  const [playlistMenuOpen, setPlaylistMenuOpen] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

  useEffect(() => {
    if (video?.id) {
      setYoutubeLastWatched(video.id);
    }
  }, [video?.id]);

  if (!video) {
    return (
      <main
        dir="rtl"
        className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center px-5 text-center"
      >
        <Youtube className="size-10 text-[#B86A3D]" />
        <p className="mt-3 font-display text-base font-extrabold">المقطع غير موجود</p>
        <Link
          to="/youtube-videos"
          className="mt-4 inline-flex h-10 items-center rounded-full bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC]"
        >
          العودة لمقاطع يوتيوب
        </Link>
      </main>
    );
  }

  const isWatched = saved.watchedIds.includes(video.id);
  const isFav = saved.favorites.includes(video.id);
  const isWL = saved.watchLater.includes(video.id);
  const videoNotes = saved.notes.filter((n) => n.videoId === video.id);
  const embedSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.id)}?rel=0&modestbranding=1&playsinline=1`;

  const handleSaveNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    addYoutubeNote(video.id, noteInput);
    setNoteInput("");
    toast.success("تم حفظ الملاحظة");
  };

  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#F6EFE6] text-[#231914] dark:bg-[#140E0A] dark:text-[#FAF4EC]"
    >
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
        {/* Top Navigation Bar */}
        <header className="mb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate("/youtube-videos")}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E2D4C3] bg-white px-4 text-xs font-extrabold text-[#231914] transition hover:bg-[#FAF4EC] active:scale-95 dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#FAF4EC]"
          >
            <ArrowRight className="size-4" />
            <span>مقاطع يوتيوب</span>
          </button>

          <div className="flex items-center gap-1.5">
            {video.isShort && (
              <button
                type="button"
                onClick={() => setPortraitMode((v) => !v)}
                className="inline-flex h-9 items-center gap-1 rounded-full border border-[#E2D4C3] bg-white px-3 text-[11px] font-bold dark:border-[#3A2B22] dark:bg-[#231914]"
              >
                {portraitMode ? (
                  <>
                    <Maximize2 className="size-3.5" />
                    <span>عريض</span>
                  </>
                ) : (
                  <>
                    <Minimize2 className="size-3.5" />
                    <span>عمودي</span>
                  </>
                )}
              </button>
            )}
            <a
              href={video.watchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1 rounded-full bg-[#CC2929] px-3.5 text-[11px] font-extrabold text-white transition hover:opacity-95"
            >
              <ExternalLink className="size-3.5" />
              <span>يوتيوب</span>
            </a>
          </div>
        </header>

        {/* Embedded Player Card */}
        <section className="overflow-hidden rounded-[26px] border border-[#3E2C22] bg-[#160F0B] shadow-[0_24px_46px_-24px_rgba(20,12,8,0.85)]">
          <div
            className={cn(
              "mx-auto w-full bg-black",
              portraitMode && video.isShort ? "max-w-[340px] aspect-[9/16]" : "aspect-video",
            )}
          >
            <iframe
              key={video.id}
              src={embedSrc}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              className="size-full border-0"
            />
          </div>
        </section>

        {/* Video Meta & Actions */}
        <section className="mt-4 rounded-[26px] border border-[#E6D8C6] bg-[#FCF8F3] p-4 shadow-xs dark:border-[#34251C] dark:bg-[#211813] sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-[#9E522B] dark:text-[#E5B885]">
                المقطع {currentIdx + 1} من {videos.length} · {channel.name}
              </p>
              <h1 className="mt-1 font-display text-lg font-extrabold leading-snug sm:text-xl">
                {video.title}
              </h1>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11.5px] font-semibold text-[#7A6353] tabular-nums dark:text-[#C5AE98]">
            {video.views > 0 && (
              <span className="inline-flex items-center gap-1">
                <Eye className="size-3.5" />
                {formatYtCount(video.views)} مشاهدة
              </span>
            )}
            {video.likes > 0 && (
              <span className="inline-flex items-center gap-1">
                <ThumbsUp className="size-3.5" />
                {formatYtCount(video.likes)} إعجاب
              </span>
            )}
            {video.publishedAt && <span>{formatYtDateAr(video.publishedAt)}</span>}
          </div>

          {video.description && (
            <p className="mt-3 text-xs leading-relaxed text-[#5E493C] dark:text-[#D9C7B4]">
              {video.description}
            </p>
          )}

          {/* Action Row */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                markYoutubeVideoWatched(video.id, !isWatched);
                toast.success(!isWatched ? "تم تحديد المقطع كمُكتمل" : "أُزيل التحديد");
              }}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-extrabold transition active:scale-95",
                isWatched
                  ? "bg-emerald-600 text-white"
                  : "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]",
              )}
            >
              <CheckCircle2 className="size-4" />
              <span>{isWatched ? "تمت المشاهدة" : "تحديد كمُكتمل"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const added = toggleYoutubeListItem("favorites", video.id);
                toast.success(added ? "تمت الإضافة للمفضلة" : "أُزيل من المفضلة");
              }}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition active:scale-95",
                isFav
                  ? "border-rose-400 bg-rose-500/12 text-rose-600 dark:text-rose-300"
                  : "border-[#E2D4C3] bg-white dark:border-[#3A2B22] dark:bg-[#2A1E18]",
              )}
            >
              <Heart className={cn("size-4", isFav && "fill-current")} />
              <span>المفضلة</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const added = toggleYoutubeListItem("watchLater", video.id);
                toast.success(added ? "تم الحفظ لاحقاً" : "أُزيل من قائمة لاحقاً");
              }}
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition active:scale-95",
                isWL
                  ? "border-[#4B9088] bg-[#4B9088]/12 text-[#3B7770] dark:text-[#7FD3C9]"
                  : "border-[#E2D4C3] bg-white dark:border-[#3A2B22] dark:bg-[#2A1E18]",
              )}
            >
              <Bookmark className={cn("size-4", isWL && "fill-current")} />
              <span>لاحقاً</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setPlaylistMenuOpen((v) => !v)}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E2D4C3] bg-white px-3.5 text-xs font-bold dark:border-[#3A2B22] dark:bg-[#2A1E18]"
              >
                <ListMusic className="size-4" />
                <span>قائمة</span>
              </button>
              {playlistMenuOpen && (
                <div className="absolute right-0 top-11 z-20 w-52 rounded-2xl border border-[#E2D4C3] bg-white p-2 shadow-xl dark:border-[#3A2B22] dark:bg-[#231914]">
                  {saved.playlists.length === 0 ? (
                    <p className="p-2 text-[11px] text-muted-foreground">
                      أنشئ قائمة من تبويب «خاصتي» أولاً.
                    </p>
                  ) : (
                    saved.playlists.map((pl) => {
                      const inPl = pl.videoIds.includes(video.id);
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => {
                            const added = toggleVideoInYoutubePlaylist(pl.id, video.id);
                            toast.success(
                              added ? `أُضيف إلى ${pl.name}` : `أُزيل من ${pl.name}`,
                            );
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-right text-xs font-bold hover:bg-[#FAF4EC] dark:hover:bg-[#31241C]"
                        >
                          <span className="truncate">{pl.name}</span>
                          {inPl && <CheckCircle2 className="size-3.5 text-emerald-600" />}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Prev / Next Navigation */}
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#ECE1D3] pt-3 dark:border-[#34251C]">
            <button
              type="button"
              disabled={!prevVideo}
              onClick={() => prevVideo && navigate(`/youtube-videos/${prevVideo.id}`)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E2D4C3] bg-white px-3.5 text-xs font-bold disabled:opacity-40 dark:border-[#3A2B22] dark:bg-[#2A1E18]"
            >
              <ArrowRight className="size-3.5" />
              <span>السابق</span>
            </button>
            <button
              type="button"
              disabled={!nextVideo}
              onClick={() => nextVideo && navigate(`/youtube-videos/${nextVideo.id}`)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#231914] px-3.5 text-xs font-extrabold text-[#FAF4EC] disabled:opacity-40 dark:bg-[#B86A3D]"
            >
              <span>التالي</span>
              <ArrowLeft className="size-3.5" />
            </button>
          </div>
        </section>

        {/* Tabbed Panel: المقاطع | ملاحظاتي | عن القناة */}
        <div className="mt-5 flex items-center gap-1.5 rounded-full border border-[#E2D4C3] bg-white p-1 dark:border-[#3A2B22] dark:bg-[#231914]">
          {(
            [
              { id: "episodes", label: `المقاطع (${videos.length})`, icon: Play },
              { id: "notes", label: `ملاحظاتي (${videoNotes.length})`, icon: StickyNote },
              { id: "channel", label: "عن القناة", icon: Youtube },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "flex flex-1 items-center justify-center gap-1.5 rounded-full py-2 text-xs font-extrabold transition",
                  tab === t.id
                    ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                    : "text-[#6D5546] dark:text-[#C5AE98]",
                )}
              >
                <Icon className="size-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <section className="mt-4">
          {tab === "episodes" && (
            <div className="space-y-2">
              {videos.map((item, idx) => {
                const active = item.id === video.id;
                const watched = saved.watchedIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(`/youtube-videos/${item.id}`)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border p-2.5 text-right transition",
                      active
                        ? "border-[#B86A3D] bg-[#F3E6D8] dark:bg-[#2C1F17]"
                        : "border-[#E9DCCB] bg-[#FCF8F3] hover:border-[#C9A98A] dark:border-[#34251C] dark:bg-[#211813]",
                    )}
                  >
                    <div className="relative h-13 w-20 shrink-0 overflow-hidden rounded-xl bg-[#231914]">
                      <img
                        src={item.thumbnailUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="size-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-[12.5px] font-extrabold">
                        {idx + 1}. {item.title}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-muted-foreground tabular-nums">
                        {item.views > 0 ? `${formatYtCount(item.views)} مشاهدة` : item.isShort ? "YouTube Short" : "فيديو"}
                      </p>
                    </div>
                    {watched && <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />}
                  </button>
                );
              })}
            </div>
          )}

          {tab === "notes" && (
            <div className="space-y-3">
              <form onSubmit={handleSaveNote} className="flex gap-2">
                <input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="اكتب ملاحظة أو جملة مهمّة من المقطع..."
                  className="h-11 flex-1 rounded-2xl border border-[#E2D4C3] bg-white px-4 text-xs outline-none focus:border-[#B86A3D] dark:border-[#3A2B22] dark:bg-[#231914]"
                />
                <button
                  type="submit"
                  className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]"
                  aria-label="حفظ الملاحظة"
                >
                  <Send className="size-4" />
                </button>
              </form>
              {videoNotes.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#DFCEBA] bg-white p-6 text-center text-xs text-muted-foreground dark:border-[#3A2B22] dark:bg-[#231914]">
                  لا توجد ملاحظات على هذا المقطع بعد.
                </p>
              ) : (
                videoNotes.map((n) => (
                  <article
                    key={n.id}
                    className="flex items-start justify-between gap-2 rounded-2xl border border-[#E9DCCB] bg-[#FCF8F3] p-3.5 text-xs dark:border-[#34251C] dark:bg-[#211813]"
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{n.text}</p>
                    <button
                      type="button"
                      onClick={() => deleteYoutubeNote(n.id)}
                      className="text-muted-foreground hover:text-destructive"
                      aria-label="حذف الملاحظة"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </article>
                ))
              )}
            </div>
          )}

          {tab === "channel" && (
            <div className="rounded-[24px] border border-[#E6D8C6] bg-[#FCF8F3] p-5 dark:border-[#34251C] dark:bg-[#211813]">
              <div className="flex items-start gap-3.5">
                <div className="size-14 shrink-0 overflow-hidden rounded-full ring-2 ring-[#E5B885]/70">
                  {!avatarBroken ? (
                    <img
                      src={channel.avatarUrl}
                      alt={channel.name}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarBroken(true)}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="grid size-full place-items-center bg-[#2B1F19] text-sm font-extrabold text-[#F5CCA6]">
                      FQ
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-display text-base font-extrabold">{channel.name}</h3>
                    <BadgeCheck className="size-4 fill-[#B86A3D] text-white" />
                  </div>
                  <p className="font-mono text-[11px] text-[#8A705E]" dir="ltr">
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
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#CC2929] px-4 text-xs font-extrabold text-white"
                >
                  <Youtube className="size-4" />
                  <span>فتح قناة يوتيوب</span>
                </a>
                {channel.telegramUrl && (
                  <a
                    href={channel.telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-[#DFCEBA] bg-white px-3.5 text-[11.5px] font-bold dark:border-[#3A2B22] dark:bg-[#2A1E18]"
                  >
                    تليغرام
                  </a>
                )}
                {channel.instagramUrl && (
                  <a
                    href={channel.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1 rounded-full border border-[#DFCEBA] bg-white px-3.5 text-[11.5px] font-bold dark:border-[#3A2B22] dark:bg-[#2A1E18]"
                  >
                    إنستغرام
                  </a>
                )}
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
