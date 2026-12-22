interface StoryCoverMeta {
  id: string;
  level: number;
  title: string;
  arabicTitle?: string;
}

interface GhibliPalette {
  name: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  sunColor: string;
  sunHalo: string;
  cloudLight: string;
  cloudShadow: string;
  farHill: string;
  midHill: string;
  nearHill: string;
  foreground: string;
  waterTop: string;
  waterBottom: string;
  accentRoof: string;
  accentWarm: string;
  windowGlow: string;
  foliageLight: string;
  foliageDark: string;
  isNight?: boolean;
}

const GHIBLI_PALETTES: GhibliPalette[] = [
  {
    name: "Totoro Meadow Morning",
    skyTop: "#4B9CD3",
    skyMid: "#89C9EC",
    skyHorizon: "#FBF1D2",
    sunColor: "#FFF9DC",
    sunHalo: "#FFE49E",
    cloudLight: "#FFFDF6",
    cloudShadow: "#BDD8EC",
    farHill: "#6D9BC3",
    midHill: "#4B8673",
    nearHill: "#356B52",
    foreground: "#1E4535",
    waterTop: "#7DC4DC",
    waterBottom: "#4689A8",
    accentRoof: "#D66843",
    accentWarm: "#F2B65C",
    windowGlow: "#FFE694",
    foliageLight: "#6AA86D",
    foliageDark: "#244D3A",
  },
  {
    name: "Spirited Coastal Dusk",
    skyTop: "#3E5B99",
    skyMid: "#A27FA8",
    skyHorizon: "#F8BA8F",
    sunColor: "#FFF0BA",
    sunHalo: "#F59C7E",
    cloudLight: "#FFE7D4",
    cloudShadow: "#8C7DA8",
    farHill: "#5B6491",
    midHill: "#494E78",
    nearHill: "#343B5C",
    foreground: "#1F2640",
    waterTop: "#F2AD88",
    waterBottom: "#5775A8",
    accentRoof: "#B83B35",
    accentWarm: "#F7C86A",
    windowGlow: "#FFE28A",
    foliageLight: "#5B6A6B",
    foliageDark: "#222E3C",
  },
  {
    name: "Kiki Seaside Breeze",
    skyTop: "#3C89D0",
    skyMid: "#7EC2EE",
    skyHorizon: "#FAF4DC",
    sunColor: "#FFFCE8",
    sunHalo: "#FFE7A8",
    cloudLight: "#FFFFFF",
    cloudShadow: "#B6D6EE",
    farHill: "#689BC4",
    midHill: "#47858E",
    nearHill: "#2D6B68",
    foreground: "#1D4948",
    waterTop: "#55B3CF",
    waterBottom: "#2F789E",
    accentRoof: "#D95D41",
    accentWarm: "#E8C06F",
    windowGlow: "#FFEAA7",
    foliageLight: "#5D9E6C",
    foliageDark: "#204A3B",
  },
  {
    name: "Howl Alpine Golden Hour",
    skyTop: "#579ED1",
    skyMid: "#A3D3E6",
    skyHorizon: "#FCE4A6",
    sunColor: "#FFF8D4",
    sunHalo: "#F7CA79",
    cloudLight: "#FFF9EE",
    cloudShadow: "#A5BBD6",
    farHill: "#788CB8",
    midHill: "#56786E",
    nearHill: "#3B6251",
    foreground: "#223E31",
    waterTop: "#89C4CE",
    waterBottom: "#4D8B99",
    accentRoof: "#C75A44",
    accentWarm: "#E8AE54",
    windowGlow: "#FFE38E",
    foliageLight: "#7FB06B",
    foliageDark: "#284B36",
  },
  {
    name: "Laputa Misty Dawn",
    skyTop: "#5DAFC7",
    skyMid: "#9ED9D8",
    skyHorizon: "#F9E2BA",
    sunColor: "#FFFBE0",
    sunHalo: "#F5D098",
    cloudLight: "#FFFDF5",
    cloudShadow: "#B2D1D9",
    farHill: "#6C9BA3",
    midHill: "#4A8570",
    nearHill: "#2F6854",
    foreground: "#1B4437",
    waterTop: "#7ECBC6",
    waterBottom: "#428F94",
    accentRoof: "#C47D4E",
    accentWarm: "#7EE0D2",
    windowGlow: "#FFF0A8",
    foliageLight: "#76B583",
    foliageDark: "#1E4B3E",
  },
  {
    name: "Whisper Twilight Amber",
    skyTop: "#2E4374",
    skyMid: "#7A6A9B",
    skyHorizon: "#F2A57E",
    sunColor: "#FFEAA8",
    sunHalo: "#EA8C6B",
    cloudLight: "#FFDCCB",
    cloudShadow: "#6E6694",
    farHill: "#4A4E7A",
    midHill: "#393E63",
    nearHill: "#282D4A",
    foreground: "#171C32",
    waterTop: "#D9957E",
    waterBottom: "#46588A",
    accentRoof: "#A64A3E",
    accentWarm: "#FFB85C",
    windowGlow: "#FFE082",
    foliageLight: "#4B5D6B",
    foliageDark: "#1C2638",
  },
  {
    name: "Ponyo Turquoise Cove",
    skyTop: "#4AA7D8",
    skyMid: "#8ED6EA",
    skyHorizon: "#FFF4CC",
    sunColor: "#FFFFFF",
    sunHalo: "#FFE596",
    cloudLight: "#FFFFFF",
    cloudShadow: "#B8DBEE",
    farHill: "#6EA2BF",
    midHill: "#5A8A76",
    nearHill: "#3B705D",
    foreground: "#23493D",
    waterTop: "#4FC1CF",
    waterBottom: "#257996",
    accentRoof: "#DE5444",
    accentWarm: "#F4C25B",
    windowGlow: "#FFEB99",
    foliageLight: "#65AD76",
    foliageDark: "#244F3E",
  },
  {
    name: "Arrietty Sage Garden",
    skyTop: "#64A899",
    skyMid: "#A8D5BA",
    skyHorizon: "#F3F2D0",
    sunColor: "#FFFCE2",
    sunHalo: "#E8E29B",
    cloudLight: "#FAFDF5",
    cloudShadow: "#A9C8BA",
    farHill: "#6A9B83",
    midHill: "#4A8064",
    nearHill: "#2E6146",
    foreground: "#1A3E2C",
    waterTop: "#85C9BA",
    waterBottom: "#478A7C",
    accentRoof: "#C76B4B",
    accentWarm: "#E89993",
    windowGlow: "#FFE99A",
    foliageLight: "#7BB578",
    foliageDark: "#214A31",
  },
  {
    name: "Autumn Valley Nostalgia",
    skyTop: "#4979B8",
    skyMid: "#8FB6D9",
    skyHorizon: "#F7CF88",
    sunColor: "#FFF6D1",
    sunHalo: "#F0B765",
    cloudLight: "#FFF8EA",
    cloudShadow: "#9EB2CC",
    farHill: "#7282A8",
    midHill: "#7B6B56",
    nearHill: "#5C4D3B",
    foreground: "#322A22",
    waterTop: "#8EB8C9",
    waterBottom: "#4B7591",
    accentRoof: "#BD4E34",
    accentWarm: "#E38B3E",
    windowGlow: "#FFE088",
    foliageLight: "#D68247",
    foliageDark: "#6E3724",
  },
  {
    name: "Starlit Lantern Serenity",
    skyTop: "#131F42",
    skyMid: "#243B6B",
    skyHorizon: "#4C6A96",
    sunColor: "#FFF7D6",
    sunHalo: "#9BB8DE",
    cloudLight: "#6E8BB8",
    cloudShadow: "#2A3E6B",
    farHill: "#24355C",
    midHill: "#1B2947",
    nearHill: "#131E36",
    foreground: "#0B1324",
    waterTop: "#365685",
    waterBottom: "#17274A",
    accentRoof: "#7D3C36",
    accentWarm: "#FFC75F",
    windowGlow: "#FFD97D",
    foliageLight: "#2B4A59",
    foliageDark: "#101E2B",
    isNight: true,
  },
];

