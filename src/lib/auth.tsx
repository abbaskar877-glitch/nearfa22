import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  updateProfile,
  User as FirebaseUser,
} from "firebase/auth";
import { auth } from "./firebase";
import {
  ACCOUNT_PROFILE_RESTORED_EVENT,
  cancelPendingCloudSyncAndBumpEpoch,
  clearUserLearningLocalState,
  flushCloudProgressBeforeSignOut,
  syncCloudProgressNow,
} from "./cloudSync";
import {
  cacheVerifiedQuickToken,
  clearQuickSessionCache,
  derivePinSessionProof,
  ensureQuickSessionToken,
  getDeviceQuickProof,
  getVerifiedCallerAuthHeaders,
} from "./callerAuth";

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export const REDIRECT_ERROR_SESSION_KEY = "nearfa-google-redirect-error-v1";
const REDIRECT_TRIED_SESSION_KEY = "nearfa-google-redirect-tried-v1";

export function detectInAppBrowser(): { isInApp: boolean; name: string } {
  if (typeof navigator === "undefined") return { isInApp: false, name: "" };
  const ua = navigator.userAgent || "";
  if (/Telegram/i.test(ua)) return { isInApp: true, name: "تلغرام" };
  if (/Instagram/i.test(ua)) return { isInApp: true, name: "إنستغرام" };
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return { isInApp: true, name: "فيسبوك" };
  if (/TikTok|BytedanceWebview|musical_ly/i.test(ua)) return { isInApp: true, name: "تيك توك" };
  if (/Snapchat/i.test(ua)) return { isInApp: true, name: "سناب شات" };
  if (/Twitter|X-App/i.test(ua)) return { isInApp: true, name: "إكس" };
  if (/Line\//i.test(ua)) return { isInApp: true, name: "لاين" };
  if (/; wv\)/i.test(ua)) return { isInApp: true, name: "المتصفح الداخلي" };
  return { isInApp: false, name: "" };
}

function isMobileBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent || "");
}

function mapGoogleAuthError(code: string): string {
  const host = typeof window !== "undefined" ? window.location.hostname : "";
  const inApp = detectInAppBrowser();
  if (code === "auth/unauthorized-domain") {
    return `النطاق (${host}) غير مضاف بعد في Authorized domains داخل Firebase Authentication. أضفه من لوحة Firebase ثم أعد المحاولة.`;
  }
  if (inApp.isInApp) {
    return `Google تمنع تسجيل الدخول داخل متصفح ${inApp.name}. اضغط «نسخ الرابط» بالأسفل وافتح التطبيق في Safari أو Chrome لتسجيل الدخول مباشرة.`;
  }
  if (code === "auth/popup-blocked") {
    return "المتصفح حظر نافذة Google المنبثقة. اسمح بالنوافذ المنبثقة أو افتح الرابط في Safari / Chrome.";
  }
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "تم إغلاق نافذة تسجيل الدخول عبر Google قبل إتمام العملية. اضغط «المتابعة بحساب Google» للمحاولة مجدداً.";
  }
  if (code === "auth/network-request-failed") {
    return "تعذّر الاتصال بخدمة Google. تأكد من اتصالك بالإنترنت وحاول مرة أخرى.";
  }
  if (code === "auth/operation-not-allowed") {
    return "تسجيل الدخول بحساب Google غير مفعّل في إعدادات Firebase Authentication.";
  }
  if (code === "auth/web-storage-unsupported") {
    return "المتصفح يمنع حفظ الجلسة. افتح التطبيق في Safari أو Chrome العادي (ليس التصفح الخاص).";
  }
  return "تعذّر إتمام تسجيل الدخول بحساب Google. جرّب فتح التطبيق في Safari أو Chrome ثم أعد المحاولة.";
}

export interface AuthUser {
  id: string;
  email: string;
  provider?: "google" | "email";
  emailCustom?: boolean;
}

export interface UserProfile {
  name: string;
  avatarSrc?: string;
  coverSrc?: string;
  avatarCustom?: boolean;
  nameCustom?: boolean;
}

interface ProfileOverride {
  name?: string;
  email?: string;
  avatarSrc?: string;
  coverSrc?: string | null;
  avatarCustom?: boolean;
  nameCustom?: boolean;
  emailCustom?: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  profile: UserProfile | null;
  ready: boolean;
  signInWithGoogle: () => Promise<string | null>;
  signInWithEmailPassword: (input: {
    email: string;
    password: string;
  }) => Promise<string | null>;
  signUpWithEmailPassword: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<string | null>;
  sendPasswordReset: (email: string) => Promise<string | null>;
  signInQuick: (input: {
    name: string;
    email?: string;
    pin?: string;
    provider?: "google" | "email";
  }) => Promise<string | null>;
  signOut: () => Promise<void>;
  saveProfile: (input: {
    name: string;
    email?: string;
    avatarFile?: File;
    coverFile?: File;
    clearCover?: boolean;
  }) => Promise<void>;
}

