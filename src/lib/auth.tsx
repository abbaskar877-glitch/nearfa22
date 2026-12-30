import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  RecaptchaVerifier,
  sendPasswordResetEmail,
  setPersistence,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  updateProfile,
  type ConfirmationResult,
  type User as FirebaseUser,
} from "firebase/auth";
import { auth, authPersistenceReady, clearFirestorePermissionBlock } from "./firebase";
import {
  ACCOUNT_PROFILE_RESTORED_EVENT,
  cancelPendingCloudSyncAndBumpEpoch,
  clearUserLearningLocalState,
  flushCloudProgressBeforeSignOut,
  markProfileChangesDirty,
  syncCloudProgressNow,
} from "./cloudSync";
import {
  cacheVerifiedQuickToken,
  clearQuickSessionCache,
  ensureQuickSessionToken,
  getDeviceQuickProof,
  getVerifiedCallerAuthHeaders,
} from "./callerAuth";

function buildGoogleProvider(loginHint?: string): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope("email");
  provider.addScope("profile");
  provider.setCustomParameters({
    prompt: "select_account",
    ...(loginHint ? { login_hint: loginHint } : {}),
  });
  return provider;
}

export const REDIRECT_ERROR_SESSION_KEY = "nearfa-google-redirect-error-v1";
export const AUTH_PREFILL_EMAIL_EVENT = "nearfa-auth-prefill-email";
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

function stripInvisibleChars(raw: string): string {
  return raw.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, "");
}

function toAsciiDigits(raw: string): string {
  return raw
    .replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06F0));
}

function normalizeEmailInput(raw: string): string {
  return stripInvisibleChars(toAsciiDigits(raw))
    .normalize("NFKC")
    .replace(/\s+/g, "")
    .toLowerCase();
}

export function normalizePhoneE164(rawPhone: string, dialCode = "+964"): string | null {
  const clean = toAsciiDigits(rawPhone).trim();
  if (!clean) return null;

  if (clean.startsWith("+")) {
    const digits = clean.slice(1).replace(/\D+/g, "");
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  }

  if (clean.startsWith("00")) {
    const digits = clean.slice(2).replace(/\D+/g, "");
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  }

  const cleanDial = dialCode.replace(/[^\d+]/g, "");
  const dialDigits = cleanDial.startsWith("+") ? cleanDial.slice(1) : cleanDial;
  let localDigits = clean.replace(/\D+/g, "");
  if (!localDigits) return null;

  if (localDigits.startsWith(dialDigits) && localDigits.length >= dialDigits.length + 7) {
    return `+${localDigits}`;
  }
  localDigits = localDigits.replace(/^0+/, "");
  const full = `${dialDigits}${localDigits}`;
  return full.length >= 8 && full.length <= 15 ? `+${full}` : null;
}

function extractAuthErrorEmail(err: unknown): string {
  if (!err || typeof err !== "object") return "";
  const customData = (err as { customData?: { email?: unknown } }).customData;
  return typeof customData?.email === "string" ? customData.email.trim().toLowerCase() : "";
}

function dispatchPrefillEmail(email: string): void {
  if (typeof window === "undefined" || !email) return;
  window.dispatchEvent(new CustomEvent(AUTH_PREFILL_EMAIL_EVENT, { detail: email }));
}

function mapGoogleAuthError(code: string, conflictEmail?: string): string {
  const host = typeof window !== "undefined" ? window.location.hostname : "";
  const inApp = detectInAppBrowser();
  if (code === "auth/unauthorized-domain") {
    return `النطاق (${host || "الحالي"}) غير مضاف في Authorized domains. يرجى من المشرف إضافته من: Firebase Console → Authentication → Settings → Authorized domains`;
  }
  if (code === "auth/account-exists-with-different-credential") {
    const emailLabel = conflictEmail ? ` (${conflictEmail})` : "";
    return `هذا البريد${emailLabel} مسجّل مسبقاً بطريقة دخول أخرى (مثل البريد الإلكتروني وكلمة السر). سجّل الدخول بالبريد وكلمة السر أو اضغط «استعادة كلمة السر».`;
  }
  if (inApp.isInApp) {
    return `Google تمنع تسجيل الدخول داخل متصفح ${inApp.name}. اضغط «نسخ الرابط» بالأسفل وافتح التطبيق في Safari أو Chrome لتسجيل الدخول مباشرة.`;
  }
  if (code === "auth/popup-blocked") {
    return "المتصفح حظر نافذة Google المنبثقة. اسمح بالنوافذ المنبثقة أو افتح التطبيق في Safari / Chrome ثم أعد المحاولة.";
  }
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "تم إغلاق نافذة تسجيل الدخول عبر Google قبل إتمام العملية. اضغط «المتابعة بحساب Google» لاختيار حسابك.";
  }
  if (code === "auth/network-request-failed") {
    return "تعذّر الاتصال بخدمة Google. تأكد من اتصالك بالإنترنت وحاول مرة أخرى.";
  }
  if (code === "auth/operation-not-allowed") {
    return "تسجيل الدخول بحساب Google غير مفعّل في إعدادات Firebase Authentication.";
  }
  if (code === "auth/user-disabled") {
    return "تم إيقاف هذا الحساب من الإدارة.";
  }
  if (code === "auth/too-many-requests") {
    return "تم إرسال محاولات دخول كثيرة متتالية. انتظر قليلاً ثم حاول مجدداً.";
  }
  if (code === "auth/web-storage-unsupported") {
    return "المتصفح يمنع حفظ الجلسة. افتح التطبيق في Safari أو Chrome العادي (ليس التصفح الخاص).";
  }
  return code
    ? `تعذّر إتمام تسجيل الدخول بحساب Google (${code}). جرّب فتح التطبيق في Safari أو Chrome ثم أعد المحاولة.`
    : "تعذّر إتمام تسجيل الدخول بحساب Google. جرّب فتح التطبيق في Safari أو Chrome ثم أعد المحاولة.";
}