type SceneMotif =
  | "train"
  | "lighthouse"
  | "bakery"
  | "library"
  | "observatory"
  | "forest"
  | "bridge"
  | "garden"
  | "harbor"
  | "music"
  | "mountain"
  | "rooftop";

const MOTIFS: SceneMotif[] = [
  "train",
  "lighthouse",
  "bakery",
  "library",
  "observatory",
  "forest",
  "bridge",
  "garden",
  "harbor",
  "music",
  "mountain",
  "rooftop",
];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed: number) {
  let s = seed || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function detectMotif(title: string, seedHash: number): SceneMotif {
  const t = title.toLowerCase();
  if (/train|suitcase|platform|railway|bus|station|streetcar|ticket|ferry/.test(t)) return "train";
  if (/lighthouse|sea|tide|ocean|coral|diver|coast|island|estuary/.test(t)) return "lighthouse";
  if (/harbor|boat|shipyard|sailor|pier|port|quarantine/.test(t)) return "harbor";
  if (/bread|bakery|kitchen|soup|tea|coffee|honey|cake|cook|apron|roaster|ingredient/.test(t))
    return "bakery";
  if (/book|library|letter|notebook|dictionary|diary|archive|ledger|manuscript|typist|press|footnote|translator|palimpsest|proofreader/.test(t))
    return "library";
  if (/star|moon|cloud|astronomer|clock|sundial|observatory|chronometer|mirror|weather/.test(t))
    return "observatory";
  if (/tree|forest|lemon|olive|almond|fig|bird|honeyguide|wood|carpenter|bee|orchard|soil|moss|quarry|plateau/.test(t))
    return "forest";
  if (/bridge|dam|river|cistern|canal|flood|water|well|monsoon/.test(t)) return "bridge";
  if (/garden|flower|greenhouse|herb|tomato|botanical|park|weed/.test(t)) return "garden";
  if (/violin|piano|guitar|music|symphony|concert|conservatory|echo|chorus/.test(t)) return "music";
  if (/snow|mountain|hill|winter|pass|trail|camp|fog/.test(t)) return "mountain";
  if (/roof|window|village|market|street|home|house|city|cat|dog|bicycle|camera|paint|rug|mosaic|clinic|school/.test(t))
    return "rooftop";
  return MOTIFS[seedHash % MOTIFS.length];
}

function renderClouds(rng: () => number, p: GhibliPalette, sunX: number): string {
  const clusters: string[] = [];
  const cloudCount = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < cloudCount; i++) {
    const cx = 30 + rng() * 240;
    const cy = 42 + rng() * 110;
    const scale = 0.65 + rng() * 0.75;
    const puffs = 4 + Math.floor(rng() * 3);
    const shadowSide = cx < sunX ? -4 : 4;

    let shadowCircles = "";
    let lightCircles = "";
    for (let j = 0; j < puffs; j++) {
      const dx = (j - (puffs - 1) / 2) * (20 * scale) + (rng() - 0.5) * 6;
      const dy = -Math.sin((j / Math.max(1, puffs - 1)) * Math.PI) * (14 * scale) + (rng() - 0.5) * 5;
      const r = (14 + rng() * 13) * scale;
      shadowCircles += `<circle cx="${(cx + dx + shadowSide).toFixed(1)}" cy="${(cy + dy + 5).toFixed(1)}" r="${r.toFixed(1)}" fill="${p.cloudShadow}" opacity="0.72"/>`;
      lightCircles += `<circle cx="${(cx + dx).toFixed(1)}" cy="${(cy + dy).toFixed(1)}" r="${r.toFixed(1)}" fill="${p.cloudLight}" opacity="0.92"/>`;
    }
    clusters.push(`<g>${shadowCircles}${lightCircles}</g>`);
  }
  return clusters.join("");
}