const AUTH_STORAGE_KEY = "lugha-local-auth";
const PROFILE_OVERRIDES_KEY = "nearfa-profile-overrides";
const LAST_GOOGLE_UID_KEY = "nearfa-last-google-uid";
const PROFILE_UPDATED_AT_KEY = "nearfa-profile-updated-at";
const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredAuth(): { user: AuthUser | null; profile: UserProfile | null } {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { user: null, profile: null };
    const parsed = JSON.parse(raw);
    return {
      user: parsed.user ?? null,
      profile: parsed.profile ?? null,
    };
  } catch {
    return { user: null, profile: null };
  }
}

function readProfileOverrides(): Record<string, ProfileOverride> {
  try {
    const raw = localStorage.getItem(PROFILE_OVERRIDES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function readProfileOverride(uid: string): ProfileOverride | undefined {
  return readProfileOverrides()[uid];
}

function writeProfileOverride(uid: string, patch: ProfileOverride) {
  try {
    const all = readProfileOverrides();
    all[uid] = { ...(all[uid] ?? {}), ...patch };
    localStorage.setItem(PROFILE_OVERRIDES_KEY, JSON.stringify(all));
  } catch {
    // ignore secondary override errors; primary storage throws if quota exceeded
  }
}

function writeStoredAuth(user: AuthUser | null, profile: UserProfile | null, strict = false) {
  try {
    if (!user) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user, profile }));
    }
  } catch (err) {
    if (strict) {
      throw new Error("مساحة التخزين ممتلئة، جرّب صورة أصغر حجماً");
    }
    void err;
  }
}

function isCustomDataAvatar(src?: string): boolean {
  return typeof src === "string" && src.startsWith("data:image/");
}

function mergeFirebaseUser(fbUser: FirebaseUser): {
  nextUser: AuthUser;
  nextProfile: UserProfile;
} {
  let switchedAccount = false;
  try {
    const lastGoogleUid = localStorage.getItem(LAST_GOOGLE_UID_KEY);
    if (lastGoogleUid && lastGoogleUid !== fbUser.uid) {
      switchedAccount = true;
      clearUserLearningLocalState();
    }
    localStorage.setItem(LAST_GOOGLE_UID_KEY, fbUser.uid);
  } catch {
    // ignore
  }

  const existing = readStoredAuth();
  const sameExistingUser = !switchedAccount && existing.user?.id === fbUser.uid ? existing : null;
  const override = readProfileOverride(fbUser.uid);

  const existingAvatar = sameExistingUser?.profile?.avatarSrc ?? override?.avatarSrc;
  const hasCustomAvatar = Boolean(
    sameExistingUser?.profile?.avatarCustom ||
      override?.avatarCustom ||
      isCustomDataAvatar(existingAvatar),
  );

  const hasCustomName = Boolean(sameExistingUser?.profile?.nameCustom || override?.nameCustom);
  const customName = sameExistingUser?.profile?.name ?? override?.name;

  const hasCustomEmail = Boolean(sameExistingUser?.user?.emailCustom || override?.emailCustom);
  const customEmail = sameExistingUser?.user?.email ?? override?.email;

  const coverSrc =
    sameExistingUser?.profile?.coverSrc !== undefined
      ? sameExistingUser.profile.coverSrc
      : override?.coverSrc === null
        ? undefined
        : override?.coverSrc;

  const hasPasswordProvider = fbUser.providerData.some((p) => p?.providerId === "password");
  const hasGoogleProvider = fbUser.providerData.some((p) => p?.providerId === "google.com");
  const resolvedProvider: "google" | "email" =
    hasPasswordProvider && !hasGoogleProvider
      ? "email"
      : !hasGoogleProvider && sameExistingUser?.user?.provider === "email"
        ? "email"
        : "google";

  const nextUser: AuthUser = {
    id: fbUser.uid,
    email:
      (hasCustomEmail && customEmail) ||
      fbUser.email ||
      `${fbUser.uid}@${resolvedProvider === "email" ? "nearfa.app" : "google.auth"}`,
    provider: resolvedProvider,
    emailCustom: hasCustomEmail || undefined,
  };

  const nextProfile: UserProfile = {
    name:
      (hasCustomName && customName) ||
      fbUser.displayName ||
      sameExistingUser?.profile?.name ||
      "متعلّم nearfa",
    avatarSrc: hasCustomAvatar
      ? existingAvatar
      : existingAvatar || fbUser.photoURL || undefined,
    coverSrc,
    avatarCustom: hasCustomAvatar || undefined,
    nameCustom: hasCustomName || undefined,
  };

  return { nextUser, nextProfile };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("تعذّر قراءة الصورة"));
    reader.readAsDataURL(file);
  });
}

