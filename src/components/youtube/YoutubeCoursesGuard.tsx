import React from "react";
import { Shield } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../lib/auth";
import { useDevUserPreview } from "../../lib/communityStories";
import { canAccessYoutubeVideos } from "../../data/youtubeCoursesData";

export function useYoutubeCoursesAccess() {
  const { user, profile, ready } = useAuth();
  const { isDev, previewingAsUser } = useDevUserPreview(user);
  const allowed = ready && !previewingAsUser
    ? canAccessYoutubeVideos(user, isDev, profile?.name)
    : ready && previewingAsUser
      ? canAccessYoutubeVideos(user, false, profile?.name)
      : false;
  return {
    ready,
    allowed,
    isDev: ready && isDev && !previewingAsUser,
  };
}

export function YoutubeCoursesGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const { ready, allowed } = useYoutubeCoursesAccess();

  if (!ready) {
    return (
      <main
        dir="rtl"
        className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center px-5 text-center text-foreground"
      >
        <div className="size-8 animate-spin rounded-full border-2 border-[#B86A3D]/25 border-t-[#B86A3D]" />
      </main>
    );
  }

  if (!allowed) {
    return (
      <main
        dir="rtl"
        className="mx-auto flex min-h-[75dvh] max-w-md flex-col items-center justify-center px-5 text-center text-foreground"
      >
        <div className="grid size-14 place-items-center rounded-2xl border border-border bg-card text-muted-foreground">
          <Shield className="size-7" />
        </div>
        <h1 className="mt-4 font-display text-lg font-extrabold">
          هذا القسم متاح للمطوّر والحساب المستثنى فقط
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          قسم مقاطع يوتيوب قيد التجربة الخاصة ولا يظهر لحسابات المتعلّمين الأخرى.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC] transition active:scale-95 dark:bg-[#B86A3D] dark:text-white"
        >
          العودة للرئيسية
        </Link>
      </main>
    );
  }

  return <>{children}</>;
}