function renderMountainWave(
  yBase: number,
  amp: number,
  rng: () => number,
  fill: string,
  opacity = 1,
): string {
  const pts: string[] = [`M 0 400`, `L 0 ${yBase.toFixed(1)}`];
  const steps = 6;
  for (let i = 1; i <= steps; i++) {
    const x = (300 / steps) * i;
    const px = x - 300 / steps / 2;
    const py = yBase + (rng() - 0.52) * amp;
    const ey = yBase + (rng() - 0.48) * amp * 0.85;
    pts.push(`Q ${px.toFixed(1)} ${py.toFixed(1)} ${x.toFixed(1)} ${ey.toFixed(1)}`);
  }
  pts.push(`L 300 400 Z`);
  return `<path d="${pts.join(" ")}" fill="${fill}" opacity="${opacity}"/>`;
}

function renderBirds(rng: () => number, color: string, count: number): string {
  let out = "";
  const bx = 55 + rng() * 190;
  const by = 60 + rng() * 90;
  for (let i = 0; i < count; i++) {
    const x = bx + (i - count / 2) * (12 + rng() * 10);
    const y = by + Math.abs(i - count / 2) * (4 + rng() * 6) + (rng() - 0.5) * 8;
    const s = 3 + rng() * 2.5;
    out += `<path d="M ${(x - s).toFixed(1)} ${(y + 1.5).toFixed(1)} Q ${(x - s * 0.4).toFixed(1)} ${(y - s * 0.5).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)} Q ${(x + s * 0.4).toFixed(1)} ${(y - s * 0.5).toFixed(1)} ${(x + s).toFixed(1)} ${(y + 1.5).toFixed(1)}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" opacity="0.78"/>`;
  }
  return out;
}

function renderSparklesOrStars(rng: () => number, p: GhibliPalette): string {
  let out = "";
  const count = p.isNight ? 32 : 14;
  for (let i = 0; i < count; i++) {
    const x = 12 + rng() * 276;
    const y = p.isNight ? 14 + rng() * 190 : 210 + rng() * 165;
    const r = p.isNight ? 0.8 + rng() * 1.6 : 1.1 + rng() * 1.8;
    const fill = p.isNight ? "#FFF9DF" : p.accentWarm;
    const op = p.isNight ? 0.45 + rng() * 0.5 : 0.35 + rng() * 0.45;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" opacity="${op.toFixed(2)}"/>`;
  }
  return out;
}