async function compressImageToDataUrl(
  file: File,
  maxWidth: number,
  maxHeight: number,
  quality = 0.82,
): Promise<string> {
  const rawUrl = await readFileAsDataUrl(file);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        let w = img.naturalWidth || maxWidth;
        let h = img.naturalHeight || maxHeight;
        const scale = Math.min(1, maxWidth / w, maxHeight / h);
        w = Math.max(1, Math.round(w * scale));
        h = Math.max(1, Math.round(h * scale));

        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("تعذر معالجة الصورة"));
          return;
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      } catch {
        reject(new Error("تعذر ضغط الصورة المختارة"));
      }
    };
    img.onerror = () => reject(new Error("تعذر قراءة هذه الصورة، اختر صورة JPG أو PNG"));
    img.src = rawUrl;
  });
}

const QUICK_UID_KEY = "nearfa-quick-uid";
const PREV_QUICK_UID_KEY = "nearfa-prev-quick-uid";
export const AUTH_CHANGE_EVENT = "nearfa-auth-updated";

function emitAuthChanged(signedOut = false) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(AUTH_CHANGE_EVENT, { detail: { signedOut } }),
    );
  }
}

export async function derivePinAccountUid(email: string, pin: string): Promise<string> {
  const norm = `${email.trim().toLowerCase()}::nearfa-pin::${pin.trim()}`;
  try {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const encoded = new TextEncoder().encode(norm);
      const digest = await crypto.subtle.digest("SHA-256", encoded);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
      return `u_p_${hex.slice(0, 24)}`;
    }
  } catch {
    // fallback below
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < norm.length; i++) {
    const ch = norm.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + ((i + 1) << 3);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const part2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `u_p_${part1}${part2}`;
}

