import React from "react";
import { cn } from "../lib/utils";

export type Icon3DName =
  | "home"
  | "stories"
  | "path"
  | "vocab"
  | "settings"
  | "oxford"
  | "level-zero"
  | "placement"
  | "roleplay"
  | "idioms"
  | "sentence-builder"
  | "confusables"
  | "places"
  | "survival"
  | "cartoons"
  | "listening"
  | "review"
  | "spelling"
  | "dictation"
  | "anatomy"
  | "specialties"
  | "kids"
  | "school"
  | "nir-pass"
  | "top-300"
  | "events"
  | "notebook"
  | "path-vocab"
  | "write-story"
  | "guide"
  | "verbs-lab"
  | "pen"
  | "flame"
  | "zap"
  | "bulb"
  | "ai-coach"
  | "translate"
  | "ni-na-chat"
  | "ni-na-call"
  | "sliders";

type EnamelPalette = {
  top: string;
  mid: string;
  bottom: string;
  lip: string;
  rim: string;
};

const PALETTES = {
  gold: {
    top: "#4C3711",
    mid: "#2D210B",
    bottom: "#191206",
    lip: "#0C0903",
    rim: "rgba(251, 191, 36, 0.42)",
  },
  sapphire: {
    top: "#16355E",
    mid: "#0E2340",
    bottom: "#081427",
    lip: "#040A14",
    rim: "rgba(96, 165, 250, 0.4)",
  },
  emerald: {
    top: "#124234",
    mid: "#0B2B22",
    bottom: "#061914",
    lip: "#030D0A",
    rim: "rgba(52, 211, 153, 0.38)",
  },
  coral: {
    top: "#4F261A",
    mid: "#301710",
    bottom: "#1A0C08",
    lip: "#0E0604",
    rim: "rgba(251, 146, 60, 0.42)",
  },
  crimson: {
    top: "#4F1D2C",
    mid: "#31121B",
    bottom: "#1B090F",
    lip: "#0D0407",
    rim: "rgba(251, 113, 133, 0.4)",
  },
  slate: {
    top: "#2E3B52",
    mid: "#1B2435",
    bottom: "#0F1521",
    lip: "#070B12",
    rim: "rgba(203, 213, 225, 0.34)",
  },
  teal: {
    top: "#13424A",
    mid: "#0B2930",
    bottom: "#06171B",
    lip: "#030B0E",
    rim: "rgba(45, 212, 191, 0.38)",
  },
  indigo: {
    top: "#242A5E",
    mid: "#161B3D",
    bottom: "#0C0F24",
    lip: "#060714",
    rim: "rgba(129, 140, 248, 0.4)",
  },
} as const satisfies Record<string, EnamelPalette>;

export type Icon3DTone = keyof typeof PALETTES;

const DEFAULT_TONE: Record<Icon3DName, Icon3DTone> = {
  home: "sapphire",
  stories: "coral",
  path: "emerald",
  vocab: "sapphire",
  settings: "slate",
  oxford: "gold",
  "level-zero": "emerald",
  placement: "gold",
  roleplay: "sapphire",
  idioms: "coral",
  "sentence-builder": "gold",
  confusables: "slate",
  places: "teal",
  survival: "coral",
  cartoons: "crimson",
  listening: "sapphire",
  review: "gold",
  spelling: "sapphire",
  dictation: "slate",
  anatomy: "slate",
  specialties: "teal",
  kids: "coral",
  school: "gold",
  "nir-pass": "gold",
  "top-300": "gold",
  events: "crimson",
  notebook: "sapphire",
  "path-vocab": "indigo",
  "write-story": "emerald",
  guide: "gold",
  "verbs-lab": "coral",
  pen: "sapphire",
  flame: "coral",
  zap: "gold",
  bulb: "gold",
  "ai-coach": "emerald",
  translate: "gold",
  "ni-na-chat": "sapphire",
  "ni-na-call": "indigo",
  sliders: "slate",
};

/**
 * Pure vector sculpted 3D icons — multi-stop gradients + layered bevels,
 * ZERO SVG Gaussian blur / drop-shadow filters so 30+ icons render in <0.2ms.
 */
