import React, { useEffect, useState } from "react";
import { LoaderCircle, MapPin, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import type { AuthUser } from "../lib/auth";
import {
  dismissLocationPromptForSession,
  hasDismissedLocationPrompt,
  requestUserLocationPermission,
  useUserLocation,
} from "../lib/locationPresence";

/**
 * Clean, respectful Location Activation modal shown once after sign-in
 * when Geolocation permission has not yet been granted.
 */
export function LocationPermissionPrompt(_props: { user: AuthUser | null }) {
  return null;
}

export function unusedLocationPrompt(_props: { user: AuthUser | null }) {
  const { user } = _props;
  const location = useUserLocation();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) {
      setVisible(false);
      return;
    }
    const onOpenPrompt = () => {
      if (location.permissionState !== "granted" && location.permissionState !== "unsupported") {
        setVisible(true);
      }
    };
    window.addEventListener("nearfa-open-location-prompt", onOpenPrompt);
    return () => window.removeEventListener("nearfa-open-location-prompt", onOpenPrompt);
  }, [user?.id, location.permissionState]);

  if (!visible || !user) return null;

  const handleDismiss = () => {
    dismissLocationPromptForSession();
    setVisible(false);
  };

  const handleEnable = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await requestUserLocationPermission(user);
      if (result.ok) {
        const place = [result.location.countryNameAr, result.location.city]
          .filter(Boolean)
          .join(" · ");
        toast.success(`تم تفعيل الموقع الجغرافي (${place})`);
        dismissLocationPromptForSession();
        setVisible(false);
      } else {
        toast.error(result.error || "تعذّر تفعيل الموقع حالياً");
        dismissLocationPromptForSession();
        setVisible(false);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 backdrop-blur-xs sm:items-center"
      onClick={handleDismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="تفعيل الموقع الجغرافي"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm animate-rise rounded-[26px] border border-border/80 bg-card p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary/14 text-primary">
            <MapPin className="size-6" />
          </span>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="إغلاق"
            className="grid size-8 place-items-center rounded-full bg-muted text-muted-foreground transition hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>

        <h2 className="font-display mt-3.5 text-base font-extrabold text-foreground">
          تفعيل الموقع الجغرافي
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          فعّل الموقع ليضبط التطبيق بلدك ومنهجك الدراسي وتوقيتك اليومي بدقة تلقائية.
        </p>

        <div className="mt-3.5 flex items-center gap-2 rounded-xl border border-border/70 bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
          <ShieldCheck className="size-4 shrink-0 text-primary" />
          <span>يُستخدم الموقع لتحسين تجربتك وتحديد بلدك بأمان تام.</span>
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={handleEnable}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition active:scale-[0.98] disabled:opacity-70"
          >
            {busy ? (
              <>
                <LoaderCircle className="size-4 animate-spin" />
                <span>جارٍ تحديد موقعك...</span>
              </>
            ) : (
              <>
                <MapPin className="size-4" />
                <span>السماح وتفعيل الموقع</span>
              </>
            )}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleDismiss}
            className="h-10 w-full rounded-xl text-xs font-semibold text-muted-foreground transition hover:bg-muted/50 hover:text-foreground"
          >
            لاحقاً
          </button>
        </div>
      </div>
    </div>
  );
}
