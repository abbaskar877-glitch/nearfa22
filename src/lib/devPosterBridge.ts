export interface DevPosterPayload {
  text: string;
  meaning?: string;
  pronunciation?: string;
  lang?: string;
  focusWord?: string;
  header?: string;
}

export const OPEN_DEV_POSTER_EVENT = "nearfa-open-dev-poster";

let pendingDevPosterPayload: DevPosterPayload | null = null;

export function openDevPosterStudio(payload: DevPosterPayload) {
  pendingDevPosterPayload = payload;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent<DevPosterPayload>(OPEN_DEV_POSTER_EVENT, { detail: payload }));
  }
}

export function consumePendingDevPosterPayload(): DevPosterPayload | null {
  const cur = pendingDevPosterPayload;
  pendingDevPosterPayload = null;
  return cur;
}