function SculptedGlyph({ name }: { name: Icon3DName }) {
  switch (name) {
    case "home":
      return (
        <>
          <defs>
            <linearGradient id="i3-hm-roof" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <linearGradient id="i3-hm-wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
          </defs>
          <path d="M9 17.5V27.5C9 29.2 10.3 30.5 12 30.5H24C25.7 30.5 27 29.2 27 27.5V17.5L18 10.5L9 17.5Z" fill="#1E293B" opacity="0.55" transform="translate(0 1.6)" />
          <path d="M9 16.5V27C9 28.6 10.3 30 12 30H24C25.7 30 27 28.6 27 27V16.5L18 9.8L9 16.5Z" fill="url(#i3-hm-wall)" />
          <rect x="15" y="21" width="6" height="9" rx="2.5" fill="#1E3A5F" />
          <circle cx="19.3" cy="25.6" r="0.9" fill="#FDE68A" />
          <path d="M5.5 17.8L16.5 8.5C17.4 7.7 18.6 7.7 19.5 8.5L30.5 17.8C31.3 18.5 30.8 19.8 29.7 19.8H27L18 12.1L9 19.8H6.3C5.2 19.8 4.7 18.5 5.5 17.8Z" fill="url(#i3-hm-roof)" />
          <path d="M7.5 17.2L16.7 9.6C17.5 9 18.5 9 19.3 9.6" stroke="#FEF9C3" strokeWidth="1.2" strokeLinecap="round" opacity="0.85" />
        </>
      );

    case "stories":
    case "oxford":
      return (
        <>
          <defs>
            <linearGradient id="i3-bk-cov" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={name === "oxford" ? "#34D399" : "#FB923C"} />
              <stop offset="60%" stopColor={name === "oxford" ? "#059669" : "#EA580C"} />
              <stop offset="100%" stopColor={name === "oxford" ? "#064E3B" : "#9A3412"} />
            </linearGradient>
            <linearGradient id="i3-bk-pg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
          </defs>
          <rect x="6" y="7.5" width="22" height="23.5" rx="4" fill="#0F172A" opacity="0.45" transform="translate(1 1.5)" />
          <rect x="6.5" y="7" width="22.5" height="23" rx="3.8" fill="url(#i3-bk-cov)" />
          <rect x="9.5" y="9" width="18" height="19" rx="2.2" fill="url(#i3-bk-pg)" />
          <rect x="11.5" y="6.5" width="17.5" height="22" rx="3.2" fill="url(#i3-bk-cov)" />
          <rect x="11.5" y="6.5" width="3.8" height="22" rx="1.6" fill="#000000" opacity="0.22" />
          <path d="M22 6.5V16L24 14.3L26 16V6.5H22Z" fill="#FDE68A" />
          <rect x="17" y="18.2" width="9" height="2" rx="1" fill="#FEF3C7" opacity="0.92" />
          <rect x="17" y="21.8" width="6.2" height="1.8" rx="0.9" fill="#FEF3C7" opacity="0.65" />
          <path d="M13 8.2H27" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.5" />
        </>
      );

    case "path":
      return (
        <>
          <defs>
            <linearGradient id="i3-pt-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="55%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
            <linearGradient id="i3-pt-pin" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <path d="M5 12L13 8.5L23 12L31 8.5V25.5L23 29L13 25.5L5 29V12Z" fill="#052E16" opacity="0.55" transform="translate(0 1.6)" />
          <path d="M5 11.2L13 7.8L23 11.2L31 7.8V24.8L23 28.2L13 24.8L5 28.2V11.2Z" fill="url(#i3-pt-g)" />
          <path d="M13 7.8L23 11.2V28.2L13 24.8V7.8Z" fill="#064E3B" opacity="0.28" />
          <path d="M9.5 22C12 17 17 18.5 20.5 14" stroke="#ECFDF5" strokeWidth="2" strokeLinecap="round" strokeDasharray="2.5 2.5" opacity="0.9" />
          <circle cx="22.8" cy="11.5" r="4.6" fill="url(#i3-pt-pin)" />
          <circle cx="22.8" cy="11.5" r="1.9" fill="#FFFBEB" />
        </>
      );

    case "vocab":
    case "path-vocab":
      return (
        <>
          <defs>
            <linearGradient id="i3-vc-b" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <linearGradient id="i3-vc-f" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
          </defs>
          <rect x="11" y="6" width="18.5" height="21" rx="4" transform="rotate(9 11 6)" fill="url(#i3-vc-b)" opacity="0.92" />
          <rect x="6" y="10.5" width="19" height="21" rx="4" fill="#0F172A" opacity="0.4" transform="translate(0 1.4)" />
          <rect x="6" y="9.5" width="19" height="21" rx="4" fill="url(#i3-vc-f)" />
          <rect x="9.5" y="14.5" width="12" height="2.4" rx="1.2" fill="#2563EB" />
          <rect x="9.5" y="19.2" width="9" height="2.1" rx="1.05" fill="#64748B" opacity="0.65" />
          <rect x="9.5" y="23.4" width="6.5" height="2.1" rx="1.05" fill="#64748B" opacity="0.42" />
        </>
      );

    case "settings":
    case "sliders":
      return (
        <>
          <defs>
            <linearGradient id="i3-st-m" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="50%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <linearGradient id="i3-st-c" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <circle cx="18" cy="19.4" r="10.5" fill="#020617" opacity="0.45" />
          <path d="M18 6.5L20.5 9.2L24.2 8.4L25.4 12L29 13.2L28.2 16.9L30.8 19.4L28.2 21.9L29 25.6L25.4 26.8L24.2 30.4L20.5 29.6L18 32.3L15.5 29.6L11.8 30.4L10.6 26.8L7 25.6L7.8 21.9L5.2 19.4L7.8 16.9L7 13.2L10.6 12L11.8 8.4L15.5 9.2L18 6.5Z" fill="url(#i3-st-m)" transform="translate(0 -1.4)" />
          <circle cx="18" cy="18" r="5.5" fill="#0F172A" opacity="0.72" />
          <circle cx="18" cy="18" r="3.4" fill="url(#i3-st-c)" />
        </>
      );

    case "level-zero":
      return (
        <>
          <defs>
            <linearGradient id="i3-lz-t" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <linearGradient id="i3-lz-l" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#065F46" />
            </linearGradient>
            <linearGradient id="i3-lz-r" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>
          <path d="M18 5L30.5 11.8L18 18.6L5.5 11.8L18 5Z" fill="url(#i3-lz-t)" />
          <path d="M5.5 11.8L18 18.6V31L5.5 24.2V11.8Z" fill="url(#i3-lz-l)" />
          <path d="M30.5 11.8L18 18.6V31L30.5 24.2V11.8Z" fill="url(#i3-lz-r)" />
          <path d="M15.2 13.8L18 9L20.8 13.8M16.2 12.2H19.8" stroke="#ECFDF5" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );

    case "placement":
    case "guide":
      return (
        <>
          <defs>
            <linearGradient id="i3-cp-r" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
            <radialGradient id="i3-cp-f" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#090F1D" />
            </radialGradient>
          </defs>
          <circle cx="18" cy="19.3" r="12" fill="#000000" opacity="0.45" />
          <circle cx="18" cy="18" r="12" fill="url(#i3-cp-r)" />
          <circle cx="18" cy="18" r="9.3" fill="url(#i3-cp-f)" />
          <path d="M23.5 12.5L19.8 19.8L12.5 23.5L16.2 16.2L23.5 12.5Z" fill="#F8FAFC" />
          <path d="M23.5 12.5L19.8 19.8L16.2 16.2L23.5 12.5Z" fill="#EF4444" />
          <circle cx="18" cy="18" r="2" fill="#FDE68A" />
        </>
      );

    case "roleplay":
    case "ni-na-chat":
      return (
        <>
          <defs>
            <linearGradient id="i3-rp-b" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
            <linearGradient id="i3-rp-f" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#BAE6FD" />
            </linearGradient>
          </defs>
          <rect x="12" y="6.5" width="19" height="13.5" rx="5" fill="url(#i3-rp-b)" />
          <path d="M26 19L30 23V17.5H25L26 19Z" fill="#0369A1" />
          <rect x="5" y="13" width="20.5" height="14.5" rx="5.2" fill="#0C4A6E" opacity="0.45" transform="translate(0 1.4)" />
          <rect x="5" y="12" width="20.5" height="14.5" rx="5.2" fill="url(#i3-rp-f)" />
          <path d="M9.5 25.8L6 29.8V24H10.5L9.5 25.8Z" fill="#BAE6FD" />
          <circle cx="11.5" cy="19.2" r="1.5" fill="#0284C7" />
          <circle cx="15.3" cy="19.2" r="1.5" fill="#0284C7" opacity="0.72" />
          <circle cx="19.1" cy="19.2" r="1.5" fill="#0284C7" opacity="0.48" />
        </>
      );

    case "idioms":
      return (
        <>
          <defs>
            <linearGradient id="i3-id-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDBA74" />
              <stop offset="55%" stopColor="#EA580C" />
              <stop offset="100%" stopColor="#9A3412" />
            </linearGradient>
          </defs>
          <rect x="6" y="9" width="24" height="19" rx="6" fill="#431407" opacity="0.5" transform="translate(0 1.5)" />
          <rect x="6" y="8" width="24" height="19" rx="6" fill="url(#i3-id-g)" />
          <path d="M12.5 21.5C11.3 21.5 10.5 20.5 10.5 19C10.5 16.5 12 14.3 14.8 13L15.6 14.5C14.1 15.4 13.5 16.5 13.5 17.5C14.6 17.6 15.3 18.4 15.3 19.6C15.3 20.7 14.1 21.5 12.5 21.5ZM21 21.5C19.8 21.5 19 20.5 19 19C19 16.5 20.5 14.3 23.3 13L24.1 14.5C22.6 15.4 22 16.5 22 17.5C23.1 17.6 23.8 18.4 23.8 19.6C23.8 20.7 22.6 21.5 21 21.5Z" fill="#FFFBEB" />
          <path d="M8.5 10.2H27" stroke="#FFEDD5" strokeWidth="1" strokeLinecap="round" opacity="0.55" />
        </>
      );

    case "sentence-builder":
      return (
        <>
          <defs>
            <linearGradient id="i3-sb-1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
            <linearGradient id="i3-sb-2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <rect x="6" y="19" width="12.5" height="10.5" rx="3" fill="url(#i3-sb-2)" />
          <rect x="19" y="19" width="11" height="10.5" rx="3" fill="#E2E8F0" />
          <rect x="10.5" y="7.5" width="15" height="10" rx="3" fill="url(#i3-sb-1)" />
          <rect x="13" y="11.5" width="10" height="2" rx="1" fill="#78350F" opacity="0.55" />
          <rect x="8.5" y="23.2" width="7.5" height="2" rx="1" fill="#0C4A6E" opacity="0.5" />
        </>
      );

    case "confusables":
      return (
        <>
          <defs>
            <linearGradient id="i3-cf-a" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
            <linearGradient id="i3-cf-b" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <circle cx="13.5" cy="18.5" r="8.2" fill="url(#i3-cf-a)" opacity="0.95" />
          <circle cx="22.5" cy="18.5" r="8.2" fill="url(#i3-cf-b)" opacity="0.88" />
          <path d="M18 11.7C20.2 13.4 21.7 15.8 21.7 18.5C21.7 21.2 20.2 23.6 18 25.3C15.8 23.6 14.3 21.2 14.3 18.5C14.3 15.8 15.8 13.4 18 11.7Z" fill="#0F172A" opacity="0.35" />
          <path d="M15.8 16.5H20.2M15.8 20.5H20.2M19.5 14.5L16.5 22.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );

    case "places":
      return (
        <>
          <defs>
            <linearGradient id="i3-pl-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#5EEAD4" />
              <stop offset="55%" stopColor="#0D9488" />
              <stop offset="100%" stopColor="#115E59" />
            </linearGradient>
          </defs>
          <ellipse cx="18" cy="29" rx="7" ry="2.4" fill="#042F2E" opacity="0.55" />
          <path d="M18 6C12.2 6 8 10.2 8 15.8C8 22.3 16 28.5 17.2 29.3C17.7 29.7 18.3 29.7 18.8 29.3C20 28.5 28 22.3 28 15.8C28 10.2 23.8 6 18 6Z" fill="url(#i3-pl-g)" />
          <circle cx="18" cy="15.5" r="4.5" fill="#F0FDFA" />
          <circle cx="18" cy="15.5" r="2.2" fill="#0F766E" />
        </>
      );

    case "survival":
      return (
        <>
          <defs>
            <linearGradient id="i3-sv-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#9A3412" />
            </linearGradient>
          </defs>
          <path d="M6 12C6 10.3 7.3 9 9 9H27C28.7 9 30 10.3 30 12V15.5C28.3 15.5 27 16.8 27 18.5C27 20.2 28.3 21.5 30 21.5V25C30 26.7 28.7 28 27 28H9C7.3 28 6 26.7 6 25V21.5C7.7 21.5 9 20.2 9 18.5C9 16.8 7.7 15.5 6 15.5V12Z" fill="url(#i3-sv-g)" />
          <line x1="21.5" y1="11.5" x2="21.5" y2="25.5" stroke="#FFFBEB" strokeWidth="1.4" strokeDasharray="2.5 2.5" opacity="0.85" />
          <rect x="11" y="15" width="7.5" height="2.2" rx="1.1" fill="#FFFBEB" />
          <rect x="11" y="19.5" width="5.2" height="2" rx="1" fill="#FFEDD5" opacity="0.8" />
        </>
      );

    case "cartoons":
      return (
        <>
          <defs>
            <linearGradient id="i3-ct-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDA4AF" />
              <stop offset="55%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#881337" />
            </linearGradient>
          </defs>
          <rect x="5" y="10" width="26" height="19" rx="5" fill="#4C0519" opacity="0.5" transform="translate(0 1.4)" />
          <rect x="5" y="9" width="26" height="19" rx="5" fill="url(#i3-ct-g)" />
          <path d="M8.5 9L12 5.2H16L12.5 9H8.5Z" fill="#FDE68A" />
          <path d="M16.5 9L20 5.2H24L20.5 9H16.5Z" fill="#FDE68A" opacity="0.8" />
          <path d="M15.2 14C15.2 13.3 16 12.9 16.6 13.3L23 17.8C23.5 18.2 23.5 18.9 23 19.3L16.6 23.8C16 24.2 15.2 23.8 15.2 23.1V14Z" fill="#FFFBEB" />
        </>
      );

    case "listening":
    case "ni-na-call":
      return (
        <>
          <defs>
            <linearGradient id="i3-ls-b" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="60%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#0C4A6E" />
            </linearGradient>
          </defs>
          <path d="M8.5 21V16.8C8.5 11.4 12.8 7.2 18 7.2C23.2 7.2 27.5 11.4 27.5 16.8V21" stroke="url(#i3-ls-b)" strokeWidth="3.8" strokeLinecap="round" fill="none" />
          <rect x="6" y="17.5" width="6.5" height="10.5" rx="3.2" fill="#E0F2FE" />
          <rect x="7.4" y="19" width="3.8" height="7.5" rx="1.9" fill="#0284C7" />
          <rect x="23.5" y="17.5" width="6.5" height="10.5" rx="3.2" fill="#E0F2FE" />
          <rect x="24.8" y="19" width="3.8" height="7.5" rx="1.9" fill="#0284C7" />
        </>
      );

    case "review":
      return (
        <>
          <defs>
            <linearGradient id="i3-rv-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <path d="M18 5.5L21.7 13L30 14.2L24 20L25.4 28.2L18 24.3L10.6 28.2L12 20L6 14.2L14.3 13L18 5.5Z" fill="#78350F" opacity="0.5" transform="translate(0 1.6)" />
          <path d="M18 5L21.7 12.5L30 13.7L24 19.5L25.4 27.7L18 23.8L10.6 27.7L12 19.5L6 13.7L14.3 12.5L18 5Z" fill="url(#i3-rv-g)" />
          <path d="M18 8.2L20.3 13.2L18 16.5L15.7 13.2L18 8.2Z" fill="#FFFBEB" opacity="0.7" />
        </>
      );

    case "spelling":
    case "pen":
    case "write-story":
      return (
        <>
          <defs>
            <linearGradient id="i3-pn-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={name === "write-story" ? "#6EE7B7" : "#7DD3FC"} />
              <stop offset="100%" stopColor={name === "write-story" ? "#047857" : "#1D4ED8"} />
            </linearGradient>
          </defs>
          <path d="M8 28L10.2 21.5L23.5 8.2C24.9 6.8 27.1 6.8 28.5 8.2C29.9 9.6 29.9 11.8 28.5 13.2L15.2 26.5L8 28Z" fill="url(#i3-pn-g)" />
          <path d="M8 28L10.2 21.5L15.2 26.5L8 28Z" fill="#FDE68A" />
          <path d="M8 28L9.2 24.4L11.6 26.8L8 28Z" fill="#0F172A" />
          <rect x="21" y="9.2" width="3" height="6.2" rx="1" transform="rotate(-45 22.5 12.3)" fill="#FFFFFF" opacity="0.45" />
        </>
      );

    case "dictation":
      return (
        <>
          <defs>
            <linearGradient id="i3-dc-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
          </defs>
          <rect x="4.5" y="10.5" width="27" height="16.5" rx="4.2" fill="#0F172A" opacity="0.55" transform="translate(0 1.5)" />
          <rect x="4.5" y="9.5" width="27" height="16.5" rx="4.2" fill="url(#i3-dc-g)" />
          {[8.5, 13.5, 18.5, 23.5].map((x) => (
            <rect key={`r1-${x}`} x={x} y="13" width="3.5" height="3.2" rx="1" fill="#1E293B" />
          ))}
          {[10.5, 15.5, 20.5].map((x) => (
            <rect key={`r2-${x}`} x={x} y="17.8" width="3.5" height="3" rx="1" fill="#1E293B" />
          ))}
          <rect x="11" y="22.1" width="14" height="2.2" rx="1.1" fill="#0284C7" />
        </>
      );

    case "anatomy":
      return (
        <>
          <defs>
            <linearGradient id="i3-an-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#64748B" />
            </linearGradient>
          </defs>
          <circle cx="18" cy="9" r="3.4" fill="url(#i3-an-g)" />
          <line x1="18" y1="12.4" x2="18" y2="29" stroke="#E2E8F0" strokeWidth="2.8" strokeLinecap="round" />
          {[15.5, 19.5, 23.5].map((y, idx) => (
            <path
              key={y}
              d={`M${11 + idx} ${y} Q18 ${y - 3.2} ${25 - idx} ${y}`}
              stroke={idx === 1 ? "#FDE68A" : "#CBD5E1"}
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />
          ))}
        </>
      );

    case "specialties":
      return (
        <>
          <defs>
            <linearGradient id="i3-sp-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#5EEAD4" />
              <stop offset="100%" stopColor="#0F766E" />
            </linearGradient>
          </defs>
          <rect x="7" y="10.5" width="22" height="19" rx="5" fill="#042F2E" opacity="0.55" transform="translate(0 1.4)" />
          <path d="M13.5 9.5C13.5 7.8 14.8 6.5 16.5 6.5H19.5C21.2 6.5 22.5 7.8 22.5 9.5V11H13.5V9.5Z" stroke="#99F6E4" strokeWidth="2.4" fill="none" />
          <rect x="6" y="10.5" width="24" height="18.5" rx="5" fill="url(#i3-sp-g)" />
          <rect x="16" y="14.5" width="4" height="10.5" rx="1.5" fill="#FFFBEB" />
          <rect x="12.75" y="17.75" width="10.5" height="4" rx="1.5" fill="#FFFBEB" />
        </>
      );

    case "kids":
      return (
        <>
          <defs>
            <linearGradient id="i3-kd-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
          </defs>
          <rect x="6.5" y="16" width="12.5" height="12.5" rx="3.5" fill="#38BDF8" />
          <circle cx="23.5" cy="21" r="6.5" fill="url(#i3-kd-g)" />
          <path d="M18 6L24.5 16.5H11.5L18 6Z" fill="#FB7185" />
          <circle cx="18" cy="12.8" r="1.6" fill="#FFFBEB" />
        </>
      );

    case "school":
      return (
        <>
          <defs>
            <linearGradient id="i3-sc-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <path d="M10 18.5V24.5C10 26.8 13.6 28.5 18 28.5C22.4 28.5 26 26.8 26 24.5V18.5L18 22.2L10 18.5Z" fill="#1E293B" />
          <path d="M18 7L31.5 13.8L18 20.6L4.5 13.8L18 7Z" fill="url(#i3-sc-g)" />
          <circle cx="18" cy="13.8" r="2" fill="#FFFBEB" />
          <path d="M29 15.2V23.5" stroke="#FDE68A" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="29" cy="24.5" r="2" fill="#FDE68A" />
        </>
      );

    case "nir-pass":
      return (
        <>
          <defs>
            <linearGradient id="i3-np-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
          </defs>
          <path d="M6 25.5L8 12.5L14 17L18 9.5L22 17L28 12.5L30 25.5H6Z" fill="#78350F" opacity="0.55" transform="translate(0 1.4)" />
          <path d="M6 24.5L8 11.5L14 16L18 8.5L22 16L28 11.5L30 24.5H6Z" fill="url(#i3-np-g)" />
          <rect x="6" y="24.5" width="24" height="3.2" rx="1.6" fill="#FDE68A" />
          <circle cx="18" cy="8.5" r="2.2" fill="#FFFBEB" />
          <circle cx="8" cy="11.5" r="1.8" fill="#FEF08A" />
          <circle cx="28" cy="11.5" r="1.8" fill="#FEF08A" />
        </>
      );

    case "top-300":
      return (
        <>
          <defs>
            <linearGradient id="i3-tp-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <path d="M10.5 9.5H7.2C6.4 9.5 5.9 10.2 6 11C6.4 13.7 8.1 15.8 11 16.2" stroke="#FDE68A" strokeWidth="2.1" strokeLinecap="round" fill="none" />
          <path d="M25.5 9.5H28.8C29.6 9.5 30.1 10.2 30 11C29.6 13.7 27.9 15.8 25 16.2" stroke="#FDE68A" strokeWidth="2.1" strokeLinecap="round" fill="none" />
          <path d="M11 6.5H25V14.5C25 18.8 21.9 22 18 22C14.1 22 11 18.8 11 14.5V6.5Z" fill="url(#i3-tp-g)" />
          <rect x="16" y="21.5" width="4" height="5" fill="#D97706" />
          <rect x="11" y="26" width="14" height="4" rx="1.6" fill="#FDE68A" />
          <circle cx="18" cy="13.5" r="2.2" fill="#FFFBEB" opacity="0.85" />
        </>
      );

    case "events":
      return (
        <>
          <defs>
            <linearGradient id="i3-ev-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDA4AF" />
              <stop offset="55%" stopColor="#F43F5E" />
              <stop offset="100%" stopColor="#9F1239" />
            </linearGradient>
          </defs>
          <path d="M13 21L10.5 30L15.5 27.5L18 30.5L20.5 27.5L25.5 30L23 21H13Z" fill="#BE123C" />
          <circle cx="18" cy="15" r="9.2" fill="url(#i3-ev-g)" />
          <circle cx="18" cy="15" r="6.2" fill="#FDE68A" />
          <path d="M18 11.2L19.1 13.7L21.8 14L19.8 15.8L20.3 18.5L18 17.2L15.7 18.5L16.2 15.8L14.2 14L16.9 13.7L18 11.2Z" fill="#B45309" />
        </>
      );

    case "notebook":
      return (
        <>
          <defs>
            <linearGradient id="i3-nb-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <rect x="8.5" y="6.5" width="20.5" height="23.5" rx="3.8" fill="url(#i3-nb-g)" />
          {[10.5, 15.5, 20.5, 25.5].map((y) => (
            <rect key={y} x="6" y={y} width="5.2" height="2.2" rx="1.1" fill="#E2E8F0" />
          ))}
          <rect x="14.5" y="12.5" width="10.5" height="2.2" rx="1.1" fill="#F8FAFC" opacity="0.92" />
          <rect x="14.5" y="17.2" width="8.5" height="2" rx="1" fill="#DBEAFE" opacity="0.7" />
          <rect x="14.5" y="21.5" width="6.5" height="2" rx="1" fill="#DBEAFE" opacity="0.52" />
        </>
      );

    case "verbs-lab":
    case "ai-coach":
      return (
        <>
          <defs>
            <linearGradient id="i3-mc-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={name === "ai-coach" ? "#6EE7B7" : "#FDBA74"} />
              <stop offset="100%" stopColor={name === "ai-coach" ? "#047857" : "#EA580C"} />
            </linearGradient>
          </defs>
          <rect x="13" y="5.5" width="10" height="16" rx="5" fill="url(#i3-mc-g)" />
          <rect x="15.5" y="9.5" width="5" height="1.8" rx="0.9" fill="#FFFBEB" opacity="0.8" />
          <rect x="15.5" y="13.2" width="5" height="1.8" rx="0.9" fill="#FFFBEB" opacity="0.6" />
          <path d="M9.5 16.5C9.5 21.2 13.3 25 18 25C22.7 25 26.5 21.2 26.5 16.5" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M18 25V29.5M13.2 29.5H22.8" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );

    case "flame":
      return (
        <>
          <defs>
            <linearGradient id="i3-fl-g" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="50%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#DC2626" />
            </linearGradient>
          </defs>
          <path d="M18.5 5C19 9.5 24 12.2 24 19C24 24.5 20.5 28.5 17.5 28.5C13.5 28.5 10.5 25.2 10.5 20.5C10.5 16.5 12.8 14 14 12C14.2 14.5 15.6 15 16.2 14.5C15.8 10.8 16.5 7.5 18.5 5Z" fill="url(#i3-fl-g)" />
          <path d="M17.6 17.5C18.5 19.5 20.5 21 20.5 23.5C20.5 25.5 19 27 17.3 27C15.6 27 14.5 25.6 14.5 23.8C14.5 21.5 16.2 20 17.6 17.5Z" fill="#FEF9C3" />
        </>
      );

    case "zap":
      return (
        <>
          <defs>
            <linearGradient id="i3-zp-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="60%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <path d="M20.5 4.5L9.5 19.5H17.5L15.5 31.5L26.5 16.5H18.5L20.5 4.5Z" fill="url(#i3-zp-g)" />
          <path d="M19.8 7.5L12.5 17.5H17.2" stroke="#FFFBEB" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" fill="none" />
        </>
      );

    case "bulb":
      return (
        <>
          <defs>
            <radialGradient id="i3-bl-g" cx="40%" cy="32%" r="65%">
              <stop offset="0%" stopColor="#FEF9C3" />
              <stop offset="55%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#D97706" />
            </radialGradient>
          </defs>
          <path d="M18 5.5C12.8 5.5 9 9.3 9 14.3C9 17.6 10.7 20 12.6 21.7C13.5 22.5 14 23.5 14 24.5H22C22 23.5 22.5 22.5 23.4 21.7C25.3 20 27 17.6 27 14.3C27 9.3 23.2 5.5 18 5.5Z" fill="url(#i3-bl-g)" />
          <rect x="13.8" y="25" width="8.4" height="2.4" rx="1.2" fill="#94A3B8" />
          <rect x="15" y="28.2" width="6" height="2.2" rx="1.1" fill="#64748B" />
          <path d="M14.5 12C15 10.2 16.4 9 18 9" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.85" />
        </>
      );

    case "translate":
      return (
        <>
          <defs>
            <linearGradient id="i3-tr-1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
            <linearGradient id="i3-tr-2" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#BAE6FD" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
          </defs>
          <rect x="15" y="14" width="15" height="15" rx="4" fill="url(#i3-tr-2)" />
          <rect x="6" y="7" width="15" height="15" rx="4" fill="url(#i3-tr-1)" />
          <text x="13.5" y="18.2" textAnchor="middle" fill="#451A03" fontSize="9.5" fontWeight="900" fontFamily="sans-serif">A</text>
          <text x="22.5" y="25" textAnchor="middle" fill="#F0F9FF" fontSize="9.5" fontWeight="900" fontFamily="sans-serif">ع</text>
        </>
      );
  }
}

export function Icon3D({
  name,
  className,
}: {
  name: Icon3DName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={cn("shrink-0", className ?? "size-5")}
    >
      <SculptedGlyph name={name} />
    </svg>
  );
}

export function TileIcon3D({
  name,
  tone,
  size = "md",
  className,
}: {
  name: Icon3DName;
  tone?: Icon3DTone;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const palette = PALETTES[tone ?? DEFAULT_TONE[name] ?? "slate"];
  const boxCls =
    size === "lg"
      ? "size-12 rounded-[16px]"
      : size === "sm"
        ? "size-9 rounded-[12px]"
        : "size-10 rounded-[14px]";
  const glyphCls =
    size === "lg" ? "size-7" : size === "sm" ? "size-5" : "size-6";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden border transition-transform duration-150 group-hover:scale-105 group-active:scale-95",
        boxCls,
        className,
      )}
      style={{
        borderColor: palette.rim,
        background: `linear-gradient(155deg, ${palette.top} 0%, ${palette.mid} 55%, ${palette.bottom} 100%)`,
        boxShadow: `0 3px 0 ${palette.lip}, inset 0 1px 0 rgba(255,255,255,0.22)`,
      }}
    >
      <span
        className="pointer-events-none absolute inset-x-1 top-0.5 h-[42%] rounded-t-[10px]"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0) 100%)",
        }}
      />
      <Icon3D name={name} className={cn("relative z-10", glyphCls)} />
    </span>
  );
}

export function NavIcon3D({
  name,
  active,
  className,
}: {
  name: "home" | "stories" | "path" | "vocab" | "settings";
  active: boolean;
  className?: string;
}) {
  return (
    <Icon3D
      name={name}
      className={cn(
        "size-[22px] transition-transform duration-150",
        active ? "scale-105 opacity-100" : "opacity-65 saturate-75 group-hover:opacity-90",
        className,
      )}
    />
  );
}
