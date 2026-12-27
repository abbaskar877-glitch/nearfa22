import React, { useEffect, useState } from "react";
import { Shield } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../lib/auth";
import { useDevUserPreview } from "../../lib/communityStories";
import {
  isCoursesAdminSession,
  isVerifiedAuthenticatedSession,
  verifyServerAdminDoc,
} from "../../lib/coursesSecurity";

export interface CoursesEntitlement {
  ready: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  canManage: boolean;
}

/**
 * Single centralized Auth & Entitlement hook for all Courses routes and panels.
 * Verifies against the live Firebase Auth session (auth.currentUser + emailVerified)
 * and the read-only Firestore admins/{uid} document.
 */
export function useCoursesEntitlement(): CoursesEntitlement {
  const { user, ready } = useAuth();
  const { isDev, previewingAsUser } = useDevUserPreview(user);
  const [serverAdmin, setServerAdmin] = useState(false);
  const [checkingServerAdmin, setCheckingServerAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    const uid = user?.id;
    if (!ready || !uid || uid === "guest" || isDev) {
      setServerAdmin(false);
      setCheckingServerAdmin(false);
      return;
    }
    setCheckingServerAdmin(true);
    void verifyServerAdminDoc(uid).then((allowed) => {
      if (!active) return;
      setServerAdmin(allowed);
      setCheckingServerAdmin(false);
    });
    return () => {
      active = false;
    };
  }, [ready, user?.id, isDev]);

  const isAuthenticated = ready && isVerifiedAuthenticatedSession(user);
  const isAdmin =
    ready &&
    !previewingAsUser &&
    (isCoursesAdminSession(user) || (serverAdmin && isAuthenticated));

  return {
    ready: ready && !checkingServerAdmin,
    isAuthenticated,
    isAdmin,
    canManage: isAdmin,
  };
}

export function CoursesAuthGuard({
  requireAdmin = true,
  title = "هذا القسم متاح للمطوّر فقط",
  description = "منصة الكورسات قيد الاختبار الداخلي حالياً ولا تظهر لحسابات المتعلّمين.",
  children,
}: {
  requireAdmin?: boolean;
  title?: string;
  description?: string;
  children: React.ReactNode;
}) {
  const entitlement = useCoursesEntitlement();

  if (!entitlement.ready) {
    return (
      <main
        dir="rtl"
        className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-center justify-center px-5 text-center text-foreground"
      >
        <div className="size-8 animate-spin rounded-full border-2 border-[#B86A3D]/25 border-t-[#B86A3D]" />
      </main>
    );
  }

  const allowed = requireAdmin ? entitlement.isAdmin : entitlement.isAuthenticated;

  if (!allowed) {
    return (
      <main
        dir="rtl"
        className="mx-auto flex min-h-[75dvh] max-w-md flex-col items-center justify-center px-5 text-center text-foreground"
      >
        <div className="grid size-14 place-items-center rounded-2xl border border-border bg-card text-muted-foreground">
          <Shield className="size-7" />
        </div>
        <h1 className="mt-4 font-display text-lg font-extrabold">{title}</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{description}</p>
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