function mapEmailAuthError(code: string): string {
  const host = typeof window !== "undefined" ? window.location.hostname : "";
  switch (code) {
    case "auth/invalid-email":
      return "صيغة البريد الإلكتروني غير صحيحة (مثال: name@gmail.com).";
    case "auth/unauthorized-domain":
      return `النطاق (${host || "الحالي"}) غير مضاف في Authorized domains. أضفه من: Firebase Console → Authentication → Settings → Authorized domains`;
    case "auth/user-not-found":
      return "لم يُعثر على كلمة مرور مسجّلة لهذا البريد. يمكنك «إنشاء حساب جديد» أو «الدخول عبر Google مباشرة».";
    case "auth/wrong-password":
      return "كلمة المرور غير مطابقة لهذا البريد. تحقق منها أو اضغط «استعادة كلمة السر» لتعيين كلمة جديدة.";
    case "auth/invalid-credential":
      return "البريد أو كلمة المرور غير مطابقة، أو أن البريد مسجّل عبر Google بدون كلمة مرور خاصة بالتطبيق. جرّب «الدخول عبر Google مباشرة» أو «استعادة كلمة السر».";
    case "auth/email-already-in-use":
      return "هذا البريد الإلكتروني مسجّل مسبقاً. يمكنك «تسجيل الدخول بهذا الحساب» أو «الدخول عبر Google مباشرة» أو «استعادة كلمة السر».";
    case "auth/account-exists-with-different-credential":
    case "auth/credential-already-in-use":
      return "هذا البريد الإلكتروني مسجّل بطريقة دخول أخرى (مثل Google). يمكنك «الدخول عبر Google مباشرة» أو «استعادة كلمة السر».";
    case "auth/weak-password":
      return "كلمة المرور قصيرة؛ استخدم 6 أحرف أو أرقام على الأقل.";
    case "auth/too-many-requests":
      return "تم إرسال محاولات كثيرة متتالية. انتظر قليلاً ثم أعد المحاولة.";
    case "auth/operation-not-allowed":
      return "خدمة الدخول بالبريد تتطلب التفعيل في Firebase Authentication أو المتابعة بحساب Google.";
    case "auth/network-request-failed":
      return "تعذّر الاتصال بالشبكة. تحقق من الإنترنت وحاول مجدداً.";
    case "auth/user-disabled":
      return "تم إيقاف هذا الحساب من الإدارة.";
    case "auth/internal-error":
      return "حدث خلل مؤقت في خدمة المصادقة. تأكد من الاتصال بالإنترنت وأعد المحاولة.";
    default:
      return code
        ? `تعذّر إتمام العملية (${code}). تحقق من البريد وكلمة المرور والاتصال بالإنترنت ثم حاول مجدداً.`
        : "تعذّر إتمام العملية. تحقق من البريد وكلمة المرور والاتصال بالإنترنت ثم حاول مجدداً.";
  }
}