export function getOrCreateQuickUid(): string {
  try {
    const existing = localStorage.getItem(QUICK_UID_KEY);
    if (existing && /^u_[a-zA-Z0-9_-]{8,78}$/.test(existing)) {
      return existing;
    }
    const rand =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID().replace(/-/g, "").slice(0, 20)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
    const uid = `u_${rand}`;
    localStorage.setItem(QUICK_UID_KEY, uid);
    return uid;
  } catch {
    return `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const initialStored = readStoredAuth();
  const hasValidStored = Boolean(
    initialStored.user &&
      initialStored.user.id !== "guest" &&
      initialStored.user.id !== "learner@nearfa.app" &&
      initialStored.user.id !== "learner.google@gmail.com",
  );
  const [user, setUser] = useState<AuthUser | null>(() => (hasValidStored ? initialStored.user : null));
  const [profile, setProfile] = useState<UserProfile | null>(() =>
    hasValidStored ? initialStored.profile : null,
  );
  // Instant boot when local session exists so the app NEVER stalls on a black loading spinner!
  const [ready, setReady] = useState<boolean>(() => hasValidStored);
  const signingOutRef = useRef(false);

  useEffect(() => {
    if (
      hasValidStored &&
      initialStored.user &&
      initialStored.user.provider !== "google" &&
      /^u_[a-zA-Z0-9_-]{8,78}$/.test(initialStored.user.id)
    ) {
      void ensureQuickSessionToken({ uid: initialStored.user.id });
    }

    // Hard safety timeout: never stall the app on startup if Firebase Auth network is slow/blocked
    const readyFallbackTimer = window.setTimeout(() => {
      setReady(true);
    }, 1200);

    if (!auth) {
      setReady(true);
      return () => {
        window.clearTimeout(readyFallbackTimer);
      };
    }

    try {
      void setPersistence(auth, browserLocalPersistence).catch(() => {});
    } catch {
      // ignore persistence errors
    }

    try {
      void getRedirectResult(auth)
        .then((res) => {
          try {
            sessionStorage.removeItem(REDIRECT_TRIED_SESSION_KEY);
          } catch {
            // ignore
          }
          if (res?.user && !signingOutRef.current) {
            try {
              sessionStorage.removeItem(REDIRECT_ERROR_SESSION_KEY);
            } catch {
              // ignore
            }
            const { nextUser, nextProfile } = mergeFirebaseUser(res.user);
            setUser(nextUser);
            setProfile(nextProfile);
            writeStoredAuth(nextUser, nextProfile);
            emitAuthChanged();
          }
        })
        .catch((err) => {
          try {
            sessionStorage.removeItem(REDIRECT_TRIED_SESSION_KEY);
          } catch {
            // ignore
          }
          const code =
            typeof err === "object" && err !== null && "code" in err
              ? String((err as { code?: unknown }).code)
              : "";
          if (code && code !== "auth/no-auth-event") {
            try {
              sessionStorage.setItem(REDIRECT_ERROR_SESSION_KEY, mapGoogleAuthError(code));
            } catch {
              // ignore
            }
          }
        });
    } catch {
      // ignore unavailable redirect result
    }

    const onProfileRestored = (ev: Event) => {
      if (signingOutRef.current) return;
      const detail = (ev as CustomEvent<{ user?: AuthUser; profile?: UserProfile }>).detail;
      if (detail?.user && detail?.profile) {
        if (detail.user.provider === "google" && auth.currentUser?.uid !== detail.user.id) {
          return;
        }
        setUser(detail.user);
        setProfile(detail.profile);
      } else {
        const latest = readStoredAuth();
        if (latest.user) {
          if (latest.user.provider === "google" && auth.currentUser?.uid !== latest.user.id) {
            return;
          }
          setUser(latest.user);
          setProfile(latest.profile);
        }
      }
    };
    window.addEventListener(ACCOUNT_PROFILE_RESTORED_EVENT, onProfileRestored);

    let unsubscribe: () => void = () => {};
    try {
      unsubscribe = onAuthStateChanged(auth, (fbUser: FirebaseUser | null) => {
        window.clearTimeout(readyFallbackTimer);
        if (signingOutRef.current) {
          setReady(true);
          return;
        }
        if (fbUser) {
          const { nextUser, nextProfile } = mergeFirebaseUser(fbUser);
          setUser(nextUser);
          setProfile(nextProfile);
          writeStoredAuth(nextUser, nextProfile);
          emitAuthChanged();
        } else {
          const currentStored = readStoredAuth();
          if (currentStored.user?.provider === "google") {
            writeStoredAuth(null, null);
            setUser(null);
            setProfile(null);
          }
        }
        setReady(true);
      });
    } catch {
      window.clearTimeout(readyFallbackTimer);
      setReady(true);
    }

    return () => {
      window.clearTimeout(readyFallbackTimer);
      window.removeEventListener(ACCOUNT_PROFILE_RESTORED_EVENT, onProfileRestored);
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<string | null> => {
    if (!auth) {
      return "خدمة تسجيل الدخول بحساب Google غير متاحة حالياً.";
    }
    try {
      sessionStorage.removeItem(REDIRECT_ERROR_SESSION_KEY);
    } catch {
      // ignore
    }

    const inApp = detectInAppBrowser();
    if (inApp.isInApp) {
      return mapGoogleAuthError("in-app-browser");
    }

    const isTopWindow = typeof window !== "undefined" && window.self === window.top;
    const mobile = isMobileBrowser();
    const redirectTried = (() => {
      try {
        return sessionStorage.getItem(REDIRECT_TRIED_SESSION_KEY) === "1";
      } catch {
        return false;
      }
    })();

    const tryRedirect = async (): Promise<string | null> => {
      try {
        sessionStorage.setItem(REDIRECT_TRIED_SESSION_KEY, "1");
      } catch {
        // ignore
      }
      try {
        await signInWithRedirect(auth, googleProvider);
        return null;
      } catch (redirErr) {
        try {
          sessionStorage.removeItem(REDIRECT_TRIED_SESSION_KEY);
        } catch {
          // ignore
        }
        const redirCode =
          typeof redirErr === "object" && redirErr !== null && "code" in redirErr
            ? String((redirErr as { code?: unknown }).code)
            : "";
        return mapGoogleAuthError(redirCode);
      }
    };

    try {
      await setPersistence(auth, browserLocalPersistence).catch(() => {});
      const result = await signInWithPopup(auth, googleProvider);
      try {
        sessionStorage.removeItem(REDIRECT_TRIED_SESSION_KEY);
      } catch {
        // ignore
      }
      const { nextUser, nextProfile } = mergeFirebaseUser(result.user);
      setUser(nextUser);
      setProfile(nextProfile);
      writeStoredAuth(nextUser, nextProfile);
      emitAuthChanged();
      return null;
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      if (
        isTopWindow &&
        !redirectTried &&
        (code === "auth/popup-blocked" ||
          code === "auth/operation-not-supported-in-this-environment" ||
          code === "auth/cancelled-popup-request" ||
          (mobile && code === "auth/popup-closed-by-user"))
      ) {
        return await tryRedirect();
      }
      return mapGoogleAuthError(code);
    }
  }, []);

  const signInQuick = useCallback(
    async (_input: {
      name: string;
      email?: string;
      pin?: string;
      provider?: "google" | "email";
    }): Promise<string | null> => {
      return "تسجيل الدخول متاح عبر حساب Google فقط.";
    },
    [],
  );

  const signUpWithEmailPassword = useCallback(
    async ({
      name,
      email,
      password,
    }: {
      name: string;
      email: string;
      password: string;
    }): Promise<string | null> => {
      const cleanName = name.trim().slice(0, 40);
      const cleanEmail = email.trim().toLowerCase();
      if (cleanName.length < 2) {
        return "يرجى إدخال اسمك الحقيقي (حرفان على الأقل).";
      }
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,24}$/i.test(cleanEmail)) {
        return "يرجى إدخال بريد إلكتروني صحيح وحقيقي (مثل name@gmail.com).";
      }
      if (password.length < 6) {
        return "كلمة المرور يجب أن تتكون من 6 أحرف أو أرقام على الأقل.";
      }

      // 1) Try real Firebase Email/Password authentication first
      let firebaseCode = "";
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: cleanName }).catch(() => {});
        const { nextUser, nextProfile } = mergeFirebaseUser(cred.user);
        const resolvedUser: AuthUser = { ...nextUser, email: cleanEmail, provider: "email" };
        const resolvedProfile: UserProfile = { ...nextProfile, name: cleanName, nameCustom: true };
        writeStoredAuth(resolvedUser, resolvedProfile);
        setUser(resolvedUser);
        setProfile(resolvedProfile);
        emitAuthChanged();
        return null;
      } catch (err: unknown) {
        firebaseCode = (err as { code?: string })?.code ?? "";
        if (firebaseCode === "auth/email-already-in-use") {
          return "هذا البريد مسجّل مسبقاً في Firebase (غالباً بحساب Google أو بكلمة مرور سابقة). اضغط «المتابعة بحساب Google» بالأسفل، أو انتقل إلى «تسجيل الدخول».";
        }
        if (firebaseCode === "auth/invalid-email") {
          return "صيغة البريد الإلكتروني غير صحيحة.";
        }
        if (firebaseCode === "auth/weak-password") {
          return "كلمة المرور ضعيفة جداً، استخدم 6 أحرف أو أرقام على الأقل.";
        }
        if (firebaseCode === "auth/too-many-requests") {
          return "محاولات كثيرة متكررة، انتظر قليلاً ثم حاول مجدداً.";
        }
        const canFallbackToServer =
          firebaseCode === "auth/operation-not-allowed" ||
          firebaseCode === "auth/configuration-not-found" ||
          firebaseCode === "auth/admin-restricted-operation" ||
          firebaseCode === "auth/unauthorized-domain" ||
          firebaseCode === "auth/operation-not-supported-in-this-environment" ||
          firebaseCode === "auth/internal-error";
        if (!canFallbackToServer) {
          return "تعذّر إنشاء الحساب الآن، تحقق من البريد وكلمة المرور وحاول مجدداً.";
        }
      }

      // 2) Real server-verified scrypt account registration (zero fake accounts!)
      try {
        const res = await fetch("/api/auth/email/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: cleanName,
            email: cleanEmail,
            password,
            deviceProof: getDeviceQuickProof(),
          }),
        });
        const contentType = res.headers.get("content-type") || "";
        if (res.status === 404 || res.status === 405 || !contentType.includes("application/json")) {
          if (firebaseCode === "auth/unauthorized-domain") {
            return "هذا النطاق غير مضاف في Authorized Domains داخل Firebase Console. أضفه أو استخدم «المتابعة بحساب Google».";
          }
          return "يرجى تفعيل Email/Password في Firebase Authentication أو استخدام «المتابعة بحساب Google».";
        }
        const data = (await res.json().catch(() => ({}))) as {
          uid?: string;
          email?: string;
          name?: string;
          token?: string;
          expiresAt?: number;
          code?: string;
          error?: string;
        };
        if (!res.ok || !data.uid || !data.token) {
          if (data.code === "EMAIL_EXISTS") {
            return "هذا البريد الإلكتروني مسجّل مسبقاً. انتقل إلى «تسجيل الدخول» وأدخل كلمة المرور الخاصة بك.";
          }
          return data.error || "تعذّر إنشاء الحساب. تأكد من إدخال بريد إلكتروني صحيح وكلمة مرور قوية.";
        }
        if (auth.currentUser) {
          signingOutRef.current = true;
          try {
            cancelPendingCloudSyncAndBumpEpoch();
            await Promise.race([
              fbSignOut(auth),
              new Promise<void>((resolve) => setTimeout(resolve, 1500)),
            ]).catch(() => {});
          } finally {
            signingOutRef.current = false;
          }
        }
        try {
          localStorage.setItem(QUICK_UID_KEY, data.uid);
        } catch {
          // ignore
        }
        cacheVerifiedQuickToken(data.uid, data.token, data.expiresAt ?? Date.now() + 24 * 60 * 60_000);
        const nextUser: AuthUser = { id: data.uid, email: data.email || cleanEmail, provider: "email" };
        const nextProfile: UserProfile = { name: data.name || cleanName, nameCustom: true };
        writeStoredAuth(nextUser, nextProfile);
        setUser(nextUser);
        setProfile(nextProfile);
        emitAuthChanged();
        return null;
      } catch {
        return "تعذّر الاتصال بخدمة الحسابات. تحقق من الإنترنت أو استخدم «المتابعة بحساب Google».";
      }
    },
    [],
  );

  const signInWithEmailPassword = useCallback(
    async ({
      email,
      password,
    }: {
      email: string;
      password: string;
    }): Promise<string | null> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,24}$/i.test(cleanEmail)) {
        return "يرجى إدخال بريد إلكتروني صحيح.";
      }
      if (password.length < 6) {
        return "كلمة المرور غير صحيحة (يجب أن تكون 6 أحرف على الأقل).";
      }

      // 1) Try real Firebase Email/Password authentication first
      let firebaseFailureCode = "";
      try {
        const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const { nextUser, nextProfile } = mergeFirebaseUser(cred.user);
        const resolvedUser: AuthUser = { ...nextUser, email: cleanEmail, provider: "email" };
        writeStoredAuth(resolvedUser, nextProfile);
        setUser(resolvedUser);
        setProfile(nextProfile);
        emitAuthChanged();
        return null;
      } catch (err: unknown) {
        const code = (err as { code?: string })?.code ?? "";
        firebaseFailureCode = code;
        if (code === "auth/invalid-email") {
          return "صيغة البريد الإلكتروني غير صحيحة.";
        }
        if (code === "auth/too-many-requests") {
          return "محاولات خاطئة كثيرة، تم إيقاف الدخول مؤقتاً. حاول لاحقاً.";
        }
        // Check our server-side scrypt registry when Firebase Email/Password is disabled/restricted,
        // or when Firebase returns credential errors (for accounts registered on our server).
        const canCheckServer =
          code === "auth/operation-not-allowed" ||
          code === "auth/configuration-not-found" ||
          code === "auth/admin-restricted-operation" ||
          code === "auth/unauthorized-domain" ||
          code === "auth/operation-not-supported-in-this-environment" ||
          code === "auth/internal-error" ||
          code === "auth/invalid-credential" ||
          code === "auth/user-not-found" ||
          code === "auth/wrong-password";
        if (!canCheckServer) {
          return "تعذّر تسجيل الدخول، تأكد من البريد وكلمة المرور.";
        }
      }

      // 2) Real server-verified scrypt login (strictly rejects unregistered emails or wrong passwords!)
      try {
        const res = await fetch("/api/auth/email/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: cleanEmail,
            password,
            deviceProof: getDeviceQuickProof(),
          }),
        });
        const contentType = res.headers.get("content-type") || "";
        if (res.status === 404 || res.status === 405 || !contentType.includes("application/json")) {
          if (
            firebaseFailureCode === "auth/invalid-credential" ||
            firebaseFailureCode === "auth/wrong-password"
          ) {
            return "البريد أو كلمة المرور غير صحيحة، أو أن الحساب مرتبط بـ Google. جرّب «المتابعة بحساب Google».";
          }
          if (firebaseFailureCode === "auth/unauthorized-domain") {
            return "هذا النطاق غير مضاف في Authorized Domains داخل Firebase Console. أضفه للدخول بالبريد أو Google.";
          }
          return "يرجى تفعيل Email/Password في Firebase Authentication أو استخدام «المتابعة بحساب Google».";
        }
        const data = (await res.json().catch(() => ({}))) as {
          uid?: string;
          email?: string;
          name?: string;
          token?: string;
          expiresAt?: number;
          code?: string;
          error?: string;
        };
        if (!res.ok || !data.uid || !data.token) {
          if (data.code === "WRONG_PASSWORD") {
            return "كلمة المرور غير صحيحة لهذا البريد الإلكتروني. تحقق منها وحاول مجدداً.";
          }
          if (data.code === "RATE_LIMITED") {
            return data.error || "تم إيقاف المحاولات مؤقتاً بسبب تكرار كلمة المرور الخاطئة. حاول بعد دقائق.";
          }
          if (
            data.code === "EMAIL_NOT_FOUND" &&
            (firebaseFailureCode === "auth/invalid-credential" ||
              firebaseFailureCode === "auth/wrong-password")
          ) {
            return "كلمة المرور غير صحيحة أو أن هذا البريد مرتبط بحساب Google. جرّب «المتابعة بحساب Google» بالأسفل أو «إنشاء حساب جديد».";
          }
          if (data.code === "EMAIL_NOT_FOUND") {
            return "لم يتم العثور على حساب بكلمة مرور لهذا البريد. انتقل إلى «إنشاء حساب جديد» أو استخدم «المتابعة بحساب Google».";
          }
          return (
            data.error ||
            "تعذّر التحقق من البريد وكلمة المرور. تأكد من البيانات أو استخدم «إنشاء حساب جديد»."
          );
        }
        if (auth.currentUser) {
          signingOutRef.current = true;
          try {
            cancelPendingCloudSyncAndBumpEpoch();
            await Promise.race([
              fbSignOut(auth),
              new Promise<void>((resolve) => setTimeout(resolve, 1500)),
            ]).catch(() => {});
          } finally {
            signingOutRef.current = false;
          }
        }
        try {
          localStorage.setItem(QUICK_UID_KEY, data.uid);
        } catch {
          // ignore
        }
        cacheVerifiedQuickToken(data.uid, data.token, data.expiresAt ?? Date.now() + 24 * 60 * 60_000);
        const override = readProfileOverride(data.uid);
        const nextUser: AuthUser = { id: data.uid, email: data.email || cleanEmail, provider: "email" };
        const nextProfile: UserProfile = {
          name: override?.name || data.name || cleanEmail.split("@")[0] || "متعلّم nearfa",
          avatarSrc: override?.avatarSrc,
          coverSrc: override?.coverSrc === null ? undefined : override?.coverSrc,
          avatarCustom: override?.avatarCustom,
          nameCustom: true,
        };
        writeStoredAuth(nextUser, nextProfile);
        setUser(nextUser);
        setProfile(nextProfile);
        emitAuthChanged();
        return null;
      } catch {
        return "تعذّر الاتصال بخدمة الحسابات. تحقق من الإنترنت أو استخدم «المتابعة بحساب Google».";
      }
    },
    [],
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<string | null> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,24}$/i.test(cleanEmail)) {
      return "أدخل بريدك الإلكتروني أولاً لإرسال رابط إعادة تعيين كلمة المرور.";
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return null;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? "";
      if (code === "auth/invalid-email") {
        return "صيغة البريد الإلكتروني غير صحيحة.";
      }
      if (code === "auth/too-many-requests") {
        return "تم إرسال عدة طلبات مؤخراً، انتظر قليلاً ثم حاول مجدداً.";
      }
      if (code === "auth/operation-not-allowed" || code === "auth/unauthorized-domain") {
        return "استعادة كلمة المرور غير مفعّلة على هذا النطاق في Firebase. تحقق من Authorized Domains أو استخدم «المتابعة بحساب Google».";
      }
      return "تعذّر إرسال رابط الاستعادة الآن. إذا كان حسابك عبر Google استخدم زر «المتابعة بحساب Google».";
    }
  }, []);

  const signOut = useCallback(async () => {
    signingOutRef.current = true;
    try {
      cancelPendingCloudSyncAndBumpEpoch();

      if (auth.currentUser) {
        await flushCloudProgressBeforeSignOut(1500).catch(() => {});
      }

      try {
        await Promise.race([
          fbSignOut(auth),
          new Promise<void>((resolve) => setTimeout(resolve, 2500)),
        ]);
      } catch {
        // ignore
      }

      cancelPendingCloudSyncAndBumpEpoch();

      try {
        const storedQuick = readStoredAuth().user;
        const quickUid =
          storedQuick && storedQuick.provider !== "google" && /^u_[a-zA-Z0-9_-]{8,78}$/.test(storedQuick.id)
            ? storedQuick.id
            : localStorage.getItem(QUICK_UID_KEY);
        if (quickUid && /^u_[a-zA-Z0-9_-]{8,78}$/.test(quickUid)) {
          const authHeaders = await getVerifiedCallerAuthHeaders(storedQuick, quickUid).catch(() => ({}));
          if ("Authorization" in authHeaders && authHeaders.Authorization) {
            await Promise.race([
              fetch("/api/auth/quick-session/revoke-all", {
                method: "POST",
                headers: authHeaders,
              }),
              new Promise<void>((resolve) => setTimeout(resolve, 1200)),
            ]).catch(() => {});
          }
        }
      } catch {
        // ignore network errors on sign-out revocation
      }

      try {
        localStorage.removeItem(LAST_GOOGLE_UID_KEY);
        localStorage.removeItem(PROFILE_UPDATED_AT_KEY);
        const q = localStorage.getItem(QUICK_UID_KEY);
        if (q?.startsWith("u_p_")) {
          localStorage.removeItem(QUICK_UID_KEY);
        }
        localStorage.removeItem(PREV_QUICK_UID_KEY);
      } catch {
        // ignore
      }

      clearQuickSessionCache();
      writeStoredAuth(null, null);
      clearUserLearningLocalState();
      setUser(null);
      setProfile(null);
      emitAuthChanged(true);
    } finally {
      signingOutRef.current = false;
    }
  }, []);

  const saveProfile = useCallback(
    async ({
      name,
      email,
      avatarFile,
      coverFile,
      clearCover,
    }: {
      name: string;
      email?: string;
      avatarFile?: File;
      coverFile?: File;
      clearCover?: boolean;
    }) => {
      const baseUser: AuthUser = user ?? {
        id: getOrCreateQuickUid(),
        email: email?.trim() || "حساب محلي خاص",
        provider: "email",
      };
      const trimmedName = name.trim().slice(0, 40);
      if (!trimmedName) throw new Error("اكتب اسمك");

      let avatarSrc = profile?.avatarSrc;
      let avatarCustom = Boolean(profile?.avatarCustom || isCustomDataAvatar(avatarSrc));
      if (avatarFile) {
        avatarSrc = await compressImageToDataUrl(avatarFile, 340, 340, 0.8);
        if (avatarSrc.length > 110_000) {
          avatarSrc = await compressImageToDataUrl(avatarFile, 220, 220, 0.65);
        }
        avatarCustom = true;
      }

      let coverSrc = clearCover ? undefined : profile?.coverSrc;
      if (coverFile) {
        coverSrc = await compressImageToDataUrl(coverFile, 900, 500, 0.76);
        if (coverSrc.length > 240_000) {
          coverSrc = await compressImageToDataUrl(coverFile, 640, 360, 0.62);
        }
      }

      const trimmedEmail = email?.trim();
      const nextEmail = (trimmedEmail || baseUser.email).slice(0, 160);
      const emailCustom = Boolean(
        baseUser.emailCustom || (trimmedEmail && trimmedEmail !== baseUser.email),
      );
      const nameCustom = Boolean(profile?.nameCustom || trimmedName !== profile?.name);

      const nextUser: AuthUser = {
        ...baseUser,
        email: nextEmail,
        emailCustom: emailCustom || undefined,
      };
      const nextProfile: UserProfile = {
        name: trimmedName,
        avatarSrc,
        coverSrc,
        avatarCustom: avatarCustom || undefined,
        nameCustom: nameCustom || undefined,
      };

      try {
        writeStoredAuth(nextUser, nextProfile, true);
      } catch {
        if (avatarFile) {
          nextProfile.avatarSrc = await compressImageToDataUrl(avatarFile, 200, 200, 0.6);
        }
        if (coverFile) {
          nextProfile.coverSrc = await compressImageToDataUrl(coverFile, 540, 300, 0.58);
        }
        writeStoredAuth(nextUser, nextProfile, true);
      }

      writeProfileOverride(baseUser.id, {
        name: nextProfile.name,
        email: nextUser.email,
        avatarSrc: nextProfile.avatarSrc,
        coverSrc: clearCover ? null : nextProfile.coverSrc,
        avatarCustom: nextProfile.avatarCustom,
        nameCustom: nextProfile.nameCustom,
        emailCustom: nextUser.emailCustom,
      });

      try {
        localStorage.setItem(PROFILE_UPDATED_AT_KEY, String(Date.now()));
      } catch {
        // ignore
      }

      setUser(nextUser);
      setProfile(nextProfile);
      emitAuthChanged();
      void syncCloudProgressNow("profile-save");
    },
    [user, profile],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        ready,
        signInWithGoogle,
        signInWithEmailPassword,
        signUpWithEmailPassword,
        sendPasswordReset,
        signInQuick,
        signOut,
        saveProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
