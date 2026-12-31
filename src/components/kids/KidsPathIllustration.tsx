import type { ReactNode } from "react";
import { KidIllustration } from "../KidIllustration";
import { cn } from "../../lib/utils";

interface KidsPathIllustrationProps {
  artId: string;
  size?: number;
  className?: string;
  accentHex?: string;
}

const COLOR_BLOBS: Record<string, { main: string; stroke: string; cheek: string; eye?: string }> = {
  color_red: { main: "#EF4444", stroke: "#991B1B", cheek: "#FCA5A5" },
  color_blue: { main: "#3B82F6", stroke: "#1E3A8A", cheek: "#93C5FD" },
  color_green: { main: "#22C55E", stroke: "#166534", cheek: "#86EFAC" },
  color_yellow: { main: "#FACC15", stroke: "#A16207", cheek: "#FEF08A" },
  color_orange: { main: "#F97316", stroke: "#9A3412", cheek: "#FDBA74" },
  color_purple: { main: "#A855F7", stroke: "#581C87", cheek: "#E9D5FF" },
  color_pink: { main: "#EC4899", stroke: "#9D174D", cheek: "#FBCFE8" },
  color_brown: { main: "#92400E", stroke: "#451A03", cheek: "#D6A374" },
  color_black: { main: "#1F2937", stroke: "#030712", cheek: "#6B7280", eye: "#F9FAFB" },
  color_white: { main: "#FFFFFF", stroke: "#94A3B8", cheek: "#FECDD3" },
};