function mapPhoneAuthError(code: string): string {
  const host = typeof window !== "undefined" ? window.location.hostname : "";
  switch (code) {
    case "auth/invalid-phone-number":
    case "auth/missing-phone-number":
      return "رقم الهاتف غير صالح. تأكد من اختيار رمز الدولة وكتابة الرقم بشكل صحيح.";
    case "auth/operation-not-allowed":
      return "التحقق برقم الهاتف غير مفعّل بعد في Firebase Authentication (فعّل Phone في Sign-in method).";
    case "auth/unauthorized-domain":
      return `النطاق (${host}) غير مضاف في Authorized domains داخل Firebase Authentication.`;
    case "auth/captcha-check-failed":
      return "فشل التحقق الأمني (reCAPTCHA). أعد المحاولة أو افتح التطبيق في Safari / Chrome.";
    case "auth/invalid-verification-code":
      return "رمز التحقق غير صحيح. تأكد من الأرقام الستة وحاول مجدداً.";
    case "auth/code-expired":
    case "auth/session-expired":
      return "انتهت صلاحية رمز التحقق. اطلب رمزاً جديداً الآن.";
    case "auth/too-many-requests":
    case "auth/quota-exceeded":
      return "تم تجاوز الحد المسموح لرسائل SMS حالياً. انتظر قليلاً أو ادخل عبر Google / البريد.";
    case "auth/network-request-failed":
      return "تعذّر الاتصال بالشبكة. تحقق من الإنترنت وأعد المحاولة.";
    default:
      return "تعذّر إتمام التحقق برقم الهاتف. تأكد من الرقم واتصالك ثم حاول مجدداً.";
  }
}

