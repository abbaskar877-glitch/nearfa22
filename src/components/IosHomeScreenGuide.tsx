import { useEffect, useState } from "react";
import {
  CheckCircle2,
  Compass,
  PlusSquare,
  Share,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";

const IOS_A2HS_DISMISSED_KEY = "nearfa-ios-a2hs-dismissed-v1";
export const OPEN_IOS_GUIDE_EVENT = "nearfa-open-ios-guide";

export function isIosMobileDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isClassicIos = /iPhone|iPad|iPod/i.test(ua);
  const isIpadOsDesktop =
    navigator.platform === "MacIntel" && (navigator.maxTouchPoints ?? 0) > 1;
  return isClassicIos || isIpadOsDesktop;
}

export function isIosStandaloneMode(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const navStandalone = Boolean(
    (navigator as Navigator & { standalone?: boolean }).standalone,
  );
  const mediaStandalone =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(display-mode: standalone)").matches;
  return navStandalone || mediaStandalone;
}

function isNonSafariIosBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  if (!isIosMobileDevice()) return false;
  // CriOS = Chrome, FxiOS = Firefox, EdgiOS = Edge, OPiOS = Opera, Instagram/FBAN/Telegram in-app
  return /CriOS|FxiOS|EdgiOS|OPiOS|Instagram|FBAN|FBAV|Line\/|Twitter|Telegram|TikTok/i.test(
    ua,
  );
}

