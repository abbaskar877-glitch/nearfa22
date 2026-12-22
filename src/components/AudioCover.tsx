import { useId } from "react";
import { cn } from "../lib/utils";

export type PodcastPosterThemeId =
  | "night-arch"
  | "desert-echo"
  | "olive-lantern"
  | "sea-stories";

export interface AudioCardPalette {
  id: PodcastPosterThemeId;
  bg: string;
  solid: string;
  outerFrame: string;
  innerBorder: string;
  border: string;
  accent: string;
  cream: string;
  subtext: string;
  ink: string;
  wave: string;
  waveAlt: string;
  subtitleAr: string;
  subtitleEn: string;
}

export const AUDIO_CARD_PALETTES: readonly AudioCardPalette[] = [
  {
    id: "night-arch",
    bg: "linear-gradient(180deg, #273056 0%, #1D2340 52%, #161B32 100%)",
    solid: "#1D2340",
    outerFrame: "#2A3253",
    innerBorder: "#7B8BB5",
    border: "rgba(123, 139, 181, 0.52)",
    accent: "#C8D3EC",
    cream: "#F4EBD9",
    subtext: "#CBD3E6",
    ink: "#1A203B",
    wave: "#D6DFF2",
    waveAlt: "#8E9EC6",
    subtitleAr: "بث صوتي · قصص مسموعة",
    subtitleEn: "Audio series · Spoken stories",
  },
  {
    id: "desert-echo",
    bg: "linear-gradient(180deg, #9C5330 0%, #C67C4B 46%, #74351C 76%, #4A2010 100%)",
    solid: "#7A3A1E",
    outerFrame: "#DFAD86",
    innerBorder: "#F0CFAF",
    border: "rgba(240, 207, 175, 0.58)",
    accent: "#F3D3AE",
    cream: "#FAF0E1",
    subtext: "#F3DEC3",
    ink: "#592613",
    wave: "#F6DFC3",
    waveAlt: "#DDA67B",
    subtitleAr: "حوار صوتي · مشاهد واقعية",
    subtitleEn: "Dialogue · Real scenes",
  },
  {
    id: "olive-lantern",
    bg: "linear-gradient(180deg, #424837 0%, #343A2B 58%, #252A1F 100%)",
    solid: "#32372A",
    outerFrame: "#6B7059",
    innerBorder: "#969B82",
    border: "rgba(150, 155, 130, 0.54)",
    accent: "#D5D9C3",
    cream: "#F1ECDB",
    subtext: "#D2CEBC",
    ink: "#282D21",
    wave: "#D7D6BF",
    waveAlt: "#9AA083",
    subtitleAr: "بودكاست حواري · تأملات",
    subtitleEn: "Talk podcast · Reflections",
  },
  {
    id: "sea-stories",
    bg: "linear-gradient(180deg, #215167 0%, #194256 54%, #102B38 100%)",
    solid: "#183F52",
    outerFrame: "#588A9E",
    innerBorder: "#8CB9C9",
    border: "rgba(140, 185, 201, 0.55)",
    accent: "#B8DCE6",
    cream: "#EEF3F0",
    subtext: "#C9DEE3",
    ink: "#153747",
    wave: "#D4E8EB",
    waveAlt: "#7CAFC2",
    subtitleAr: "بودكاست روائي · حكايات مسموعة",
    subtitleEn: "Story podcast · Audio tales",
  },
] as const;

const WAVE_OFFSETS = [0, 1, 2, 3, 4, 5, 6] as const;