function renderMotifScene(motif: SceneMotif, rng: () => number, p: GhibliPalette): string {
  const flip = rng() > 0.5;
  const tx = flip ? "translate(300,0) scale(-1,1)" : "";

  switch (motif) {
    case "train":
      return `
        <!-- Shimmering coastal lagoon -->
        <rect x="0" y="258" width="300" height="142" fill="url(#waterGrad)"/>
        <path d="M 15 274 H 285 M 40 288 H 240 M 25 304 H 265 M 65 322 H 235" stroke="#FFFFFF" stroke-width="1.2" stroke-linecap="round" opacity="0.28"/>
        <!-- Stone viaduct bridge & rail track -->
        <rect x="0" y="246" width="300" height="10" fill="${p.nearHill}"/>
        <path d="M 0 256 H 300 V 280 H 275 A 22 20 0 0 0 231 280 H 205 A 22 20 0 0 0 161 280 H 135 A 22 20 0 0 0 91 280 H 65 A 22 20 0 0 0 21 280 H 0 Z" fill="${p.foreground}" opacity="0.88"/>
        <!-- Classic Ghibli crimson & cream train -->
        <g transform="${tx}">
          <rect x="34" y="218" width="102" height="28" rx="4" fill="${p.accentRoof}"/>
          <rect x="34" y="232" width="102" height="10" fill="#F8EED8"/>
          <rect x="42" y="222" width="14" height="10" rx="2" fill="${p.windowGlow}"/>
          <rect x="62" y="222" width="14" height="10" rx="2" fill="${p.windowGlow}"/>
          <rect x="82" y="222" width="14" height="10" rx="2" fill="${p.windowGlow}"/>
          <rect x="102" y="222" width="14" height="10" rx="2" fill="${p.windowGlow}"/>
          <rect x="142" y="218" width="102" height="28" rx="4" fill="${p.accentRoof}"/>
          <rect x="142" y="232" width="102" height="10" fill="#F8EED8"/>
          <rect x="150" y="222" width="14" height="10" rx="2" fill="${p.windowGlow}"/>
          <rect x="170" y="222" width="14" height="10" rx="2" fill="${p.windowGlow}"/>
          <rect x="190" y="222" width="14" height="10" rx="2" fill="${p.windowGlow}"/>
          <path d="M 244 218 L 254 228 V 246 H 244 Z" fill="${p.accentRoof}"/>
          <!-- Smoke wisps -->
          <circle cx="242" cy="208" r="5" fill="${p.cloudLight}" opacity="0.65"/>
          <circle cx="228" cy="200" r="8" fill="${p.cloudLight}" opacity="0.5"/>
          <circle cx="210" cy="192" r="10" fill="${p.cloudLight}" opacity="0.35"/>
          <!-- Telegraph poles -->
          <line x1="25" y1="205" x2="25" y2="250" stroke="${p.foreground}" stroke-width="2"/>
          <line x1="275" y1="205" x2="275" y2="250" stroke="${p.foreground}" stroke-width="2"/>
          <path d="M 0 210 Q 140 220 300 209" fill="none" stroke="${p.foreground}" stroke-width="0.9" opacity="0.6"/>
        </g>
      `;

    case "lighthouse":
      return `
        <!-- Rolling turquoise sea -->
        <rect x="0" y="250" width="300" height="150" fill="url(#waterGrad)"/>
        <path d="M 10 266 Q 75 262 140 266 T 290 265 M 30 288 Q 100 284 180 288 M 70 315 H 225" stroke="#FFFFFF" stroke-width="1.4" fill="none" opacity="0.35"/>
        <g transform="${tx}">
          <!-- Rocky headland cliff -->
          <path d="M 0 282 Q 65 256 122 272 L 154 318 L 0 365 Z" fill="${p.foreground}"/>
          <path d="M 0 282 Q 55 258 112 272 L 96 292 Q 48 282 0 300 Z" fill="${p.foliageLight}" opacity="0.85"/>
          <!-- Whitewashed Lighthouse with crimson band -->
          <path d="M 60 264 L 68 158 H 88 L 96 264 Z" fill="#F9F4E6"/>
          <path d="M 64 212 H 92 L 93 230 H 63 Z" fill="${p.accentRoof}"/>
          <rect x="65" y="142" width="26" height="16" rx="2" fill="${p.windowGlow}"/>
          <path d="M 62 142 L 78 124 L 94 142 Z" fill="${p.accentRoof}"/>
          <!-- Light beam cone -->
          <polygon points="88,150 295,105 295,188" fill="${p.windowGlow}" opacity="0.22"/>
          <!-- Small sailboat -->
          <path d="M 212 275 H 248 L 241 284 H 219 Z" fill="${p.foreground}"/>
          <path d="M 229 275 V 242 L 246 271 Z" fill="#FFFDF6" opacity="0.92"/>
          <path d="M 227 275 V 249 L 214 271 Z" fill="${p.accentWarm}" opacity="0.88"/>
        </g>
      `;

    case "harbor":
      return `
        <rect x="0" y="248" width="300" height="152" fill="url(#waterGrad)"/>
        <path d="M 15 268 H 285 M 40 288 H 255 M 20 315 H 270" stroke="#FFFFFF" stroke-width="1.2" opacity="0.3"/>
        <g transform="${tx}">
          <!-- Terraced seaside cottages -->
          <path d="M 0 250 V 188 L 32 168 L 68 188 V 250 Z" fill="#F5ECD8"/>
          <path d="M -4 190 L 32 164 L 72 190 Z" fill="${p.accentRoof}"/>
          <rect x="18" y="204" width="12" height="16" rx="1.5" fill="${p.windowGlow}"/>
          <rect x="40" y="204" width="12" height="16" rx="1.5" fill="${p.windowGlow}"/>
          <path d="M 62 250 V 202 L 94 185 L 128 202 V 250 Z" fill="#EAE0CA"/>
          <path d="M 58 204 L 94 181 L 132 204 Z" fill="${p.accentWarm}"/>
          <rect x="86" y="214" width="14" height="16" rx="1.5" fill="${p.windowGlow}"/>
          <!-- Wooden pier extending over water -->
          <rect x="0" y="276" width="185" height="9" rx="2" fill="${p.foreground}"/>
          <rect x="28" y="285" width="6" height="45" fill="${p.foreground}"/>
          <rect x="88" y="285" width="6" height="52" fill="${p.foreground}"/>
          <rect x="150" y="285" width="6" height="48" fill="${p.foreground}"/>
          <!-- Lantern post on pier -->
          <line x1="168" y1="244" x2="168" y2="276" stroke="${p.foreground}" stroke-width="2.5"/>
          <circle cx="168" cy="242" r="5" fill="${p.windowGlow}"/>
          <circle cx="168" cy="242" r="14" fill="${p.windowGlow}" opacity="0.24"/>
          <!-- Moored wooden rowboat -->
          <path d="M 192 296 Q 225 314 258 296 L 248 308 Q 225 318 202 308 Z" fill="${p.accentRoof}"/>
        </g>
      `;

    case "bakery":
      return `
        <path d="M 0 278 Q 150 264 300 282 V 400 H 0 Z" fill="${p.nearHill}"/>
        <g transform="${tx}">
          <!-- Smoking chimney wisps -->
          <circle cx="204" cy="128" r="6" fill="${p.cloudLight}" opacity="0.72"/>
          <circle cx="212" cy="112" r="9" fill="${p.cloudLight}" opacity="0.55"/>
          <circle cx="224" cy="94" r="12" fill="${p.cloudLight}" opacity="0.38"/>
          <!-- Storybook Bakery Cottage -->
          <rect x="194" y="140" width="18" height="40" fill="#B87A5C"/>
          <path d="M 65 292 V 202 L 148 150 L 235 202 V 292 Z" fill="#F6EBDA"/>
          <!-- Timber beams -->
          <line x1="100" y1="202" x2="100" y2="292" stroke="#6E4E3D" stroke-width="3"/>
          <line x1="196" y1="202" x2="196" y2="292" stroke="#6E4E3D" stroke-width="3"/>
          <line x1="65" y1="242" x2="235" y2="242" stroke="#6E4E3D" stroke-width="3"/>
          <!-- Sloping terracotta roof -->
          <path d="M 50 208 L 148 142 L 250 208 L 236 218 L 148 158 L 62 218 Z" fill="${p.accentRoof}"/>
          <!-- Warm glowing arched shop window & striped awning -->
          <path d="M 108 292 V 256 A 16 16 0 0 1 140 256 V 292 Z" fill="#5D3D2E"/>
          <rect x="150" y="250" width="38" height="28" rx="3" fill="${p.windowGlow}"/>
          <path d="M 144 246 H 196 L 200 256 H 140 Z" fill="${p.accentWarm}"/>
          <circle cx="148" cy="184" r="12" fill="${p.windowGlow}"/>
          <!-- Hanging shop sign & potted flower box -->
          <circle cx="80" cy="248" r="9" fill="${p.accentWarm}"/>
          <ellipse cx="42" cy="276" rx="26" ry="20" fill="${p.foliageLight}"/>
          <ellipse cx="255" cy="274" rx="32" ry="24" fill="${p.foliageDark}"/>
        </g>
      `;

    case "library":
      return `
        <!-- Deep warm study archway framing rolling twilight hills -->
        <rect x="0" y="268" width="300" height="132" fill="${p.foreground}"/>
        <g transform="${tx}">
          <!-- Grand arched stone library window frame -->
          <path d="M 48 310 V 142 A 102 102 0 0 1 252 142 V 310 Z" fill="none" stroke="${p.foreground}" stroke-width="18"/>
          <line x1="150" y1="40" x2="150" y2="306" stroke="${p.foreground}" stroke-width="4"/>
          <line x1="52" y1="185" x2="248" y2="185" stroke="${p.foreground}" stroke-width="4"/>
          <!-- Wooden bookshelves flanking left/right -->
          <rect x="0" y="0" width="46" height="400" fill="${p.foreground}"/>
          <rect x="254" y="0" width="46" height="400" fill="${p.foreground}"/>
          <rect x="6" y="120" width="34" height="5" fill="${p.accentWarm}" opacity="0.6"/>
          <rect x="6" y="180" width="34" height="5" fill="${p.accentWarm}" opacity="0.6"/>
          <rect x="260" y="120" width="34" height="5" fill="${p.accentWarm}" opacity="0.6"/>
          <rect x="260" y="180" width="34" height="5" fill="${p.accentWarm}" opacity="0.6"/>
          <!-- Hanging warm brass lamp -->
          <line x1="150" y1="42" x2="150" y2="112" stroke="${p.foreground}" stroke-width="2"/>
          <path d="M 134 112 Q 150 98 166 112 Z" fill="${p.accentRoof}"/>
          <circle cx="150" cy="118" r="8" fill="${p.windowGlow}"/>
          <circle cx="150" cy="118" r="26" fill="${p.windowGlow}" opacity="0.22"/>
          <!-- Stacked books & open journal on foreground sill -->
          <rect x="76" y="294" width="48" height="10" rx="2" fill="${p.accentRoof}"/>
          <rect x="82" y="284" width="40" height="10" rx="2" fill="${p.accentWarm}"/>
          <path d="M 172 302 Q 192 292 212 302 L 228 286 Q 204 278 186 286 Z" fill="#FFF8E8"/>
        </g>
      `;

    case "observatory":
      return `
        <path d="M 0 264 Q 150 236 300 268 V 400 H 0 Z" fill="${p.nearHill}"/>
        <g transform="${tx}">
          <!-- Copper-domed hilltop observatory & clock turret -->
          <rect x="108" y="190" width="84" height="92" rx="4" fill="#EFE4CE"/>
          <path d="M 102 190 A 48 48 0 0 1 198 190 Z" fill="${p.foliageLight}"/>
          <path d="M 142 142 L 154 142 L 152 190 H 140 Z" fill="${p.foreground}" opacity="0.72"/>
          <!-- Brass telescope barrel -->
          <line x1="146" y1="166" x2="198" y2="122" stroke="${p.accentWarm}" stroke-width="7" stroke-linecap="round"/>
          <!-- Glowing dial / clock window -->
          <circle cx="150" cy="224" r="15" fill="${p.windowGlow}" stroke="${p.foreground}" stroke-width="2.5"/>
          <line x1="150" y1="224" x2="150" y2="214" stroke="${p.foreground}" stroke-width="2"/>
          <line x1="150" y1="224" x2="158" y2="226" stroke="${p.foreground}" stroke-width="2"/>
          <!-- Cypress trees beside turret -->
          <ellipse cx="76" cy="242" rx="14" ry="42" fill="${p.foliageDark}"/>
          <ellipse cx="222" cy="252" rx="16" ry="38" fill="${p.foliageDark}"/>
        </g>
      `;

    case "forest":
      return `
        <path d="M 0 278 Q 150 258 300 276 V 400 H 0 Z" fill="${p.nearHill}"/>
        <g transform="${tx}">
          <!-- Sunbeam diagonal shafts (Komorebi) -->
          <polygon points="150,40 245,330 290,330 190,40" fill="${p.sunHalo}" opacity="0.16"/>
          <polygon points="90,40 165,330 205,330 120,40" fill="${p.sunHalo}" opacity="0.14"/>
          <!-- Ancient Giant Camphor / Fig Tree -->
          <path d="M 122 318 Q 134 250 126 195 Q 100 170 72 152 M 176 318 Q 164 250 174 195 Q 202 170 232 152" fill="none" stroke="${p.foreground}" stroke-width="18" stroke-linecap="round"/>
          <path d="M 118 320 Q 135 240 132 185 H 168 Q 165 240 182 320 Z" fill="${p.foreground}"/>
          <!-- Lush billowing foliage crown -->
          <circle cx="150" cy="145" r="56" fill="${p.foliageDark}"/>
          <circle cx="98" cy="166" r="44" fill="${p.foliageDark}"/>
          <circle cx="204" cy="164" r="46" fill="${p.foliageDark}"/>
          <circle cx="146" cy="128" r="42" fill="${p.foliageLight}" opacity="0.88"/>
          <circle cx="96" cy="152" r="30" fill="${p.foliageLight}" opacity="0.82"/>
          <circle cx="198" cy="148" r="32" fill="${p.foliageLight}" opacity="0.84"/>
          <!-- Tiny wooden forest shrine / lantern at tree roots -->
          <rect x="208" y="274" width="16" height="22" rx="2" fill="#EAE0CA"/>
          <path d="M 204 274 L 216 263 L 228 274 Z" fill="${p.accentRoof}"/>
          <circle cx="216" cy="282" r="3.5" fill="${p.windowGlow}"/>
        </g>
      `;

    case "bridge":
      return `
        <rect x="0" y="272" width="300" height="128" fill="url(#waterGrad)"/>
        <path d="M 30 302 H 265 M 55 325 H 235" stroke="#FFFFFF" stroke-width="1.3" opacity="0.32"/>
        <!-- Winding canyon cliffs -->
        <path d="M 0 215 L 62 238 L 48 340 H 0 Z" fill="${p.midHill}"/>
        <path d="M 300 212 L 236 240 L 252 340 H 300 Z" fill="${p.midHill}"/>
        <!-- Multi-arch stone bridge spanning the river gorge -->
        <path d="M 0 226 Q 150 202 300 226 V 242 H 264 A 34 36 0 0 0 196 242 H 184 A 34 36 0 0 0 116 242 H 104 A 34 36 0 0 0 36 242 H 0 Z" fill="#E8DCC5"/>
        <path d="M 0 222 Q 150 198 300 222" fill="none" stroke="${p.accentRoof}" stroke-width="3.5"/>
        <!-- Tiny lantern & wooden boat below -->
        <g transform="${tx}">
          <path d="M 118 298 Q 150 314 182 298 L 172 308 Q 150 316 128 308 Z" fill="${p.foreground}"/>
          <circle cx="150" cy="292" r="4" fill="${p.windowGlow}"/>
        </g>
      `;

    case "garden":
      return `
        <path d="M 0 282 Q 150 265 300 282 V 400 H 0 Z" fill="${p.nearHill}"/>
        <g transform="${tx}">
          <!-- Victorian Ghibli Glass Conservatory -->
          <path d="M 54 286 V 196 Q 54 156 150 144 Q 246 156 246 196 V 286 Z" fill="#E2F4EE" opacity="0.55" stroke="#FFFDF6" stroke-width="2.5"/>
          <line x1="102" y1="154" x2="102" y2="286" stroke="#FFFDF6" stroke-width="1.8" opacity="0.8"/>
          <line x1="150" y1="144" x2="150" y2="286" stroke="#FFFDF6" stroke-width="2.2" opacity="0.9"/>
          <line x1="198" y1="154" x2="198" y2="286" stroke="#FFFDF6" stroke-width="1.8" opacity="0.8"/>
          <path d="M 54 210 H 246 M 54 248 H 246" stroke="#FFFDF6" stroke-width="1.6" opacity="0.75"/>
          <!-- Lush indoor trees & glowing lantern inside glasshouse -->
          <circle cx="115" cy="236" r="34" fill="${p.foliageLight}" opacity="0.9"/>
          <circle cx="178" cy="242" r="36" fill="${p.foliageDark}" opacity="0.85"/>
          <circle cx="150" cy="192" r="7" fill="${p.windowGlow}"/>
          <circle cx="150" cy="192" r="22" fill="${p.windowGlow}" opacity="0.28"/>
          <!-- Flowering wildflowers in front -->
          <circle cx="62" cy="306" r="4" fill="${p.accentWarm}"/>
          <circle cx="88" cy="316" r="3.5" fill="#FF9AA2"/>
          <circle cx="222" cy="310" r="4" fill="${p.accentWarm}"/>
          <circle cx="242" cy="302" r="3.5" fill="#FF9AA2"/>
        </g>
      `;

    case "music":
      return `
        <path d="M 0 278 Q 150 264 300 280 V 400 H 0 Z" fill="${p.nearHill}"/>
        <g transform="${tx}">
          <!-- Sunlit Conservatory Terrace Arch & Cypress Trees -->
          <path d="M 68 292 V 162 A 82 82 0 0 1 232 162 V 292 Z" fill="${p.windowGlow}" opacity="0.24" stroke="#F6ECD8" stroke-width="6"/>
          <line x1="42" y1="292" x2="258" y2="292" stroke="${p.foreground}" stroke-width="4"/>
          <!-- Grand Piano / Music Stand Silhouette -->
          <path d="M 96 290 V 254 Q 130 242 162 258 Q 180 268 188 258 L 194 274 H 96 Z" fill="${p.foreground}"/>
          <line x1="104" y1="274" x2="104" y2="296" stroke="${p.foreground}" stroke-width="3.5"/>
          <line x1="184" y1="274" x2="184" y2="296" stroke="${p.foreground}" stroke-width="3.5"/>
          <!-- Tall Mediterranean cypress silhouettes -->
          <ellipse cx="44" cy="222" rx="14" ry="52" fill="${p.foliageDark}"/>
          <ellipse cx="256" cy="230" rx="14" ry="48" fill="${p.foliageDark}"/>
          <!-- Floating glowing notes -->
          <circle cx="145" cy="212" r="3.2" fill="${p.windowGlow}"/>
          <line x1="148" y1="212" x2="148" y2="196" stroke="${p.windowGlow}" stroke-width="1.6"/>
          <circle cx="168" cy="196" r="3" fill="${p.windowGlow}"/>
          <line x1="171" y1="196" x2="171" y2="180" stroke="${p.windowGlow}" stroke-width="1.6"/>
        </g>
      `;

    case "mountain":
      return `
        <!-- Snow-dusted high alpine ridge -->
        <path d="M 0 278 L 58 184 L 114 236 L 178 148 L 246 226 L 300 186 V 400 H 0 Z" fill="${p.farHill}"/>
        <path d="M 58 184 L 74 202 L 58 206 L 44 198 Z" fill="#FFFDF6" opacity="0.88"/>
        <path d="M 178 148 L 204 182 L 182 178 L 166 190 L 152 178 Z" fill="#FFFDF6" opacity="0.92"/>
        <path d="M 0 288 Q 150 255 300 286 V 400 H 0 Z" fill="${p.nearHill}"/>
        <g transform="${tx}">
          <!-- Warm wooden mountain shelter with glowing windows -->
          <path d="M 116 286 V 242 L 154 214 L 194 242 V 286 Z" fill="#7D5642"/>
          <path d="M 104 246 L 154 206 L 206 246 Z" fill="${p.accentRoof}"/>
          <rect x="144" y="252" width="20" height="18" rx="2" fill="${p.windowGlow}"/>
          <circle cx="154" cy="261" r="24" fill="${p.windowGlow}" opacity="0.22"/>
          <!-- Pine silhouettes -->
          <polygon points="56,288 72,226 88,288" fill="${p.foreground}"/>
          <polygon points="222,292 238,236 254,292" fill="${p.foreground}"/>
        </g>
      `;

    case "rooftop":
    default:
      return `
        <path d="M 0 270 Q 150 250 300 270 V 400 H 0 Z" fill="${p.midHill}"/>
        <g transform="${tx}">
          <!-- Layered European / Levantine Hillside Townhouses -->
          <rect x="18" y="218" width="66" height="82" fill="#EFE4CC"/>
          <path d="M 12 220 L 51 190 L 90 220 Z" fill="${p.accentRoof}"/>
          <rect x="40" y="238" width="18" height="22" rx="2" fill="${p.windowGlow}"/>

          <rect x="96" y="196" width="84" height="104" fill="#F6EFE0"/>
          <path d="M 88 198 L 138 158 L 188 198 Z" fill="${p.accentRoof}"/>
          <rect x="116" y="216" width="18" height="24" rx="2" fill="${p.windowGlow}"/>
          <rect x="146" y="216" width="18" height="24" rx="2" fill="${p.windowGlow}"/>
          <rect x="130" y="258" width="20" height="42" rx="10" fill="#634232"/>

          <rect x="192" y="226" width="76" height="74" fill="#E6D8BE"/>
          <path d="M 186 228 L 230 198 L 274 228 Z" fill="${p.accentWarm}"/>
          <rect x="220" y="244" width="18" height="20" rx="2" fill="${p.windowGlow}"/>
        </g>
      `;
  }
}

