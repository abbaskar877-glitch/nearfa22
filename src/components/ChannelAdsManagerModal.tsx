import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Eye,
  EyeOff,
  ImagePlus,
  Link2,
  LoaderCircle,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { AuthUser } from "../lib/auth";
import {
  compressChannelAdCover,
  compressChannelAdGalleryImage,
  deleteChannelAd,
  listChannelAds,
  sanitizeChannelCoverImage,
  sanitizeChannelGalleryImage,
  sanitizeChannelUrl,
  saveChannelAd,
  type ChannelAd,
  type ChannelAdPlacement,
  type ChannelAdStatus,
} from "../lib/channelAdsStore";
import { cn } from "../lib/utils";

interface ChannelAdsManagerModalProps {
  open: boolean;
  onClose: () => void;
  user: AuthUser | null;
  defaultPlacement?: ChannelAdPlacement;
}

const PLACEMENT_OPTIONS: { id: ChannelAdPlacement; label: string }[] = [
  { id: "both", label: "الرئيسية + المناهج" },
  { id: "home", label: "الرئيسية فقط" },
  { id: "school", label: "المناهج فقط" },
];

export function ChannelAdsManagerModal({
  open,
  onClose,
  user,
  defaultPlacement = "both",
}: ChannelAdsManagerModalProps) {
  const [ads, setAds] = useState<ChannelAd[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const galleryFileRef = useRef<HTMLInputElement | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [channelUrl, setChannelUrl] = useState("");
  const [ctaLabel, setCtaLabel] = useState("انضم للقناة");
  const [coverImage, setCoverImage] = useState("");
  const [galleryImages, setGalleryImages] = useState<string[]>([]);
  const [status, setStatus] = useState<ChannelAdStatus>("published");
  const [placement, setPlacement] = useState<ChannelAdPlacement>(defaultPlacement);
  const [sortOrder, setSortOrder] = useState("1");
  const [previewBroken, setPreviewBroken] = useState(false);

  useEffect(() => {
    setPreviewBroken(false);
  }, [coverImage]);

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setSubtitle("");
    setDescription("");
    setChannelUrl("");
    setCtaLabel("انضم للقناة");
    setCoverImage("");
    setGalleryImages([]);
    setStatus("published");
    setPlacement(defaultPlacement);
    setSortOrder(String(Math.max(1, ads.length + 1)));
  };

  const loadList = async (forceCloud = false) => {
    setLoading(true);
    try {
      const res = await listChannelAds(user, { adminMode: true, forceCloud });
      setAds(res.ads);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    void loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleEdit = (ad: ChannelAd) => {
    setEditingId(ad.id);
    setTitle(ad.title);
    setSubtitle(ad.subtitle);
    setDescription(ad.description || "");
    setChannelUrl(ad.channelUrl);
    setCtaLabel(ad.ctaLabel || "انضم للقناة");
    setCoverImage(ad.coverImage);
    setGalleryImages(Array.isArray(ad.galleryImages) ? ad.galleryImages : []);
    setStatus(ad.status);
    setPlacement(ad.placement);
    setSortOrder(String(ad.sortOrder));
  };

  const handlePickImage = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await compressChannelAdCover(file);
      setCoverImage(dataUrl);
      toast.success("تم تجهيز صورة الغلاف بنجاح.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر رفع الصورة.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handlePickGalleryImages = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = 5 - galleryImages.length;
    if (remaining <= 0) {
      toast.info("الحد الأقصى 5 صور توضيحية للقناة.");
      return;
    }
    const batch = Array.from(files).slice(0, remaining);
    setUploadingGallery(true);
    try {
      const added: string[] = [];
      for (const file of batch) {
        const compressed = await compressChannelAdGalleryImage(file);
        const safe = sanitizeChannelGalleryImage(compressed);
        if (safe) added.push(safe);
      }
      if (added.length > 0) {
        setGalleryImages((prev) => [...prev, ...added].slice(0, 5));
        toast.success(`تمت إضافة ${added.length} صورة توضيحية.`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر رفع بعض الصور.");
    } finally {
      setUploadingGallery(false);
      if (galleryFileRef.current) galleryFileRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const safeUrl = sanitizeChannelUrl(channelUrl);
    if (!safeUrl) {
      toast.error("أدخل رابط قناة صحيح (مثال: https://t.me/study_en04).");
      return;
    }
    if (title.trim().length < 2) {
      toast.error("أدخل اسم القناة (حرفين على الأقل).");
      return;
    }
    const cleanCover = coverImage.trim() ? sanitizeChannelCoverImage(coverImage) : "";
    if (coverImage.trim() && !cleanCover) {
      toast.error("رابط صورة الغلاف غير صالح — استخدم https:// أو ارفع صورة من الجهاز.");
      return;
    }
    if (cleanCover && previewBroken && !cleanCover.startsWith("data:")) {
      toast.error("رابط الصورة لا يفتح صورة مباشرة — ارفع الصورة من جهازك عبر زر (رفع صورة غلاف).");
      return;
    }

    setSaving(true);
    try {
      const res = await saveChannelAd(user, {
        id: editingId ?? undefined,
        title: title.trim(),
        subtitle: subtitle.trim(),
        description: description.trim(),
        channelUrl: safeUrl,
        ctaLabel: ctaLabel.trim() || "انضم للقناة",
        coverImage: cleanCover,
        galleryImages: galleryImages
          .map((g) => sanitizeChannelGalleryImage(g))
          .filter(Boolean)
          .slice(0, 5),
        status,
        placement,
        sortOrder: Number.parseInt(sortOrder, 10) || 1,
      });
      if (res.source === "cloud") {
        toast.success(editingId ? "تم تحديث القناة ونشرها للجميع." : "تمت إضافة القناة ونشرها للجميع.");
      } else {
        toast.warning(res.errorMessage || "تم الحفظ محلياً فقط.");
      }
      await loadList();
      resetForm();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر حفظ القناة.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (ad: ChannelAd) => {
    const nextStatus: ChannelAdStatus = ad.status === "published" ? "draft" : "published";
    try {
      const res = await saveChannelAd(user, { ...ad, status: nextStatus });
      toast.success(
        res.source === "cloud"
          ? nextStatus === "published"
            ? "تم نشر القناة."
            : "تم إخفاء القناة (مسودة)."
          : res.errorMessage || "تم التحديث محلياً.",
      );
      await loadList();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تحديث الحالة.");
    }
  };

  const handleDelete = async (ad: ChannelAd) => {
    setDeletingId(ad.id);
    try {
      await deleteChannelAd(user, ad.id);
      toast.success("تم حذف إعلان القناة.");
      if (editingId === ad.id) resetForm();
      await loadList();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر الحذف.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[150] flex items-end justify-center bg-[#1F120A]/65 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="إدارة إعلانات القنوات"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="keep-cream-ink flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-[#D4A657]/55 bg-[#FAF6EE] shadow-2xl sm:rounded-[28px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#D4A657]/25 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-[#4A3222] text-[#F3C37A]">
              <Megaphone className="size-4.5" />
            </span>
            <div>
              <h2 className="font-display text-[15px] font-black text-[#3B2518]">
                إدارة إعلانات القنوات
              </h2>
              <p className="text-[11px] font-medium text-[#755B4A]">
                تظهر فوق النير باس وفوق المناهج الدراسية
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 place-items-center rounded-full bg-[#EFE3CC] text-[#4A3222] transition hover:bg-[#E5D3B3]"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Editor Form */}
          <form
            onSubmit={handleSubmit}
            className="space-y-3 rounded-[20px] border border-[#D4A657]/45 bg-[#FFFCF6] p-4 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[13px] font-black text-[#3B2518]">
                {editingId ? "تعديل القناة المحددة" : "إضافة قناة جديدة"}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-[11px] font-bold text-[#8D5B34] hover:underline"
                >
                  إلغاء التعديل
                </button>
              )}
            </div>

            <div className="flex items-start gap-3">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-[18px] border border-[#D4A657]/55 bg-[#F4E9D6]">
                {coverImage && !previewBroken ? (
                  <img
                    src={coverImage}
                    alt="غلاف القناة"
                    referrerPolicy="no-referrer"
                    onError={() => setPreviewBroken(true)}
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="grid size-full place-items-center text-[#9E7B4F]">
                    <ImagePlus className="size-6" />
                  </div>
                )}
                {uploading && (
                  <div className="absolute inset-0 grid place-items-center bg-[#3B2518]/50 text-white">
                    <LoaderCircle className="size-5 animate-spin" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handlePickImage(e.target.files?.[0] ?? null)}
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileRef.current?.click()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#C99B63]/55 bg-[#F4E9D6] px-3 text-[11px] font-extrabold text-[#3B2518] transition hover:bg-[#EAD9BE]"
                  >
                    <ImagePlus className="size-3.5" />
                    <span>{coverImage ? "تغيير الصورة" : "رفع صورة غلاف"}</span>
                  </button>
                  {coverImage && (
                    <button
                      type="button"
                      onClick={() => setCoverImage("")}
                      className="inline-flex h-8 items-center rounded-lg border border-[#D8C5AC] px-2.5 text-[11px] font-bold text-[#7A5440] hover:bg-[#F5ECE0]"
                    >
                      إزالة
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  dir="ltr"
                  value={coverImage.startsWith("data:") ? "" : coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="أو الصق رابط صورة مباشر https://..."
                  className="h-8 w-full rounded-lg border border-[#DFCEB1] bg-[#FAF6EE] px-2.5 text-[11px] text-[#3B2518] placeholder:text-[#9C846B] focus:border-[#C98A2E] focus:outline-none"
                />
                {previewBroken && coverImage && !coverImage.startsWith("data:") && (
                  <p className="rounded-lg bg-[#FDF1EF] px-2 py-1 text-[10.5px] font-bold text-[#9E3223]">
                    هذا الرابط لا يفتح صورة مباشرة — اضغط «رفع صورة غلاف» لاختيار الصورة من جهازك.
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-bold text-[#5E4332]">
                  اسم القناة
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: قناة تعلّم الإنجليزية اليومية"
                  className="h-10 w-full rounded-xl border border-[#DFCEB1] bg-[#FAF6EE] px-3 text-[12.5px] font-semibold text-[#3B2518] placeholder:text-[#A08A73] focus:border-[#C98A2E] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-bold text-[#5E4332]">
                  سطر مختصر للبطاقة (اختياري)
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="سطر سريع يظهر في الرئيسية..."
                  className="h-9 w-full rounded-xl border border-[#DFCEB1] bg-[#FAF6EE] px-3 text-[12px] font-medium text-[#3B2518] placeholder:text-[#A08A73] focus:border-[#C98A2E] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-bold text-[#5E4332]">
                  وصف القناة التفصيلي (يظهر في صفحة «إطلاع»)
                </label>
                <textarea
                  rows={4}
                  maxLength={2500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="اشرح ماذا تقدّم القناة، لمن تناسب، ومحتواها اليومي..."
                  className="w-full rounded-xl border border-[#DFCEB1] bg-[#FAF6EE] px-3 py-2 text-[12px] font-medium leading-relaxed text-[#3B2518] placeholder:text-[#A08A73] focus:border-[#C98A2E] focus:outline-none"
                />
              </div>

              {/* Gallery images for detail page */}
              <div className="sm:col-span-2 space-y-2 rounded-2xl border border-dashed border-[#D4A657]/55 bg-[#FAF6EE] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#5E4332]">
                    صور توضيحية للقناة ({galleryImages.length}/5)
                  </span>
                  <input
                    ref={galleryFileRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => void handlePickGalleryImages(e.target.files)}
                  />
                  <button
                    type="button"
                    disabled={uploadingGallery || galleryImages.length >= 5}
                    onClick={() => galleryFileRef.current?.click()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#C99B63]/60 bg-[#FFFCF6] px-3 text-[11px] font-extrabold text-[#3B2518] transition hover:bg-[#F3E6CE] disabled:opacity-50"
                  >
                    {uploadingGallery ? (
                      <LoaderCircle className="size-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="size-3.5" />
                    )}
                    <span>إضافة صور</span>
                  </button>
                </div>

                {galleryImages.length > 0 ? (
                  <div className="grid grid-cols-5 gap-2">
                    {galleryImages.map((img, idx) => (
                      <div
                        key={`${idx}-${img.slice(-12)}`}
                        className="relative aspect-square overflow-hidden rounded-xl border border-[#DFCEB1] bg-[#F4E9D6]"
                      >
                        <img
                          src={img}
                          alt={`صورة ${idx + 1}`}
                          className="size-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setGalleryImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="حذف الصورة"
                          className="absolute right-0.5 top-0.5 grid size-5 place-items-center rounded-full bg-[#3B2518]/80 text-white"
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[10.5px] font-medium text-[#8C725D]">
                    اختياري — تظهر هذه الصور داخل صفحة «إطلاع» لتعريف المتعلّم بالقناة قبل الانضمام.
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 flex items-center gap-1 text-[11px] font-bold text-[#5E4332]">
                  <Link2 className="size-3.5" />
                  <span>رابط القناة</span>
                </label>
                <input
                  type="url"
                  dir="ltr"
                  required
                  value={channelUrl}
                  onChange={(e) => setChannelUrl(e.target.value)}
                  placeholder="https://t.me/study_en04"
                  className="h-10 w-full rounded-xl border border-[#DFCEB1] bg-[#FAF6EE] px-3 text-[12px] text-[#3B2518] placeholder:text-[#A08A73] focus:border-[#C98A2E] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#5E4332]">
                  نص زر الانضمام (داخل صفحة إطلاع)
                </label>
                <input
                  type="text"
                  maxLength={32}
                  value={ctaLabel}
                  onChange={(e) => setCtaLabel(e.target.value)}
                  placeholder="انضم للقناة"
                  className="h-9 w-full rounded-xl border border-[#DFCEB1] bg-[#FAF6EE] px-3 text-[12px] font-semibold text-[#3B2518] focus:border-[#C98A2E] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#5E4332]">
                  الترتيب
                </label>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[#DFCEB1] bg-[#FAF6EE] px-3 text-[12px] font-semibold tabular-nums text-[#3B2518] focus:border-[#C98A2E] focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold text-[#5E4332]">مكان الظهور</span>
              <div className="grid grid-cols-3 gap-1.5">
                {PLACEMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPlacement(opt.id)}
                    className={cn(
                      "h-8 rounded-lg border text-[10.5px] font-extrabold transition",
                      placement === opt.id
                        ? "border-[#C98A2E] bg-[#4A3222] text-[#FAF6EE]"
                        : "border-[#DFCEB1] bg-[#FAF6EE] text-[#5E4332] hover:border-[#C98A2E]",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStatus((s) => (s === "published" ? "draft" : "published"))}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[11px] font-extrabold transition",
                  status === "published"
                    ? "border-[#3E7B58]/40 bg-[#E6F3EB] text-[#26583B]"
                    : "border-[#D8C5AC] bg-[#F2E9DB] text-[#6B503E]",
                )}
              >
                {status === "published" ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                <span>{status === "published" ? "منشورة للجميع" : "مسودة (مخفية)"}</span>
              </button>

              <button
                type="submit"
                disabled={saving || uploading || uploadingGallery}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#4A3222] px-4 text-[12px] font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-[0.98] disabled:opacity-60"
              >
                {saving ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <Plus className="size-4" />
                )}
                <span>{editingId ? "حفظ التعديلات" : "نشر القناة"}</span>
              </button>
            </div>
          </form>

          {/* Existing Ads List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[12.5px] font-black text-[#3B2518]">
                القنوات المضافة ({ads.length})
              </h3>
              {loading && <LoaderCircle className="size-4 animate-spin text-[#8D5B34]" />}
            </div>

            {ads.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#D4A657]/55 bg-[#FFFCF6] px-4 py-6 text-center text-[12px] font-semibold text-[#755B4A]">
                لا توجد قنوات مضافة بعد — أضف أول قناة من النموذج أعلاه.
              </p>
            ) : (
              <div className="space-y-2">
                {ads.map((ad) => (
                  <div
                    key={ad.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#DFCEB1] bg-[#FFFCF6] p-2.5"
                  >
                    <div className="size-14 shrink-0 overflow-hidden rounded-xl border border-[#E5D3B3] bg-[#F4E9D6]">
                      {ad.coverImage ? (
                        <img
                          src={ad.coverImage}
                          alt={ad.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = "none";
                          }}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="grid size-full place-items-center text-[#9E7B4F]">
                          <Megaphone className="size-5" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className="truncate text-[12.5px] font-extrabold text-[#3B2518]">
                          {ad.title}
                        </p>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold",
                            ad.status === "published"
                              ? "bg-[#E6F3EB] text-[#26583B]"
                              : "bg-[#EFE3CC] text-[#755B4A]",
                          )}
                        >
                          {ad.status === "published" ? "منشورة" : "مسودة"}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-[10.5px] text-[#755B4A]">
                        {ad.placement === "both"
                          ? "الرئيسية والمناهج"
                          : ad.placement === "home"
                            ? "الرئيسية فقط"
                            : "المناهج فقط"}
                        {" · "}ترتيب {ad.sortOrder}
                      </p>
                      <a
                        href={ad.channelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-[10px] font-bold text-[#9A6826] hover:underline"
                      >
                        <span className="truncate" dir="ltr">
                          {ad.channelUrl}
                        </span>
                        <ArrowLeft className="size-2.5 shrink-0" />
                      </a>
                    </div>

                    <div className="flex shrink-0 flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => handleEdit(ad)}
                        aria-label="تعديل"
                        className="grid size-7 place-items-center rounded-lg border border-[#DFCEB1] bg-[#FAF6EE] text-[#4A3222] hover:border-[#C98A2E]"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(ad)}
                        aria-label={ad.status === "published" ? "إخفاء" : "نشر"}
                        className="grid size-7 place-items-center rounded-lg border border-[#DFCEB1] bg-[#FAF6EE] text-[#4A3222] hover:border-[#C98A2E]"
                      >
                        {ad.status === "published" ? (
                          <EyeOff className="size-3.5" />
                        ) : (
                          <Eye className="size-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === ad.id}
                        onClick={() => void handleDelete(ad)}
                        aria-label="حذف"
                        className="grid size-7 place-items-center rounded-lg border border-[#E6B8B0] bg-[#FDF1EF] text-[#9E3223] hover:bg-[#FAE1DD] disabled:opacity-50"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