function hashAudioSeed(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getAudioPalette(
  id: string,
  title: string,
  episodeNumber?: number,
): AudioCardPalette {
  if (typeof episodeNumber === "number" && episodeNumber > 0) {
    return AUDIO_CARD_PALETTES[(episodeNumber - 1) % AUDIO_CARD_PALETTES.length];
  }
  return AUDIO_CARD_PALETTES[hashAudioSeed(`${id}:${title}`) % AUDIO_CARD_PALETTES.length];
}

function formatShortTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Generates crisp multi-line linocut acoustic wave ribbons crossing horizontally.
 */
function buildPosterWavePaths(
  yBase: number,
  amp: number,
  phase: number,
  count: number,
  spread: number,
  width = 240,
): string[] {
  const w1 = width * 0.25;
  const w2 = width * 0.5;
  const w3 = width * 0.75;
  return Array.from({ length: count }, (_, idx) => {
    const t = idx - (count - 1) / 2;
    const y0 = yBase + t * spread + Math.sin(phase + idx * 0.55) * amp * 0.35;
    const c1 = yBase + t * spread * 1.15 - amp * Math.cos(phase + idx * 0.38);
    const c2 = yBase - t * spread * 0.6 + amp * 1.05 * Math.sin(phase + idx * 0.42);
    const ym = yBase + t * spread * 0.45 + Math.cos(phase + idx * 0.32) * amp * 0.25;
    const c3 = yBase + t * spread * 0.9 - amp * 0.92 * Math.sin(phase + idx * 0.46);
    const c4 = yBase - t * spread * 0.8 + amp * 0.78 * Math.cos(phase + idx * 0.3);
    const yEnd = yBase + t * spread * 0.95 - Math.sin(phase + idx * 0.5) * amp * 0.3;
    return `M -4 ${y0.toFixed(1)} C ${w1.toFixed(1)} ${c1.toFixed(1)}, ${(w2 - 14).toFixed(1)} ${c2.toFixed(1)}, ${w2.toFixed(1)} ${ym.toFixed(1)} C ${(w2 + 16).toFixed(1)} ${c3.toFixed(1)}, ${w3.toFixed(1)} ${c4.toFixed(1)}, ${(width + 4).toFixed(1)} ${yEnd.toFixed(1)}`;
  });
}

function PosterCornerOrnaments({
  themeId,
  stroke,
}: {
  themeId: PodcastPosterThemeId;
  stroke: string;
}) {
  if (themeId === "night-arch") {
    return (
      <g fill="none" stroke={stroke} strokeWidth="0.95" strokeOpacity="0.8">
        {/* Outer & inner stepped vintage frame */}
        <rect x="7" y="7" width="226" height="306" rx="1" />
        <rect x="12" y="12" width="216" height="296" rx="1" strokeOpacity="0.58" />
        {/* Stepped corner brackets */}
        <path d="M 7 24 L 24 24 L 24 7 M 15 7 L 15 15 L 7 15" />
        <path d="M 233 24 L 216 24 L 216 7 M 225 7 L 225 15 L 233 15" />
        <path d="M 7 296 L 24 296 L 24 313 M 15 313 L 15 305 L 7 305" />
        <path d="M 233 296 L 216 296 L 216 313 M 225 313 L 225 305 L 233 305" />
        {/* Subtle side notch ticks */}
        <path d="M 100 12 L 106 16 L 134 16 L 140 12" strokeOpacity="0.5" />
        <path d="M 100 308 L 106 304 L 134 304 L 140 308" strokeOpacity="0.5" />
      </g>
    );
  }

  if (themeId === "desert-echo") {
    return (
      <g fill="none" stroke={stroke} strokeWidth="0.95" strokeOpacity="0.85">
        <rect x="11" y="11" width="218" height="298" rx="1" />
        <rect x="15" y="15" width="210" height="290" rx="1" strokeOpacity="0.45" />
        {/* Botanical corner flourishes */}
        <g strokeWidth="1" strokeLinecap="round">
          <path d="M 11 38 C 19 38, 22 28, 28 28 M 38 11 C 38 19, 28 22, 28 28" />
          <path d="M 17 20 C 21 20, 22 24, 22 27 M 20 17 C 20 21, 24 22, 27 22" strokeOpacity="0.7" />
          <circle cx="28" cy="28" r="1.4" fill={stroke} />

          <path d="M 229 38 C 221 38, 218 28, 212 28 M 202 11 C 202 19, 212 22, 212 28" />
          <path d="M 223 20 C 219 20, 218 24, 218 27 M 220 17 C 220 21, 216 22, 213 22" strokeOpacity="0.7" />
          <circle cx="212" cy="28" r="1.4" fill={stroke} />

          <path d="M 11 282 C 19 282, 22 292, 28 292 M 38 309 C 38 301, 28 298, 28 292" />
          <path d="M 17 300 C 21 300, 22 296, 22 293 M 20 303 C 20 299, 24 298, 27 298" strokeOpacity="0.7" />
          <circle cx="28" cy="292" r="1.4" fill={stroke} />

          <path d="M 229 282 C 221 282, 218 292, 212 292 M 202 309 C 202 301, 212 298, 212 292" />
          <path d="M 223 300 C 219 300, 218 296, 218 293 M 220 303 C 220 299, 216 298, 213 298" strokeOpacity="0.7" />
          <circle cx="212" cy="292" r="1.4" fill={stroke} />
        </g>
      </g>
    );
  }

  if (themeId === "olive-lantern") {
    return (
      <g fill="none" stroke={stroke} strokeWidth="1" strokeOpacity="0.72">
        <rect x="11" y="11" width="218" height="298" rx="1" />
        <rect x="15.5" y="15.5" width="209" height="289" rx="1" strokeWidth="0.65" strokeOpacity="0.5" />
        {/* Tiny square miter corner marks */}
        <path d="M 11 22 L 22 22 L 22 11" strokeOpacity="0.45" />
        <path d="M 229 22 L 218 22 L 218 11" strokeOpacity="0.45" />
        <path d="M 11 298 L 22 298 L 22 309" strokeOpacity="0.45" />
        <path d="M 229 298 L 218 298 L 218 309" strokeOpacity="0.45" />
      </g>
    );
  }

  // sea-stories
  return (
    <g fill="none" stroke={stroke} strokeWidth="1" strokeOpacity="0.82">
      <rect x="10" y="10" width="220" height="300" rx="1" />
      <rect x="14.5" y="14.5" width="211" height="291" rx="1" strokeWidth="0.6" strokeOpacity="0.46" />
      {/* Nautical arrow / compass corner ticks */}
      <g strokeLinecap="round" strokeLinejoin="round">
        <path d="M 19 19 L 29 29 M 19 27 L 19 19 L 27 19" />
        <path d="M 221 19 L 211 29 M 221 27 L 221 19 L 213 19" />
        <path d="M 19 301 L 29 291 M 19 293 L 19 301 L 27 301" />
        <path d="M 221 301 L 211 291 M 221 293 L 221 301 L 213 301" />
      </g>
    </g>
  );
}

/**
 * Full-bleed poster artwork (zero filters / zero blur for 60fps mobile scrolling).
 */
function PosterSceneSvg({
  palette,
  uid,
}: {
  palette: AudioCardPalette;
  uid: string;
}) {
  if (palette.id === "night-arch") {
    const wavePaths = buildPosterWavePaths(194, 15, 0.4, 7, 3.3);
    const clipId = `arch-clip-${uid}`;
    const skyId = `arch-sky-${uid}`;
    return (
      <svg
        viewBox="0 0 240 320"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full"
      >
        <defs>
          <clipPath id={clipId}>
            <path d="M 80 232 L 80 166 Q 80 132 120 116 Q 160 132 160 166 L 160 232 Z" />
          </clipPath>
          <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0E1326" />
            <stop offset="68%" stopColor="#1B254A" />
            <stop offset="100%" stopColor="#283563" />
          </linearGradient>
        </defs>

        {/* Subtle distant twilight clouds behind arch */}
        <path
          d="M 10 142 Q 36 132 58 140 Q 74 146 84 144 L 84 156 L 10 156 Z"
          fill="#35416E"
          fillOpacity="0.45"
        />
        <path
          d="M 156 134 Q 178 122 198 130 Q 214 134 228 128 L 228 144 L 156 144 Z"
          fill="#3A4777"
          fillOpacity="0.42"
        />
        <path
          d="M 24 166 Q 52 154 78 164 L 78 175 L 24 175 Z"
          fill="#2D3760"
          fillOpacity="0.38"
        />

        {/* Subtle stars around upper arch */}
        <g fill={palette.cream} fillOpacity="0.65">
          <circle cx="52" cy="128" r="1" />
          <circle cx="192" cy="118" r="1.15" />
          <circle cx="68" cy="152" r="0.8" />
          <circle cx="180" cy="154" r="0.9" />
        </g>

        {/* Pointed Islamic Arch Window */}
        <g>
          {/* Outer arched stone bevel */}
          <path
            d="M 74 234 L 74 164 Q 74 128 120 110 Q 166 128 166 164 L 166 234 Z"
            fill="#60719E"
            fillOpacity="0.42"
            stroke="#8A9AC4"
            strokeWidth="1.2"
          />
          <g clipPath={`url(#${clipId})`}>
            <rect x="78" y="114" width="84" height="120" fill={`url(#${skyId})`} />
            {/* Tiny twinkling stars inside arch */}
            <g fill={palette.cream}>
              <circle cx="98" cy="140" r="1" opacity="0.85" />
              <circle cx="144" cy="144" r="0.9" opacity="0.7" />
              <circle cx="136" cy="166" r="1.1" opacity="0.75" />
              <circle cx="94" cy="162" r="0.75" opacity="0.6" />
              <path
                d="M 109 135 L 110 138 L 113 139 L 110 140 L 109 143 L 108 140 L 105 139 L 108 138 Z"
                opacity="0.9"
              />
            </g>
            {/* Crescent moon */}
            <path
              d="M 127 140 A 15 15 0 1 0 136 164 A 11.5 11.5 0 1 1 127 140 Z"
              fill={palette.cream}
            />
            {/* Soft mist bank */}
            <path
              d="M 78 190 Q 98 183 120 189 Q 142 195 162 186 L 162 210 L 78 210 Z"
              fill="#3A4A7C"
              fillOpacity="0.55"
            />
            {/* Distant domes & minaret silhouette */}
            <path
              d="M 78 232 L 78 206 L 90 206 L 90 198 C 90 192 98 192 98 198 L 98 206 L 104 206 L 104 188 L 107 183 L 110 188 L 110 208 L 122 208 C 124 198 138 198 140 208 L 146 208 L 146 201 L 162 201 L 162 232 Z"
              fill="#0D1224"
              fillOpacity="0.88"
            />
          </g>
          {/* Crisp inner arch molding */}
          <path
            d="M 80 232 L 80 166 Q 80 132 120 116 Q 160 132 160 166 L 160 232 Z"
            fill="none"
            stroke={palette.cream}
            strokeWidth="0.8"
            strokeOpacity="0.45"
          />
          {/* Base sill */}
          <rect x="70" y="232" width="100" height="4.5" rx="1" fill="#8A9AC4" fillOpacity="0.55" />
        </g>

        {/* Fine sweeping acoustic wave ribbon crossing the arch */}
        <g fill="none" strokeLinecap="round">
          {wavePaths.map((d, i) => (
            <path
              key={i}
              d={d}
              stroke={i % 2 === 0 ? palette.wave : palette.waveAlt}
              strokeWidth={i === 3 ? "1.1" : "0.65"}
              strokeOpacity={0.28 + (i / 6) * 0.34}
            />
          ))}
        </g>

        <PosterCornerOrnaments themeId={palette.id} stroke={palette.innerBorder} />
      </svg>
    );
  }

  if (palette.id === "desert-echo") {
    const wavePaths = buildPosterWavePaths(148, 12, 1.35, 6, 3.2);
    const sunGrad = `desert-sun-${uid}`;
    return (
      <svg
        viewBox="0 0 240 320"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full"
      >
        <defs>
          <radialGradient id={sunGrad} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F8D8AE" stopOpacity="0.88" />
            <stop offset="68%" stopColor="#E4A36C" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#C87E4B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer matte terracotta-peach border band */}
        <rect x="0" y="0" width="240" height="320" fill="none" stroke={palette.outerFrame} strokeWidth="14" />

        {/* Soft horizon sun glow + solid vintage disc */}
        <circle cx="64" cy="128" r="34" fill={`url(#${sunGrad})`} />
        <circle cx="64" cy="128" r="14.5" fill="#F2CAA0" fillOpacity="0.72" />

        {/* Trailing fine sound wave ribbons behind swallow */}
        <g fill="none" strokeLinecap="round">
          {wavePaths.map((d, i) => (
            <path
              key={i}
              d={d}
              stroke={palette.wave}
              strokeWidth={i === 2 ? "1.05" : "0.62"}
              strokeOpacity={0.26 + (i / 5) * 0.34}
            />
          ))}
        </g>

        {/* Soaring swallow silhouette (upper-right) */}
        <g transform="translate(152 132) rotate(-10)">
          <path
            d="M 2 2 C -10 -12, -26 -24, -40 -26 C -30 -12, -20 0, -10 8 C -20 14, -28 24, -36 30 C -20 26, -8 18, 4 12 C 16 14, 28 16, 36 12 C 26 6, 16 4, 8 4 C 14 -6, 20 -16, 24 -26 C 14 -18, 8 -8, 2 2 Z"
            fill="#3B190B"
            fillOpacity="0.92"
          />
          {/* Subtle cream belly/wing feather highlights */}
          <path
            d="M -2 5 C 6 8, 16 9, 25 8"
            fill="none"
            stroke="#F6DFC3"
            strokeWidth="1.2"
            strokeOpacity="0.75"
          />
          <path
            d="M -26 -19 C -18 -12, -12 -5, -6 2 M -18 -16 C -11 -9, -6 -3, -2 2"
            fill="none"
            stroke="#E7B385"
            strokeWidth="0.7"
            strokeOpacity="0.55"
          />
        </g>

        {/* Layered desert sand dunes */}
        <path
          d="M 7 202 Q 52 178 104 196 Q 158 214 233 176 L 233 313 L 7 313 Z"
          fill="#B76A3B"
        />
        <path
          d="M 7 212 Q 70 198 134 218 Q 186 232 233 198 L 233 313 L 7 313 Z"
          fill="#8E4322"
        />
        {/* Crisp dune ridge highlight */}
        <path
          d="M 7 212 Q 70 198 134 218 Q 186 232 233 198"
          fill="none"
          stroke="#E5AF7E"
          strokeWidth="0.95"
          strokeOpacity="0.6"
        />
        <path
          d="M 7 242 Q 66 226 126 244 Q 182 260 233 226 L 233 313 L 7 313 Z"
          fill="#5A2512"
        />
        <path
          d="M 7 242 Q 66 226 126 244 Q 182 260 233 226"
          fill="none"
          stroke="#CE8856"
          strokeWidth="0.85"
          strokeOpacity="0.5"
        />
        <path
          d="M 7 272 Q 92 252 162 274 Q 204 286 233 272 L 233 313 L 7 313 Z"
          fill="#3E180B"
        />

        {/* Long shadow of traveler */}
        <polygon points="82,226 91,226 42,260 24,256" fill="#2A0F06" fillOpacity="0.62" />

        {/* Traveler silhouette with backpack */}
        <g transform="translate(82 178)" fill="#2B1007">
          <circle cx="9" cy="6" r="4.2" />
          <path d="M 3 12 L 13 12 L 14 27 L 5 29 L 1 25 Z" />
          {/* Backpack */}
          <rect x="-1" y="13" width="6.5" height="13" rx="2" fill="#3B170A" />
          {/* Striding legs */}
          <path
            d="M 7 28 L 2 46 L 6 47 L 10 32 L 14 48 L 18 47 L 13 27 Z"
          />
          {/* Walking stick */}
          <line x1="16" y1="22" x2="21" y2="48" stroke="#2B1007" strokeWidth="1.2" />
        </g>

        <PosterCornerOrnaments themeId={palette.id} stroke={palette.innerBorder} />
      </svg>
    );
  }

  if (palette.id === "olive-lantern") {
    const wavePaths = buildPosterWavePaths(192, 13, 2.1, 6, 3.3);
    const glowGrad = `lantern-glow-${uid}`;
    return (
      <svg
        viewBox="0 0 240 320"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full"
      >
        <defs>
          <radialGradient id={glowGrad} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F8F0CC" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#D8CFA0" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#2E3326" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Outer matte olive-sage border frame */}
        <rect x="0" y="0" width="240" height="320" fill="none" stroke={palette.outerFrame} strokeWidth="14" />

        {/* Sweeping muted cream sound waves behind lantern */}
        <g fill="none" strokeLinecap="round">
          {wavePaths.map((d, i) => (
            <path
              key={i}
              d={d}
              stroke={i % 2 === 0 ? palette.wave : palette.waveAlt}
              strokeWidth={i === 3 ? "1.05" : "0.65"}
              strokeOpacity={0.28 + (i / 6) * 0.34}
            />
          ))}
        </g>

        {/* Subtle radial glow around lantern flame (pure gradient, zero blur filter) */}
        <circle cx="120" cy="196" r="46" fill={`url(#${glowGrad})`} />

        {/* Left olive branch */}
        <g fill="none" stroke="#B6B9A0" strokeWidth="1.15" strokeLinecap="round">
          <path d="M 88 242 C 74 226, 62 204, 58 174" />
          <g fill="#5B614C" stroke="#C5C7B0" strokeWidth="0.75">
            <path d="M 78 228 C 66 226, 60 218, 56 212 C 66 214, 74 220, 78 228 Z" />
            <path d="M 80 225 C 84 214, 84 206, 82 198 C 76 208, 74 216, 80 225 Z" />
            <path d="M 68 208 C 56 204, 50 196, 46 188 C 56 190, 64 198, 68 208 Z" />
            <path d="M 67 202 C 74 192, 76 182, 76 174 C 66 182, 62 192, 67 202 Z" />
            <path d="M 60 184 C 50 176, 46 168, 44 160 C 54 164, 58 172, 60 184 Z" />
            <path d="M 59 178 C 64 166, 66 158, 64 150 C 58 158, 56 168, 59 178 Z" />
          </g>
        </g>

        {/* Right olive branch */}
        <g fill="none" stroke="#B6B9A0" strokeWidth="1.15" strokeLinecap="round">
          <path d="M 152 242 C 166 226, 178 204, 182 174" />
          <g fill="#5B614C" stroke="#C5C7B0" strokeWidth="0.75">
            <path d="M 162 228 C 174 226, 180 218, 184 212 C 174 214, 166 220, 162 228 Z" />
            <path d="M 160 225 C 156 214, 156 206, 158 198 C 164 208, 166 216, 160 225 Z" />
            <path d="M 172 208 C 184 204, 190 196, 194 188 C 184 190, 176 198, 172 208 Z" />
            <path d="M 173 202 C 166 192, 164 182, 164 174 C 174 182, 178 192, 173 202 Z" />
            <path d="M 180 184 C 190 176, 194 168, 196 160 C 186 164, 182 172, 180 184 Z" />
            <path d="M 181 178 C 176 166, 174 158, 176 150 C 182 158, 184 168, 181 178 Z" />
          </g>
        </g>

        {/* Delicate cord suspending lantern */}
        <line x1="120" y1="118" x2="120" y2="148" stroke="#D5D2BE" strokeWidth="1" strokeDasharray="2 2" strokeOpacity="0.65" />

        {/* Vintage Hanging Oil Lantern */}
        <g stroke="#E3DEC8" strokeWidth="1.2" strokeLinejoin="round">
          {/* Top hanging ring */}
          <circle cx="120" cy="153" r="6" fill="none" />
          {/* Domed cap */}
          <path d="M 105 170 Q 120 154 135 170 Z" fill="#464C39" />
          <rect x="101" y="170" width="38" height="4.5" rx="1.5" fill="#5D644C" />
          {/* Glass chamber */}
          <path
            d="M 106 174.5 Q 99 196 107 216 L 133 216 Q 141 196 134 174.5 Z"
            fill="#F4EED3"
            fillOpacity="0.22"
          />
          {/* Inner warm flame glow */}
          <path
            d="M 120 183 C 127 194, 126 204, 120 207 C 114 204, 113 194, 120 183 Z"
            fill="#F8F1D2"
            stroke="none"
          />
          {/* Protective cage bars */}
          <path d="M 102 174 C 95 194, 96 210, 106 218 M 138 174 C 145 194, 144 210, 134 218" fill="none" />
          <line x1="120" y1="175" x2="120" y2="216" strokeOpacity="0.38" strokeWidth="0.7" />
          <line x1="103" y1="196" x2="137" y2="196" strokeOpacity="0.35" strokeWidth="0.7" />
          {/* Riveted base */}
          <rect x="103" y="216" width="34" height="5" rx="1" fill="#585E48" />
          <path d="M 105 221 L 100 232 L 140 232 L 135 221 Z" fill="#3D4332" />
          <rect x="98" y="232" width="44" height="4.5" rx="1.5" fill="#636952" />
        </g>

        <PosterCornerOrnaments themeId={palette.id} stroke={palette.innerBorder} />
      </svg>
    );
  }

  // sea-stories
  const wavePaths = buildPosterWavePaths(218, 13, 0.9, 6, 3.3);
  return (
    <svg
      viewBox="0 0 240 320"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
    >
      {/* Outer matte seafoam-slate border band */}
      <rect x="0" y="0" width="240" height="320" fill="none" stroke={palette.outerFrame} strokeWidth="14" />

      {/* Scattered night stars over ocean horizon */}
      <g fill={palette.cream}>
        <path d="M 48 122 L 49.4 125.6 L 53 127 L 49.4 128.4 L 48 132 L 46.6 128.4 L 43 127 L 46.6 125.6 Z" fillOpacity="0.88" />
        <path d="M 192 128 L 193.2 130.8 L 196 132 L 193.2 133.2 L 192 136 L 190.8 133.2 L 188 132 L 190.8 130.8 Z" fillOpacity="0.82" />
        <circle cx="84" cy="116" r="1" fillOpacity="0.7" />
        <circle cx="164" cy="120" r="0.9" fillOpacity="0.65" />
        <circle cx="38" cy="148" r="0.9" fillOpacity="0.6" />
        <circle cx="118" cy="134" r="0.8" fillOpacity="0.55" />
        <circle cx="204" cy="152" r="1" fillOpacity="0.65" />
      </g>

      {/* Distant calm sea horizon bands */}
      <path d="M 7 182 Q 66 174 126 182 Q 186 190 233 178 L 233 313 L 7 313 Z" fill="#23576D" />
      <path d="M 7 190 Q 74 180 144 190 Q 192 196 233 188" fill="none" stroke="#9DC4CF" strokeWidth="0.9" strokeOpacity="0.48" />

      {/* Wooden Rowboat riding the waves */}
      <g transform="translate(120 174) rotate(-8)">
        {/* Interior hull depth */}
        <path
          d="M -56 -10 Q -2 4 56 -14 L 46 6 Q -2 20 -48 6 Z"
          fill="#122F3D"
          stroke="#DCE8EA"
          strokeWidth="1.2"
        />
        {/* Wooden bench thwarts */}
        <path d="M -28 -5 L -24 5 M -4 -1 L -2 8 M 20 -4 L 22 4" stroke="#C8DDE1" strokeWidth="2.4" strokeLinecap="round" />
        {/* Outer planked hull */}
        <path
          d="M -56 -10 Q -48 16 -24 22 Q 4 28 32 20 Q 50 14 56 -14 Q 2 2 -56 -10 Z"
          fill="#8AB4C0"
          stroke="#133342"
          strokeWidth="1.1"
        />
        {/* Woodcut plank rib lines */}
        <path d="M -50 0 Q -2 14 51 -4" fill="none" stroke="#153747" strokeWidth="0.85" strokeOpacity="0.7" />
        <path d="M -42 9 Q -2 20 42 5" fill="none" stroke="#153747" strokeWidth="0.85" strokeOpacity="0.65" />
        {/* Crisp gunwale rim highlight */}
        <path d="M -56 -10 Q -2 2 56 -14" fill="none" stroke="#EEF3F0" strokeWidth="1.7" strokeLinecap="round" />
      </g>

      {/* Rolling carved ocean wave crests overlapping boat base */}
      <path
        d="M 7 202 Q 42 186 78 202 Q 114 218 152 198 Q 190 180 233 200 L 233 313 L 7 313 Z"
        fill="#194558"
      />
      <path
        d="M 7 202 Q 42 186 78 202 Q 114 218 152 198 Q 190 180 233 200"
        fill="none"
        stroke="#B8DAE2"
        strokeWidth="1.15"
        strokeOpacity="0.62"
      />
      <path
        d="M 7 212 Q 52 198 96 214 Q 140 228 184 208 Q 212 198 233 210"
        fill="none"
        stroke="#7FB0C0"
        strokeWidth="0.85"
        strokeOpacity="0.48"
      />

      {/* Deep lower ocean plane */}
      <path
        d="M 7 224 Q 68 208 130 226 Q 186 240 233 218 L 233 313 L 7 313 Z"
        fill="#102C3A"
      />

      {/* Sweeping fine sea-wave acoustic ribbon */}
      <g fill="none" strokeLinecap="round">
        {wavePaths.map((d, i) => (
          <path
            key={i}
            d={d}
            stroke={i % 2 === 0 ? palette.wave : palette.waveAlt}
            strokeWidth={i === 2 ? "1.05" : "0.65"}
            strokeOpacity={0.3 + (i / 5) * 0.34}
          />
        ))}
      </g>

      <PosterCornerOrnaments themeId={palette.id} stroke={palette.innerBorder} />
    </svg>
  );
}

/**
 * Compact circular emblem used inside PodcastCapsulePlayer and compact thumbnails.
 */
export function PodcastPosterEmblem({
  themeId,
  cream,
  ink,
  accent,
  className,
}: {
  themeId: PodcastPosterThemeId;
  cream: string;
  ink: string;
  accent: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      {themeId === "night-arch" && (
        <g>
          <path
            d="M 16 50 L 16 28 Q 16 14 32 8 Q 48 14 48 28 L 48 50 Z"
            fill={ink}
            stroke={accent}
            strokeWidth="1.6"
          />
          <path
            d="M 35 20 A 8.5 8.5 0 1 0 40 34 A 6.6 6.6 0 1 1 35 20 Z"
            fill={cream}
          />
          <circle cx="24" cy="24" r="1.2" fill={cream} />
          <path
            d="M 6 42 Q 20 35 32 42 Q 44 49 58 41"
            fill="none"
            stroke={cream}
            strokeWidth="1.15"
            strokeOpacity="0.65"
          />
        </g>
      )}
      {themeId === "desert-echo" && (
        <g>
          <circle cx="22" cy="22" r="6.5" fill={cream} fillOpacity="0.82" />
          <path
            d="M 38 18 C 34 14, 28 12, 23 12 C 27 16, 31 19, 34 21 C 30 24, 27 28, 25 30 C 31 28, 35 25, 39 22 C 44 23, 48 23, 52 21 C 47 19, 43 18, 40 18 Z"
            fill={ink}
          />
          <path d="M 6 42 Q 24 34 40 42 Q 52 46 58 40 L 58 58 L 6 58 Z" fill={ink} fillOpacity="0.72" />
          <path d="M 6 48 Q 28 40 58 49" fill="none" stroke={cream} strokeWidth="1" strokeOpacity="0.55" />
        </g>
      )}
      {themeId === "olive-lantern" && (
        <g stroke={cream} strokeWidth="1.3" strokeLinejoin="round">
          <circle cx="32" cy="14" r="2.6" fill="none" />
          <path d="M 24 22 Q 32 14 40 22 Z" fill={ink} />
          <path d="M 25 22 Q 21 33 25 42 L 39 42 Q 43 33 39 22 Z" fill={cream} fillOpacity="0.2" />
          <path d="M 32 27 C 35 32, 35 36, 32 38 C 29 36, 29 32, 32 27 Z" fill={cream} stroke="none" />
          <path d="M 22 42 L 42 42 L 44 48 L 20 48 Z" fill={ink} />
          <path d="M 16 44 C 12 36, 12 28, 16 22 M 48 44 C 52 36, 52 28, 48 22" fill="none" stroke={accent} strokeWidth="1.2" />
        </g>
      )}
      {themeId === "sea-stories" && (
        <g>
          <path d="M 20 14 L 21 16.5 L 23.5 17.5 L 21 18.5 L 20 21 L 19 18.5 L 16.5 17.5 L 19 16.5 Z" fill={cream} />
          <circle cx="44" cy="16" r="1.2" fill={cream} />
          <g transform="translate(32 31) rotate(-7)">
            <path d="M -20 -4 Q 0 2 20 -5 L 15 5 Q 0 11 -16 5 Z" fill={accent} stroke={ink} strokeWidth="1.2" />
            <path d="M -20 -4 Q 0 2 20 -5" fill="none" stroke={cream} strokeWidth="1.4" strokeLinecap="round" />
          </g>
          <path d="M 6 43 Q 19 36 32 43 Q 45 50 58 41" fill="none" stroke={cream} strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.8" />
          <path d="M 6 49 Q 22 43 36 49 Q 48 53 58 47" fill="none" stroke={accent} strokeWidth="1.1" strokeLinecap="round" strokeOpacity="0.6" />
        </g>
      )}
    </svg>
  );
}

interface AudioCoverProps {
  id: string;
  title: string;
  arabicTitle: string;
  cefrCode: string;
  episodeNumber: number;
  durationSec?: number;
  variant?: "card" | "compact";
  size?: "sm" | "md";
  isPlaying?: boolean;
  uiLang?: string;
  className?: string;
}

export function AudioCover({
  id,
  title,
  arabicTitle,
  cefrCode,
  episodeNumber,
  durationSec = 600,
  variant = "card",
  size = "sm",
  isPlaying = false,
  uiLang,
  className,
}: AudioCoverProps) {
  const isNonAr = Boolean(uiLang && uiLang.split("-")[0] !== "ar");
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const palette = getAudioPalette(id, title, episodeNumber);
  const epTag = String(episodeNumber).padStart(2, "0");

  if (variant === "compact") {
    return (
      <div
        className={cn(
          "relative flex aspect-[3/4] shrink-0 flex-col items-center justify-between overflow-hidden rounded-[8px] p-1.5 text-center shadow-sm",
          className,
        )}
        style={{
          background: palette.bg,
          border: `1.5px solid ${palette.outerFrame}`,
        }}
      >
        {/* Crisp inner hairline frame */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] rounded-[5px]"
          style={{ border: `0.75px solid ${palette.border}` }}
        />

        {/* Top micro level mark */}
        <span
          dir="ltr"
          className="relative z-10 mt-0.5 text-[8.5px] font-bold tracking-wider tabular-nums"
          style={{
            color: palette.cream,
            fontFamily: '"Amiri", Georgia, serif',
          }}
        >
          {cefrCode}
        </span>

        {/* Centered vintage woodcut emblem */}
        <div className="relative z-10 flex w-full flex-1 items-center justify-center">
          <PodcastPosterEmblem
            themeId={palette.id}
            cream={palette.cream}
            ink={palette.ink}
            accent={palette.accent}
            className="size-[82%] max-h-[54px] max-w-[54px]"
          />
        </div>

        {/* Bottom miniature cream medallion OR playing bars */}
        <div className="relative z-10 mb-0.5 flex items-center justify-center gap-1">
          {isPlaying ? (
            <span
              className="flex h-4 items-center gap-[2px] rounded-full px-1.5"
              style={{ backgroundColor: palette.cream }}
            >
              {WAVE_OFFSETS.slice(0, 3).map((idx) => (
                <span
                  key={idx}
                  className="capsule-eq-bar w-[2px] rounded-full"
                  style={{
                    height: `${8 + (idx % 2) * 3}px`,
                    backgroundColor: palette.ink,
                    animationDelay: `${idx * 120}ms`,
                  }}
                />
              ))}
            </span>
          ) : (
            <span
              dir="ltr"
              className="text-[8.5px] font-bold tabular-nums"
              style={{ color: palette.subtext }}
            >
              {formatShortTime(durationSec)}
            </span>
          )}
        </div>
      </div>
    );
  }

  const isSm = size === "sm";

  return (
    <div
      className={cn(
        "relative flex aspect-[3/4] shrink-0 flex-col items-center justify-between overflow-hidden rounded-[8px] text-center shadow-[0_8px_20px_-10px_rgba(0,0,0,0.68)]",
        isSm ? "px-2.5 pb-2.5 pt-3.5" : "px-4 pb-3.5 pt-5",
        className,
      )}
      style={{ background: palette.bg }}
    >
      {/* Full-bleed vintage linocut poster scene + ornate double frame */}
      <PosterSceneSvg palette={palette} uid={uid} />

      {/* Top Editorial Poster Header: Eyebrow + Cream Serif Episode Title + Quiet Subtitle */}
      <div className="relative z-10 flex w-full flex-col items-center px-1">
        <span
          dir="ltr"
          className={cn(
            "font-semibold tracking-wider tabular-nums opacity-90",
            isSm ? "text-[7.5px]" : "text-[9px]",
          )}
          style={{ color: palette.subtext }}
        >
          {cefrCode} · {epTag} · {formatShortTime(durationSec)}
        </span>
        <p
          dir="auto"
          className={cn(
            "mt-0.5 line-clamp-2 w-full font-bold leading-[1.18]",
            isSm ? "text-[11.5px] sm:text-[12.5px]" : "text-[17px]",
          )}
          style={{
            color: palette.cream,
            fontFamily: '"Amiri", Georgia, "IBM Plex Sans Arabic", serif',
          }}
        >
          {isNonAr ? title || arabicTitle : arabicTitle || title}
        </p>
        <span
          className={cn(
            "mt-0.5 truncate w-full opacity-80",
            isSm ? "text-[6.8px]" : "text-[8.5px]",
          )}
          style={{ color: palette.subtext }}
        >
          {isNonAr ? palette.subtitleEn : palette.subtitleAr}
        </span>
      </div>

      {/* Bottom Signature Cream Play Medallion */}
      <div
        aria-hidden="true"
        className={cn(
          "relative z-10 flex shrink-0 items-center justify-center rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.34)] transition-transform duration-200 group-hover:scale-105",
          isSm ? "mb-1 size-6 sm:size-[26px]" : "mb-1.5 size-9",
        )}
        style={{ backgroundColor: palette.cream }}
      >
        {isPlaying ? (
          <span className="flex items-center gap-[2px]">
            {[0, 1, 2].map((idx) => (
              <span
                key={idx}
                className="capsule-eq-bar w-[2px] rounded-full"
                style={{
                  height: isSm ? `${7 + (idx % 2) * 3}px` : `${10 + (idx % 2) * 4}px`,
                  backgroundColor: palette.ink,
                  animationDelay: `${idx * 120}ms`,
                }}
              />
            ))}
          </span>
        ) : (
          <svg
            viewBox="0 0 16 16"
            className={cn(
              "translate-x-[0.7px]",
              isSm ? "size-2.5 sm:size-3" : "size-4",
            )}
            fill={palette.ink}
          >
            <path d="M 4 2.5 L 13.5 8 L 4 13.5 Z" />
          </svg>
        )}
      </div>
    </div>
  );
}