export interface AuthUser {
  id: string;
  email: string;
  phoneNumber?: string;
  provider?: "google" | "email" | "phone" | "guest";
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
  signInWithGoogle: (loginHint?: string) => Promise<string | null>;
  signInWithGoogleCredential: (idToken: string) => Promise<string | null>;
  signInWithEmail: (email: string, password: string) => Promise<string | null>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<string | null>;
  sendPasswordReset: (email: string) => Promise<string | null>;
  startPhoneAuth: (
    phoneE164: string,
    recaptchaContainerId: string,
  ) => Promise<{ confirmation: ConfirmationResult | null; error: string | null }>;
  confirmPhoneAuthCode: (
    confirmation: ConfirmationResult,
    code: string,
    displayName?: string,
  ) => Promise<string | null>;
  enterWithoutAccount: () => void;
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
const SESSION_GUEST_KEY = "nearfa-guest-session-v1";
const PROFILE_OVERRIDES_KEY = "nearfa-profile-overrides";
const LAST_GOOGLE_UID_KEY = "nearfa-last-google-uid";
const PROFILE_UPDATED_AT_KEY = "nearfa-profile-updated-at";
const AuthContext = createContext<AuthContextValue | null>(null);

function isGuestSessionFlagged(): boolean {
  try {
    return typeof sessionStorage !== "undefined" && sessionStorage.getItem(SESSION_GUEST_KEY) === "1";
  } catch {
    return false;
  }
}

function setGuestSessionFlagged(active: boolean) {
  try {
    if (typeof sessionStorage === "undefined") return;
    if (active) sessionStorage.setItem(SESSION_GUEST_KEY, "1");
    else sessionStorage.removeItem(SESSION_GUEST_KEY);
  } catch {
    // ignore
  }
}

function readStoredAuth(): { user: AuthUser | null; profile: UserProfile | null } {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      if (isGuestSessionFlagged()) {
        return {
          user: { id: "guest", email: "", provider: "guest" },
          profile: { name: "زائر nearfa" },
        };
      }
      return { user: null, profile: null };
    }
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

function mergeFirebaseUser(
  fbUser: FirebaseUser,
  preferredName?: string,
): {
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

  const hasPhoneProvider =
    Boolean(fbUser.phoneNumber) ||
    fbUser.providerData.some((p) => p?.providerId === "phone");
  const hasPasswordProvider = fbUser.providerData.some((p) => p?.providerId === "password");
  const hasGoogleProvider = fbUser.providerData.some((p) => p?.providerId === "google.com");

  const fallbackProvider =
    sameExistingUser?.user?.provider && sameExistingUser.user.provider !== "guest"
      ? sameExistingUser.user.provider
      : "email";
  const resolvedProvider: "google" | "email" | "phone" = hasGoogleProvider
    ? "google"
    : hasPasswordProvider
      ? "email"
      : hasPhoneProvider
        ? "phone"
        : fallbackProvider;

  const nextUser: AuthUser = {
    id: fbUser.uid,
    email:
      (hasCustomEmail && customEmail) ||
      fbUser.email ||
      fbUser.phoneNumber ||
      `${fbUser.uid}@nearfa.app`,
    ...(fbUser.phoneNumber ? { phoneNumber: fbUser.phoneNumber } : {}),
    provider: resolvedProvider,
    emailCustom: hasCustomEmail || undefined,
  };

  const cleanPreferred = preferredName?.trim();
  const nextProfile: UserProfile = {
    name:
      (hasCustomName && customName) ||
      cleanPreferred ||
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
      initialStored.user.id !== "learner@nearfa.app" &&
      initialStored.user.id !== "learner.google@gmail.com",
  );
  const [user, setUser] = useState<AuthUser | null>(() => (hasValidStored ? initialStored.user : null));
  const [profile, setProfile] = useState<UserProfile | null>(() =>
    hasValidStored ? initialStored.profile : null,
  );
  const isStoredFirebaseAccount = Boolean(
    hasValidStored &&
      initialStored.user &&
      initialStored.user.id !== "guest" &&
      !/^u_[a-zA-Z0-9_-]{8,78}$/.test(initialStored.user.id),
  );
  // Instant boot for guest/quick local sessions; for returning Firebase-backed users,
  // briefly wait for Firebase Auth persistence hydration so auth.currentUser is settled
  // before cloud queries and listeners run (eliminating startup permission-denied flashes).
  const [ready, setReady] = useState<boolean>(() =>
    hasValidStored ? !isStoredFirebaseAccount || !auth : false,
  );
  const signingOutRef = useRef(false);
  const pendingSignupNameRef = useRef<string | null>(null);
  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  const commitFirebaseUser = useCallback((fbUser: FirebaseUser, preferredName?: string) => {
    setGuestSessionFlagged(false);
    clearFirestorePermissionBlock("users_sync");
    clearFirestorePermissionBlock("developer_gifts");
    const { nextUser, nextProfile } = mergeFirebaseUser(fbUser, preferredName);
    setUser(nextUser);
    setProfile(nextProfile);
    writeStoredAuth(nextUser, nextProfile);
    emitAuthChanged();
    return { nextUser, nextProfile };
  }, []);

  useEffect(() => {
    if (
      hasValidStored &&
      initialStored.user &&
      /^u_[a-zA-Z0-9_-]{8,78}$/.test(initialStored.user.id)
    ) {
      void ensureQuickSessionToken({ uid: initialStored.user.id });
    }

    const readyFallbackTimer = window.setTimeout(() => {
      setReady(true);
    }, isStoredFirebaseAccount ? 900 : 1200);

    if (!auth) {
      setReady(true);
      return () => {
        window.clearTimeout(readyFallbackTimer);
      };
    }

    let cancelled = false;
    let shouldCheckRedirect = false;
    try {
      shouldCheckRedirect = sessionStorage.getItem(REDIRECT_TRIED_SESSION_KEY) === "1";
    } catch {
      shouldCheckRedirect = false;
    }
    let redirectDone = !shouldCheckRedirect;
    let authSettled = false;
    let pendingUnsubscribe: (() => void) | null = null;

    void (async () => {
      try {
        await authPersistenceReady;
        await setPersistence(auth, browserLocalPersistence).catch(() => {});
      } catch {
        // ignore persistence errors
      }

      if (cancelled) return;

      if (shouldCheckRedirect) {
        try {
          const res = await getRedirectResult(auth);
          try {
            sessionStorage.removeItem(REDIRECT_TRIED_SESSION_KEY);
          } catch {
            // ignore
          }
          if (res?.user && !signingOutRef.current && !cancelled) {
            try {
              sessionStorage.removeItem(REDIRECT_ERROR_SESSION_KEY);
            } catch {
              // ignore
            }
            commitFirebaseUser(res.user);
            void syncCloudProgressNow("google-signin").catch(() => false);
          }
        } catch (err) {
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
            const conflictEmail = extractAuthErrorEmail(err);
            dispatchPrefillEmail(conflictEmail);
            const msg = mapGoogleAuthError(code, conflictEmail);
            try {
              sessionStorage.setItem(REDIRECT_ERROR_SESSION_KEY, msg);
            } catch {
              // ignore
            }
            if (typeof window !== "undefined") {
              window.dispatchEvent(new CustomEvent("nearfa-google-redirect-error", { detail: msg }));
            }
          }
        } finally {
          redirectDone = true;
        }
      }

      try {
        await auth.authStateReady();
      } catch {
        // ignore
      } finally {
        authSettled = true;
      }

      if (cancelled) return;

      try {
        pendingUnsubscribe = onAuthStateChanged(auth, (fbUser: FirebaseUser | null) => {
          if (redirectDone && authSettled) {
            window.clearTimeout(readyFallbackTimer);
          }
          if (signingOutRef.current) {
            setReady(true);
            return;
          }
          if (fbUser && !fbUser.isAnonymous) {
            commitFirebaseUser(fbUser, pendingSignupNameRef.current || undefined);
            setReady(true);
          } else {
            const currentStored = readStoredAuth();
            const offline = typeof navigator !== "undefined" && navigator.onLine === false;
            if (
              redirectDone &&
              authSettled &&
              !offline &&
              currentStored.user &&
              currentStored.user.id !== "guest" &&
              !/^u_[a-zA-Z0-9_-]{8,78}$/.test(currentStored.user.id)
            ) {
              writeStoredAuth(null, null);
              setUser(null);
              setProfile(null);
            }
            if (redirectDone && authSettled) {
              setReady(true);
            }
          }
        });
      } catch {
        window.clearTimeout(readyFallbackTimer);
        setReady(true);
      }
    })();

    const onProfileRestored = (ev: Event) => {
      if (signingOutRef.current) return;
      const detail = (ev as CustomEvent<{ user?: AuthUser; profile?: UserProfile }>).detail;
      if (detail?.user && detail?.profile) {
        if (auth.currentUser && auth.currentUser.uid !== detail.user.id) {
          return;
        }
        setUser(detail.user);
        setProfile(detail.profile);
      } else {
        const latest = readStoredAuth();
        if (latest.user) {
          if (auth.currentUser && auth.currentUser.uid !== latest.user.id) {
            return;
          }
          setUser(latest.user);
          setProfile(latest.profile);
        }
      }
    };
    window.addEventListener(ACCOUNT_PROFILE_RESTORED_EVENT, onProfileRestored);

    return () => {
      cancelled = true;
      window.clearTimeout(readyFallbackTimer);
      window.removeEventListener(ACCOUNT_PROFILE_RESTORED_EVENT, onProfileRestored);
      pendingUnsubscribe?.();
    };
  }, [commitFirebaseUser]);

