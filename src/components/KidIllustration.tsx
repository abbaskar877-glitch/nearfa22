import React from "react";
import { cn } from "../lib/utils";

interface KidIllustrationProps {
  artId: string;
  size?: number;
  className?: string;
  accentHex?: string;
}

export function KidIllustration({ artId, size = 76, className, accentHex }: KidIllustrationProps) {
  const renderArt = () => {
    switch (artId) {
      case "cat":
        return (
          <>
            <circle cx="50" cy="54" r="32" fill="#FDE68A" stroke="#D97706" strokeWidth="3" />
            <polygon points="24,38 20,14 40,28" fill="#FBBF24" stroke="#D97706" strokeWidth="3" strokeLinejoin="round" />
            <polygon points="76,38 80,14 60,28" fill="#FBBF24" stroke="#D97706" strokeWidth="3" strokeLinejoin="round" />
            <polygon points="26,34 24,20 36,28" fill="#FCA5A5" />
            <polygon points="74,34 76,20 64,28" fill="#FCA5A5" />
            <circle cx="38" cy="50" r="4.5" fill="#1F2937" />
            <circle cx="62" cy="50" r="4.5" fill="#1F2937" />
            <circle cx="39.5" cy="48.5" r="1.5" fill="#FFFFFF" />
            <circle cx="63.5" cy="48.5" r="1.5" fill="#FFFFFF" />
            <ellipse cx="30" cy="58" rx="5" ry="3" fill="#FDA4AF" opacity="0.7" />
            <ellipse cx="70" cy="58" rx="5" ry="3" fill="#FDA4AF" opacity="0.7" />
            <polygon points="46,56 54,56 50,61" fill="#F43F5E" />
            <path d="M50 61 Q45 67 41 64 M50 61 Q55 67 59 64" fill="none" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M16 54 L29 56 M16 61 L29 60 M84 54 L71 56 M84 61 L71 60" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case "dog":
        return (
          <>
            <ellipse cx="22" cy="52" rx="11" ry="20" fill="#B45309" stroke="#78350F" strokeWidth="3" transform="rotate(14 22 52)" />
            <ellipse cx="78" cy="52" rx="11" ry="20" fill="#B45309" stroke="#78350F" strokeWidth="3" transform="rotate(-14 78 52)" />
            <circle cx="50" cy="52" r="29" fill="#FCD34D" stroke="#92400E" strokeWidth="3" />
            <ellipse cx="50" cy="60" rx="17" ry="13" fill="#FEF3C7" />
            <circle cx="39" cy="46" r="4.2" fill="#1F2937" />
            <circle cx="61" cy="46" r="4.2" fill="#1F2937" />
            <circle cx="40.5" cy="44.5" r="1.5" fill="#FFFFFF" />
            <circle cx="62.5" cy="44.5" r="1.5" fill="#FFFFFF" />
            <ellipse cx="50" cy="55" rx="6" ry="4.5" fill="#1F2937" />
            <path d="M44 63 Q50 69 56 63" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M47 65 Q50 75 53 65" fill="#FB7185" stroke="#BE123C" strokeWidth="1.5" />
          </>
        );
      case "cow":
        return (
          <>
            <path d="M26 28 Q20 18 28 16 Q34 22 33 30" fill="#FDE68A" stroke="#78350F" strokeWidth="2.5" />
            <path d="M74 28 Q80 18 72 16 Q66 22 67 30" fill="#FDE68A" stroke="#78350F" strokeWidth="2.5" />
            <ellipse cx="20" cy="37" rx="9" ry="5" fill="#FFFFFF" stroke="#374151" strokeWidth="2.5" transform="rotate(-20 20 37)" />
            <ellipse cx="80" cy="37" rx="9" ry="5" fill="#FFFFFF" stroke="#374151" strokeWidth="2.5" transform="rotate(20 80 37)" />
            <rect x="24" y="25" width="52" height="54" rx="24" fill="#FFFFFF" stroke="#374151" strokeWidth="3" />
            <circle cx="34" cy="38" r="9" fill="#374151" />
            <circle cx="65" cy="42" r="7" fill="#374151" />
            <circle cx="39" cy="45" r="4" fill="#111827" />
            <circle cx="61" cy="45" r="4" fill="#111827" />
            <ellipse cx="50" cy="66" rx="22" ry="14" fill="#FBCFE8" stroke="#DB2777" strokeWidth="2.5" />
            <circle cx="42" cy="63" r="3" fill="#9D174D" />
            <circle cx="58" cy="63" r="3" fill="#9D174D" />
            <path d="M44 71 Q50 76 56 71" fill="none" stroke="#9D174D" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );
      case "duck":
        return (
          <>
            <ellipse cx="48" cy="64" rx="26" ry="20" fill="#FACC15" stroke="#CA8A04" strokeWidth="3" />
            <circle cx="58" cy="36" r="18" fill="#FDE047" stroke="#CA8A04" strokeWidth="3" />
            <path d="M73 35 Q88 38 84 44 Q75 46 70 43 Z" fill="#F97316" stroke="#C2410C" strokeWidth="2.5" />
            <circle cx="62" cy="32" r="3.5" fill="#1F2937" />
            <circle cx="63" cy="31" r="1.2" fill="#FFFFFF" />
            <path d="M35 60 Q48 54 55 66 Q42 74 35 60 Z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="2" />
            <path d="M18 82 Q34 77 50 82 Q66 87 82 82" fill="none" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
          </>
        );
      case "lion":
        return (
          <>
            <circle cx="50" cy="52" r="36" fill="#D97706" stroke="#92400E" strokeWidth="3" strokeDasharray="10 4" />
            <circle cx="50" cy="52" r="27" fill="#FCD34D" stroke="#B45309" strokeWidth="2.5" />
            <circle cx="31" cy="31" r="7" fill="#FBBF24" stroke="#92400E" strokeWidth="2.5" />
            <circle cx="69" cy="31" r="7" fill="#FBBF24" stroke="#92400E" strokeWidth="2.5" />
            <circle cx="41" cy="49" r="3.8" fill="#1F2937" />
            <circle cx="59" cy="49" r="3.8" fill="#1F2937" />
            <polygon points="45,56 55,56 50,62" fill="#92400E" />
            <path d="M43 65 Q50 71 57 65" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );
      case "sheep":
        return (
          <>
            <circle cx="34" cy="42" r="16" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2.5" />
            <circle cx="66" cy="42" r="16" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2.5" />
            <circle cx="50" cy="30" r="17" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2.5" />
            <circle cx="36" cy="64" r="15" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2.5" />
            <circle cx="64" cy="64" r="15" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2.5" />
            <circle cx="50" cy="66" r="16" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2.5" />
            <ellipse cx="50" cy="52" rx="18" ry="20" fill="#FDE68A" stroke="#92400E" strokeWidth="2.5" />
            <ellipse cx="29" cy="46" rx="8" ry="4.5" fill="#FCD34D" stroke="#92400E" strokeWidth="2" transform="rotate(-25 29 46)" />
            <ellipse cx="71" cy="46" rx="8" ry="4.5" fill="#FCD34D" stroke="#92400E" strokeWidth="2" transform="rotate(25 71 46)" />
            <circle cx="43" cy="49" r="3" fill="#1F2937" />
            <circle cx="57" cy="49" r="3" fill="#1F2937" />
            <path d="M45 59 Q50 64 55 59" fill="none" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );
      case "rabbit":
        return (
          <>
            <ellipse cx="37" cy="28" rx="9" ry="22" fill="#FFFFFF" stroke="#DB2777" strokeWidth="2.5" transform="rotate(-10 37 28)" />
            <ellipse cx="63" cy="28" rx="9" ry="22" fill="#FFFFFF" stroke="#DB2777" strokeWidth="2.5" transform="rotate(10 63 28)" />
            <ellipse cx="37" cy="28" rx="4.5" ry="15" fill="#FBCFE8" transform="rotate(-10 37 28)" />
            <ellipse cx="63" cy="28" rx="4.5" ry="15" fill="#FBCFE8" transform="rotate(10 63 28)" />
            <circle cx="50" cy="62" r="25" fill="#FFFFFF" stroke="#DB2777" strokeWidth="3" />
            <circle cx="41" cy="58" r="3.5" fill="#1F2937" />
            <circle cx="59" cy="58" r="3.5" fill="#1F2937" />
            <ellipse cx="50" cy="64" rx="4" ry="2.8" fill="#F43F5E" />
            <path d="M44 70 Q50 75 56 70" fill="none" stroke="#9D174D" strokeWidth="2.2" strokeLinecap="round" />
          </>
        );
      case "bird":
        return (
          <>
            <ellipse cx="48" cy="56" rx="24" ry="20" fill="#38BDF8" stroke="#0284C7" strokeWidth="3" />
            <circle cx="64" cy="40" r="15" fill="#38BDF8" stroke="#0284C7" strokeWidth="3" />
            <polygon points="78,38 92,42 78,46" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
            <circle cx="67" cy="36" r="3.2" fill="#1F2937" />
            <path d="M36 52 Q52 44 58 60 Q43 68 36 52 Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2" />
            <path d="M42 76 L42 86 M54 76 L54 86" stroke="#D97706" strokeWidth="3" strokeLinecap="round" />
          </>
        );
      case "elephant":
        return (
          <>
            <ellipse cx="22" cy="50" rx="15" ry="24" fill="#A5B4FC" stroke="#4F46E5" strokeWidth="3" />
            <ellipse cx="78" cy="50" rx="15" ry="24" fill="#A5B4FC" stroke="#4F46E5" strokeWidth="3" />
            <circle cx="50" cy="50" r="25" fill="#C7D2FE" stroke="#4F46E5" strokeWidth="3" />
            <circle cx="40" cy="44" r="3.8" fill="#1F2937" />
            <circle cx="60" cy="44" r="3.8" fill="#1F2937" />
            <path d="M50 52 Q50 74 62 76 Q67 76 66 71" fill="none" stroke="#818CF8" strokeWidth="10" strokeLinecap="round" />
            <path d="M50 52 Q50 74 62 76" fill="none" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );
      case "fish":
        return (
          <>
            <polygon points="72,50 92,32 92,68" fill="#FB923C" stroke="#C2410C" strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="45" cy="50" rx="30" ry="21" fill="#38BDF8" stroke="#0369A1" strokeWidth="3" />
            <path d="M40 29 Q50 16 60 29" fill="#FACC15" stroke="#CA8A04" strokeWidth="2.5" />
            <circle cx="30" cy="45" r="4" fill="#1F2937" />
            <circle cx="31" cy="44" r="1.4" fill="#FFFFFF" />
            <path d="M42 40 Q48 50 42 60 M54 38 Q60 50 54 62" fill="none" stroke="#BAE6FD" strokeWidth="3" strokeLinecap="round" />
            <circle cx="12" cy="34" r="3.5" fill="#BAE6FD" />
            <circle cx="16" cy="24" r="2.5" fill="#BAE6FD" />
          </>
        );
      case "butterfly":
        return (
          <>
            <ellipse cx="32" cy="40" rx="18" ry="15" fill="#E879F9" stroke="#9333EA" strokeWidth="2.5" />
            <ellipse cx="68" cy="40" rx="18" ry="15" fill="#E879F9" stroke="#9333EA" strokeWidth="2.5" />
            <ellipse cx="35" cy="64" rx="14" ry="12" fill="#FDE047" stroke="#9333EA" strokeWidth="2.5" />
            <ellipse cx="65" cy="64" rx="14" ry="12" fill="#FDE047" stroke="#9333EA" strokeWidth="2.5" />
            <rect x="46" y="30" width="8" height="44" rx="4" fill="#4C1D95" />
            <path d="M48 30 Q40 16 34 18 M52 30 Q60 16 66 18" fill="none" stroke="#4C1D95" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="30" cy="39" r="5" fill="#FFFFFF" opacity="0.7" />
            <circle cx="70" cy="39" r="5" fill="#FFFFFF" opacity="0.7" />
          </>
        );
      case "frog":
        return (
          <>
            <circle cx="34" cy="32" r="11" fill="#4ADE80" stroke="#15803D" strokeWidth="3" />
            <circle cx="66" cy="32" r="11" fill="#4ADE80" stroke="#15803D" strokeWidth="3" />
            <ellipse cx="50" cy="58" rx="32" ry="23" fill="#4ADE80" stroke="#15803D" strokeWidth="3" />
            <ellipse cx="50" cy="66" rx="22" ry="12" fill="#DCFCE7" />
            <circle cx="34" cy="32" r="5" fill="#FFFFFF" />
            <circle cx="66" cy="32" r="5" fill="#FFFFFF" />
            <circle cx="34" cy="32" r="2.6" fill="#111827" />
            <circle cx="66" cy="32" r="2.6" fill="#111827" />
            <path d="M35 54 Q50 66 65 54" fill="none" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
          </>
        );
      case "fox":
        return (
          <>
            <polygon points="24,42 22,16 44,30" fill="#EA580C" stroke="#9A3412" strokeWidth="3" strokeLinejoin="round" />
            <polygon points="76,42 78,16 56,30" fill="#EA580C" stroke="#9A3412" strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="50" cy="55" rx="30" ry="24" fill="#F97316" stroke="#9A3412" strokeWidth="3" />
            <path d="M24 58 Q50 50 76 58 Q66 78 50 79 Q34 78 24 58 Z" fill="#FFF7ED" />
            <circle cx="39" cy="49" r="3.8" fill="#1F2937" />
            <circle cx="61" cy="49" r="3.8" fill="#1F2937" />
            <circle cx="50" cy="63" r="4.5" fill="#1F2937" />
          </>
        );
      case "mama":
      case "girl":
      case "grandma": {
        const hairColor = artId === "grandma" ? "#CBD5E1" : artId === "girl" ? "#7C2D12" : "#451A03";
        const shirtColor = artId === "girl" ? "#F472B6" : artId === "grandma" ? "#A78BFA" : "#EC4899";
        return (
          <>
            <circle cx="50" cy="40" r="24" fill={hairColor} />
            {artId === "grandma" && <circle cx="50" cy="15" r="9" fill="#CBD5E1" stroke="#64748B" strokeWidth="2" />}
            <path d="M24 88 Q26 65 50 65 Q74 65 76 88 Z" fill={shirtColor} stroke="#9D174D" strokeWidth="2.5" />
            <circle cx="50" cy="43" r="19" fill="#FDE68A" stroke="#B45309" strokeWidth="2.5" />
            <path d="M31 38 Q50 24 69 38" fill="none" stroke={hairColor} strokeWidth="7" strokeLinecap="round" />
            <circle cx="43" cy="43" r="2.8" fill="#1F2937" />
            <circle cx="57" cy="43" r="2.8" fill="#1F2937" />
            <path d="M44 52 Q50 57 56 52" fill="none" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
            {artId === "grandma" && (
              <>
                <circle cx="43" cy="43" r="6" fill="none" stroke="#475569" strokeWidth="2" />
                <circle cx="57" cy="43" r="6" fill="none" stroke="#475569" strokeWidth="2" />
              </>
            )}
          </>
        );
      }
      case "papa":
      case "boy":
      case "grandpa": {
        const hairColor = artId === "grandpa" ? "#CBD5E1" : "#1E293B";
        const shirtColor = artId === "boy" ? "#38BDF8" : artId === "grandpa" ? "#14B8A6" : "#2563EB";
        return (
          <>
            <path d="M24 88 Q26 65 50 65 Q74 65 76 88 Z" fill={shirtColor} stroke="#1E3A8A" strokeWidth="2.5" />
            <circle cx="50" cy="43" r="20" fill="#FDE68A" stroke="#B45309" strokeWidth="2.5" />
            <path d="M30 37 Q50 18 70 37 Z" fill={hairColor} />
            <circle cx="43" cy="44" r="2.8" fill="#1F2937" />
            <circle cx="57" cy="44" r="2.8" fill="#1F2937" />
            <path d="M44 53 Q50 58 56 53" fill="none" stroke="#B45309" strokeWidth="2.5" strokeLinecap="round" />
            {artId === "papa" && <path d="M44 49 Q50 52 56 49" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />}
          </>
        );
      }
      case "baby":
        return (
          <>
            <path d="M27 88 Q29 66 50 66 Q71 66 73 88 Z" fill="#C4B5FD" stroke="#6D28D9" strokeWidth="2.5" />
            <circle cx="50" cy="44" r="22" fill="#FEF3C7" stroke="#D97706" strokeWidth="2.5" />
            <path d="M46 22 Q50 14 55 21" fill="none" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
            <circle cx="42" cy="42" r="3" fill="#1F2937" />
            <circle cx="58" cy="42" r="3" fill="#1F2937" />
            <ellipse cx="36" cy="49" rx="4" ry="2.5" fill="#FDA4AF" />
            <ellipse cx="64" cy="49" rx="4" ry="2.5" fill="#FDA4AF" />
            <circle cx="50" cy="54" r="4.5" fill="#F472B6" stroke="#BE185D" strokeWidth="2" />
          </>
        );
      case "apple":
        return (
          <>
            <path d="M50 26 Q54 14 66 16 Q62 28 50 28 Z" fill="#22C55E" stroke="#15803D" strokeWidth="2.5" />
            <path d="M50 28 L50 14" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
            <path d="M50 32 C34 22 18 36 22 58 C25 77 40 86 50 82 C60 86 75 77 78 58 C82 36 66 22 50 32 Z" fill="#EF4444" stroke="#B91C1C" strokeWidth="3" />
            <ellipse cx="36" cy="44" rx="5" ry="9" fill="#FCA5A5" opacity="0.6" transform="rotate(-20 36 44)" />
          </>
        );
      case "banana":
        return (
          <>
            <path d="M24 68 Q45 84 74 58 Q86 42 78 20 Q72 24 68 38 Q56 62 24 60 Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="3" strokeLinejoin="round" />
            <path d="M76 21 L82 15" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
            <path d="M36 65 Q56 66 70 42" fill="none" stroke="#FEF9C3" strokeWidth="3" strokeLinecap="round" />
          </>
        );
      case "orange":
        return (
          <>
            <path d="M50 24 Q60 12 70 18 Q62 28 50 26 Z" fill="#22C55E" stroke="#15803D" strokeWidth="2" />
            <circle cx="50" cy="55" r="28" fill="#FB923C" stroke="#C2410C" strokeWidth="3" />
            <circle cx="40" cy="45" r="4" fill="#FED7AA" />
            <circle cx="62" cy="58" r="2" fill="#C2410C" />
            <circle cx="55" cy="67" r="2" fill="#C2410C" />
          </>
        );
      case "lemon":
        return (
          <>
            <ellipse cx="50" cy="52" rx="30" ry="22" fill="#FEF08A" stroke="#CA8A04" strokeWidth="3" transform="rotate(-15 50 52)" />
            <circle cx="22" cy="58" r="4" fill="#FACC15" />
            <circle cx="78" cy="46" r="4" fill="#FACC15" />
          </>
        );
      case "strawberry":
        return (
          <>
            <path d="M35 28 L50 18 L65 28 L56 34 L44 34 Z" fill="#22C55E" stroke="#15803D" strokeWidth="2.5" />
            <path d="M28 38 C28 28 72 28 72 38 C72 60 56 84 50 84 C44 84 28 60 28 38 Z" fill="#F43F5E" stroke="#BE123C" strokeWidth="3" />
            <circle cx="42" cy="46" r="2" fill="#FEF08A" />
            <circle cx="58" cy="46" r="2" fill="#FEF08A" />
            <circle cx="50" cy="56" r="2" fill="#FEF08A" />
            <circle cx="44" cy="66" r="2" fill="#FEF08A" />
            <circle cx="56" cy="66" r="2" fill="#FEF08A" />
          </>
        );
      case "carrot":
        return (
          <>
            <path d="M44 26 Q38 12 46 16 M50 26 Q50 10 54 16 M56 26 Q64 12 58 20" fill="none" stroke="#16A34A" strokeWidth="4" strokeLinecap="round" />
            <path d="M34 30 Q50 22 66 30 L53 84 Q50 89 47 84 Z" fill="#F97316" stroke="#C2410C" strokeWidth="3" strokeLinejoin="round" />
            <path d="M42 44 L52 44 M46 58 L56 58" stroke="#C2410C" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );
      case "corn":
        return (
          <>
            <ellipse cx="50" cy="48" rx="16" ry="30" fill="#FACC15" stroke="#CA8A04" strokeWidth="3" />
            <path d="M30 46 Q26 78 50 86 Q44 64 30 46 Z" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
            <path d="M70 46 Q74 78 50 86 Q56 64 70 46 Z" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
          </>
        );
      case "milk":
        return (
          <>
            <path d="M34 30 L38 16 L62 16 L66 30 L66 84 L34 84 Z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="3" strokeLinejoin="round" />
            <rect x="34" y="42" width="32" height="24" fill="#E0F2FE" />
            <circle cx="50" cy="54" r="7" fill="#38BDF8" />
          </>
        );
      case "water":
        return (
          <>
            <path d="M50 14 C30 42 22 54 22 66 C22 80 35 88 50 88 C65 88 78 80 78 66 C78 54 70 42 50 14 Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="3" />
            <path d="M36 62 Q36 74 44 77" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
          </>
        );
      case "bread":
        return (
          <>
            <path d="M22 46 C18 28 34 20 50 20 C66 20 82 28 78 46 L76 76 C76 80 72 82 68 82 L32 82 C28 82 24 80 24 76 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="3" />
            <rect x="30" y="44" width="40" height="32" rx="6" fill="#FEF3C7" />
          </>
        );
      case "eyes":
        return (
          <>
            <ellipse cx="34" cy="50" rx="16" ry="20" fill="#FFFFFF" stroke="#312E81" strokeWidth="3" />
            <ellipse cx="66" cy="50" rx="16" ry="20" fill="#FFFFFF" stroke="#312E81" strokeWidth="3" />
            <circle cx="36" cy="52" r="8" fill="#3B82F6" />
            <circle cx="64" cy="52" r="8" fill="#3B82F6" />
            <circle cx="36" cy="52" r="4" fill="#111827" />
            <circle cx="64" cy="52" r="4" fill="#111827" />
            <circle cx="38" cy="49" r="2" fill="#FFFFFF" />
            <circle cx="66" cy="49" r="2" fill="#FFFFFF" />
          </>
        );
      case "nose":
        return (
          <>
            <path d="M50 22 L42 60 Q32 68 42 74 Q50 78 58 74 Q68 68 58 60" fill="#FDE68A" stroke="#D97706" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case "ear":
        return (
          <>
            <path d="M40 24 C24 24 24 58 38 72 C46 80 58 76 62 66 C66 56 68 38 56 26 C50 20 44 24 40 24 Z" fill="#FDE68A" stroke="#D97706" strokeWidth="3" />
            <path d="M44 36 C36 38 38 56 46 62" fill="none" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
          </>
        );
      case "smile":
        return (
          <>
            <circle cx="50" cy="50" r="34" fill="#FDE047" stroke="#CA8A04" strokeWidth="3" />
            <circle cx="38" cy="43" r="4.2" fill="#1F2937" />
            <circle cx="62" cy="43" r="4.2" fill="#1F2937" />
            <path d="M34 57 Q50 74 66 57" fill="none" stroke="#B45309" strokeWidth="4" strokeLinecap="round" />
          </>
        );
      case "hand":
        return (
          <>
            <path d="M32 54 L22 38 Q20 32 26 32 L36 46 L36 22 Q36 16 42 16 Q46 16 46 22 L46 42 L50 18 Q50 12 56 12 Q60 12 60 18 L60 42 L66 24 Q68 18 74 20 Q78 22 76 28 L70 54 C70 72 60 84 48 84 C36 84 32 72 32 54 Z" fill="#FDE68A" stroke="#D97706" strokeWidth="3" strokeLinejoin="round" />
          </>
        );
      case "car":
        return (
          <>
            <path d="M22 50 L32 30 L66 30 L76 50 L86 52 L86 68 L14 68 L14 52 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="3" strokeLinejoin="round" />
            <polygon points="35,34 63,34 70,48 28,48" fill="#BAE6FD" stroke="#991B1B" strokeWidth="2" />
            <circle cx="30" cy="70" r="10" fill="#1F2937" stroke="#111827" strokeWidth="2" />
            <circle cx="70" cy="70" r="10" fill="#1F2937" stroke="#111827" strokeWidth="2" />
            <circle cx="30" cy="70" r="4" fill="#E5E7EB" />
            <circle cx="70" cy="70" r="4" fill="#E5E7EB" />
          </>
        );
      case "bus":
        return (
          <>
            <rect x="14" y="26" width="72" height="44" rx="10" fill="#FACC15" stroke="#A16207" strokeWidth="3" />
            <rect x="20" y="34" width="16" height="14" rx="3" fill="#BAE6FD" stroke="#A16207" strokeWidth="2" />
            <rect x="40" y="34" width="16" height="14" rx="3" fill="#BAE6FD" stroke="#A16207" strokeWidth="2" />
            <rect x="60" y="34" width="20" height="14" rx="3" fill="#BAE6FD" stroke="#A16207" strokeWidth="2" />
            <circle cx="30" cy="72" r="9" fill="#1F2937" />
            <circle cx="70" cy="72" r="9" fill="#1F2937" />
            <circle cx="30" cy="72" r="3.5" fill="#E5E7EB" />
            <circle cx="70" cy="72" r="3.5" fill="#E5E7EB" />
          </>
        );
      case "train":
        return (
          <>
            <rect x="22" y="22" width="12" height="18" rx="3" fill="#EF4444" stroke="#991B1B" strokeWidth="2.5" />
            <rect x="16" y="38" width="68" height="32" rx="8" fill="#3B82F6" stroke="#1E40AF" strokeWidth="3" />
            <rect x="52" y="24" width="28" height="16" rx="4" fill="#60A5FA" stroke="#1E40AF" strokeWidth="2.5" />
            <circle cx="32" cy="72" r="8" fill="#1F2937" />
            <circle cx="52" cy="72" r="8" fill="#1F2937" />
            <circle cx="72" cy="72" r="8" fill="#1F2937" />
            <circle cx="28" cy="14" r="5" fill="#E2E8F0" />
            <circle cx="38" cy="10" r="6" fill="#F1F5F9" />
          </>
        );
      case "airplane":
        return (
          <>
            <path d="M16 52 L38 46 L52 18 L62 18 L56 46 L82 46 L88 38 L92 38 L88 52 L92 66 L88 66 L82 58 L56 58 L62 84 L52 84 L38 58 L16 52 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="48" cy="52" r="3" fill="#FFFFFF" />
            <circle cx="58" cy="52" r="3" fill="#FFFFFF" />
            <circle cx="68" cy="52" r="3" fill="#FFFFFF" />
          </>
        );
      case "rocket":
        return (
          <>
            <path d="M50 12 C64 26 66 48 62 66 L38 66 C34 48 36 26 50 12 Z" fill="#F8FAFC" stroke="#4F46E5" strokeWidth="3" />
            <polygon points="38,54 24,68 38,66" fill="#EF4444" stroke="#991B1B" strokeWidth="2.5" />
            <polygon points="62,54 76,68 62,66" fill="#EF4444" stroke="#991B1B" strokeWidth="2.5" />
            <circle cx="50" cy="40" r="8" fill="#38BDF8" stroke="#4F46E5" strokeWidth="2.5" />
            <polygon points="44,68 56,68 50,86" fill="#F97316" />
          </>
        );
      case "sun":
        return (
          <>
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line
                key={deg}
                x1="50"
                y1="14"
                x2="50"
                y2="23"
                stroke="#F59E0B"
                strokeWidth="5"
                strokeLinecap="round"
                transform={`rotate(${deg} 50 50)`}
              />
            ))}
            <circle cx="50" cy="50" r="22" fill="#FACC15" stroke="#D97706" strokeWidth="3" />
            <circle cx="43" cy="46" r="2.8" fill="#78350F" />
            <circle cx="57" cy="46" r="2.8" fill="#78350F" />
            <path d="M42 54 Q50 61 58 54" fill="none" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );
      case "moon":
        return (
          <>
            <path d="M64 20 C42 22 28 40 32 60 C36 78 56 86 74 76 C56 76 46 62 48 44 C50 32 56 24 64 20 Z" fill="#FDE047" stroke="#CA8A04" strokeWidth="3" strokeLinejoin="round" />
            <circle cx="72" cy="34" r="3" fill="#FACC15" />
            <circle cx="80" cy="50" r="2.5" fill="#FACC15" />
          </>
        );
      case "star":
        return (
          <>
            <polygon
              points="50,12 61,36 88,39 68,57 73,84 50,71 27,84 32,57 12,39 39,36"
              fill={accentHex || "#FACC15"}
              stroke="#CA8A04"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </>
        );
      case "heart":
        return (
          <>
            <path
              d="M50 82 C24 66 14 48 16 34 C18 20 32 16 44 24 C47 26 49 29 50 32 C51 29 53 26 56 24 C68 16 82 20 84 34 C86 48 76 66 50 82 Z"
              fill={accentHex || "#EC4899"}
              stroke="#BE185D"
              strokeWidth="3"
            />
          </>
        );
      case "circle":
        return <circle cx="50" cy="50" r="32" fill={accentHex || "#EF4444"} stroke="#1F2937" strokeWidth="3" strokeOpacity="0.25" />;
      case "square":
        return <rect x="20" y="20" width="60" height="60" rx="8" fill={accentHex || "#2563EB"} stroke="#1F2937" strokeWidth="3" strokeOpacity="0.25" />;
      case "triangle":
        return <polygon points="50,16 84,80 16,80" fill={accentHex || "#16A34A"} stroke="#1F2937" strokeWidth="3" strokeOpacity="0.25" strokeLinejoin="round" />;
      case "rectangle":
        return <rect x="14" y="28" width="72" height="44" rx="8" fill={accentHex || "#8B5CF6"} stroke="#1F2937" strokeWidth="3" strokeOpacity="0.25" />;
      case "flower":
        return (
          <>
            <circle cx="50" cy="24" r="13" fill="#F472B6" stroke="#DB2777" strokeWidth="2.5" />
            <circle cx="72" cy="42" r="13" fill="#F472B6" stroke="#DB2777" strokeWidth="2.5" />
            <circle cx="64" cy="68" r="13" fill="#F472B6" stroke="#DB2777" strokeWidth="2.5" />
            <circle cx="36" cy="68" r="13" fill="#F472B6" stroke="#DB2777" strokeWidth="2.5" />
            <circle cx="28" cy="42" r="13" fill="#F472B6" stroke="#DB2777" strokeWidth="2.5" />
            <circle cx="50" cy="49" r="13" fill="#FACC15" stroke="#CA8A04" strokeWidth="2.5" />
          </>
        );
      case "tree":
        return (
          <>
            <rect x="43" y="58" width="14" height="28" rx="4" fill="#92400E" stroke="#78350F" strokeWidth="2.5" />
            <circle cx="35" cy="46" r="19" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
            <circle cx="65" cy="46" r="19" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
            <circle cx="50" cy="30" r="21" fill="#22C55E" stroke="#15803D" strokeWidth="2.5" />
            <circle cx="40" cy="36" r="4" fill="#EF4444" />
            <circle cx="60" cy="44" r="4" fill="#EF4444" />
            <circle cx="48" cy="24" r="4" fill="#EF4444" />
          </>
        );
      case "rainbow":
        return (
          <>
            <path d="M16 68 A34 34 0 0 1 84 68" fill="none" stroke="#EF4444" strokeWidth="7" strokeLinecap="round" />
            <path d="M23 68 A27 27 0 0 1 77 68" fill="none" stroke="#FACC15" strokeWidth="7" strokeLinecap="round" />
            <path d="M30 68 A20 20 0 0 1 70 68" fill="none" stroke="#22C55E" strokeWidth="7" strokeLinecap="round" />
            <path d="M37 68 A13 13 0 0 1 63 68" fill="none" stroke="#38BDF8" strokeWidth="7" strokeLinecap="round" />
            <circle cx="22" cy="70" r="9" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
            <circle cx="78" cy="70" r="9" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          </>
        );
      case "cloud":
        return (
          <>
            <circle cx="34" cy="54" r="16" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2.5" />
            <circle cx="52" cy="44" r="20" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2.5" />
            <circle cx="70" cy="54" r="15" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2.5" />
            <rect x="30" y="54" width="42" height="16" fill="#FFFFFF" />
            <line x1="28" y1="70" x2="72" y2="70" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );
      case "house":
        return (
          <>
            <rect x="24" y="46" width="52" height="38" rx="4" fill="#FEF3C7" stroke="#B45309" strokeWidth="3" />
            <polygon points="14,48 50,16 86,48" fill="#EF4444" stroke="#991B1B" strokeWidth="3" strokeLinejoin="round" />
            <rect x="43" y="58" width="14" height="26" rx="2" fill="#92400E" />
            <rect x="29" y="54" width="10" height="10" rx="2" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
            <rect x="61" y="54" width="10" height="10" rx="2" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
          </>
        );
      case "book":
        return (
          <>
            <path d="M16 26 Q34 20 50 28 L50 78 Q34 70 16 76 Z" fill="#60A5FA" stroke="#1D4ED8" strokeWidth="3" strokeLinejoin="round" />
            <path d="M84 26 Q66 20 50 28 L50 78 Q66 70 84 76 Z" fill="#93C5FD" stroke="#1D4ED8" strokeWidth="3" strokeLinejoin="round" />
            <line x1="25" y1="40" x2="41" y2="42" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            <line x1="25" y1="52" x2="41" y2="54" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
            <line x1="59" y1="42" x2="75" y2="40" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          </>
        );
      case "ball":
        return (
          <>
            <circle cx="50" cy="50" r="32" fill="#FFFFFF" stroke="#1F2937" strokeWidth="3" />
            <path d="M50 18 Q64 50 50 82 Q24 68 20 42 Q34 22 50 18 Z" fill="#EF4444" />
            <path d="M50 18 Q74 26 80 50 Q66 56 50 50 Z" fill="#3B82F6" />
            <circle cx="50" cy="50" r="32" fill="none" stroke="#1F2937" strokeWidth="3" />
          </>
        );
      case "teddy":
        return (
          <>
            <circle cx="28" cy="28" r="10" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
            <circle cx="72" cy="28" r="10" fill="#B45309" stroke="#78350F" strokeWidth="2.5" />
            <circle cx="28" cy="28" r="5" fill="#FDE68A" />
            <circle cx="72" cy="28" r="5" fill="#FDE68A" />
            <ellipse cx="50" cy="68" rx="22" ry="20" fill="#D97706" stroke="#78350F" strokeWidth="3" />
            <circle cx="50" cy="40" r="22" fill="#D97706" stroke="#78350F" strokeWidth="3" />
            <ellipse cx="50" cy="46" rx="11" ry="8" fill="#FEF3C7" />
            <circle cx="41" cy="36" r="3.2" fill="#1F2937" />
            <circle cx="59" cy="36" r="3.2" fill="#1F2937" />
            <ellipse cx="50" cy="43" rx="4" ry="2.8" fill="#451A03" />
            <ellipse cx="50" cy="69" rx="12" ry="11" fill="#FEF3C7" />
          </>
        );
      case "bed":
        return (
          <>
            <rect x="14" y="34" width="10" height="48" rx="3" fill="#92400E" stroke="#78350F" strokeWidth="2.5" />
            <rect x="76" y="48" width="10" height="34" rx="3" fill="#92400E" stroke="#78350F" strokeWidth="2.5" />
            <rect x="24" y="54" width="52" height="16" rx="4" fill="#93C5FD" stroke="#1D4ED8" strokeWidth="2.5" />
            <rect x="24" y="42" width="18" height="12" rx="5" fill="#FFFFFF" stroke="#64748B" strokeWidth="2" />
            <rect x="42" y="48" width="34" height="18" rx="4" fill="#60A5FA" stroke="#1D4ED8" strokeWidth="2" />
          </>
        );
      default:
        return (
          <>
            <circle cx="50" cy="50" r="30" fill={accentHex || "#F59E0B"} opacity="0.2" />
            <polygon points="50,20 59,40 80,43 65,57 68,78 50,68 32,78 35,57 20,43 41,40" fill={accentHex || "#F59E0B"} stroke="#B45309" strokeWidth="2.5" />
          </>
        );
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={cn("shrink-0 select-none overflow-visible", className)}
      aria-hidden="true"
    >
      {renderArt()}
    </svg>
  );
}
