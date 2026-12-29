import { Stethoscope } from "lucide-react";
import { MEDICAL_ICONS } from "../lib/medicalIcons";
import type { SpecialtyDomain } from "../lib/queries";
import { cn } from "../lib/utils";
import { TileIcon3D, type Icon3DName } from "./Icon3D";

export type HomeShortcutId =
  | "level-zero"
  | "words"
  | "sentences"
  | "stories"
  | "specialties"
  | "cartoons"
  | "school"
  | "review"
  | "ai-coach"
  | "ni-na-call"
  | "top-300"
  | "sign-language"
  | "speaking-videos";

const SHORTCUT_TO_ICON3D: Record<HomeShortcutId, Icon3DName> = {
  "level-zero": "level-zero",
  words: "vocab",
  sentences: "roleplay",
  stories: "stories",
  specialties: "specialties",
  cartoons: "cartoons",
  school: "school",
  review: "review",
  "ai-coach": "ai-coach",
  "ni-na-call": "ni-na-call",
  "top-300": "top-300",
  "sign-language": "kids",
  "speaking-videos": "cartoons",
};

const DOMAIN_3D_STYLE: Record<
  string,
  { bg: string; lip: string; rim: string; fg: string }
> = {
  medical: {
    bg: "linear-gradient(155deg, #13554A 0%, #0B332E 58%, #061D1B 100%)",
    lip: "#03100E",
    rim: "rgba(94, 234, 212, 0.42)",
    fg: "#CCFBF1",
  },
  engineering: {
    bg: "linear-gradient(155deg, #4E3712 0%, #2D1F0B 58%, #181106 100%)",
    lip: "#0C0903",
    rim: "rgba(251, 191, 36, 0.42)",
    fg: "#FEF3C7",
  },
  tech: {
    bg: "linear-gradient(155deg, #163A69 0%, #0E2342 58%, #081326 100%)",
    lip: "#040A14",
    rim: "rgba(96, 165, 250, 0.44)",
    fg: "#DBEAFE",
  },
  business: {
    bg: "linear-gradient(155deg, #134435 0%, #0B2A21 58%, #061712 100%)",
    lip: "#030D0A",
    rim: "rgba(52, 211, 153, 0.4)",
    fg: "#D1FAE5",
  },
  law: {
    bg: "linear-gradient(155deg, #4C2332 0%, #2C141D 58%, #180A10 100%)",
    lip: "#0C0508",
    rim: "rgba(251, 113, 133, 0.4)",
    fg: "#FFE4E6",
  },
  sciences: {
    bg: "linear-gradient(155deg, #252C63 0%, #161A3E 58%, #0C0F24 100%)",
    lip: "#060714",
    rim: "rgba(129, 140, 248, 0.42)",
    fg: "#E0E7FF",
  },
  science: {
    bg: "linear-gradient(155deg, #252C63 0%, #161A3E 58%, #0C0F24 100%)",
    lip: "#060714",
    rim: "rgba(129, 140, 248, 0.42)",
    fg: "#E0E7FF",
  },
  arts: {
    bg: "linear-gradient(155deg, #6B2158 0%, #421235 58%, #25091E 100%)",
    lip: "#140410",
    rim: "rgba(244, 114, 182, 0.44)",
    fg: "#FCE7F3",
  },
  hospitality: {
    bg: "linear-gradient(155deg, #7C3612 0%, #4F210A 58%, #2B1105 100%)",
    lip: "#170902",
    rim: "rgba(251, 146, 60, 0.44)",
    fg: "#FFEDD5",
  },
  humanities: {
    bg: "linear-gradient(155deg, #432B70 0%, #291A47 58%, #160E28 100%)",
    lip: "#0B0615",
    rim: "rgba(192, 132, 252, 0.42)",
    fg: "#F3E8FF",
  },
  trades: {
    bg: "linear-gradient(155deg, #1E4D2B 0%, #122F1B 58%, #09190E 100%)",
    lip: "#040D07",
    rim: "rgba(74, 222, 128, 0.42)",
    fg: "#DCFCE7",
  },
  default: {
    bg: "linear-gradient(155deg, #1D3557 0%, #112138 58%, #0A1322 100%)",
    lip: "#050A12",
    rim: "rgba(148, 163, 184, 0.38)",
    fg: "#F1F5F9",
  },
};

export function HomeShortcutIcon3D({
  id,
  size = "md",
  className,
}: {
  id: HomeShortcutId;
  size?: "md" | "lg";
  className?: string;
}) {
  return (
    <TileIcon3D
      name={SHORTCUT_TO_ICON3D[id] ?? "vocab"}
      size={size === "lg" ? "lg" : "md"}
      className={className}
    />
  );
}

export function SpecialtyIcon3D({
  specialtyId,
  domain,
  size = "md",
  className,
}: {
  specialtyId: string;
  domain?: SpecialtyDomain;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const Icon = MEDICAL_ICONS[specialtyId] ?? Stethoscope;
  const palette = DOMAIN_3D_STYLE[domain ?? "default"] ?? DOMAIN_3D_STYLE.default;

  const dims =
    size === "lg"
      ? "size-12 rounded-2xl"
      : size === "md"
        ? "size-10 rounded-[14px]"
        : size === "sm"
          ? "size-9 rounded-xl"
          : "size-7 rounded-lg";
  const iconDims =
    size === "lg"
      ? "size-6"
      : size === "md"
        ? "size-5"
        : size === "sm"
          ? "size-[18px]"
          : "size-3.5";
  const lipHeight =
    size === "lg" ? "3.5px" : size === "md" ? "3px" : size === "sm" ? "2.5px" : "2px";

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden border transition-transform duration-150 group-hover:scale-105 group-active:scale-95",
        dims,
        className,
      )}
      style={{
        borderColor: palette.rim,
        background: palette.bg,
        boxShadow: `0 ${lipHeight} 0 ${palette.lip}, inset 0 1px 0 rgba(255, 255, 255, 0.24)`,
      }}
    >
      <span
        className="pointer-events-none absolute inset-x-1 top-0.5 h-[44%] rounded-t-[10px]"
        style={{
          background:
            "linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 100%)",
        }}
      />
      <span
        className="relative z-10 grid place-items-center"
        style={{ color: palette.fg }}
      >
        <Icon
          className={cn(iconDims, "absolute translate-y-[1.8px] text-black/45")}
          strokeWidth={2.5}
        />
        <Icon
          className={cn(iconDims, "relative")}
          fill="currentColor"
          fillOpacity={0.22}
          strokeWidth={2.1}
        />
      </span>
    </span>
  );
}
