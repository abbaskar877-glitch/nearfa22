import { useEffect, useState } from "react";
import {
  ArrowRight,
  ExternalLink,
  Image as ImageIcon,
  LoaderCircle,
  Megaphone,
  Settings2,
  X,
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { ChannelAdsManagerModal } from "../components/ChannelAdsManagerModal";
import { useAuth } from "../lib/auth";
import {
  CHANNEL_ADS_CHANGE_EVENT,
  getChannelAdById,
  type ChannelAd,
} from "../lib/channelAdsStore";
import { isDeveloperAdmin } from "../lib/communityStories";
import { goSmartBack } from "../lib/routeHistory";

export function ChannelDetailPage() {
  const { adId = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);

  const [ad, setAd] = useState<ChannelAd | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);
  const [managerOpen, setManagerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const load = () => {
      void getChannelAdById(user, adId).then((res) => {
        if (active) {
          setAd(res);
          setLoading(false);
        }
      });
    };
    setLoading(true);
    load();
    window.addEventListener(CHANNEL_ADS_CHANGE_EVENT, load);
    return () => {
      active = false;
      window.removeEventListener(CHANNEL_ADS_CHANGE_EVENT, load);
    };
  }, [adId, user]);

  useEffect(() => {
    if (!lightboxImg) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxImg(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxImg]);

  if (loading) {
    return (
      <main
        dir="rtl"
        className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF6EE] px-5 text-[#3B2518]"
      >
        <LoaderCircle className="size-8 animate-spin text-[#C98A2E]" />
        <p className="mt-3 text-sm font-bold text-[#755B4A]">جارٍ تحميل تفاصيل القناة…</p>
      </main>
    );
  }

  if (!ad) {
    return (
      <main
        dir="rtl"
        className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF6EE] px-5 text-center text-[#3B2518]"
      >
        <span className="grid size-14 place-items-center rounded-2xl bg-[#F3E6CE] text-[#8C6226]">
          <Megaphone className="size-7" />
        </span>
        <h1 className="mt-4 font-display text-xl font-black">القناة غير موجودة</h1>
        <p className="mt-1.5 text-sm font-medium text-[#755B4A]">
          ربما تم حذف هذا الإعلان أو إيقاف نشره مؤقتاً.
        </p>
        <button
          type="button"
          onClick={() => goSmartBack(navigate, `/channels/${adId}`, "/")}
          className="mt-5 inline-flex h-11 items-center gap-2 rounded-2xl bg-[#4A3222] px-6 text-sm font-extrabold text-[#FAF6EE]"
        >
          <ArrowRight className="size-4" />
          <span>العودة للرئيسية</span>
        </button>
      </main>
    );
  }

  const descriptionText = ad.description?.trim() || ad.subtitle?.trim() || "";
  const gallery = Array.isArray(ad.galleryImages) ? ad.galleryImages.filter(Boolean) : [];

  return (
    <div dir="rtl" className="flex min-h-[100dvh] flex-col bg-[#FAF6EE] text-[#3B2518]">
      {/* Sticky Minimal Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#D4A657]/30 bg-[#FAF6EE]/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => goSmartBack(navigate, `/channels/${adId}`, "/")}
            aria-label="رجوع"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-[#D4A657]/45 bg-[#FFFCF6] text-[#3B2518] transition active:scale-95"
          >
            <ArrowRight className="size-5" />
          </button>

          <h1 className="min-w-0 flex-1 truncate text-center font-display text-[15.5px] font-black">
            {ad.title}
          </h1>

          {isDev ? (
            <button
              type="button"
              onClick={() => setManagerOpen(true)}
              aria-label="تعديل القناة"
              className="grid size-10 shrink-0 place-items-center rounded-full border border-[#D4A657]/55 bg-[#F3E6CE] text-[#4A3222] transition active:scale-95"
            >
              <Settings2 className="size-4.5" />
            </button>
          ) : (
            <span className="size-10 shrink-0" />
          )}
        </div>
      </header>

      {/* Scrollable Channel Details Body */}
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-5 px-4 pb-28 pt-4">
        {/* Hero Card */}
        <section className="overflow-hidden rounded-[26px] border-2 border-[#D4A657]/60 bg-[#FFFCF6] shadow-[0_14px_30px_-20px_rgba(140,98,38,0.34)]">
          {ad.coverImage ? (
            <button
              type="button"
              onClick={() => setLightboxImg(ad.coverImage)}
              className="block w-full overflow-hidden bg-[#F4E9D6]"
            >
              <img
                src={ad.coverImage}
                alt={ad.title}
                referrerPolicy="no-referrer"
                className="aspect-[16/9] w-full object-cover transition-transform duration-300 hover:scale-[1.02]"
              />
            </button>
          ) : (
            <div className="grid aspect-[16/9] w-full place-items-center bg-gradient-to-br from-[#F7EBD5] via-[#EFE0C3] to-[#E6CFA6]">
              <span className="grid size-16 place-items-center rounded-3xl bg-[#FFFCF6]/90 font-display text-3xl font-black text-[#4A3222] shadow-sm">
                {(ad.title || "ق").trim().charAt(0)}
              </span>
            </div>
          )}

          <div className="p-4 sm:p-5">
            <h2 className="font-display text-2xl font-black leading-snug text-[#3B2518]">
              {ad.title}
            </h2>
            {ad.subtitle && ad.subtitle !== descriptionText && (
              <p className="mt-1 text-sm font-bold text-[#8C6226]">{ad.subtitle}</p>
            )}
          </div>
        </section>

        {/* Description Card */}
        {descriptionText && (
          <section className="rounded-[22px] border border-[#DFCEB1] bg-[#FFFCF6] p-4 shadow-xs sm:p-5">
            <h3 className="mb-2 text-xs font-black text-[#8C6226]">عن القناة</h3>
            <p className="whitespace-pre-line text-[14px] font-semibold leading-8 text-[#432D1F]">
              {descriptionText}
            </p>
          </section>
        )}

        {/* Uploaded Gallery Images */}
        {gallery.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center gap-2 px-1">
              <ImageIcon className="size-4 text-[#C98A2E]" />
              <h3 className="font-display text-[15px] font-black text-[#3B2518]">
                صور من القناة ({gallery.length})
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {gallery.map((img, idx) => (
                <button
                  key={`${idx}-${img.slice(-12)}`}
                  type="button"
                  onClick={() => setLightboxImg(img)}
                  className="group overflow-hidden rounded-[22px] border border-[#DFCEB1] bg-[#FFFCF6] p-1.5 shadow-xs transition hover:border-[#C98A2E] active:scale-[0.99]"
                >
                  <img
                    src={img}
                    alt={`${ad.title} - صورة ${idx + 1}`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="aspect-[4/3] w-full rounded-[16px] object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Sticky Bottom Join CTA */}
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-[#D4A657]/35 bg-[#FAF6EE]/95 px-4 pb-[calc(0.9rem+env(safe-area-inset-bottom))] pt-3 backdrop-blur-md">
        <div className="mx-auto max-w-2xl">
          <a
            href={ad.channelUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-14 w-full items-center justify-center gap-2.5 rounded-[20px] border-2 border-[#3B2518] bg-[#4A3222] text-base font-black text-[#FAF6EE] shadow-[0_12px_26px_-14px_rgba(59,37,24,0.65)] transition hover:bg-[#3B2518] active:scale-[0.98]"
          >
            <span>{ad.ctaLabel || "انضم للقناة"}</span>
            <ExternalLink className="size-4.5 shrink-0" />
          </a>
        </div>
      </footer>

      {/* Lightbox Preview */}
      {lightboxImg && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImg(null)}
          className="fixed inset-0 z-[160] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            aria-label="إغلاق"
            className="absolute left-4 top-4 grid size-10 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="size-5" />
          </button>
          <img
            src={lightboxImg}
            alt={ad.title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[86dvh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      {isDev && (
        <ChannelAdsManagerModal
          open={managerOpen}
          onClose={() => setManagerOpen(false)}
          user={user}
          defaultPlacement={ad.placement}
        />
      )}
    </div>
  );
}