  const signInWithGoogleCredential = useCallback(
    async (idToken: string): Promise<string | null> => {
      if (!auth || !idToken) {
        return "خدمة تسجيل الدخول بحساب Google غير متاحة حالياً.";
      }
      try {
        await authPersistenceReady;
        const cred = GoogleAuthProvider.credential(idToken);
        const result = await signInWithCredential(auth, cred);
        commitFirebaseUser(result.user);
        await syncCloudProgressNow("google-signin").catch(() => false);
        return null;
      } catch (err) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: unknown }).code)
            : "";
        const conflictEmail = extractAuthErrorEmail(err);
        dispatchPrefillEmail(conflictEmail);
        return mapGoogleAuthError(code, conflictEmail);
      }
    },
    [commitFirebaseUser],
  );

  const signInWithGoogle = useCallback(
    async (loginHint?: string): Promise<string | null> => {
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

      await authPersistenceReady;

      const provider = buildGoogleProvider(loginHint);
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
          await signInWithRedirect(auth, provider);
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
          const conflictEmail = extractAuthErrorEmail(redirErr);
          dispatchPrefillEmail(conflictEmail);
          return mapGoogleAuthError(redirCode, conflictEmail);
        }
      };

      const popupStartedAt = Date.now();
      try {
        const result = await signInWithPopup(auth, provider);
        try {
          sessionStorage.removeItem(REDIRECT_TRIED_SESSION_KEY);
        } catch {
          // ignore
        }
        commitFirebaseUser(result.user);
        await syncCloudProgressNow("google-signin").catch(() => false);
        return null;
      } catch (err) {
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: unknown }).code)
            : "";
        const instantClose = Date.now() - popupStartedAt < 750;
        if (
          isTopWindow &&
          !redirectTried &&
          (code === "auth/popup-blocked" ||
            code === "auth/operation-not-supported-in-this-environment" ||
            code === "auth/cancelled-popup-request" ||
            (mobile && instantClose && code === "auth/popup-closed-by-user"))
        ) {
          return await tryRedirect();
        }
        const conflictEmail = extractAuthErrorEmail(err);
        dispatchPrefillEmail(conflictEmail);
        return mapGoogleAuthError(code, conflictEmail);
      }
    },
    [commitFirebaseUser],
  );

  const commitExpressEmailAccount = useCallback(
    async (data: {
      uid: string;
      email: string;
      name: string;
      token: string;
      expiresAt?: number;
    }) => {
      setGuestSessionFlagged(false);
      try {
        localStorage.setItem(QUICK_UID_KEY, data.uid);
      } catch {
        // ignore
      }
      cacheVerifiedQuickToken(
        data.uid,
        data.token,
        Number(data.expiresAt) || Date.now() + 24 * 60 * 60 * 1000,
      );
      const nextUser: AuthUser = {
        id: data.uid,
        email: data.email,
        provider: "email",
      };
      const existingOv = readProfileOverride(data.uid);
      const nextProfile: UserProfile = {
        name: existingOv?.name || data.name || "متعلّم nearfa",
        avatarSrc: existingOv?.avatarSrc,
        coverSrc: existingOv?.coverSrc === null ? undefined : existingOv?.coverSrc,
        avatarCustom: existingOv?.avatarCustom,
        nameCustom: existingOv?.nameCustom,
      };
      writeStoredAuth(nextUser, nextProfile);
      setUser(nextUser);
      setProfile(nextProfile);
      emitAuthChanged();
      await syncCloudProgressNow("email-password").catch(() => false);
    },
    [],
  );

  const buildPasswordCandidates = (rawPassword: string): string[] => {
    const rawStripped = stripInvisibleChars(rawPassword || "");
    const trimmedStripped = rawStripped.trim();
    const asciiTrimmed = toAsciiDigits(trimmedStripped);
    const asciiRaw = toAsciiDigits(rawStripped);
    return Array.from(
      new Set(
        [rawPassword, rawStripped, asciiRaw, trimmedStripped, asciiTrimmed].filter(
          (c) => typeof c === "string" && c.length >= 6,
        ),
      ),
    );
  };

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      const cleanEmail = normalizeEmailInput(email);
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return "أدخل بريداً إلكترونياً صحيحاً (مثال: name@gmail.com).";
      }

      const candidates = buildPasswordCandidates(password);
      if (candidates.length === 0) {
        return "أدخل كلمة مرور مكونة من 6 أحرف على الأقل.";
      }

      let lastFirebaseCode = "";
      if (auth) {
        await authPersistenceReady;
        for (const candidatePwd of candidates) {
          try {
            const res = await signInWithEmailAndPassword(auth, cleanEmail, candidatePwd);
            commitFirebaseUser(res.user);
            await syncCloudProgressNow("email-password").catch(() => false);
            return null;
          } catch (err) {
            const code =
              typeof err === "object" && err !== null && "code" in err
                ? String((err as { code?: unknown }).code)
                : "";
            lastFirebaseCode = code;
            const isCredentialRetryable =
              code === "auth/invalid-credential" ||
              code === "auth/wrong-password" ||
              code === "auth/user-not-found";
            if (!isCredentialRetryable) {
              break;
            }
          }
        }
      }

      const canTryExpressServer =
        !auth ||
        lastFirebaseCode === "auth/invalid-credential" ||
        lastFirebaseCode === "auth/wrong-password" ||
        lastFirebaseCode === "auth/user-not-found" ||
        lastFirebaseCode === "auth/operation-not-allowed" ||
        lastFirebaseCode === "auth/network-request-failed" ||
        lastFirebaseCode === "auth/too-many-requests" ||
        lastFirebaseCode === "auth/internal-error";

      let serverCode = "";
      let serverError = "";
      if (canTryExpressServer && typeof fetch === "function") {
        for (const candidatePwd of candidates) {
          const controller = new AbortController();
          const timer = window.setTimeout(() => controller.abort(), 2500);
          try {
            const res = await fetch("/api/auth/email/login", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                email: cleanEmail,
                password: candidatePwd,
                deviceProof: getDeviceQuickProof(),
              }),
              signal: controller.signal,
            });
            const ct = res.headers.get("content-type") || "";
            if (ct.includes("application/json")) {
              const data = (await res.json()) as {
                ok?: boolean;
                uid?: string;
                email?: string;
                name?: string;
                token?: string;
                expiresAt?: number;
                code?: string;
                error?: string;
              };
              if (res.ok && data?.uid && data.token) {
                await commitExpressEmailAccount({
                  uid: data.uid,
                  email: data.email || cleanEmail,
                  name: data.name || cleanEmail.split("@")[0] || "متعلّم nearfa",
                  token: data.token,
                  expiresAt: data.expiresAt,
                });
                return null;
              }
              serverCode = data.code || "";
              serverError = data.error || "";
              if (serverCode === "RATE_LIMITED" || serverCode === "INVALID_EMAIL") {
                return serverError;
              }
              if (serverCode === "EMAIL_NOT_FOUND") {
                break;
              }
            }
          } catch {
            break;
          } finally {
            window.clearTimeout(timer);
          }
        }
      }

      if (serverCode === "WRONG_PASSWORD") {
        return serverError || "كلمة المرور غير مطابقة لهذا البريد. تحقق منها أو اضغط «استعادة كلمة السر» بالأسفل.";
      }

      if (lastFirebaseCode) {
        return mapEmailAuthError(lastFirebaseCode);
      }

      if (!auth) {
        return serverError || "تعذّر تسجيل الدخول حالياً. تأكد من اتصالك بالإنترنت ثم حاول مجدداً.";
      }
      return mapEmailAuthError(lastFirebaseCode);
    },
    [commitExpressEmailAccount, commitFirebaseUser],
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string): Promise<string | null> => {
      const cleanEmail = normalizeEmailInput(email);
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
        return "أدخل بريداً إلكترونياً صحيحاً (مثل name@gmail.com).";
      }

      const rawName = stripInvisibleChars(name || "").trim().slice(0, 40);
      const fallbackName =
        cleanEmail.split("@")[0]?.replace(/[._-]+/g, " ").trim().slice(0, 40) || "متعلّم nearfa";
      const cleanName = rawName.length >= 2 ? rawName : fallbackName;

      const candidates = buildPasswordCandidates(password);
      const cleanPassword = candidates[0] || "";
      if (cleanPassword.length < 6) {
        return "كلمة المرور يجب أن تتكون من 6 أحرف أو أرقام على الأقل.";
      }
      if (cleanPassword.length > 72) {
        return "كلمة المرور طويلة جداً (72 حرفاً كحد أقصى).";
      }

      let firebaseCode = "";
      if (auth) {
        await authPersistenceReady;
        pendingSignupNameRef.current = cleanName;
        try {
          const res = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPassword);
          await updateProfile(res.user, { displayName: cleanName }).catch(() => {});
          writeProfileOverride(res.user.uid, {
            name: cleanName,
            email: res.user.email || cleanEmail,
            nameCustom: Boolean(rawName.length >= 2),
          });
          markProfileChangesDirty();
          commitFirebaseUser(res.user, cleanName);
          await syncCloudProgressNow("email-signup").catch(() => false);
          return null;
        } catch (err) {
          firebaseCode =
            typeof err === "object" && err !== null && "code" in err
              ? String((err as { code?: unknown }).code)
              : "";

          // If this email already exists and password matches, sign them straight in seamlessly!
          if (firebaseCode === "auth/email-already-in-use") {
            for (const candidatePwd of candidates) {
              try {
                const signInRes = await signInWithEmailAndPassword(auth, cleanEmail, candidatePwd);
                commitFirebaseUser(signInRes.user);
                await syncCloudProgressNow("email-password").catch(() => false);
                return null;
              } catch {
                // try next password variant or show explicit login/google/reset options
              }
            }
          }
        } finally {
          pendingSignupNameRef.current = null;
        }
      }

      const canFallbackToExpress =
        !auth ||
        firebaseCode === "auth/operation-not-allowed" ||
        firebaseCode === "auth/network-request-failed" ||
        firebaseCode === "auth/internal-error" ||
        firebaseCode === "auth/too-many-requests" ||
        firebaseCode === "auth/email-already-in-use";

      if (canFallbackToExpress && typeof fetch === "function") {
        const endpoint =
          firebaseCode === "auth/email-already-in-use"
            ? "/api/auth/email/login"
            : "/api/auth/email/register";
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 3000);
        try {
          const res = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: cleanName,
              email: cleanEmail,
              password: cleanPassword,
              deviceProof: getDeviceQuickProof(),
            }),
            signal: controller.signal,
          });
          const ct = res.headers.get("content-type") || "";
          if (ct.includes("application/json")) {
            const data = (await res.json()) as {
              ok?: boolean;
              uid?: string;
              email?: string;
              name?: string;
              token?: string;
              expiresAt?: number;
              error?: string;
            };
            if (res.ok && data?.uid && data.token) {
              await commitExpressEmailAccount({
                uid: data.uid,
                email: data.email || cleanEmail,
                name: data.name || cleanName,
                token: data.token,
                expiresAt: data.expiresAt,
              });
              return null;
            }
            if (firebaseCode !== "auth/email-already-in-use" && data?.error) {
              return data.error;
            }
          }
        } catch {
          // Express unreachable — fall through to Firebase error below
        } finally {
          window.clearTimeout(timer);
        }
      }

      if (firebaseCode === "auth/email-already-in-use") {
        return mapEmailAuthError("auth/email-already-in-use");
      }

      if (!auth) {
        return "خدمة إنشاء الحساب غير متاحة حالياً. تأكد من الإنترنت وحاول مجدداً.";
      }
      return mapEmailAuthError(firebaseCode);
    },
    [commitExpressEmailAccount, commitFirebaseUser],
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<string | null> => {
    if (!auth) return "خدمة استعادة كلمة المرور غير متاحة حالياً.";
    const cleanEmail = normalizeEmailInput(email);
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return "أدخل البريد الإلكتروني المرتبط بحسابك أولاً.";
    }
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      return null;
    } catch (err) {
      const code =
        typeof err === "object" && err !== null && "code" in err
          ? String((err as { code?: unknown }).code)
          : "";
      return mapEmailAuthError(code);
    }
  }, []);

  const clearRecaptcha = useCallback((containerId?: string) => {
    try {
      recaptchaRef.current?.clear();
    } catch {
      // ignore
    }
    recaptchaRef.current = null;
    if (containerId && typeof document !== "undefined") {
      const el = document.getElementById(containerId);
      if (el) el.innerHTML = "";
    }
  }, []);

  const startPhoneAuth = useCallback(
    async (
      phoneE164: string,
      recaptchaContainerId: string,
    ): Promise<{ confirmation: ConfirmationResult | null; error: string | null }> => {
      if (!auth) {
        return { confirmation: null, error: "خدمة التحقق بالهاتف غير متاحة حالياً." };
      }
      if (!/^\+[1-9]\d{7,14}$/.test(phoneE164)) {
        return { confirmation: null, error: "أدخل رقم هاتف دولي صحيح." };
      }
      clearRecaptcha(recaptchaContainerId);
      try {
        const verifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
          size: "invisible",
          callback: () => {},
          "expired-callback": () => {
            clearRecaptcha(recaptchaContainerId);
          },
        });
        recaptchaRef.current = verifier;
        await verifier.render();
        const confirmation = await signInWithPhoneNumber(auth, phoneE164, verifier);
        return { confirmation, error: null };
      } catch (err) {
        clearRecaptcha(recaptchaContainerId);
        const code =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: unknown }).code)
            : "";
        return { confirmation: null, error: mapPhoneAuthError(code) };
      }
    },
    [clearRecaptcha],
  );

  const confirmPhoneAuthCode = useCallback(
    async (
      confirmation: ConfirmationResult,
      code: string,
      displayName?: string,
    ): Promise<string | null> => {
      const cleanCode = toAsciiDigits(code).replace(/\D+/g, "");
      if (cleanCode.length < 4 || cleanCode.length > 8) {
        return "أدخل رمز التحقق المرسل برسالة SMS (6 أرقام).";
      }
      try {
        const res = await confirmation.confirm(cleanCode);
        const cleanName = displayName?.trim().slice(0, 40);
        if (cleanName) {
          await updateProfile(res.user, { displayName: cleanName }).catch(() => {});
          writeProfileOverride(res.user.uid, {
            name: cleanName,
            nameCustom: true,
          });
        }
        commitFirebaseUser(res.user, cleanName);
        clearRecaptcha("nearfa-phone-recaptcha");
        return null;
      } catch (err) {
        const errCode =
          typeof err === "object" && err !== null && "code" in err
            ? String((err as { code?: unknown }).code)
            : "";
        return mapPhoneAuthError(errCode);
      }
    },
    [clearRecaptcha, commitFirebaseUser],
  );

  const enterWithoutAccount = useCallback(() => {
    setGuestSessionFlagged(true);
    writeStoredAuth(null, null);
    const guestUser: AuthUser = { id: "guest", email: "", provider: "guest" };
    const guestProfile: UserProfile = { name: "زائر nearfa" };
    setUser(guestUser);
    setProfile(guestProfile);
    setReady(true);
    emitAuthChanged();
  }, []);

  const signOut = useCallback(async () => {
    signingOutRef.current = true;
    setGuestSessionFlagged(false);
    clearRecaptcha("nearfa-phone-recaptcha");
    try {
      cancelPendingCloudSyncAndBumpEpoch();

      if (auth?.currentUser) {
        await flushCloudProgressBeforeSignOut(1500).catch(() => {});
      }

      try {
        if (auth) {
          await Promise.race([
            fbSignOut(auth),
            new Promise<void>((resolve) => setTimeout(resolve, 2500)),
          ]);
        }
      } catch {
        // ignore
      }

      cancelPendingCloudSyncAndBumpEpoch();

      try {
        const storedQuick = readStoredAuth().user;
        const quickUid =
          storedQuick && /^u_[a-zA-Z0-9_-]{8,78}$/.test(storedQuick.id)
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
  }, [clearRecaptcha]);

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
        email: email?.trim() || "حساب خاص",
        provider: "email",
      };
      const trimmedName = name.trim().slice(0, 40);
      if (!trimmedName) throw new Error("اكتب اسمك");

      let avatarSrc = profile?.avatarSrc;
      let avatarCustom = Boolean(profile?.avatarCustom || isCustomDataAvatar(avatarSrc));
      if (avatarFile) {
        avatarSrc = await compressImageToDataUrl(avatarFile, 340, 340, 0.8);
        if (avatarSrc.length > 140_000) {
          avatarSrc = await compressImageToDataUrl(avatarFile, 220, 220, 0.65);
        }
        if (avatarSrc.length > 145_000) {
          avatarSrc = await compressImageToDataUrl(avatarFile, 160, 160, 0.55);
        }
        avatarCustom = true;
      }

      let coverSrc = clearCover ? undefined : profile?.coverSrc;
      if (coverFile) {
        coverSrc = await compressImageToDataUrl(coverFile, 900, 500, 0.76);
        if (coverSrc.length > 310_000) {
          coverSrc = await compressImageToDataUrl(coverFile, 640, 360, 0.62);
        }
        if (coverSrc.length > 320_000) {
          coverSrc = await compressImageToDataUrl(coverFile, 480, 270, 0.55);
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
          nextProfile.avatarSrc = await compressImageToDataUrl(avatarFile, 180, 180, 0.58);
        }
        if (coverFile) {
          nextProfile.coverSrc = await compressImageToDataUrl(coverFile, 500, 280, 0.55);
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

      markProfileChangesDirty();
      setUser(nextUser);
      setProfile(nextProfile);
      emitAuthChanged();
      await Promise.race([
        syncCloudProgressNow("profile-save").catch(() => false),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 5000)),
      ]);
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
        signInWithGoogleCredential,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        startPhoneAuth,
        confirmPhoneAuthCode,
        enterWithoutAccount,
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
