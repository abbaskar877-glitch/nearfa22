import { ACTIVE_FIREBASE_CONFIG } from "./permanentBackend";

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (res: { credential?: string; select_by?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
            context?: "signin" | "signup" | "use";
            itp_support?: boolean;
            use_fedcm_for_prompt?: boolean;
            use_fedcm_for_button?: boolean;
            login_hint?: string;
          }) => void;
          prompt: (
            listener?: (notification: {
              isNotDisplayed?: () => boolean;
              isSkippedMoment?: () => boolean;
              isDismissedMoment?: () => boolean;
              getNotDisplayedReason?: () => string;
              getSkippedReason?: () => string;
              getDismissedReason?: () => string;
            }) => void,
          ) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              type?: "standard" | "icon";
              theme?: "outline" | "filled_blue" | "filled_black";
              size?: "large" | "medium" | "small";
              text?: "signin_with" | "signup_with" | "continue_with" | "signin";
              shape?: "rectangular" | "pill" | "circle" | "square";
              logo_alignment?: "left" | "center";
              width?: number;
              locale?: string;
            },
          ) => void;
          cancel?: () => void;
        };
      };
    };
  }
}

export interface SavedDeviceGoogleHint {
  email: string;
  name?: string;
  avatarSrc?: string;
  provider: "google" | "email";
  lastUsedAt: number;
}

const DEVICE_ACCOUNT_HINTS_KEY = "nearfa-device-account-hints-v1";
const GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

let gsiLoadPromise: Promise<boolean> | null = null;
let activeGsiCallback: ((credential: string) => void) | null = null;
let initializedClientId: string | null = null;
let initializedLoginHint: string | undefined;
let gsiOriginUnsupported = false;

export function isGsiOriginUnsupported(): boolean {
  return gsiOriginUnsupported;
}

export function markGsiOriginUnsupported(): void {
  gsiOriginUnsupported = true;
}

export function getGoogleOAuthClientId(): string {
  return (ACTIVE_FIREBASE_CONFIG?.oAuthClientId || "").trim();
}

export function readSavedDeviceAccountHints(): SavedDeviceGoogleHint[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(DEVICE_ACCOUNT_HINTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SavedDeviceGoogleHint =>
          Boolean(
            item &&
              typeof item === "object" &&
              typeof (item as SavedDeviceGoogleHint).email === "string" &&
              (item as SavedDeviceGoogleHint).email.includes("@"),
          ),
      )
      .sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0))
      .slice(0, 4);
  } catch {
    return [];
  }
}

export function rememberDeviceAccountHint(hint: Omit<SavedDeviceGoogleHint, "lastUsedAt">): void {
  if (typeof window === "undefined") return;
  const cleanEmail = (hint.email || "").trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes("@") || cleanEmail.endsWith("@nearfa.app")) {
    return;
  }
  try {
    const existing = readSavedDeviceAccountHints().filter(
      (item) => item.email.toLowerCase() !== cleanEmail,
    );
    const next: SavedDeviceGoogleHint[] = [
      {
        email: cleanEmail,
        name: hint.name?.trim().slice(0, 40) || undefined,
        avatarSrc:
          hint.avatarSrc && hint.avatarSrc.length < 2000 && !hint.avatarSrc.startsWith("data:")
            ? hint.avatarSrc
            : undefined,
        provider: hint.provider,
        lastUsedAt: Date.now(),
      },
      ...existing,
    ].slice(0, 4);
    localStorage.setItem(DEVICE_ACCOUNT_HINTS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

export function loadGoogleIdentityScript(): Promise<boolean> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.resolve(false);
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(true);
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GSI_SCRIPT_SRC}"]`,
    );
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve(true);
        return;
      }
      existing.addEventListener("load", () => resolve(Boolean(window.google?.accounts?.id)), {
        once: true,
      });
      existing.addEventListener("error", () => resolve(false), { once: true });
      window.setTimeout(() => resolve(Boolean(window.google?.accounts?.id)), 3500);
      return;
    }

    const script = document.createElement("script");
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean(window.google?.accounts?.id));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
    window.setTimeout(() => resolve(Boolean(window.google?.accounts?.id)), 4000);
  });

  return gsiLoadPromise;
}

export async function initGoogleIdentityPicker(params: {
  onCredential: (credential: string) => void;
  loginHint?: string;
}): Promise<boolean> {
  const clientId = getGoogleOAuthClientId();
  if (!clientId || gsiOriginUnsupported) return false;

  const loaded = await loadGoogleIdentityScript();
  const gsi = window.google?.accounts?.id;
  if (!loaded || !gsi) return false;

  activeGsiCallback = params.onCredential;
  const cleanHint = params.loginHint?.trim() || undefined;
  if (initializedClientId !== clientId || initializedLoginHint !== cleanHint) {
    try {
      gsi.initialize({
        client_id: clientId,
        callback: (res) => {
          if (res?.credential && activeGsiCallback) {
            activeGsiCallback(res.credential);
          }
        },
        auto_select: false,
        cancel_on_tap_outside: true,
        context: "signin",
        itp_support: true,
        use_fedcm_for_prompt: false,
        use_fedcm_for_button: false,
        ...(cleanHint ? { login_hint: cleanHint } : {}),
      });
      initializedClientId = clientId;
      initializedLoginHint = cleanHint;
    } catch {
      return false;
    }
  }
  return true;
}

export function promptGoogleOneTapPicker(): Promise<{
  shown: boolean;
  reason?: string;
}> {
  const gsi = window.google?.accounts?.id;
  if (!gsi || gsiOriginUnsupported) {
    return Promise.resolve({ shown: false, reason: "unavailable" });
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (shown: boolean, reason?: string) => {
      if (settled) return;
      settled = true;
      resolve({ shown, reason });
    };

    const timer = window.setTimeout(() => finish(true), 1200);
    try {
      gsi.prompt((notification) => {
        window.clearTimeout(timer);
        if (notification?.isNotDisplayed?.()) {
          const reason = notification.getNotDisplayedReason?.() || "not_displayed";
          if (reason === "unregistered_origin" || reason === "invalid_client") {
            gsiOriginUnsupported = true;
          }
          finish(false, reason);
          return;
        }
        if (notification?.isSkippedMoment?.()) {
          finish(false, notification.getSkippedReason?.() || "skipped");
          return;
        }
        finish(true);
      });
    } catch {
      window.clearTimeout(timer);
      finish(false, "error");
    }
  });
}

export function renderGooglePersonalizedButton(
  container: HTMLElement,
  options: { width?: number; locale?: string },
): boolean {
  const gsi = window.google?.accounts?.id;
  if (!gsi || gsiOriginUnsupported) return false;
  try {
    container.innerHTML = "";
    gsi.renderButton(container, {
      type: "standard",
      theme: "outline",
      size: "large",
      text: "continue_with",
      shape: "pill",
      logo_alignment: "center",
      width: Math.min(400, Math.max(240, Math.floor(options.width || 340))),
      locale: options.locale || "ar",
    });
    return true;
  } catch {
    return false;
  }
}