function isIosGuideDismissed(): boolean {
  try {
    return localStorage.getItem(IOS_A2HS_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

function setIosGuideDismissed(val: boolean): void {
  try {
    if (val) {
      localStorage.setItem(IOS_A2HS_DISMISSED_KEY, "1");
    } else {
      localStorage.removeItem(IOS_A2HS_DISMISSED_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function openIosHomeScreenGuide(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(OPEN_IOS_GUIDE_EVENT));
  }
}

export function IosHomeScreenGuideModal({
  open,
  onClose,
  onDismissPermanently,
}: {
  open: boolean;
  onClose: () => void;
  onDismissPermanently?: () => void;
}) {
  if (!open) return null;

  const nonSafari = isNonSafariIosBrowser();
  const alreadyInstalled = isIosStandaloneMode();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ios-guide-title"
      className="fixed inset-0 z-[130] flex items-end justify-center bg-[#2A1B12]/60 p-3 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="keep-cream-ink w-full max-w-md overflow-hidden rounded-[28px] border border-[#C99B63]/55 bg-[#FAF6EE] text-[#3B2518] shadow-[0_24px_60px_-20px_rgba(35,20,10,0.55)] animate-pop"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#9E6E46]/20 bg-[#F7F1E3] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[#4A3222] text-[#FAF6EE] shadow-sm">
              <Smartphone className="size-5" />
            </div>
            <div>
              <span className="inline-block rounded-md bg-[#E8DAC2] px-2 py-0.5 text-[10px] font-extrabold text-[#5E3B22]">
                خاص للآيفون
              </span>
              <h2
                id="ios-guide-title"
                className="font-display mt-1 text-base font-extrabold leading-snug text-[#3B2518]"
              >
                ثبّت التطبيق على شاشة الآيفون الرئيسية
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 shrink-0 place-items-center rounded-full border border-[#9E6E46]/25 bg-[#FAF6EE] text-[#755B4A] transition hover:text-[#3B2518]"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="max-h-[75dvh] space-y-3 overflow-y-auto px-5 py-4 text-start">
          {alreadyInstalled ? (
            <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/35 bg-emerald-50 p-3.5 text-emerald-900">
              <CheckCircle2 className="size-5 shrink-0 text-emerald-600" />
              <p className="text-[12.5px] font-bold leading-relaxed">
                أنت تفتح التطبيق الآن من الشاشة الرئيسية بنجاح! هذه الرسالة لا تظهر تلقائياً بعد التثبيت.
              </p>
            </div>
          ) : (
            <p className="text-[12px] font-medium leading-relaxed text-[#755B4A]">
              أضف التطبيق إلى شاشتك الرئيسية لتفتحه بضغطة واحدة بملء الشاشة وبسرعة أكبر مثل تطبيقات الآيفون الأصلية:
            </p>
          )}

          {nonSafari && !alreadyInstalled && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/40 bg-amber-50/90 p-3 text-amber-950">
              <Compass className="mt-0.5 size-4 shrink-0 text-amber-700" />
              <p className="text-[11.5px] font-bold leading-relaxed">
                ملاحظة مهمة: افتح الرابط أولاً داخل متصفح سفاري (Safari) لأن الآيفون يسمح بالإضافة للشاشة الرئيسية عبر سفاري فقط.
              </p>
            </div>
          )}

          {/* 3 Clear Visual Steps */}
          <ol className="space-y-2.5">
            <li className="flex items-start gap-3 rounded-2xl border border-[#9E6E46]/25 bg-[#F7F1E3] p-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#4A3222] text-[#FAF6EE]">
                <Share className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-extrabold text-[#3B2518]">
                  ١. اضغط على زر المشاركة في الأسفل
                </p>
                <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-[#755B4A]">
                  ستجد أيقونة المربع الذي يخرج منه سهم للأعلى في شريط سفاري السفلي.
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3 rounded-2xl border border-[#9E6E46]/25 bg-[#F7F1E3] p-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#9E6E46] text-[#FAF6EE]">
                <PlusSquare className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-extrabold text-[#3B2518]">
                  ٢. اختر «إضافة إلى الصفحة الرئيسية»
                </p>
                <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-[#755B4A]">
                  مرّر القائمة للأسفل قليلاً واضغط على خيار الإضافة إلى الشاشة الرئيسية (Add to Home Screen).
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3 rounded-2xl border border-[#9E6E46]/25 bg-[#F7F1E3] p-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#3E7B58] text-[#FAF6EE]">
                <CheckCircle2 className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-extrabold text-[#3B2518]">
                  ٣. اضغط «إضافة» (Add) بالأعلى
                </p>
                <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-[#755B4A]">
                  سيظهر أيقونة التطبيق فوراً على شاشة جهازك وافتحه منها دائماً بلا أشرطة متصفح.
                </p>
              </div>
            </li>
          </ol>

          <div className="flex items-center gap-2 rounded-xl border border-[#9E6E46]/20 bg-[#F7F1E3]/70 px-3 py-2 text-[11px] font-semibold text-[#755B4A]">
            <Sparkles className="size-3.5 shrink-0 text-[#9E6E46]" />
            <span>يمكنك العودة لهذا الشرح أي وقت من الإعدادات ← خاص للآيفون.</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 border-t border-[#9E6E46]/20 bg-[#F7F1E3]/70 px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              onDismissPermanently?.();
              onClose();
            }}
            className="h-11 w-full rounded-2xl bg-[#4A3222] text-[13px] font-extrabold text-[#FAF6EE] shadow-xs transition hover:bg-[#3B2518] active:scale-[0.98]"
          >
            فهمت، إغلاق الشرح
          </button>
          {onDismissPermanently && (
            <button
              type="button"
              onClick={() => {
                onDismissPermanently();
                onClose();
              }}
              className="py-1 text-[11px] font-bold text-[#755B4A] hover:text-[#3B2518]"
            >
              عدم الإظهار تلقائياً مرة أخرى (يبقى في الإعدادات)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Automatically shows a clean, dismissible Home Screen install banner ONLY on real iPhones/iPads
 * when running inside Safari/browser (never when already opened from Home Screen in standalone mode).
 * Can also be opened anytime from Settings via OPEN_IOS_GUIDE_EVENT.
 */
export function IosHomeScreenAutoPrompt({ blocked }: { blocked?: boolean }) {
  const [showBanner, setShowBanner] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    const syncEligible = () => {
      const eligible =
        isIosMobileDevice() && !isIosStandaloneMode() && !isIosGuideDismissed();
      setShowBanner(eligible);
    };
    syncEligible();

    const onOpenGuide = () => setModalOpen(true);
    window.addEventListener(OPEN_IOS_GUIDE_EVENT, onOpenGuide);

    let mql: MediaQueryList | null = null;
    if (typeof window.matchMedia === "function") {
      mql = window.matchMedia("(display-mode: standalone)");
      mql.addEventListener?.("change", syncEligible);
    }

    return () => {
      window.removeEventListener(OPEN_IOS_GUIDE_EVENT, onOpenGuide);
      mql?.removeEventListener?.("change", syncEligible);
    };
  }, []);

  const handleDismiss = () => {
    setIosGuideDismissed(true);
    setShowBanner(false);
  };

  return (
    <>
      {showBanner && !blocked && !modalOpen && (
        <div
          className="keep-cream-ink mx-auto mt-[calc(0.5rem+env(safe-area-inset-top))] mb-1 max-w-2xl px-3"
        >
          <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#C99B63]/55 bg-[#F7F1E3] px-3.5 py-2.5 text-[#3B2518] shadow-[0_8px_24px_-14px_rgba(59,37,24,0.35)]">
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="flex min-w-0 flex-1 items-center gap-2.5 text-start"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#4A3222] text-[#FAF6EE]">
                <Smartphone className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <span className="truncate text-[12px] font-extrabold text-[#3B2518]">
                    ثبّت التطبيق على شاشة الآيفون
                  </span>
                  <span className="shrink-0 rounded bg-[#E8DAC2] px-1.5 py-[1px] text-[9.5px] font-extrabold text-[#5E3B22]">
                    خاص للآيفون
                  </span>
                </span>
                <span className="block truncate text-[10.5px] font-medium text-[#755B4A]">
                  اضغط لمعرفة خطوات إضافته للشاشة الرئيسية بسهولة
                </span>
              </span>
            </button>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="rounded-xl bg-[#4A3222] px-2.5 py-1.5 text-[11px] font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-95"
              >
                الطريقة
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                aria-label="إخفاء"
                className="grid size-7 place-items-center rounded-lg border border-[#9E6E46]/25 bg-[#FAF6EE] text-[#755B4A] transition hover:text-[#3B2518]"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <IosHomeScreenGuideModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onDismissPermanently={handleDismiss}
      />
    </>
  );
}