function renderExtraArt(artId: string): ReactNode | null {
  if (artId in COLOR_BLOBS) {
    const c = COLOR_BLOBS[artId];
    const eyeFill = c.eye ?? "#1F2937";
    return (
      <>
        <path
          d="M50 14 C68 14 84 26 84 48 C84 55 77 60 72 64 C69 66 73 74 67 80 C60 87 40 87 30 80 C18 72 16 56 17 44 C19 26 33 14 50 14 Z"
          fill={c.main}
          stroke={c.stroke}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <ellipse cx="36" cy="28" rx="9" ry="5" fill="#FFFFFF" opacity="0.45" transform="rotate(-22 36 28)" />
        <circle cx="38" cy="49" r="4.6" fill={eyeFill} />
        <circle cx="62" cy="49" r="4.6" fill={eyeFill} />
        <circle cx="39.5" cy="47.2" r="1.6" fill={c.eye ? "#1F2937" : "#FFFFFF"} />
        <circle cx="63.5" cy="47.2" r="1.6" fill={c.eye ? "#1F2937" : "#FFFFFF"} />
        <ellipse cx="30" cy="59" rx="5.5" ry="3.2" fill={c.cheek} opacity="0.8" />
        <ellipse cx="70" cy="59" rx="5.5" ry="3.2" fill={c.cheek} opacity="0.8" />
        <path
          d="M42 62 Q50 70 58 62"
          fill="none"
          stroke={eyeFill}
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    );
  }

  switch (artId) {
    // ── NEW ANIMALS (10) ──
    case "bear":
      return (
        <>
          <circle cx="24" cy="28" r="12" fill="#92400E" stroke="#451A03" strokeWidth="3" />
          <circle cx="76" cy="28" r="12" fill="#92400E" stroke="#451A03" strokeWidth="3" />
          <circle cx="24" cy="28" r="6" fill="#D97706" />
          <circle cx="76" cy="28" r="6" fill="#D97706" />
          <circle cx="50" cy="54" r="32" fill="#B45309" stroke="#451A03" strokeWidth="3" />
          <ellipse cx="50" cy="62" rx="16" ry="13" fill="#FDE68A" />
          <circle cx="38" cy="48" r="4.5" fill="#1F2937" />
          <circle cx="62" cy="48" r="4.5" fill="#1F2937" />
          <circle cx="39.5" cy="46.5" r="1.5" fill="#FFFFFF" />
          <circle cx="63.5" cy="46.5" r="1.5" fill="#FFFFFF" />
          <ellipse cx="50" cy="57" rx="6" ry="4.5" fill="#451A03" />
          <path d="M44 65 Q50 71 56 65" fill="none" stroke="#451A03" strokeWidth="2.6" strokeLinecap="round" />
        </>
      );
    case "monkey":
      return (
        <>
          <circle cx="19" cy="48" r="12" fill="#92400E" stroke="#451A03" strokeWidth="2.8" />
          <circle cx="81" cy="48" r="12" fill="#92400E" stroke="#451A03" strokeWidth="2.8" />
          <circle cx="19" cy="48" r="6.5" fill="#FDE68A" />
          <circle cx="81" cy="48" r="6.5" fill="#FDE68A" />
          <circle cx="50" cy="52" r="29" fill="#92400E" stroke="#451A03" strokeWidth="3" />
          <ellipse cx="40" cy="45" rx="13" ry="14" fill="#FDE68A" />
          <ellipse cx="60" cy="45" rx="13" ry="14" fill="#FDE68A" />
          <ellipse cx="50" cy="61" rx="21" ry="16" fill="#FDE68A" />
          <circle cx="40" cy="46" r="4.2" fill="#1F2937" />
          <circle cx="60" cy="46" r="4.2" fill="#1F2937" />
          <circle cx="41.2" cy="44.8" r="1.4" fill="#FFFFFF" />
          <circle cx="61.2" cy="44.8" r="1.4" fill="#FFFFFF" />
          <path d="M40 62 Q50 72 60 62" fill="none" stroke="#451A03" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    case "tiger":
      return (
        <>
          <circle cx="24" cy="28" r="11" fill="#F97316" stroke="#9A3412" strokeWidth="3" />
          <circle cx="76" cy="28" r="11" fill="#F97316" stroke="#9A3412" strokeWidth="3" />
          <circle cx="50" cy="54" r="31" fill="#FB923C" stroke="#9A3412" strokeWidth="3" />
          <path d="M50 23 L46 34 L54 34 Z M23 47 L35 45 L33 52 Z M77 47 L65 45 L67 52 Z M26 60 L37 57 L35 64 Z M74 60 L63 57 L65 64 Z" fill="#1F2937" />
          <ellipse cx="50" cy="64" rx="15" ry="11" fill="#FFF7ED" />
          <circle cx="38" cy="49" r="4.4" fill="#1F2937" />
          <circle cx="62" cy="49" r="4.4" fill="#1F2937" />
          <polygon points="46,58 54,58 50,63" fill="#EA580C" />
          <path d="M44 67 Q50 72 56 67" fill="none" stroke="#7C2D12" strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
    case "giraffe":
      return (
        <>
          <rect x="40" y="54" width="20" height="34" rx="8" fill="#FCD34D" stroke="#B45309" strokeWidth="2.8" />
          <line x1="38" y1="24" x2="34" y2="12" stroke="#92400E" strokeWidth="4" strokeLinecap="round" />
          <line x1="62" y1="24" x2="66" y2="12" stroke="#92400E" strokeWidth="4" strokeLinecap="round" />
          <circle cx="34" cy="12" r="4.5" fill="#92400E" />
          <circle cx="66" cy="12" r="4.5" fill="#92400E" />
          <ellipse cx="22" cy="34" rx="9" ry="5" fill="#FCD34D" stroke="#B45309" strokeWidth="2.5" transform="rotate(-18 22 34)" />
          <ellipse cx="78" cy="34" rx="9" ry="5" fill="#FCD34D" stroke="#B45309" strokeWidth="2.5" transform="rotate(18 78 34)" />
          <ellipse cx="50" cy="40" rx="22" ry="20" fill="#FDE68A" stroke="#B45309" strokeWidth="3" />
          <circle cx="48" cy="70" r="4" fill="#B45309" opacity="0.8" />
          <circle cx="55" cy="80" r="3.5" fill="#B45309" opacity="0.8" />
          <ellipse cx="50" cy="50" rx="14" ry="9" fill="#FEF3C7" />
          <circle cx="41" cy="36" r="3.8" fill="#1F2937" />
          <circle cx="59" cy="36" r="3.8" fill="#1F2937" />
          <circle cx="46" cy="48" r="2" fill="#78350F" />
          <circle cx="54" cy="48" r="2" fill="#78350F" />
        </>
      );
    case "turtle":
      return (
        <>
          <circle cx="24" cy="70" r="8" fill="#86EFAC" stroke="#166534" strokeWidth="2.5" />
          <circle cx="76" cy="70" r="8" fill="#86EFAC" stroke="#166534" strokeWidth="2.5" />
          <circle cx="80" cy="48" r="12" fill="#86EFAC" stroke="#166534" strokeWidth="2.8" />
          <circle cx="84" cy="45" r="2.6" fill="#1F2937" />
          <path d="M16 66 C16 28 76 28 76 66 Z" fill="#16A34A" stroke="#14532D" strokeWidth="3.2" />
          <circle cx="46" cy="48" r="11" fill="#22C55E" stroke="#14532D" strokeWidth="2.5" />
          <circle cx="28" cy="56" r="7" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <circle cx="64" cy="56" r="7" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <rect x="14" y="64" width="64" height="9" rx="4.5" fill="#FDE68A" stroke="#92400E" strokeWidth="2.5" />
        </>
      );
    case "bee":
      return (
        <>
          <ellipse cx="36" cy="30" rx="14" ry="11" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.4" transform="rotate(-25 36 30)" />
          <ellipse cx="64" cy="30" rx="14" ry="11" fill="#E0F2FE" stroke="#0284C7" strokeWidth="2.4" transform="rotate(25 64 30)" />
          <ellipse cx="50" cy="58" rx="30" ry="22" fill="#FACC15" stroke="#854D0E" strokeWidth="3" />
          <rect x="34" y="38" width="8" height="40" rx="3" fill="#1F2937" />
          <rect x="52" y="36" width="8" height="44" rx="3" fill="#1F2937" />
          <circle cx="26" cy="54" r="3.6" fill="#1F2937" />
          <circle cx="27" cy="52.8" r="1.2" fill="#FFFFFF" />
          <path d="M22 63 Q26 67 30 63" fill="none" stroke="#1F2937" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="80,58 92,58 80,53" fill="#1F2937" />
        </>
      );
    case "penguin":
      return (
        <>
          <ellipse cx="35" cy="84" rx="11" ry="5" fill="#F97316" stroke="#9A3412" strokeWidth="2" />
          <ellipse cx="65" cy="84" rx="11" ry="5" fill="#F97316" stroke="#9A3412" strokeWidth="2" />
          <ellipse cx="50" cy="53" rx="28" ry="33" fill="#1F2937" stroke="#030712" strokeWidth="3" />
          <ellipse cx="50" cy="60" rx="19" ry="24" fill="#FFFFFF" />
          <circle cx="39" cy="39" r="5" fill="#FFFFFF" />
          <circle cx="61" cy="39" r="5" fill="#FFFFFF" />
          <circle cx="39" cy="39" r="2.8" fill="#111827" />
          <circle cx="61" cy="39" r="2.8" fill="#111827" />
          <polygon points="43,45 57,45 50,55" fill="#F97316" stroke="#9A3412" strokeWidth="1.8" strokeLinejoin="round" />
        </>
      );
    case "whale":
      return (
        <>
          <path d="M46 28 Q38 14 30 18 M50 26 Q54 12 64 16" fill="none" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
          <path d="M16 56 C16 32 72 30 78 56 C82 68 72 78 50 78 C26 78 16 70 16 56 Z" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="3" />
          <polygon points="75,56 91,42 88,68" fill="#2563EB" stroke="#1E3A8A" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M22 66 Q44 74 68 68" fill="none" stroke="#DBEAFE" strokeWidth="5" strokeLinecap="round" />
          <circle cx="32" cy="52" r="4" fill="#111827" />
          <circle cx="33.2" cy="50.8" r="1.3" fill="#FFFFFF" />
        </>
      );
    case "snail":
      return (
        <>
          <path d="M18 72 L78 72 C85 72 86 58 76 58 L30 58 C18 58 12 66 18 72 Z" fill="#FDE68A" stroke="#92400E" strokeWidth="2.8" />
          <line x1="72" y1="58" x2="78" y2="40" stroke="#92400E" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="80" y1="58" x2="88" y2="44" stroke="#92400E" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="78" cy="39" r="4" fill="#1F2937" />
          <circle cx="88" cy="43" r="4" fill="#1F2937" />
          <circle cx="42" cy="48" r="22" fill="#EC4899" stroke="#9D174D" strokeWidth="3" />
          <path d="M42 48 m-14 0 a14 14 0 1 1 28 0 a10 10 0 1 1 -20 0 a5 5 0 1 1 10 0" fill="none" stroke="#FBCFE8" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case "owl":
      return (
        <>
          <polygon points="24,30 28,12 40,26" fill="#7C3AED" stroke="#4C1D95" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="76,30 72,12 60,26" fill="#7C3AED" stroke="#4C1D95" strokeWidth="2.8" strokeLinejoin="round" />
          <ellipse cx="50" cy="54" rx="29" ry="33" fill="#8B5CF6" stroke="#4C1D95" strokeWidth="3" />
          <ellipse cx="50" cy="64" rx="18" ry="18" fill="#EDE9FE" />
          <circle cx="37" cy="42" r="12" fill="#FFFFFF" stroke="#4C1D95" strokeWidth="2.6" />
          <circle cx="63" cy="42" r="12" fill="#FFFFFF" stroke="#4C1D95" strokeWidth="2.6" />
          <circle cx="38" cy="42" r="5.5" fill="#111827" />
          <circle cx="62" cy="42" r="5.5" fill="#111827" />
          <polygon points="45,49 55,49 50,59" fill="#F59E0B" stroke="#92400E" strokeWidth="2" strokeLinejoin="round" />
        </>
      );

    // ── NEW FOOD (10) ──
    case "grapes":
      return (
        <>
          <path d="M50 16 L50 28" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="62" cy="20" rx="10" ry="6" fill="#22C55E" stroke="#166534" strokeWidth="2" transform="rotate(-18 62 20)" />
          {[
            [38, 36], [50, 36], [62, 36],
            [32, 49], [44, 49], [56, 49], [68, 49],
            [38, 62], [50, 62], [62, 62],
            [44, 74], [56, 74], [50, 84],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="9" fill="#9333EA" stroke="#581C87" strokeWidth="2.2" />
          ))}
        </>
      );
    case "watermelon":
      return (
        <>
          <path d="M12 46 A38 38 0 0 0 88 46 Z" fill="#16A34A" stroke="#14532D" strokeWidth="3" strokeLinejoin="round" />
          <path d="M18 46 A32 32 0 0 0 82 46 Z" fill="#F0FDF4" />
          <path d="M22 46 A28 28 0 0 0 78 46 Z" fill="#F43F5E" />
          <circle cx="38" cy="56" r="2.6" fill="#1F2937" />
          <circle cx="50" cy="64" r="2.6" fill="#1F2937" />
          <circle cx="62" cy="56" r="2.6" fill="#1F2937" />
          <circle cx="44" cy="53" r="2.2" fill="#1F2937" />
          <circle cx="56" cy="53" r="2.2" fill="#1F2937" />
        </>
      );
    case "pizza":
      return (
        <>
          <polygon points="50,14 16,80 84,80" fill="#FDE047" stroke="#B45309" strokeWidth="3" strokeLinejoin="round" />
          <path d="M14 78 Q50 90 86 78" fill="none" stroke="#D97706" strokeWidth="11" strokeLinecap="round" />
          <circle cx="46" cy="46" r="6.5" fill="#DC2626" />
          <circle cx="60" cy="63" r="7" fill="#DC2626" />
          <circle cx="36" cy="67" r="6.5" fill="#DC2626" />
          <circle cx="52" cy="34" r="3.5" fill="#16A34A" />
        </>
      );
    case "cake":
      return (
        <>
          <rect x="20" y="54" width="60" height="28" rx="6" fill="#FBCFE8" stroke="#BE185D" strokeWidth="3" />
          <rect x="24" y="38" width="52" height="18" rx="5" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.6" />
          <path d="M22 44 Q32 54 42 44 Q52 54 62 44 Q72 54 78 44" fill="none" stroke="#EC4899" strokeWidth="5" strokeLinecap="round" />
          <rect x="46" y="20" width="8" height="18" rx="2" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
          <path d="M50 8 Q57 16 50 21 Q43 16 50 8 Z" fill="#F97316" />
        </>
      );
    case "cookie":
      return (
        <>
          <circle cx="50" cy="52" r="32" fill="#D97706" stroke="#78350F" strokeWidth="3" />
          <circle cx="36" cy="38" r="4.5" fill="#451A03" />
          <circle cx="60" cy="36" r="5" fill="#451A03" />
          <circle cx="48" cy="54" r="5.5" fill="#451A03" />
          <circle cx="34" cy="64" r="4" fill="#451A03" />
          <circle cx="64" cy="62" r="4.5" fill="#451A03" />
          <circle cx="50" cy="74" r="3.5" fill="#451A03" />
        </>
      );
    case "icecream":
      return (
        <>
          <polygon points="32,48 68,48 50,90" fill="#F59E0B" stroke="#92400E" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="37" cy="40" r="15" fill="#F472B6" stroke="#BE185D" strokeWidth="2.5" />
          <circle cx="63" cy="40" r="15" fill="#67E8F9" stroke="#0E7490" strokeWidth="2.5" />
          <circle cx="50" cy="26" r="15" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.5" />
          <circle cx="50" cy="11" r="5.5" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
        </>
      );
    case "cherry":
      return (
        <>
          <path d="M32 62 Q40 28 54 18 M68 62 Q62 28 54 18" fill="none" stroke="#166534" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="64" cy="22" rx="11" ry="6" fill="#22C55E" stroke="#166534" strokeWidth="2.2" transform="rotate(-15 64 22)" />
          <circle cx="32" cy="68" r="16" fill="#EF4444" stroke="#991B1B" strokeWidth="3" />
          <circle cx="68" cy="68" r="16" fill="#DC2626" stroke="#991B1B" strokeWidth="3" />
          <circle cx="27" cy="62" r="3.5" fill="#FECACA" />
          <circle cx="63" cy="62" r="3.5" fill="#FECACA" />
        </>
      );
    case "pear":
      return (
        <>
          <path d="M50 14 L52 24" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="62" cy="18" rx="9" ry="5" fill="#16A34A" transform="rotate(-22 62 18)" />
          <path d="M50 24 C62 24 62 42 70 54 C80 70 68 86 50 86 C32 86 20 70 30 54 C38 42 38 24 50 24 Z" fill="#A3E635" stroke="#4D7C0F" strokeWidth="3" />
          <circle cx="40" cy="64" r="4" fill="#ECFCCB" opacity="0.7" />
        </>
      );
    case "egg":
      return (
        <>
          <path d="M50 16 C70 16 80 42 80 60 C80 78 66 86 50 86 C34 86 20 78 20 60 C20 42 30 16 50 16 Z" fill="#FFFBEB" stroke="#D97706" strokeWidth="3.2" />
          <ellipse cx="40" cy="40" rx="5" ry="10" fill="#FFFFFF" opacity="0.85" transform="rotate(14 40 40)" />
          <circle cx="42" cy="56" r="3.4" fill="#1F2937" />
          <circle cx="58" cy="56" r="3.4" fill="#1F2937" />
          <path d="M44 65 Q50 71 56 65" fill="none" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );
    case "cheese":
      return (
        <>
          <polygon points="16,44 82,26 84,78 16,78" fill="#FACC15" stroke="#B45309" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="34" cy="62" r="7" fill="#D97706" opacity="0.65" />
          <circle cx="62" cy="50" r="9" fill="#D97706" opacity="0.65" />
          <circle cx="58" cy="70" r="5" fill="#D97706" opacity="0.65" />
          <circle cx="40" cy="44" r="4.5" fill="#D97706" opacity="0.65" />
        </>
      );

    // ── HOME / SCHOOL / EVERYDAY (10) ──
    case "pencil":
      return (
        <g transform="rotate(-38 50 50)">
          <rect x="38" y="14" width="24" height="58" rx="4" fill="#FACC15" stroke="#92400E" strokeWidth="3" />
          <rect x="38" y="14" width="24" height="12" rx="4" fill="#F472B6" stroke="#9D174D" strokeWidth="2.6" />
          <polygon points="38,72 62,72 50,90" fill="#FDE68A" stroke="#92400E" strokeWidth="2.8" strokeLinejoin="round" />
          <polygon points="46,83 54,83 50,90" fill="#1F2937" />
        </g>
      );
    case "backpack":
      return (
        <>
          <path d="M36 28 Q50 10 64 28" fill="none" stroke="#991B1B" strokeWidth="5" strokeLinecap="round" />
          <rect x="20" y="28" width="60" height="56" rx="16" fill="#EF4444" stroke="#991B1B" strokeWidth="3" />
          <rect x="30" y="50" width="40" height="24" rx="8" fill="#FDE047" stroke="#B45309" strokeWidth="2.8" />
          <circle cx="50" cy="60" r="3.5" fill="#92400E" />
        </>
      );
    case "drum":
      return (
        <>
          <ellipse cx="50" cy="68" rx="30" ry="12" fill="#DC2626" stroke="#7F1D1D" strokeWidth="3" />
          <rect x="20" y="38" width="60" height="30" fill="#EF4444" stroke="#7F1D1D" strokeWidth="3" />
          <polygon points="20,42 35,66 50,42 65,66 80,42" fill="none" stroke="#FDE047" strokeWidth="3.5" strokeLinejoin="round" />
          <ellipse cx="50" cy="38" rx="30" ry="12" fill="#FEF3C7" stroke="#92400E" strokeWidth="3" />
          <line x1="28" y1="16" x2="48" y2="38" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          <line x1="72" y1="16" x2="54" y2="38" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
        </>
      );
    case "guitar":
      return (
        <g transform="rotate(35 50 50)">
          <rect x="44" y="12" width="12" height="36" rx="3" fill="#92400E" stroke="#451A03" strokeWidth="2.5" />
          <circle cx="50" cy="56" r="18" fill="#F59E0B" stroke="#92400E" strokeWidth="3" />
          <circle cx="50" cy="74" r="22" fill="#F59E0B" stroke="#92400E" strokeWidth="3" />
          <circle cx="50" cy="60" r="8" fill="#451A03" />
        </g>
      );
    case "crown":
      return (
        <>
          <polygon points="16,74 16,32 36,52 50,24 64,52 84,32 84,74" fill="#FACC15" stroke="#B45309" strokeWidth="3.2" strokeLinejoin="round" />
          <rect x="16" y="68" width="68" height="12" rx="4" fill="#F59E0B" stroke="#B45309" strokeWidth="2.8" />
          <circle cx="50" cy="56" r="5" fill="#EF4444" />
          <circle cx="30" cy="60" r="4" fill="#3B82F6" />
          <circle cx="70" cy="60" r="4" fill="#22C55E" />
        </>
      );
    case "gift":
      return (
        <>
          <rect x="20" y="38" width="60" height="46" rx="6" fill="#F43F5E" stroke="#9F1239" strokeWidth="3" />
          <rect x="15" y="28" width="70" height="14" rx="5" fill="#FB7185" stroke="#9F1239" strokeWidth="3" />
          <rect x="44" y="28" width="12" height="56" fill="#FDE047" stroke="#B45309" strokeWidth="2.2" />
          <ellipse cx="40" cy="22" rx="10" ry="7" fill="#FDE047" stroke="#B45309" strokeWidth="2.4" transform="rotate(-20 40 22)" />
          <ellipse cx="60" cy="22" rx="10" ry="7" fill="#FDE047" stroke="#B45309" strokeWidth="2.4" transform="rotate(20 60 22)" />
        </>
      );
    case "clock":
      return (
        <>
          <circle cx="50" cy="52" r="34" fill="#38BDF8" stroke="#0369A1" strokeWidth="3.2" />
          <circle cx="50" cy="52" r="27" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.2" />
          <line x1="50" y1="52" x2="50" y2="33" stroke="#1F2937" strokeWidth="4" strokeLinecap="round" />
          <line x1="50" y1="52" x2="65" y2="58" stroke="#EF4444" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="50" cy="52" r="4" fill="#1F2937" />
        </>
      );
    case "key":
      return (
        <g transform="rotate(-25 50 50)">
          <circle cx="32" cy="50" r="18" fill="#FACC15" stroke="#B45309" strokeWidth="3.2" />
          <circle cx="32" cy="50" r="7" fill="#FFFBEB" stroke="#B45309" strokeWidth="2.4" />
          <rect x="48" y="45" width="38" height="10" rx="3" fill="#FACC15" stroke="#B45309" strokeWidth="2.8" />
          <rect x="68" y="55" width="7" height="12" rx="2" fill="#FACC15" stroke="#B45309" strokeWidth="2.4" />
          <rect x="78" y="55" width="7" height="9" rx="2" fill="#FACC15" stroke="#B45309" strokeWidth="2.4" />
        </g>
      );
    case "umbrella":
      return (
        <>
          <path d="M50 48 L50 78 Q50 88 40 86 Q34 84 35 78" fill="none" stroke="#92400E" strokeWidth="4.8" strokeLinecap="round" />
          <path d="M14 52 C14 20 86 20 86 52 Z" fill="#A855F7" stroke="#581C87" strokeWidth="3" strokeLinejoin="round" />
          <path d="M50 22 L50 52" stroke="#E9D5FF" strokeWidth="3" />
          <path d="M14 52 Q26 46 38 52 Q50 46 62 52 Q74 46 86 52" fill="none" stroke="#581C87" strokeWidth="2.8" />
        </>
      );
    case "hat":
      return (
        <>
          <path d="M26 60 C26 24 74 24 74 60 Z" fill="#2563EB" stroke="#1E3A8A" strokeWidth="3" />
          <rect x="26" y="48" width="48" height="10" fill="#FACC15" stroke="#B45309" strokeWidth="2.2" />
          <ellipse cx="50" cy="64" rx="40" ry="12" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="3" />
        </>
      );

    // ── NATURE (6) ──
    case "rain":
      return (
        <>
          <path d="M24 50 C14 50 12 34 26 32 C28 16 54 14 62 28 C78 24 88 48 72 50 Z" fill="#94A3B8" stroke="#475569" strokeWidth="3" />
          {[32, 48, 64].map((x) => (
            <path key={x} d={`M${x} 60 Q${x - 6} 72 ${x} 78 Q${x + 6} 72 ${x} 60 Z`} fill="#38BDF8" stroke="#0284C7" strokeWidth="2" />
          ))}
        </>
      );
    case "snow":
      return (
        <>
          <circle cx="50" cy="50" r="34" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="2.5" />
          <line x1="50" y1="18" x2="50" y2="82" stroke="#0284C7" strokeWidth="5" strokeLinecap="round" />
          <line x1="18" y1="50" x2="82" y2="50" stroke="#0284C7" strokeWidth="5" strokeLinecap="round" />
          <line x1="27" y1="27" x2="73" y2="73" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
          <line x1="73" y1="27" x2="27" y2="73" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
          <circle cx="50" cy="50" r="8" fill="#FFFFFF" stroke="#0284C7" strokeWidth="3" />
        </>
      );
    case "mountain":
      return (
        <>
          <polygon points="10,82 44,24 78,82" fill="#64748B" stroke="#334155" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="40,82 68,36 92,82" fill="#475569" stroke="#1E293B" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="44,24 32,45 40,42 46,48 56,44" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
        </>
      );
    case "leaf":
      return (
        <>
          <path d="M22 78 C20 34 50 14 82 18 C82 52 62 82 22 78 Z" fill="#22C55E" stroke="#166534" strokeWidth="3.2" strokeLinejoin="round" />
          <path d="M18 84 L70 30" stroke="#166534" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M40 60 L56 60 M52 46 L52 34" stroke="#86EFAC" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "mushroom":
      return (
        <>
          <rect x="38" y="48" width="24" height="36" rx="10" fill="#FEF3C7" stroke="#92400E" strokeWidth="3" />
          <path d="M14 54 C14 14 86 14 86 54 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="34" cy="38" r="6" fill="#FFFFFF" />
          <circle cx="56" cy="28" r="5" fill="#FFFFFF" />
          <circle cx="68" cy="44" r="5.5" fill="#FFFFFF" />
        </>
      );
    case "wave":
      return (
        <>
          <path d="M10 66 Q25 32 45 50 T88 38 L88 78 L10 78 Z" fill="#0EA5E9" stroke="#0369A1" strokeWidth="3" strokeLinejoin="round" />
          <path d="M14 58 Q30 42 46 56 T86 48" fill="none" stroke="#E0F2FE" strokeWidth="5" strokeLinecap="round" />
        </>
      );

    // ── VEHICLES / PLAY (4) ──
    case "bicycle":
      return (
        <>
          <circle cx="26" cy="68" r="16" fill="none" stroke="#374151" strokeWidth="5" />
          <circle cx="74" cy="68" r="16" fill="none" stroke="#374151" strokeWidth="5" />
          <path d="M26 68 L44 44 L74 68 L52 68 Z M44 44 L40 34 M68 42 L74 68 M62 40 L74 40" fill="none" stroke="#EF4444" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="34" y1="34" x2="48" y2="34" stroke="#1F2937" strokeWidth="5" strokeLinecap="round" />
        </>
      );
    case "boat":
      return (
        <>
          <rect x="46" y="18" width="5" height="40" fill="#78350F" />
          <polygon points="51,20 80,50 51,50" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.6" strokeLinejoin="round" />
          <polygon points="46,26 22,50 46,50" fill="#FDE047" stroke="#B45309" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M12 58 L88 58 L76 80 L24 80 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="3" strokeLinejoin="round" />
        </>
      );
    case "kite":
      return (
        <>
          <polygon points="50,12 80,44 50,74 20,44" fill="#F59E0B" stroke="#92400E" strokeWidth="3" strokeLinejoin="round" />
          <polygon points="50,12 80,44 50,44" fill="#EF4444" />
          <polygon points="50,74 20,44 50,44" fill="#3B82F6" />
          <line x1="50" y1="12" x2="50" y2="74" stroke="#FFFBEB" strokeWidth="2.5" />
          <line x1="20" y1="44" x2="80" y2="44" stroke="#FFFBEB" strokeWidth="2.5" />
          <path d="M50 74 Q42 84 52 92" fill="none" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
        </>
      );
    case "balloon":
      return (
        <>
          <path d="M50 66 Q44 78 52 92" fill="none" stroke="#64748B" strokeWidth="2.8" strokeLinecap="round" />
          <ellipse cx="50" cy="40" rx="26" ry="29" fill="#EC4899" stroke="#9D174D" strokeWidth="3" />
          <polygon points="45,67 55,67 50,73" fill="#DB2777" />
          <ellipse cx="38" cy="28" rx="6" ry="10" fill="#FFFFFF" opacity="0.45" transform="rotate(20 38 28)" />
        </>
      );

    default:
      return null;
  }
}

export function KidsPathIllustration({
  artId,
  size = 76,
  className,
  accentHex,
}: KidsPathIllustrationProps) {
  const extra = renderExtraArt(artId);
  if (!extra) {
    return (
      <KidIllustration
        artId={artId}
        size={size}
        className={className}
        accentHex={accentHex}
      />
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={cn("shrink-0 select-none overflow-visible", className)}
      aria-hidden="true"
    >
      {extra}
    </svg>
  );
}