export function renderStoryCoverSvg(story: StoryCoverMeta): string {
  const seed = hashString(`${story.id}:${story.title}`);
  const rng = makeRng(seed);
  const palette = GHIBLI_PALETTES[seed % GHIBLI_PALETTES.length];
  const motif = detectMotif(story.title, seed);

  const sunX = 55 + rng() * 190;
  const sunY = 62 + rng() * 88;
  const sunR = palette.isNight ? 18 + rng() * 6 : 22 + rng() * 10;

  const clouds = renderClouds(rng, palette, sunX);
  const farMtn = renderMountainWave(188 + rng() * 20, 44, rng, palette.farHill, 0.85);
  const midMtn = renderMountainWave(222 + rng() * 18, 36, rng, palette.midHill, 0.92);
  const scene = renderMotifScene(motif, rng, palette);
  const birds = renderBirds(rng, palette.foreground, 3 + Math.floor(rng() * 4));
  const sparkles = renderSparklesOrStars(rng, palette);

  // Foreground grass & wildflowers framing the bottom soothingly
  const fgLeft = `<path d="M 0 322 Q 48 302 108 338 L 130 400 H 0 Z" fill="${palette.foreground}"/>`;
  const fgRight = `<path d="M 300 326 Q 245 304 185 344 L 165 400 H 300 Z" fill="${palette.foreground}"/>`;

  // Delicate crescent moon if night palette, warm glowing sun if day/dusk
  const celestial = palette.isNight
    ? `
      <circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="${(sunR * 2.4).toFixed(1)}" fill="${palette.sunHalo}" opacity="0.16"/>
      <path d="M ${(sunX - 4).toFixed(1)} ${(sunY - sunR).toFixed(1)} A ${sunR} ${sunR} 0 1 0 ${(sunX + sunR).toFixed(1)} ${(sunY + 6).toFixed(1)} A ${(sunR * 0.78).toFixed(1)} ${(sunR * 0.78).toFixed(1)} 0 1 1 ${(sunX - 4).toFixed(1)} ${(sunY - sunR).toFixed(1)} Z" fill="${palette.sunColor}"/>
    `
    : `
      <circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="${(sunR * 2.8).toFixed(1)}" fill="${palette.sunHalo}" opacity="0.22"/>
      <circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="${(sunR * 1.6).toFixed(1)}" fill="${palette.sunHalo}" opacity="0.35"/>
      <circle cx="${sunX.toFixed(1)}" cy="${sunY.toFixed(1)}" r="${sunR.toFixed(1)}" fill="${palette.sunColor}" opacity="0.95"/>
    `;

  const fid = `wc-${seed % 100000}`;
  const safeAriaTitle = String(story.title ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400" width="300" height="400" role="img" aria-label="${safeAriaTitle}">
  <defs>
    <linearGradient id="sky-${fid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${palette.skyTop}"/>
      <stop offset="52%" stop-color="${palette.skyMid}"/>
      <stop offset="100%" stop-color="${palette.skyHorizon}"/>
    </linearGradient>
    <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${palette.waterTop}"/>
      <stop offset="100%" stop-color="${palette.waterBottom}"/>
    </linearGradient>
    <filter id="softGlow-${fid}" x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation="1.4" result="blur"/>
      <feMerge>
        <feMergeNode in="blur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>
    <linearGradient id="vignette-${fid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#000000" stop-opacity="0.06"/>
      <stop offset="70%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.24"/>
    </linearGradient>
  </defs>

  <rect width="300" height="400" fill="url(#sky-${fid})"/>
  ${celestial}
  <g filter="url(#softGlow-${fid})">
    ${clouds}
  </g>
  ${farMtn}
  ${midMtn}
  ${birds}
  ${scene}
  ${sparkles}
  ${fgLeft}
  ${fgRight}
  <rect width="300" height="400" fill="url(#vignette-${fid})"/>
</svg>`;
}
