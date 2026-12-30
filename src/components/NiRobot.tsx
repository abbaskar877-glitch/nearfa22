import React, { useId, useMemo } from "react";
import {
  AURA_PRESETS,
  DEFAULT_COMPANION_APPEARANCE,
  NA_CLIP_PRESETS,
  NA_HAIR_PRESETS,
  NI_HAIR_PRESETS,
  NI_HAT_COLORS,
  OUTFIT_PRESETS,
  VISOR_PRESETS,
  useCompanionAppearance,
  type CompanionAppearanceConfig,
  type CustomCompanionItem,
  type NaClipStyle,
  type NaHairStyle,
  type NaHatStyle,
  type NiHairStyle,
  type NiHatStyle,
  type NiNecklaceStyle,
  type VectorLayerShape,
} from "../lib/companionAppearance";
import { cn } from "../lib/utils";
import type { NiMood, NiPersona } from "../lib/niCompanion";

interface NiRobotProps {
  mood?: NiMood;
  size?: number;
  className?: string;
  character?: NiPersona;
  /** Normalized horizontal look direction (-1 left .. 1 right) for live eye tracking */
  lookX?: number;
  /** Normalized vertical look direction (-1 up .. 1 down) for live eye tracking */
  lookY?: number;
  /** Horizontal facing direction (1 = right, -1 = left) */
  facing?: 1 | -1;
  /** Smooth 3D full-body Y-axis turn angle in degrees (used for physical 3D turns & pirouettes) */
  turnY?: number;
  /** Set true when parent already provides perspective + preserve-3d + rotateY at 60fps */
  external3d?: boolean;
  /** Optional appearance override for Wardrobe / Developer AI Studio previews */
  appearanceOverride?: Partial<CompanionAppearanceConfig>;
  /** Optional custom AI/developer cosmetic items override for previews */
  customItemsOverride?: CustomCompanionItem[];
  /** Explicit static gesture pose rendered directly via SVG transform attributes (clean in PNG exports!) */
  staticPose?: "point-right" | "point-left" | "wave" | "cheer" | "think" | "present" | "hold-up";
  /** Disable CSS keyframe animations (e.g. for crisp static snapshot & PNG export) */
  disableCssAnimations?: boolean;
  /** Optional ref to front SVG node for high-DPI rasterization */
  staticSvgRef?: React.RefObject<SVGSVGElement | null>;
}

function RenderVectorLayers({ layers, prefix }: { layers: VectorLayerShape[]; prefix: string }) {
  if (!layers || layers.length === 0) return null;
  return (
    <g>
      {layers.map((shape, idx) => {
        const key = `${prefix}-${idx}`;
        const opacity = shape.opacity !== undefined ? shape.opacity : undefined;
        if (shape.type === "circle") {
          return (
            <circle
              key={key}
              cx={shape.cx}
              cy={shape.cy}
              r={shape.r}
              fill={shape.fill}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
              opacity={opacity}
            />
          );
        }
        if (shape.type === "ellipse") {
          return (
            <ellipse
              key={key}
              cx={shape.cx}
              cy={shape.cy}
              rx={shape.rx}
              ry={shape.ry}
              fill={shape.fill}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
              opacity={opacity}
            />
          );
        }
        if (shape.type === "rect") {
          return (
            <rect
              key={key}
              x={shape.x}
              y={shape.y}
              width={shape.width}
              height={shape.height}
              rx={shape.rx}
              fill={shape.fill}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
              opacity={opacity}
            />
          );
        }
        if (shape.type === "polygon") {
          return (
            <polygon
              key={key}
              points={shape.points}
              fill={shape.fill}
              stroke={shape.stroke}
              strokeWidth={shape.strokeWidth}
              opacity={opacity}
            />
          );
        }
        return (
          <path
            key={key}
            d={shape.d}
            fill={shape.fill}
            stroke={shape.stroke}
            strokeWidth={shape.strokeWidth}
            strokeLinecap={shape.strokeLinecap}
            opacity={opacity}
          />
        );
      })}
    </g>
  );
}

/**
 * True Volumetric 3D Sculpted Ni & Na Figurine Edition with Live Customization.
 * - Multi-layer CSS preserve-3d thickness stack (Rear Sculpted Back Shell + 3 Solid Ceramic Mid-Slices
 *   + Front Studio-Lit Figurine) so Ni & Na NEVER look like a flat sheet of paper from ANY angle.
 * - Live badge-unlocked & AI/Developer-designed cosmetics (hair, clips, hats, outfits, visors, auras,
 *   and custom vector overlays) render consistently across Front, Back, and 3D slices.
 * - Strictly ZERO <text> elements.
 */
export const NiRobot = React.memo(function NiRobot({
  mood = "idle",
  size = 56,
  className,
  character = "ni",
  lookX = 0,
  lookY = 0,
  facing = 1,
  turnY,
  external3d = false,
  appearanceOverride,
  customItemsOverride,
  staticPose,
  disableCssAnimations = false,
  staticSvgRef,
}: NiRobotProps) {
  const uid = useId().replace(/:/g, "");
  const isNa = character === "na";
  const { appearance: storedAppearance, customItems: storedCustomItems } = useCompanionAppearance();

  const activeAppearance = useMemo<CompanionAppearanceConfig>(
    () => ({
      ...DEFAULT_COMPANION_APPEARANCE,
      ...storedAppearance,
      ...(appearanceOverride ?? {}),
    }),
    [storedAppearance, appearanceOverride],
  );

  const catalogItems = customItemsOverride ?? storedCustomItems;
  const equippedCustomItems = useMemo(() => {
    const equippedSet = new Set(activeAppearance.equippedCustomIds);
    return catalogItems.filter(
      (item) =>
        equippedSet.has(item.id) &&
        (item.target === character || item.target === "both"),
    );
  }, [catalogItems, activeAppearance.equippedCustomIds, character]);

  const headCustomLayers = useMemo(
    () => equippedCustomItems.filter((i) => i.attachPoint === "head").flatMap((i) => i.vectorLayers),
    [equippedCustomItems],
  );
  const torsoCustomLayers = useMemo(
    () => equippedCustomItems.filter((i) => i.attachPoint === "torso").flatMap((i) => i.vectorLayers),
    [equippedCustomItems],
  );
  const auraCustomLayers = useMemo(
    () => equippedCustomItems.filter((i) => i.attachPoint === "aura").flatMap((i) => i.vectorLayers),
    [equippedCustomItems],
  );

  const naHairStyle: NaHairStyle = activeAppearance.naHairStyle ?? "classic";
  const hairPreset =
    NA_HAIR_PRESETS.find((h) => h.id === activeAppearance.naHairPresetId) ?? NA_HAIR_PRESETS[0];
  const niHairStyle: NiHairStyle = activeAppearance.niHairStyle ?? "none";
  const niHairPreset =
    NI_HAIR_PRESETS.find((h) => h.id === activeAppearance.niHairPresetId) ?? NI_HAIR_PRESETS[0];
  const clipPreset =
    NA_CLIP_PRESETS.find((c) => c.id === activeAppearance.naClipStyle) ?? NA_CLIP_PRESETS[0];
  const naHatStyle: NaHatStyle = activeAppearance.naHatStyle ?? "none";
  const hatStyle: NiHatStyle = activeAppearance.niHatStyle;
  const hatColor =
    NI_HAT_COLORS.find((c) => c.id === activeAppearance.niHatColorId) ?? NI_HAT_COLORS[0];
  const niNecklaceStyle: NiNecklaceStyle = activeAppearance.niNecklaceStyle ?? "none";
  const charOutfitId =
    character === "na"
      ? (activeAppearance.naOutfitId || activeAppearance.outfitId)
      : (activeAppearance.niOutfitId || activeAppearance.outfitId);
  const outfitPreset =
    OUTFIT_PRESETS.find((o) => o.id === charOutfitId) ?? OUTFIT_PRESETS[0];
  const visorPreset =
    VISOR_PRESETS.find((v) => v.id === activeAppearance.visorId) ?? VISOR_PRESETS[0];
  const auraPreset =
    AURA_PRESETS.find((a) => a.id === activeAppearance.auraStyle) ?? AURA_PRESETS[0];

  // Merge any palette overrides from equipped custom AI/developer items
  const paletteOverride = useMemo(() => {
    const merged: Record<string, string> = {};
    for (const item of equippedCustomItems) {
      if (!item.paletteOverride) continue;
      for (const [k, v] of Object.entries(item.paletteOverride)) {
        if (typeof v === "string" && v.startsWith("#")) {
          merged[k] = v;
        }
      }
    }
    return merged;
  }, [equippedCustomItems]);

  const isRunning = mood === "run";
  const isWalking = mood === "walk" || isRunning;
  const isDancing = mood === "dance";
  const isTwirling = mood === "spin" || mood === "jump";
  const isLaughing = mood === "laugh";
  const isCelebrate = mood === "celebrate" || mood === "cheer" || mood === "highfive";
  const isLoving = mood === "hug" || mood === "shy";
  const isHappy = mood === "happy";
  const isWaving = mood === "wave" || mood === "comfort";
  const isDizzy =
    mood === "dizzy" || mood === "bonked" || mood === "fall" || mood === "slip" || mood === "trip";
  const isDramatic = mood === "squabble" || mood === "scold" || mood === "shout" || mood === "dramatic";
  const isSleeping = mood === "sleep" || mood === "tired" || mood === "sit";
  const isThinking = mood === "think" || mood === "look" || mood === "peek" || mood === "fixhat";
  const isStretching = mood === "stretch";

  // Effective 3D Y-axis turn angle: subtle 3D three-quarter angle for left/right facing,
  // while explicit turnY (e.g. 0°..360° pirouettes) reveals the full sculpted side & rear 3D shell!
  const effectiveTurnY = external3d ? 0 : turnY !== undefined ? turnY : facing === -1 ? -22 : 18;
  const normalizedFacing = Math.cos((effectiveTurnY * Math.PI) / 180) >= 0 ? 1 : -1;

  // Clamp normalized look vector cleanly
  const lx = Math.max(-1, Math.min(1, lookX)) * normalizedFacing;
  const ly = Math.max(-1, Math.min(1, lookY));
  const eyeShiftX = +(lx * 3.1).toFixed(2);
  const eyeShiftY = +(ly * 2.0).toFixed(2);

  // Unified calm, serene, studio-lit 3D ceramic pearl-cyan-sky palette + live customization overrides
  const p = {
    shellSpec: "#FFFFFF",
    shellMid: "#E9F4FF",
    shellCore: "#B0D1F2",
    shellDeep: "#74A5D9",
    shellBounce: "#9AE6F5",
    outline: "#4984BE",
    visorTop: "#172A54",
    visorMid: "#0B1633",
    visorBot: "#040A1A",
    visorRim: paletteOverride.visorRim ?? visorPreset.visorRim,
    eyeMain: paletteOverride.eyeMain ?? visorPreset.eyeMain,
    eyeBright: visorPreset.eyeBright,
    accent: paletteOverride.outfitAccent ?? outfitPreset.accent,
    accentDeep: outfitPreset.accentDeep,
    trimStart: paletteOverride.dressTrim ?? outfitPreset.trimStart,
    trimMid: paletteOverride.outfitAccent ?? outfitPreset.trimMid,
    trimEnd: outfitPreset.trimEnd,
    beltBuckle: outfitPreset.beltBuckle,
    cheek: "#38BDF8",
    bootSole: "#035E91",
    shadow: "rgba(6, 36, 74, 0.30)",
    // Na's customizable hair palette
    hairTop: paletteOverride.hairTop ?? hairPreset.top,
    hairMid: paletteOverride.hairMid ?? hairPreset.mid,
    hairDeep: paletteOverride.hairDeep ?? hairPreset.deep,
    hairSheen: paletteOverride.hairSheen ?? hairPreset.sheen,
    // Ni's customizable hair palette
    niHairTop: niHairPreset.top,
    niHairMid: niHairPreset.mid,
    niHairDeep: niHairPreset.deep,
    niHairSheen: niHairPreset.sheen,
    // Ni's customizable hat palette
    hatCrownTop: paletteOverride.hatCrown ?? hatColor.crownTop,
    hatCrownMid: paletteOverride.hatCrown ?? hatColor.crownMid,
    hatCrownDeep: paletteOverride.hatBrim ?? hatColor.crownDeep,
    hatBrimTop: paletteOverride.hatBrim ?? hatColor.crownTop,
    hatBrimMid: paletteOverride.hatBrim ?? hatColor.crownMid,
    hatBrimDeep: hatColor.crownDeep,
    hatBand: paletteOverride.hatBand ?? hatColor.bandHex,
  };

  const bodyAnim = isTwirling
    ? "nr-twirl"
    : isDancing
      ? "nr-dance"
      : isLaughing
        ? "nr-laugh"
        : isCelebrate
          ? "nr-celebrate"
          : isDizzy
            ? "nr-dizzy"
            : isDramatic
              ? "nr-dramatic"
              : isRunning
                ? "nr-run"
                : isWalking
                  ? "nr-walk"
                  : isLoving
                    ? "nr-love"
                    : isStretching
                      ? "nr-stretch"
                      : isSleeping
                        ? "nr-sleep"
                        : isThinking
                          ? "nr-think"
                          : "nr-idle";

  const staticPoseTransforms = useMemo(() => {
    if (!staticPose) return null;
    switch (staticPose) {
      case "point-right":
        return {
          root: "rotate(2 62 118)",
          head: "rotate(5 62 58)",
          armL: "rotate(12 35 84)",
          armR: "rotate(-102 89 84)",
          legL: undefined,
          legR: undefined,
        };
      case "point-left":
        return {
          root: "rotate(-2 62 118)",
          head: "rotate(-5 62 58)",
          armL: "rotate(102 35 84)",
          armR: "rotate(-12 89 84)",
          legL: undefined,
          legR: undefined,
        };
      case "wave":
        return {
          root: "translate(0 -3)",
          head: "rotate(-6 62 58)",
          armL: "rotate(16 35 84)",
          armR: "rotate(-122 89 84)",
          legL: undefined,
          legR: undefined,
        };
      case "cheer":
        return {
          root: "translate(0 -5)",
          head: "rotate(2 62 58)",
          armL: "rotate(82 35 84)",
          armR: "rotate(-82 89 84)",
          legL: "rotate(8 50 114)",
          legR: "rotate(-8 74 114)",
        };
      case "think":
        return {
          root: "rotate(-1 62 118)",
          head: "rotate(-8 62 58)",
          armL: "rotate(14 35 84)",
          armR: "rotate(56 89 84)",
          legL: undefined,
          legR: undefined,
        };
      case "present":
        return {
          root: "translate(0 -2)",
          head: "rotate(3 62 58)",
          armL: "rotate(66 35 84)",
          armR: "rotate(-66 89 84)",
          legL: undefined,
          legR: undefined,
        };
      case "hold-up":
        return {
          root: "translate(0 3)",
          head: "rotate(0 62 58)",
          armL: "rotate(142 35 84)",
          armR: "rotate(-142 89 84)",
          legL: "rotate(4 50 114)",
          legR: "rotate(-4 74 114)",
        };
    }
  }, [staticPose]);

  const height = Math.round(size * 1.22);
  const depthPx = Math.max(5.5, +(size * 0.16).toFixed(1));
  const normalizedTurn = Math.abs((((Math.round(effectiveTurnY) % 360) + 540) % 360) - 180);
  const showBackShell = !disableCssAnimations && (external3d || normalizedTurn > 82);

  // Shared helper for rendering Ni's customizable hat shape across Front & Back shells
  const renderNiHat = (isBack = false) => {
    if (hatStyle === "none") return null;
    if (hatStyle === "crown") {
      return (
        <g className={`nr-hat-${uid}`}>
          <path
            d="M39 30 L42 12 L52 21 L62 8 L72 21 L82 12 L85 30 Z"
            fill={`url(#hatCrown-${uid})`}
            stroke={p.hatCrownDeep}
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <rect x="39" y="26.5" width="46" height="4.8" rx="2.2" fill={`url(#hatBand-${uid})`} />
          {!isBack && (
            <>
              <circle cx="62" cy="18" r="2.7" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="0.9" />
              <circle cx="49" cy="22" r="2" fill="#F43F5E" />
              <circle cx="75" cy="22" r="2" fill="#F43F5E" />
            </>
          )}
        </g>
      );
    }
    if (hatStyle === "wizard") {
      return (
        <g className={`nr-hat-${uid}`}>
          <ellipse
            cx="62"
            cy="30"
            rx="38"
            ry="7.5"
            fill={`url(#hatBrim-${uid})`}
            stroke={p.hatCrownDeep}
            strokeWidth="1.25"
          />
          <path
            d="M41 29 C44 16 53 4 65 2 C62 11 72 16 83 29 Z"
            fill={`url(#hatCrown-${uid})`}
            stroke={p.hatCrownDeep}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path d="M42 24.5 Q62 29 82 24.5 L83 28.8 Q62 33 41 28.8 Z" fill={`url(#hatBand-${uid})`} />
          {!isBack && (
            <path
              d="M60 12 L61.4 15.2 L64.8 15.6 L62.2 17.8 L62.9 21 L60 19.3 L57.1 21 L57.8 17.8 L55.2 15.6 L58.6 15.2 Z"
              fill="#FDE047"
            />
          )}
        </g>
      );
    }
    if (hatStyle === "beanie") {
      return (
        <g className={`nr-hat-${uid}`}>
          <circle cx="62" cy="9.5" r="5.5" fill={`url(#hatBand-${uid})`} stroke={p.hatCrownDeep} strokeWidth="1" />
          <path
            d="M35 30 C35 16 46 11 62 11 C78 11 89 16 89 30 Z"
            fill={`url(#hatCrown-${uid})`}
            stroke={p.hatCrownDeep}
            strokeWidth="1.25"
          />
          <rect
            x="33"
            y="25.5"
            width="58"
            height="7.5"
            rx="3.6"
            fill={`url(#hatBand-${uid})`}
            stroke={p.hatCrownDeep}
            strokeWidth="1.1"
          />
          <path d="M46 26.5 V32 M56 26.5 V32 M68 26.5 V32 M78 26.5 V32" stroke="#FFFFFF" strokeWidth="1" opacity="0.35" />
        </g>
      );
    }
    if (hatStyle === "cap") {
      return (
        <g className={`nr-hat-${uid}`}>
          <path
            d="M36 29.5 C36 16 46 11 62 11 C78 11 88 16 88 29.5 Z"
            fill={`url(#hatCrown-${uid})`}
            stroke={p.hatCrownDeep}
            strokeWidth="1.25"
          />
          <path
            d="M34 29 Q62 24.5 96 31.5 Q75 35.5 34 31.5 Z"
            fill={`url(#hatBand-${uid})`}
            stroke={p.hatCrownDeep}
            strokeWidth="1.1"
          />
          {!isBack && <circle cx="62" cy="20.5" r="3.4" fill="#FFFFFF" opacity="0.88" />}
        </g>
      );
    }
    if (hatStyle === "explorer") {
      return (
        <g className={`nr-hat-${uid}`}>
          {!isBack && <ellipse cx="62" cy="33.5" rx="28" ry="3.8" fill="#17335E" opacity="0.22" />}
          <path
            d="M24 29 Q62 38 100 29 Q94 23 62 25 Q30 23 24 29 Z"
            fill={`url(#hatBrim-${uid})`}
            stroke={p.hatCrownDeep}
            strokeWidth="1.25"
          />
          <path
            d="M40 27.5 C40 13 48 9 56 12 Q62 15 68 12 C76 9 84 13 84 27.5 Z"
            fill={`url(#hatCrown-${uid})`}
            stroke={p.hatCrownDeep}
            strokeWidth="1.25"
          />
          <path d="M40.2 23.5 Q62 28 83.8 23.5 L84 27.8 Q62 32 40 27.8 Z" fill={`url(#hatBand-${uid})`} />
        </g>
      );
    }
    // Default classic sculpted straw hat
    return (
      <g className={`nr-hat-${uid}`}>
        {!isBack && <ellipse cx="62" cy="33.5" rx="28" ry="3.8" fill="#17335E" opacity="0.22" />}
        <ellipse
          cx="62"
          cy="29.5"
          rx="38"
          ry="8.5"
          fill={`url(#hatBrim-${uid})`}
          stroke={p.hatCrownDeep}
          strokeWidth="1.3"
        />
        {!isBack && (
          <path d="M32 29.5 Q62 35.5 92 29.5" stroke="#FEF08A" strokeWidth="1.4" strokeLinecap="round" opacity="0.72" />
        )}
        <path
          d="M39 28.5 C39 14.5 48.5 8 62 8 C75.5 8 85 14.5 85 28.5 Z"
          fill={`url(#hatCrown-${uid})`}
          stroke={p.hatCrownDeep}
          strokeWidth="1.3"
        />
        {!isBack && (
          <>
            <path d="M46 17 Q62 14 78 17" stroke={p.hatCrownDeep} strokeWidth="1" strokeLinecap="round" opacity="0.35" />
            <path d="M43 21.5 Q62 18.8 81 21.5" stroke={p.hatCrownDeep} strokeWidth="1" strokeLinecap="round" opacity="0.3" />
            <path d="M49 12.5 Q57 10 66 11" stroke="#FFFBEB" strokeWidth="2.4" strokeLinecap="round" opacity="0.86" />
          </>
        )}
        <path d="M39.2 24.2 Q62 29.5 84.8 24.2 L85 28.8 Q62 34 39 28.8 Z" fill={`url(#hatBand-${uid})`} />
      </g>
    );
  };

  // Helper for Na's customizable hair clip / tiara
  const renderNaClip = (style: NaClipStyle) => {
    const color = clipPreset.color;
    if (style === "crown") {
      return (
        <g>
          <path
            d="M46 25 L49 13 L56 19 L62 10 L68 19 L75 13 L78 25 Z"
            fill="#FDE047"
            stroke="#B45309"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <circle cx="62" cy="18.5" r="2.2" fill="#38BDF8" />
        </g>
      );
    }
    if (style === "heart") {
      return (
        <path
          d="M81 37 C81 37 75.5 33.8 75.5 30.8 C75.5 29.1 76.9 27.8 78.6 27.8 C79.6 27.8 80.5 28.4 81 29.2 C81.5 28.4 82.4 27.8 83.4 27.8 C85.1 27.8 86.5 29.1 86.5 30.8 C86.5 33.8 81 37 81 37 Z"
          fill={color}
          stroke="#9F1239"
          strokeWidth="0.9"
        />
      );
    }
    if (style === "moon") {
      return (
        <path
          d="M83 28.2 A5.2 5.2 0 1 0 83 37.6 A3.9 3.9 0 1 1 83 28.2 Z"
          fill={color}
          stroke="#475569"
          strokeWidth="0.85"
        />
      );
    }
    if (style === "bow" || style === "black-bow") {
      const isBlack = style === "black-bow";
      const strokeHex = isBlack ? "#FACC15" : "#9D174D";
      const centerHex = isBlack ? "#FDE047" : "#FFF1F2";
      return (
        <g>
          <path d="M81 32.5 L75.2 28.8 L75.6 36.2 Z" fill={color} stroke={strokeHex} strokeWidth="0.8" />
          <path d="M81 32.5 L86.8 28.8 L86.4 36.2 Z" fill={color} stroke={strokeHex} strokeWidth="0.8" />
          <circle cx="81" cy="32.5" r="2" fill={centerHex} stroke={strokeHex} strokeWidth="0.8" />
        </g>
      );
    }
    return (
      <path
        d="M80 28.5 L82.2 31.4 L85.5 31.8 L83 34.1 L83.7 37.3 L80.8 35.7 L77.9 37.3 L78.6 34.1 L76.1 31.8 L79.4 31.4 Z"
        fill={color}
        stroke="#0F766E"
        strokeWidth="0.8"
      />
    );
  };

  // Season 1 Reward (Tier 5) & Store Obsidian Black Hat for Na
  const renderNaHat = (isBack = false) => {
    if (naHatStyle !== "season1" && naHatStyle !== "obsidian") return null;
    const isObsidian = naHatStyle === "obsidian";
    const brimFill = isObsidian ? "#111827" : "#F43F5E";
    const strokeHex = isObsidian ? "#030712" : "#9F1239";
    const domeFill = isObsidian ? "#1F2937" : "#FB7185";
    const highlightFill = isObsidian ? "#64748B" : "#FFE4E6";
    const ribbonFill = isObsidian ? "#FACC15" : "#FDE047";
    const petalFill = isObsidian ? "#374151" : "#FFE4E6";
    const petalAlt = isObsidian ? "#1F2937" : "#FECDD3";
    const petalStroke = isObsidian ? "#FACC15" : "#BE123C";
    return (
      <g className={`nr-hat-${uid}`}>
        {!isBack && (
          <ellipse cx="62" cy="28" rx="31" ry="4" fill={isObsidian ? "#030712" : "#4C0519"} opacity="0.24" />
        )}
        <ellipse
          cx="62"
          cy="24.5"
          rx="36"
          ry="7.5"
          fill={brimFill}
          stroke={strokeHex}
          strokeWidth="1.25"
        />
        <path
          d="M38 24 C38 11.5 47.5 6 62 6 C76.5 6 86 11.5 86 24 Z"
          fill={domeFill}
          stroke={strokeHex}
          strokeWidth="1.25"
        />
        <path
          d="M41 21 C41 12.5 49 7.5 62 7.5 C71 7.5 78 10 81 15 C74 11 61 10 49 14 C44 16 42 18.5 41 21 Z"
          fill={highlightFill}
          opacity={isObsidian ? "0.45" : "0.72"}
        />
        <path
          d="M38.3 20 Q62 25 85.7 20 L86 24 Q62 29 38 24 Z"
          fill={ribbonFill}
          stroke="#B45309"
          strokeWidth="0.6"
        />
        {!isBack && (
          <>
            <path
              d="M47 11.5 Q56 8.5 67 9.5"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinecap="round"
              opacity={isObsidian ? "0.42" : "0.85"}
            />
            <g transform="translate(80, 21)">
              <circle cx="0" cy="-2.6" r="2.1" fill={petalFill} stroke={petalStroke} strokeWidth="0.35" />
              <circle cx="2.5" cy="-0.6" r="2.1" fill={petalFill} stroke={petalStroke} strokeWidth="0.35" />
              <circle cx="1.6" cy="2.2" r="2.1" fill={petalAlt} stroke={petalStroke} strokeWidth="0.35" />
              <circle cx="-1.6" cy="2.2" r="2.1" fill={petalAlt} stroke={petalStroke} strokeWidth="0.35" />
              <circle cx="-2.5" cy="-0.6" r="2.1" fill={petalFill} stroke={petalStroke} strokeWidth="0.35" />
              <circle cx="0" cy="0" r="1.45" fill="#FDE047" />
            </g>
          </>
        )}
      </g>
    );
  };

  // Season 1 Finale Reward: Rose Flower Necklace (Tier 30), Yellow Garland, or Store Obsidian Necklace around Ni's Neck
  const renderNiFlowerNecklace = (isBack = false) => {
    if (
      niNecklaceStyle !== "yellow-flowers" &&
      niNecklaceStyle !== "rose-flowers" &&
      niNecklaceStyle !== "obsidian-flowers"
    ) {
      return null;
    }
    const isRose = niNecklaceStyle === "rose-flowers";
    const isObsidian = niNecklaceStyle === "obsidian-flowers";
    const petalTop = isObsidian ? "#475569" : isRose ? "#FFE4E6" : "#FEF08A";
    const petalMid = isObsidian ? "#1F2937" : isRose ? "#FB7185" : "#FDE047";
    const petalDeep = isObsidian ? "#030712" : isRose ? "#F43F5E" : "#FACC15";
    const petalStroke = isObsidian ? "#FACC15" : isRose ? "#BE123C" : "#CA8A04";
    const centerFill = isObsidian ? "#FDE047" : isRose ? "#FDE047" : "#B45309";
    const vineStroke = isObsidian ? "#111827" : isRose ? "#9F1239" : "#15803D";
    const leafFill = isObsidian ? "#64748B" : isRose ? "#FDA4AF" : "#22C55E";

    const blossoms = isBack
      ? [
          { x: 46, y: 78.5, s: 0.78 },
          { x: 54, y: 80.5, s: 0.85 },
          { x: 62, y: 81.2, s: 0.9 },
          { x: 70, y: 80.5, s: 0.85 },
          { x: 78, y: 78.5, s: 0.78 },
        ]
      : [
          { x: 44, y: 77.5, s: 0.84 },
          { x: 50.5, y: 81.2, s: 0.92 },
          { x: 56.8, y: 83.4, s: 0.98 },
          { x: 62, y: 84.2, s: 1.08 },
          { x: 67.2, y: 83.4, s: 0.98 },
          { x: 73.5, y: 81.2, s: 0.92 },
          { x: 80, y: 77.5, s: 0.84 },
        ];
    return (
      <g>
        {/* Woven garland cord */}
        <path
          d={isBack ? "M44 77.5 Q62 83 80 77.5" : "M42 76.5 Q62 87 82 76.5"}
          fill="none"
          stroke={vineStroke}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {!isBack && (
          <>
            <ellipse cx="47" cy="79.5" rx="3.2" ry="1.6" transform="rotate(24 47 79.5)" fill={leafFill} />
            <ellipse cx="59" cy="84" rx="3.2" ry="1.6" transform="rotate(-12 59 84)" fill={leafFill} />
            <ellipse cx="77" cy="79.5" rx="3.2" ry="1.6" transform="rotate(-24 77 79.5)" fill={leafFill} />
          </>
        )}
        {blossoms.map((b, i) => (
          <g key={i} transform={`translate(${b.x}, ${b.y}) scale(${b.s})`}>
            <circle cx="0" cy="-2.7" r="2.1" fill={petalTop} stroke={petalStroke} strokeWidth="0.45" />
            <circle cx="2.6" cy="-0.8" r="2.1" fill={petalMid} stroke={petalStroke} strokeWidth="0.45" />
            <circle cx="1.6" cy="2.2" r="2.1" fill={petalDeep} stroke={petalStroke} strokeWidth="0.45" />
            <circle cx="-1.6" cy="2.2" r="2.1" fill={petalDeep} stroke={petalStroke} strokeWidth="0.45" />
            <circle cx="-2.6" cy="-0.8" r="2.1" fill={petalMid} stroke={petalStroke} strokeWidth="0.45" />
            <circle cx="0" cy="0" r="1.45" fill={centerFill} />
          </g>
        ))}
        {isRose && !isBack && (
          <g transform="translate(62, 89.2)">
            <path
              d="M0 3.2 C-3.2 1.2 -3.6 -1.8 -1.6 -2.4 C-0.6 -2.7 0 -1.8 0 -1.2 C0 -1.8 0.6 -2.7 1.6 -2.4 C3.6 -1.8 3.2 1.2 0 3.2 Z"
              fill="#F43F5E"
              stroke="#FFE4E6"
              strokeWidth="0.7"
            />
          </g>
        )}
      </g>
    );
  };

  // Sculpted 3D Back Shell (visible when turning around 90°..270° — real 3D figurine back!)
  const renderBackShellSvg = () => (
    <svg
      width={size}
      height={height}
      viewBox="0 0 124 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="pointer-events-none absolute inset-0 overflow-visible"
      style={{
        transform: `translateZ(${(-depthPx).toFixed(2)}px) rotateY(180deg)`,
        backfaceVisibility: "hidden",
      }}
    >
      <g className={`nr-root-${uid} ${bodyAnim}-${uid}`}>
        {/* Rear legs & arms (mirrored in SVG space so origins & rotations match the front limbs 1:1 under rotateY(180deg)) */}
        <g transform="translate(124 0) scale(-1 1)">
          <path
            className={`nr-leg-l-${uid}`}
            d="M46 109 C45 115 44 121 44 126 C44 130 47 133 52 133 C56 133 58 130 58 126 C58 121 57 115 56 109 Z"
            fill={`url(#limb-${uid})`}
            stroke={p.outline}
            strokeWidth="1.2"
          />
          <path
            className={`nr-leg-r-${uid}`}
            d="M68 109 C67 115 66 121 66 126 C66 130 68 133 72 133 C76 133 80 131 80 127 C80 123 79 117 78 109 Z"
            fill={`url(#limb-${uid})`}
            stroke={p.outline}
            strokeWidth="1.2"
          />
          <path
            className={`nr-arm-l-${uid}`}
            d="M39 81 C30 84 24 92 25 101 C25.6 105.5 29.8 107.8 33.8 106.2 C37.2 104.8 38.4 100.5 39 95.5 C39.6 90.5 41.2 86.5 43.5 83.5 Z"
            fill={`url(#limb-${uid})`}
            stroke={p.outline}
            strokeWidth="1.2"
          />
          <path
            className={cn(`nr-arm-r-${uid}`, isWaving && `nr-wave-arm-${uid}`)}
            d="M85 81 C94 84 100 92 99 101 C98.4 105.5 94.2 107.8 90.2 106.2 C86.8 104.8 85.6 100.5 85 95.5 C84.4 90.5 82.8 86.5 80.5 83.5 Z"
            fill={`url(#limb-${uid})`}
            stroke={p.outline}
            strokeWidth="1.2"
          />
        </g>
        {/* Sculpted Rear Torso + 3D Mini Jet/Power Pack */}
        <path
          d={
            isNa
              ? "M44 77 C41 85 37 101 38 110 C38.8 115 47 118 62 118 C77 118 85.2 115 86 110 C87 101 83 85 80 77 C75 73.5 49 73.5 44 77 Z"
              : "M43 78 C39 86 40 105 45 112 C49 116.5 55 117.5 62 117.5 C69 117.5 75 116.5 79 112 C84 105 85 86 81 78 C75 73.5 49 73.5 43 78 Z"
          }
          fill={`url(#shell-${uid})`}
          stroke={p.outline}
          strokeWidth="1.35"
        />
        {/* Cute sculpted rear battery/pack capsule */}
        {!isNa && (
          <g>
            <rect x="49" y="83" width="26" height="20" rx="8" fill={`url(#limb-${uid})`} stroke={p.outline} strokeWidth="1.2" />
            <rect x="55" y="88" width="14" height="4" rx="2" fill={p.eyeMain} />
            <rect x="57" y="95" width="10" height="3" rx="1.5" fill={p.accentDeep} opacity="0.7" />
          </g>
        )}
        {/* Sculpted Rear Helmet Head */}
        <g className={`nr-head-${uid}`}>
          <ellipse cx="26.5" cy="54" rx="5.5" ry="9" fill={`url(#limb-${uid})`} stroke={p.outline} strokeWidth="1.2" />
          <ellipse cx="97.5" cy="54" rx="5.5" ry="9" fill={`url(#limb-${uid})`} stroke={p.outline} strokeWidth="1.2" />
          <rect x="28" y="28" width="68" height="51" rx="24.5" fill={`url(#shell-${uid})`} stroke={p.outline} strokeWidth="1.4" />
          <path d="M40 35 C50 31 74 31 84 35" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.75" />
          {isNa ? (
            naHairStyle === "long-curly" ? (
              /* Na's Full Lush Volumetric Long Curly Cascading Back Hair */
              <g className={`nr-hair-back-${uid}`}>
                <path
                  d={
                    naHatStyle === "none"
                      ? "M23 44 C15 51 12 63 17 72 C11 81 12 94 20 102 C16 112 22 122 33 122 C41 126 52 125 62 122 C72 125 83 126 91 122 C102 122 108 112 104 102 C112 94 113 81 107 72 C112 63 109 51 101 44 C100 20 84 7 62 7 C40 7 24 20 23 44 Z"
                      : "M23 44 C15 51 12 63 17 72 C11 81 12 94 20 102 C16 112 22 122 33 122 C41 126 52 125 62 122 C72 125 83 126 91 122 C102 122 108 112 104 102 C112 94 113 81 107 72 C112 63 109 51 101 44 C98 25 82 14 62 14 C42 14 26 25 23 44 Z"
                  }
                  fill={`url(#hair-${uid})`}
                  stroke="#0F203D"
                  strokeWidth="1.35"
                />
                {/* Soft billowing curl ridges & highlights */}
                <path d="M35 28 C27 42 38 51 31 64 C24 76 35 88 28 100 C25 107 30 115 36 117" fill="none" stroke={p.hairSheen} strokeWidth="2.1" strokeLinecap="round" opacity="0.46" />
                <path d="M51 22 C46 39 56 52 50 66 C44 80 55 94 49 109 C46 114 50 118 54 119" fill="none" stroke={p.hairSheen} strokeWidth="2.0" strokeLinecap="round" opacity="0.38" />
                <path d="M73 22 C78 39 68 52 74 66 C80 80 69 94 75 109 C78 114 74 118 70 119" fill="none" stroke={p.hairSheen} strokeWidth="2.0" strokeLinecap="round" opacity="0.38" />
                <path d="M89 28 C97 42 86 51 93 64 C100 76 89 88 96 100 C99 107 94 115 88 117" fill="none" stroke={p.hairSheen} strokeWidth="2.1" strokeLinecap="round" opacity="0.46" />
                {renderNaHat(true)}
              </g>
            ) : naHairStyle === "curly-ponytail" ? (
              /* Na's High Lifted Curly Ponytail Back View */
              <g className={`nr-hair-back-${uid}`}>
                {/* Sleek pulled-up crown cap */}
                <path
                  d="M27 52 C24 31 39 16 62 15 C85 16 100 31 97 52 C95 66 86 73 74 75 C67 76 57 76 50 75 C38 73 29 66 27 52 Z"
                  fill={`url(#hair-${uid})`}
                  stroke="#0F203D"
                  strokeWidth="1.35"
                />
                {/* Upward pulled sheen strands converging into the high hair tie */}
                <path d="M35 64 C39 48 48 31 58 19" fill="none" stroke={p.hairSheen} strokeWidth="1.9" strokeLinecap="round" opacity="0.45" />
                <path d="M48 70 C52 51 56 34 61 19" fill="none" stroke={p.hairSheen} strokeWidth="1.9" strokeLinecap="round" opacity="0.4" />
                <path d="M76 70 C72 51 68 34 63 19" fill="none" stroke={p.hairSheen} strokeWidth="1.9" strokeLinecap="round" opacity="0.4" />
                <path d="M89 64 C85 48 76 31 66 19" fill="none" stroke={p.hairSheen} strokeWidth="1.9" strokeLinecap="round" opacity="0.45" />
                {/* Cute puffed scrunchie / ribbon hair tie at top crown */}
                <ellipse cx="62" cy="17.5" rx="11.5" ry="5.5" fill={clipPreset.color} stroke="#0F203D" strokeWidth="1.2" />
                <path d="M54 16 C59 14 65 14 70 16" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
                {/* Lush billowing curly ponytail cascading down from the tie */}
                <path
                  d="M55 15 C45 5 52 -1 62 1 C72 -1 79 5 69 15 C80 20 84 31 79 40 C86 49 85 62 77 70 C83 80 79 94 69 101 C65 106 59 106 55 101 C45 94 41 80 47 70 C39 62 38 49 45 40 C40 31 44 20 55 15 Z"
                  fill={`url(#hair-${uid})`}
                  stroke="#0F203D"
                  strokeWidth="1.35"
                  strokeLinejoin="round"
                />
                {/* Soft spiral curl ridges flowing down the ponytail */}
                <path d="M58 10 C50 18 59 27 51 37 C44 47 55 57 49 69 C45 77 52 86 54 94" fill="none" stroke={p.hairSheen} strokeWidth="2.1" strokeLinecap="round" opacity="0.52" />
                <path d="M66 10 C74 18 65 27 73 37 C80 47 69 57 75 69 C79 77 72 86 70 94" fill="none" stroke={p.hairSheen} strokeWidth="2.1" strokeLinecap="round" opacity="0.52" />
                <path d="M62 14 C65 27 58 39 63 52 C68 65 59 78 62 96" fill="none" stroke={p.hairSheen} strokeWidth="1.8" strokeLinecap="round" opacity="0.4" />
                {renderNaHat(true)}
              </g>
            ) : (
              /* Na's Full Silky Cascading Back Hair Cape down to her lower back! */
              <g className={`nr-hair-back-${uid}`}>
                <path
                  d={
                    naHatStyle === "none"
                      ? "M27 50 C20 68 18 98 25 115 C30 123 45 123 62 121 C79 123 94 123 99 115 C106 98 104 68 97 50 C94 24 80 14 62 14 C44 14 30 24 27 50 Z"
                      : "M27 50 C20 68 18 98 25 115 C30 123 45 123 62 121 C79 123 94 123 99 115 C106 98 104 68 97 50 C93 29 79 19 62 19 C45 19 31 29 27 50 Z"
                  }
                  fill={`url(#hair-${uid})`}
                  stroke="#0F203D"
                  strokeWidth="1.35"
                />
                {/* Silky multi-ribbon hair sheen lines down the back */}
                <path d="M42 29 C35 55 34 86 38 112" stroke={p.hairSheen} strokeWidth="2.1" strokeLinecap="round" opacity="0.38" />
                <path d="M62 24 C62 56 62 88 62 115" stroke={p.hairSheen} strokeWidth="2.2" strokeLinecap="round" opacity="0.32" />
                <path d="M82 29 C89 55 90 86 86 112" stroke={p.hairSheen} strokeWidth="2.1" strokeLinecap="round" opacity="0.38" />
                {renderNaHat(true)}
              </g>
            )
          ) : (
            <>
              {niHairStyle === "movie-curly" && (
                /* Ni's Full-Crown Classy Actor-Style Neck-Length Tapered Curly Hair Back Shell */
                <g>
                  <path
                    d={
                      hatStyle === "none"
                        ? "M22 47 C16 37 17 20 28 13 C36 5 49 3 62 5 C75 3 88 5 96 13 C107 20 108 37 102 47 C105 56 101 66 93 73 C88 79 80 83 71 81 C66 85 58 85 53 81 C44 83 36 79 31 73 C23 66 19 56 22 47 Z"
                        : "M23 46 C18 39 20 27 29 22 C35 14 48 11 62 13 C76 11 89 14 95 22 C104 27 106 39 101 46 C103 55 99 65 92 71 C88 77 80 81 71 79 C66 83 58 83 53 79 C44 81 36 77 32 71 C25 65 21 55 23 46 Z"
                    }
                    fill={`url(#niHair-${uid})`}
                    stroke={p.niHairDeep}
                    strokeWidth="1.3"
                  />
                  {/* Multi-tier sculpted curls across crown & tapered collar waves */}
                  {hatStyle === "none" && (
                    <path d="M32 16 C40 9 52 12 62 8 C72 12 84 9 92 16" fill="none" stroke={p.niHairSheen} strokeWidth="2.1" strokeLinecap="round" opacity="0.56" />
                  )}
                  <path d="M31 28 C40 22 52 27 62 21 C72 27 84 22 93 28" fill="none" stroke={p.niHairSheen} strokeWidth="2.0" strokeLinecap="round" opacity="0.48" />
                  <path d="M33 44 C41 39 49 47 58 42 C66 38 73 47 81 42 C86 40 90 44 92 47" fill="none" stroke={p.niHairSheen} strokeWidth="1.8" strokeLinecap="round" opacity="0.4" />
                  <path d="M37 63 C44 59 52 67 62 62 C72 67 80 59 87 63" fill="none" stroke={p.niHairSheen} strokeWidth="1.7" strokeLinecap="round" opacity="0.36" />
                </g>
              )}
              {renderNiHat(true)}
            </>
          )}
        </g>
        {!isNa && renderNiFlowerNecklace(true)}
      </g>
    </svg>
  );

  return (
    <div
      className={cn("relative inline-flex items-center justify-center select-none", className)}
      style={{
        width: size,
        height,
        perspective: external3d ? undefined : "640px",
        transformStyle: "preserve-3d",
      }}
      aria-hidden="true"
    >
      <div
        className="relative"
        style={{
          width: size,
          height,
          transformStyle: "preserve-3d",
          transform: external3d ? undefined : `rotateY(${effectiveTurnY.toFixed(1)}deg)`,
          transition:
            !external3d && turnY === undefined
              ? "transform 440ms cubic-bezier(0.22, 1, 0.36, 1)"
              : undefined,
        }}
      >
        {showBackShell && renderBackShellSvg()}

        {/* Front Studio-Lit Sculpted 3D Figurine */}
        <svg
          ref={staticSvgRef}
          width={size}
          height={height}
          viewBox="0 0 124 150"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative overflow-visible"
          style={{
            transform: "translateZ(0px)",
            backfaceVisibility: "hidden",
          }}
        >
          <defs>
            {/* Studio-Lit 3D Spherical Ceramic-Pearl Shell (Deep Core + Bounce Rim) */}
            <radialGradient id={`shell-${uid}`} cx="32%" cy="20%" r="78%" fx="28%" fy="15%">
              <stop offset="0%" stopColor={p.shellSpec} />
              <stop offset="44%" stopColor={p.shellMid} />
              <stop offset="76%" stopColor={p.shellCore} />
              <stop offset="93%" stopColor={p.shellDeep} />
              <stop offset="100%" stopColor={p.shellBounce} />
            </radialGradient>

            {/* Volumetric Cylindrical Glossy Limbs */}
            <linearGradient id={`limb-${uid}`} x1="12%" y1="6%" x2="88%" y2="94%">
              <stop offset="0%" stopColor={p.shellSpec} />
              <stop offset="48%" stopColor={p.shellMid} />
              <stop offset="84%" stopColor={p.shellCore} />
              <stop offset="100%" stopColor={p.shellDeep} />
            </linearGradient>

            {/* Curved 3D Cosmic Acrylic Visor Dome */}
            <radialGradient id={`visor-${uid}`} cx="42%" cy="28%" r="76%">
              <stop offset="0%" stopColor={p.visorTop} />
              <stop offset="62%" stopColor={p.visorMid} />
              <stop offset="100%" stopColor={p.visorBot} />
            </radialGradient>

            {/* Curved Glossy Glass Dome Specular Sheen */}
            <linearGradient id={`sheen-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.56" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Glowing 3D Recessed Core Gem */}
            <radialGradient id={`core-${uid}`} cx="35%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="42%" stopColor={p.eyeMain} />
              <stop offset="100%" stopColor={p.accentDeep} />
            </radialGradient>

            {/* Na's Silky Sculpted 3D Hair Gradient */}
            <linearGradient id={`hair-${uid}`} x1="18%" y1="0%" x2="82%" y2="100%">
              <stop offset="0%" stopColor={p.hairTop} />
              <stop offset="50%" stopColor={p.hairMid} />
              <stop offset="100%" stopColor={p.hairDeep} />
            </linearGradient>

            {/* Ni's Sculpted 3D Hair Gradient */}
            <linearGradient id={`niHair-${uid}`} x1="18%" y1="0%" x2="82%" y2="100%">
              <stop offset="0%" stopColor={p.niHairTop} />
              <stop offset="52%" stopColor={p.niHairMid} />
              <stop offset="100%" stopColor={p.niHairDeep} />
            </linearGradient>

            {/* Na's Customizable Pleated Hem Trim */}
            <linearGradient id={`dressTrim-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={p.trimStart} />
              <stop offset="50%" stopColor={p.trimMid} />
              <stop offset="100%" stopColor={p.trimEnd} />
            </linearGradient>

            {/* Ni's Customizable Hat Gradients */}
            <radialGradient id={`hatCrown-${uid}`} cx="34%" cy="25%" r="75%">
              <stop offset="0%" stopColor={p.hatCrownTop} />
              <stop offset="52%" stopColor={p.hatCrownMid} />
              <stop offset="100%" stopColor={p.hatCrownDeep} />
            </radialGradient>
            <linearGradient id={`hatBrim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={p.hatBrimTop} />
              <stop offset="54%" stopColor={p.hatBrimMid} />
              <stop offset="100%" stopColor={p.hatBrimDeep} />
            </linearGradient>
            <linearGradient id={`hatBand-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={p.hatBand} />
              <stop offset="50%" stopColor={p.hatBand} />
              <stop offset="100%" stopColor={p.hatCrownDeep} />
            </linearGradient>
          </defs>

          <style>{`
            .nr-root-${uid} { transform-origin: 62px 118px; }
            .nr-head-${uid} { transform-origin: 62px 58px; }
            .nr-hat-${uid} { transform-origin: 62px 26px; }
            .nr-hair-back-${uid} { transform-origin: 62px 38px; ${disableCssAnimations ? "" : `animation: nrHairSway-${uid} 2.6s ease-in-out infinite;`} }
            .nr-arm-l-${uid} { transform-origin: 35px 84px; }
            .nr-arm-r-${uid} { transform-origin: 89px 84px; }
            .nr-leg-l-${uid} { transform-origin: 50px 114px; }
            .nr-leg-r-${uid} { transform-origin: 74px 114px; }
            .nr-blink-${uid} { transform-origin: 62px 55px; ${disableCssAnimations ? "" : `animation: nrBlink-${uid} 4.2s ease-in-out infinite;`} }
            .nr-shadow-${uid} { transform-origin: 62px 138px; }

            /* 1. Alive Idle Breathing + Curious Head Tilt */
            .nr-idle-${uid} { animation: nrIdle-${uid} 2.8s ease-in-out infinite; }
            .nr-idle-${uid} .nr-head-${uid} { animation: nrHeadIdle-${uid} 4.4s ease-in-out infinite; }
            .nr-idle-${uid} .nr-arm-l-${uid} { animation: nrArmIdleL-${uid} 2.8s ease-in-out infinite; }
            .nr-idle-${uid} .nr-arm-r-${uid} { animation: nrArmIdleR-${uid} 2.8s ease-in-out infinite; }

            /* 2. Walk & Run */
            .nr-walk-${uid} { animation: nrWalkBounce-${uid} 0.48s ease-in-out infinite; }
            .nr-walk-${uid} .nr-leg-l-${uid} { animation: nrLegL-${uid} 0.48s ease-in-out infinite; }
            .nr-walk-${uid} .nr-leg-r-${uid} { animation: nrLegR-${uid} 0.48s ease-in-out infinite; }
            .nr-walk-${uid} .nr-arm-l-${uid} { animation: nrArmSwingL-${uid} 0.48s ease-in-out infinite; }
            .nr-walk-${uid} .nr-arm-r-${uid} { animation: nrArmSwingR-${uid} 0.48s ease-in-out infinite; }

            .nr-run-${uid} { animation: nrRunBounce-${uid} 0.34s ease-in-out infinite; }
            .nr-run-${uid} .nr-leg-l-${uid} { animation: nrRunLegL-${uid} 0.34s ease-in-out infinite; }
            .nr-run-${uid} .nr-leg-r-${uid} { animation: nrRunLegR-${uid} 0.34s ease-in-out infinite; }
            .nr-run-${uid} .nr-arm-l-${uid} { animation: nrRunArmL-${uid} 0.34s ease-in-out infinite; }
            .nr-run-${uid} .nr-arm-r-${uid} { animation: nrRunArmR-${uid} 0.34s ease-in-out infinite; }
            .nr-run-${uid} .nr-hat-${uid} { animation: nrHatBounce-${uid} 0.34s ease-in-out infinite; }
            .nr-run-${uid} .nr-hair-back-${uid} { animation: nrHairRun-${uid} 0.34s ease-in-out infinite; }

            /* 3. Groovy Sync Dance Party */
            .nr-dance-${uid} { animation: nrDance-${uid} 0.64s cubic-bezier(0.37, 0, 0.63, 1) infinite; }
            .nr-dance-${uid} .nr-head-${uid} { animation: nrDanceHead-${uid} 0.64s ease-in-out infinite; }
            .nr-dance-${uid} .nr-arm-l-${uid} { animation: nrDanceArmL-${uid} 0.64s ease-in-out infinite; }
            .nr-dance-${uid} .nr-arm-r-${uid} { animation: nrDanceArmR-${uid} 0.64s ease-in-out infinite; }
            .nr-dance-${uid} .nr-leg-l-${uid} { animation: nrDanceLegL-${uid} 0.64s ease-in-out infinite; }
            .nr-dance-${uid} .nr-leg-r-${uid} { animation: nrDanceLegR-${uid} 0.64s ease-in-out infinite; }
            .nr-dance-${uid} .nr-hat-${uid} { animation: nrHatBounce-${uid} 0.64s ease-in-out infinite; }

            /* 4. Upright Joyful Hop/Twirl (ZERO upside-down face-plant!) */
            .nr-twirl-${uid} { animation: nrTwirlHop-${uid} 0.62s ease-in-out infinite; }
            .nr-twirl-${uid} .nr-arm-l-${uid} { transform: rotate(-64deg); }
            .nr-twirl-${uid} .nr-arm-r-${uid} { transform: rotate(64deg); }
            .nr-twirl-${uid} .nr-hat-${uid} { animation: nrHatPop-${uid} 0.62s ease-in-out infinite; }

            /* 5. Belly Laugh */
            .nr-laugh-${uid} { animation: nrLaugh-${uid} 0.42s ease-in-out infinite; }
            .nr-laugh-${uid} .nr-head-${uid} { animation: nrLaughHead-${uid} 0.42s ease-in-out infinite; }
            .nr-laugh-${uid} .nr-arm-l-${uid} { animation: nrCheerArmL-${uid} 0.42s ease-in-out infinite; }
            .nr-laugh-${uid} .nr-arm-r-${uid} { animation: nrCheerArmR-${uid} 0.42s ease-in-out infinite; }

            /* 6. Celebrate / Cheer / High-Five */
            .nr-celebrate-${uid} { animation: nrJump-${uid} 0.54s cubic-bezier(0.3, 0, 0.4, 1) infinite; }
            .nr-celebrate-${uid} .nr-arm-l-${uid} { animation: nrCheerArmL-${uid} 0.54s ease-in-out infinite; }
            .nr-celebrate-${uid} .nr-arm-r-${uid} { animation: nrCheerArmR-${uid} 0.54s ease-in-out infinite; }
            .nr-celebrate-${uid} .nr-hat-${uid} { animation: nrHatPop-${uid} 0.54s ease-in-out infinite; }

            /* 7. Dizzy Wobble */
            .nr-dizzy-${uid} { animation: nrDizzy-${uid} 0.68s ease-in-out infinite; }
            .nr-dizzy-${uid} .nr-head-${uid} { animation: nrDizzyHead-${uid} 0.68s ease-in-out infinite; }
            .nr-dizzy-${uid} .nr-arm-l-${uid} { transform: rotate(-38deg); }
            .nr-dizzy-${uid} .nr-arm-r-${uid} { transform: rotate(38deg); }

            /* 8. Dramatic Squabble / Shout */
            .nr-dramatic-${uid} { animation: nrDrama-${uid} 0.36s ease-in-out infinite; }
            .nr-dramatic-${uid} .nr-arm-l-${uid} { animation: nrDramaArmL-${uid} 0.36s ease-in-out infinite; }
            .nr-dramatic-${uid} .nr-arm-r-${uid} { animation: nrDramaArmR-${uid} 0.36s ease-in-out infinite; }

            /* 9. Love / Hug */
            .nr-love-${uid} { animation: nrLove-${uid} 1.3s ease-in-out infinite; }
            .nr-love-${uid} .nr-arm-l-${uid} { transform: rotate(-36deg) translate(3px, -3px); }
            .nr-love-${uid} .nr-arm-r-${uid} { transform: rotate(36deg) translate(-3px, -3px); }

            /* 10. Sleep / Cozy Sit */
            .nr-sleep-${uid} { animation: nrSleep-${uid} 3.2s ease-in-out infinite; }
            .nr-sleep-${uid} .nr-head-${uid} { animation: nrSleepHead-${uid} 3.2s ease-in-out infinite; }

            /* 11. Curious Think / Peek / FixHat */
            .nr-think-${uid} { animation: nrIdle-${uid} 2.6s ease-in-out infinite; }
            .nr-think-${uid} .nr-head-${uid} { animation: nrThinkHead-${uid} 2.4s ease-in-out infinite; }
            .nr-think-${uid} .nr-arm-r-${uid} { transform: rotate(48deg) translate(-3px, -7px); }

            /* 12. Cozy Morning Stretch */
            .nr-stretch-${uid} { animation: nrStretch-${uid} 1.8s ease-in-out infinite; }
            .nr-stretch-${uid} .nr-arm-l-${uid} { animation: nrStretchArmL-${uid} 1.8s ease-in-out infinite; }
            .nr-stretch-${uid} .nr-arm-r-${uid} { animation: nrStretchArmR-${uid} 1.8s ease-in-out infinite; }

            /* Friendly Waving Arm */
            .nr-wave-arm-${uid} { animation: nrWave-${uid} 0.56s ease-in-out infinite !important; }

            /* FX Particles */
            .nr-float-fx-${uid} { animation: nrFloatFx-${uid} 1.4s ease-in-out infinite; }
            .nr-float-fx2-${uid} { animation: nrFloatFx-${uid} 1.4s ease-in-out 0.45s infinite; }
            .nr-orbit-${uid} { transform-origin: 62px 18px; animation: nrOrbit-${uid} 1.2s linear infinite; }

            @keyframes nrBlink-${uid} {
              0%, 91%, 100% { transform: scaleY(1); }
              95% { transform: scaleY(0.08); }
            }
            @keyframes nrHairSway-${uid} {
              0%, 100% { transform: rotate(0deg) skewX(0deg); }
              50% { transform: rotate(2.6deg) skewX(-1.8deg); }
            }
            @keyframes nrHairRun-${uid} {
              0%, 100% { transform: rotate(-5deg) skewX(3deg); }
              50% { transform: rotate(5deg) skewX(-3deg); }
            }
            @keyframes nrIdle-${uid} {
              0%, 100% { transform: translateY(0) scale(1, 1); }
              50% { transform: translateY(-2.8px) scale(0.99, 1.015); }
            }
            @keyframes nrHeadIdle-${uid} {
              0%, 100% { transform: rotate(0deg); }
              32% { transform: rotate(-4.2deg); }
              68% { transform: rotate(4.2deg); }
            }
            @keyframes nrArmIdleL-${uid} {
              0%, 100% { transform: rotate(0deg); }
              50% { transform: rotate(-7deg); }
            }
            @keyframes nrArmIdleR-${uid} {
              0%, 100% { transform: rotate(0deg); }
              50% { transform: rotate(7deg); }
            }
            @keyframes nrWalkBounce-${uid} {
              0%, 100% { transform: translateY(0) rotate(-2deg); }
              50% { transform: translateY(-4.5px) rotate(2deg); }
            }
            @keyframes nrLegL-${uid} {
              0%, 100% { transform: rotate(-22deg); }
              50% { transform: rotate(22deg); }
            }
            @keyframes nrLegR-${uid} {
              0%, 100% { transform: rotate(22deg); }
              50% { transform: rotate(-22deg); }
            }
            @keyframes nrArmSwingL-${uid} {
              0%, 100% { transform: rotate(24deg); }
              50% { transform: rotate(-24deg); }
            }
            @keyframes nrArmSwingR-${uid} {
              0%, 100% { transform: rotate(-24deg); }
              50% { transform: rotate(24deg); }
            }
            @keyframes nrRunBounce-${uid} {
              0%, 100% { transform: translateY(0) scale(1.04, 0.96) rotate(4deg); }
              50% { transform: translateY(-7.5px) scale(0.95, 1.06) rotate(7deg); }
            }
            @keyframes nrRunLegL-${uid} {
              0%, 100% { transform: rotate(-36deg); }
              50% { transform: rotate(36deg); }
            }
            @keyframes nrRunLegR-${uid} {
              0%, 100% { transform: rotate(36deg); }
              50% { transform: rotate(-36deg); }
            }
            @keyframes nrRunArmL-${uid} {
              0%, 100% { transform: rotate(38deg); }
              50% { transform: rotate(-38deg); }
            }
            @keyframes nrRunArmR-${uid} {
              0%, 100% { transform: rotate(-38deg); }
              50% { transform: rotate(38deg); }
            }
            @keyframes nrHatBounce-${uid} {
              0%, 100% { transform: translateY(0) rotate(0deg); }
              50% { transform: translateY(-3.5px) rotate(-4deg); }
            }
            @keyframes nrHatPop-${uid} {
              0%, 100% { transform: translateY(0) rotate(0deg); }
              50% { transform: translateY(-8px) rotate(6deg); }
            }
            @keyframes nrDance-${uid} {
              0%, 100% { transform: translate(0, 0) rotate(-6deg) scale(1.03, 0.96); }
              25% { transform: translate(-3.5px, -6.5px) rotate(-2deg) scale(0.96, 1.05); }
              50% { transform: translate(0, 0) rotate(6deg) scale(1.03, 0.96); }
              75% { transform: translate(3.5px, -6.5px) rotate(2deg) scale(0.96, 1.05); }
            }
            @keyframes nrDanceHead-${uid} {
              0%, 100% { transform: rotate(-9deg); }
              50% { transform: rotate(9deg); }
            }
            @keyframes nrDanceArmL-${uid} {
              0%, 100% { transform: rotate(-56deg); }
              50% { transform: rotate(24deg); }
            }
            @keyframes nrDanceArmR-${uid} {
              0%, 100% { transform: rotate(-24deg); }
              50% { transform: rotate(56deg); }
            }
            @keyframes nrDanceLegL-${uid} {
              0%, 100% { transform: rotate(-16deg); }
              50% { transform: rotate(10deg); }
            }
            @keyframes nrDanceLegR-${uid} {
              0%, 100% { transform: rotate(-10deg); }
              50% { transform: rotate(16deg); }
            }
            @keyframes nrTwirlHop-${uid} {
              0%, 100% { transform: translateY(0) scale(1.05, 0.94); }
              45% { transform: translateY(-9px) scale(0.95, 1.06); }
            }
            @keyframes nrLaugh-${uid} {
              0%, 100% { transform: translateY(0) scale(1.06, 0.93); }
              50% { transform: translateY(-5.5px) scale(0.95, 1.06); }
            }
            @keyframes nrLaughHead-${uid} {
              0%, 100% { transform: rotate(-6deg) translateY(1px); }
              50% { transform: rotate(6deg) translateY(-2px); }
            }
            @keyframes nrJump-${uid} {
              0%, 100% { transform: translateY(0) scale(1.07, 0.92); }
              45% { transform: translateY(-10px) scale(0.94, 1.08); }
            }
            @keyframes nrCheerArmL-${uid} {
              0%, 100% { transform: rotate(-52deg); }
              50% { transform: rotate(-84deg); }
            }
            @keyframes nrCheerArmR-${uid} {
              0%, 100% { transform: rotate(52deg); }
              50% { transform: rotate(84deg); }
            }
            @keyframes nrDizzy-${uid} {
              0%, 100% { transform: rotate(-9deg) translateX(-2px); }
              50% { transform: rotate(9deg) translateX(2px); }
            }
            @keyframes nrDizzyHead-${uid} {
              0%, 100% { transform: rotate(10deg); }
              50% { transform: rotate(-10deg); }
            }
            @keyframes nrDrama-${uid} {
              0%, 100% { transform: translateX(-2.5px) rotate(-4deg); }
              50% { transform: translateX(2.5px) rotate(4deg); }
            }
            @keyframes nrDramaArmL-${uid} {
              0%, 100% { transform: rotate(-58deg); }
              50% { transform: rotate(-20deg); }
            }
            @keyframes nrDramaArmR-${uid} {
              0%, 100% { transform: rotate(20deg); }
              50% { transform: rotate(58deg); }
            }
            @keyframes nrLove-${uid} {
              0%, 100% { transform: scale(1) rotate(-3deg); }
              50% { transform: scale(1.04) rotate(3deg); }
            }
            @keyframes nrSleep-${uid} {
              0%, 100% { transform: translateY(3px) scale(1.02, 0.97); }
              50% { transform: translateY(1px) scale(0.99, 1.01); }
            }
            @keyframes nrSleepHead-${uid} {
              0%, 100% { transform: rotate(8deg) translateY(2px); }
              50% { transform: rotate(4deg) translateY(0px); }
            }
            @keyframes nrThinkHead-${uid} {
              0%, 100% { transform: rotate(-8deg); }
              50% { transform: rotate(5deg); }
            }
            @keyframes nrStretch-${uid} {
              0%, 100% { transform: scale(1, 1); }
              50% { transform: translateY(-4px) scale(0.95, 1.08); }
            }
            @keyframes nrStretchArmL-${uid} {
              0%, 100% { transform: rotate(-14deg); }
              50% { transform: rotate(-96deg); }
            }
            @keyframes nrStretchArmR-${uid} {
              0%, 100% { transform: rotate(14deg); }
              50% { transform: rotate(96deg); }
            }
            @keyframes nrWave-${uid} {
              0%, 100% { transform: rotate(-76deg); }
              50% { transform: rotate(-112deg); }
            }
            @keyframes nrFloatFx-${uid} {
              0%, 100% { transform: translateY(0) scale(0.9); opacity: 0.72; }
              50% { transform: translateY(-7px) scale(1.12); opacity: 1; }
            }
            @keyframes nrOrbit-${uid} {
              from { transform: rotate(0deg); }
              to { transform: rotate(360deg); }
            }
          `}</style>

          {/* Optional Unlocked Ambient Aura + Custom AI Aura Layers */}
          {activeAppearance.auraStyle !== "none" && (
            <g opacity="0.55">
              <ellipse
                cx="62"
                cy="74"
                rx="46"
                ry="56"
                fill="none"
                stroke={auraPreset.color}
                strokeWidth="2.4"
                strokeDasharray={activeAppearance.auraStyle === "starlight" ? "6 6" : undefined}
              />
              <ellipse
                cx="62"
                cy="74"
                rx="38"
                ry="48"
                fill={auraPreset.color}
                opacity="0.16"
              />
              {activeAppearance.auraStyle === "cosmic" && (
                <g className={`nr-orbit-${uid}`}>
                  <circle cx="62" cy="14" r="3" fill="#FDE047" />
                  <circle cx="104" cy="70" r="2.4" fill="#38BDF8" />
                  <circle cx="20" cy="74" r="2.4" fill="#A78BFA" />
                </g>
              )}
            </g>
          )}
          <RenderVectorLayers layers={auraCustomLayers} prefix={`aura-${uid}`} />

          {/* Soft Ground Contact Ambient-Occlusion Shadow */}
          <ellipse
            cx="62"
            cy="137"
            rx={isRunning || isCelebrate ? 21 : 27}
            ry="6.5"
            fill={p.shadow}
            className={`nr-shadow-${uid}`}
          />

          <g
            className={disableCssAnimations || staticPoseTransforms ? undefined : `nr-root-${uid} ${bodyAnim}-${uid}`}
            transform={staticPoseTransforms?.root}
          >
            {/* === FULL VOLUMINOUS BACK HAIR BEHIND SHOULDERS & EARS === */}
            {isNa ? (
              naHairStyle === "long-curly" ? (
                <g className={`nr-hair-back-${uid}`}>
                  <path
                    d={
                      naHatStyle === "none"
                        ? "M25 36 C16 42 12 56 17 67 C10 77 12 91 19 100 C15 111 21 121 32 121 C40 124 51 123 62 121 C73 123 84 124 92 121 C103 121 109 111 105 100 C112 91 114 77 107 67 C112 56 108 42 99 36 C95 16 80 7 62 7 C44 7 29 16 25 36 Z"
                        : "M27 36 C16 42 12 56 17 67 C10 77 12 91 19 100 C15 111 21 121 32 121 C40 124 51 123 62 121 C73 123 84 124 92 121 C103 121 109 111 105 100 C112 91 114 77 107 67 C112 56 108 42 97 36 C91 21 78 15 62 15 C46 15 33 21 27 36 Z"
                    }
                    fill={`url(#hair-${uid})`}
                    stroke="#0D1E3B"
                    strokeWidth="1.3"
                  />
                  {/* Billowing spiral sheen curls peeking out behind arms/shoulders */}
                  <path d="M23 55 C17 62 24 70 19 79 C15 87 22 95 22 103" fill="none" stroke={p.hairSheen} strokeWidth="2.1" strokeLinecap="round" opacity="0.46" />
                  <path d="M101 55 C107 62 100 70 105 79 C109 87 102 95 102 103" fill="none" stroke={p.hairSheen} strokeWidth="2.1" strokeLinecap="round" opacity="0.46" />
                </g>
              ) : naHairStyle === "curly-ponytail" ? (
                /* Na's High Lifted Curly Ponytail visible rising above crown & cascading behind right side */
                <g className={`nr-hair-back-${uid}`}>
                  {/* Fluffy lifted ponytail crest + cascading bouncy curly tail */}
                  <path
                    d="M52 14 C50 3 63 -1 76 5 C89 10 99 23 99 36 C108 43 111 56 105 66 C112 75 110 89 102 97 C99 104 92 106 87 101 C83 96 84 85 88 77 C86 67 89 56 87 46 C85 33 78 21 67 16 C61 14 55 15 52 14 Z"
                    fill={`url(#hair-${uid})`}
                    stroke="#0D1E3B"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                  />
                  {/* Bouncy spiral curl highlights down the sweeping tail */}
                  <path d="M62 7 C74 8 84 18 89 29 C96 42 93 52 99 63 C104 72 99 83 94 94" fill="none" stroke={p.hairSheen} strokeWidth="2.2" strokeLinecap="round" opacity="0.58" />
                  <path d="M77 15 C87 22 93 34 91 45 C90 54 97 64 93 74" fill="none" stroke={p.hairSheen} strokeWidth="1.7" strokeLinecap="round" opacity="0.44" />
                  {/* Small symmetric puff peeking gently on opposite back side for balanced silhouette */}
                  <path
                    d="M36 15 C45 5 57 3 65 9 L58 20 C48 20 40 20 36 15 Z"
                    fill={`url(#hair-${uid})`}
                    stroke="#0D1E3B"
                    strokeWidth="1.2"
                  />
                  {/* Hair tie / scrunchie peeking right behind the crown lift */}
                  <ellipse cx="62" cy="14.5" rx="10.5" ry="4.8" fill={clipPreset.color} stroke="#0D1E3B" strokeWidth="1.2" />
                  <path d="M55.5 13 C59.5 11.2 64.5 11.2 68.5 13" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
                </g>
              ) : (
                <g className={`nr-hair-back-${uid}`}>
                  <path
                    d={
                      naHatStyle === "none"
                        ? "M30 45 C20 62 18 96 24 114 C28 122 44 123 62 121 C80 123 96 122 100 114 C106 96 104 62 94 45 C88 22 77 14 62 14 C47 14 36 22 30 45 Z"
                        : "M32 45 C20 62 18 96 24 114 C28 122 44 123 62 121 C80 123 96 122 100 114 C106 96 104 62 92 45 C86 27 76 19 62 19 C48 19 38 27 32 45 Z"
                    }
                    fill={`url(#hair-${uid})`}
                    stroke="#0D1E3B"
                    strokeWidth="1.25"
                  />
                  <path
                    d="M31 64 C27 80 27 98 31 113"
                    stroke={p.hairSheen}
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    opacity="0.34"
                  />
                  <path
                    d="M93 64 C97 80 97 98 93 113"
                    stroke={p.hairSheen}
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    opacity="0.34"
                  />
                </g>
              )
            ) : niHairStyle === "movie-curly" ? (
              /* Full-head natural actor curls + neck-length taper tucked behind ears/collar (ZERO cheek strips!) */
              <g>
                <path
                  d={
                    hatStyle === "none"
                      ? "M25 34 C17 41 18 54 23 63 C20 71 25 79 33 82 C42 85 82 85 91 82 C99 79 104 71 101 63 C106 54 107 41 99 34 C94 14 80 5 62 5 C44 5 30 14 25 34 Z"
                      : "M27 36 C19 42 19 54 24 62 C21 69 25 78 33 81 C42 84 82 84 91 81 C99 78 103 69 100 62 C105 54 105 42 97 36 C91 21 78 14 62 14 C46 14 33 21 27 36 Z"
                  }
                  fill={`url(#niHair-${uid})`}
                  stroke={p.niHairDeep}
                  strokeWidth="1.2"
                />
                <path d="M25 56 C22 63 26 70 30 75" fill="none" stroke={p.niHairSheen} strokeWidth="1.7" strokeLinecap="round" opacity="0.45" />
                <path d="M99 56 C102 63 98 70 94 75" fill="none" stroke={p.niHairSheen} strokeWidth="1.7" strokeLinecap="round" opacity="0.45" />
              </g>
            ) : null}

            {/* === LEFT LEG & BOOT === */}
            <g
              className={disableCssAnimations || staticPoseTransforms ? undefined : `nr-leg-l-${uid}`}
              transform={staticPoseTransforms?.legL}
            >
              <path
                d="M46 109 C45 115 44 121 44 126 C44 130 47 133 52 133 C56 133 58 130 58 126 C58 121 57 115 56 109 Z"
                fill={`url(#limb-${uid})`}
                stroke={p.outline}
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              <path
                d="M43.5 127 C43.5 131.5 47.5 133.5 52.5 133.5 C56.5 133.5 58.5 131 58.5 127.5 C55 129 47 129 43.5 127 Z"
                fill={p.bootSole}
              />
              <rect x="44.8" y="121.5" width="12.4" height="2.6" rx="1.3" fill={p.accent} opacity="0.88" />
            </g>

            {/* === RIGHT LEG & BOOT === */}
            <g
              className={disableCssAnimations || staticPoseTransforms ? undefined : `nr-leg-r-${uid}`}
              transform={staticPoseTransforms?.legR}
            >
              <path
                d="M68 109 C67 115 66 121 66 126 C66 130 68 133 72 133 C76 133 80 131 80 127 C80 123 79 117 78 109 Z"
                fill={`url(#limb-${uid})`}
                stroke={p.outline}
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              <path
                d="M65.5 127.5 C65.5 131 67.5 133.5 71.5 133.5 C76.5 133.5 80.5 131.5 80.5 127 C77 129 69 129 65.5 127.5 Z"
                fill={p.bootSole}
              />
              <rect x="66.8" y="121.5" width="12.4" height="2.6" rx="1.3" fill={p.accent} opacity="0.88" />
            </g>

            {/* === LEFT ARM === */}
            <g
              className={disableCssAnimations || staticPoseTransforms ? undefined : `nr-arm-l-${uid}`}
              transform={staticPoseTransforms?.armL}
            >
              <path
                d="M39 81 C30 84 24 92 25 101 C25.6 105.5 29.8 107.8 33.8 106.2 C37.2 104.8 38.4 100.5 39 95.5 C39.6 90.5 41.2 86.5 43.5 83.5 Z"
                fill={`url(#limb-${uid})`}
                stroke={p.outline}
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              {/* Specular 3D arm highlight */}
              <path d="M35 85 C30 88 28 93 28.5 97" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.72" />
              <path d="M26 98.5 Q31.5 101.5 37.5 98.5" stroke={p.accent} strokeWidth="2.4" strokeLinecap="round" />
            </g>

            {/* === RIGHT ARM === */}
            <g
              className={
                disableCssAnimations || staticPoseTransforms
                  ? undefined
                  : cn(`nr-arm-r-${uid}`, isWaving && `nr-wave-arm-${uid}`)
              }
              transform={staticPoseTransforms?.armR}
            >
              <path
                d="M85 81 C94 84 100 92 99 101 C98.4 105.5 94.2 107.8 90.2 106.2 C86.8 104.8 85.6 100.5 85 95.5 C84.4 90.5 82.8 86.5 80.5 83.5 Z"
                fill={`url(#limb-${uid})`}
                stroke={p.outline}
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              <path d="M89 85 C94 88 96 93 95.5 97" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.72" />
              <path d="M86.5 98.5 Q92.5 101.5 98 98.5" stroke={p.accent} strokeWidth="2.4" strokeLinecap="round" />
            </g>

            {/* === SCULPTED 3D TORSO === */}
            {isNa ? (
              <g>
                <path
                  d="M44 77 C41 85 37 101 38 110 C38.8 115 47 118 62 118 C77 118 85.2 115 86 110 C87 101 83 85 80 77 C75 73.5 49 73.5 44 77 Z"
                  fill={`url(#shell-${uid})`}
                  stroke={p.outline}
                  strokeWidth="1.45"
                />
                {/* 3D specular chest highlight */}
                <path d="M46 82 C44 89 43 97 44 103" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" opacity="0.65" />
                {/* Calm ocean-teal pleated hem trim */}
                <path
                  d="M38.6 107.5 Q50 112.5 62 111.5 Q74 112.5 85.4 107.5 L85.8 111 C84.5 115.5 76 118 62 118 C48 118 39.5 115.5 38.2 111 Z"
                  fill={`url(#dressTrim-${uid})`}
                  opacity="0.94"
                />
                <path d="M47 78.5 Q62 84.5 77 78.5" stroke={p.accent} strokeWidth="2.2" strokeLinecap="round" />
              </g>
            ) : (
              <g>
                <path
                  d="M43 78 C39 86 40 105 45 112 C49 116.5 55 117.5 62 117.5 C69 117.5 75 116.5 79 112 C84 105 85 86 81 78 C75 73.5 49 73.5 43 78 Z"
                  fill={`url(#shell-${uid})`}
                  stroke={p.outline}
                  strokeWidth="1.45"
                />
                {/* 3D specular torso highlight */}
                <path d="M46 83 C44.5 90 44.5 97 46 102" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.68" />
                <path
                  d="M41.5 102 Q62 108 82.5 102 L81.8 106.5 Q62 112.5 42.2 106.5 Z"
                  fill={p.accentDeep}
                  opacity="0.92"
                />
                <rect x="57.5" y="104.2" width="9" height="5.2" rx="2.4" fill={p.beltBuckle} />
              </g>
            )}

            {/* Cast Neck / Chin Ambient Occlusion Shadow on Upper Chest */}
            <ellipse cx="62" cy="79.5" rx="17" ry="4.5" fill="#17335E" opacity="0.22" />

            {/* Sculpted Recessed Chest Core Gem */}
            <circle cx="62" cy="92.5" r="7.5" fill="#17335E" opacity="0.22" />
            <circle cx="62" cy="92.5" r="5.5" fill={`url(#core-${uid})`} />
            <circle cx="60.1" cy="90.6" r="1.9" fill="#FFFFFF" opacity="0.95" />

            {/* Custom AI / Developer Torso Additions */}
            <RenderVectorLayers layers={torsoCustomLayers} prefix={`torso-${uid}`} />

            {/* Season 1 Grand Finale Yellow Flower Necklace around Ni's Neck */}
            {!isNa && renderNiFlowerNecklace(false)}

            {/* === ARTICULATED 3D HELMET HEAD GROUP === */}
            <g
              className={disableCssAnimations || staticPoseTransforms ? undefined : `nr-head-${uid}`}
              transform={staticPoseTransforms?.head}
            >
              {/* Sculpted 3D Ear-Pods with Rim Highlight */}
              <ellipse cx="26.5" cy="54" rx="5.8" ry="9.4" fill={`url(#limb-${uid})`} stroke={p.outline} strokeWidth="1.35" />
              <ellipse cx="26.5" cy="54" rx="2.4" ry="4.6" fill={p.accent} />
              <ellipse cx="97.5" cy="54" rx="5.8" ry="9.4" fill={`url(#limb-${uid})`} stroke={p.outline} strokeWidth="1.35" />
              <ellipse cx="97.5" cy="54" rx="2.4" ry="4.6" fill={p.accent} />

              {/* Smooth Sculpted 3D Ceramic Helmet-Head */}
              <rect
                x="28"
                y="28"
                width="68"
                height="51"
                rx="24.5"
                fill={`url(#shell-${uid})`}
                stroke={p.outline}
                strokeWidth="1.5"
              />

              {/* Subtle Underside Chin 3D Shading Curve */}
              <path
                d="M36 70 Q62 79 88 70"
                stroke="#4984BE"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.22"
              />

              {/* Top-left 3D Ceramic Specular Highlight */}
              <path
                d="M38 34.5 C47 30 61 29.5 72 32"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.92"
              />

              {/* Recessed Visor Bezel Cavity */}
              <rect
                x="33.5"
                y="35.5"
                width="57"
                height="38"
                rx="18.5"
                fill="#427AB4"
                opacity="0.25"
              />

              {/* Deep Glossy 3D Cosmic Visor Dome */}
              <rect
                x="34.5"
                y="36.5"
                width="55"
                height="36"
                rx="17.5"
                fill={`url(#visor-${uid})`}
                stroke={p.visorRim}
                strokeWidth="1.25"
                strokeOpacity="0.52"
              />

              {/* Curved Acrylic Glass Reflection Arc */}
              <path
                d="M41.5 40.2 C51 36.8 73 36.8 82.5 40.2 C84 41 83.6 44.6 81.2 45.4 C72 42.8 52 42.8 42.8 45.4 C40.4 44.6 40 41 41.5 40.2 Z"
                fill={`url(#sheen-${uid})`}
              />

              {/* === EXPRESSIVE ANIMATED FACE === */}
              <g transform={`translate(${eyeShiftX}, ${eyeShiftY})`}>
                {/* Soft Sky-Aqua Glowing Cheeks */}
                <ellipse
                  cx="42.5"
                  cy="61.5"
                  rx={isLoving || isLaughing ? 5.4 : 4.1}
                  ry={isLoving || isLaughing ? 3.0 : 2.2}
                  fill={p.cheek}
                  opacity={isLoving || isLaughing ? 0.58 : 0.34}
                />
                <ellipse
                  cx="81.5"
                  cy="61.5"
                  rx={isLoving || isLaughing ? 5.4 : 4.1}
                  ry={isLoving || isLaughing ? 3.0 : 2.2}
                  fill={p.cheek}
                  opacity={isLoving || isLaughing ? 0.58 : 0.34}
                />

                {/* EYES */}
                {isDizzy ? (
                  <g stroke={p.eyeMain} strokeWidth="2.2" strokeLinecap="round" fill="none">
                    <path d="M49 54 C49 51 52.5 51 52.5 54 C52.5 57.5 46.5 57.5 46.5 53.5 C46.5 49 54 49 54 54.5" />
                    <path d="M75 54 C75 51 71.5 51 71.5 54 C71.5 57.5 77.5 57.5 77.5 53.5 C77.5 49 70 49 70 54.5" />
                  </g>
                ) : isCelebrate ? (
                  <g>
                    <path
                      d="M49.5 47.5 L51.3 51.4 L55.5 51.9 L52.3 54.8 L53.2 58.9 L49.5 56.8 L45.8 58.9 L46.7 54.8 L43.5 51.9 L47.7 51.4 Z"
                      fill="#FDE047"
                    />
                    <path
                      d="M74.5 47.5 L76.3 51.4 L80.5 51.9 L77.3 54.8 L78.2 58.9 L74.5 56.8 L70.8 58.9 L71.7 54.8 L68.5 51.9 L72.7 51.4 Z"
                      fill="#FDE047"
                    />
                  </g>
                ) : isLoving ? (
                  <g>
                    <path
                      d="M49.5 58.5 C49.5 58.5 43.5 54.8 43.5 51.2 C43.5 49 45.2 47.6 47.2 47.6 C48.4 47.6 49.1 48.3 49.5 49.1 C49.9 48.3 50.6 47.6 51.8 47.6 C53.8 47.6 55.5 49 55.5 51.2 C55.5 54.8 49.5 58.5 49.5 58.5 Z"
                      fill="#5EEAD4"
                    />
                    <path
                      d="M74.5 58.5 C74.5 58.5 68.5 54.8 68.5 51.2 C68.5 49 70.2 47.6 72.2 47.6 C73.4 47.6 74.1 48.3 74.5 49.1 C74.9 48.3 75.6 47.6 76.8 47.6 C78.8 47.6 80.5 49 80.5 51.2 C80.5 54.8 74.5 58.5 74.5 58.5 Z"
                      fill="#5EEAD4"
                    />
                  </g>
                ) : isLaughing || isHappy || isStretching ? (
                  <g stroke={p.eyeMain} strokeWidth="3.2" strokeLinecap="round" fill="none">
                    <path d="M44 55.5 Q49.5 48.5 55 55.5" />
                    <path d="M69 55.5 Q74.5 48.5 80 55.5" />
                  </g>
                ) : isSleeping ? (
                  <g stroke={p.eyeMain} strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.88">
                    <path d="M44.5 54.5 Q49.5 58.5 54.5 54.5" />
                    <path d="M69.5 54.5 Q74.5 58.5 79.5 54.5" />
                  </g>
                ) : isDancing || isWaving ? (
                  <g>
                    <ellipse cx="49.5" cy="53.5" rx="5.2" ry="6.2" fill={p.eyeMain} />
                    <circle cx="48" cy="51.2" r="2.2" fill="#FFFFFF" />
                    <circle cx="51.8" cy="55.6" r="1" fill={p.eyeBright} />
                    <path d="M69 54.5 Q74.5 48.5 80 54.5" stroke={p.eyeMain} strokeWidth="3.1" strokeLinecap="round" fill="none" />
                  </g>
                ) : (
                  <g className={`nr-blink-${uid}`}>
                    <ellipse cx="49.5" cy="53.5" rx="5.3" ry={isTwirling ? 6.6 : 6.1} fill={p.eyeMain} />
                    <circle cx="48.1" cy="51.1" r="2.3" fill="#FFFFFF" />
                    <circle cx="52" cy="55.8" r="1.05" fill={p.eyeBright} />
                    <ellipse cx="74.5" cy="53.5" rx="5.3" ry={isTwirling ? 6.6 : 6.1} fill={p.eyeMain} />
                    <circle cx="73.1" cy="51.1" r="2.3" fill="#FFFFFF" />
                    <circle cx="77" cy="55.8" r="1.05" fill={p.eyeBright} />

                    {isNa && (
                      <g stroke={p.eyeBright} strokeWidth="1.65" strokeLinecap="round">
                        <path d="M44.5 49.5 L41.8 47.4" />
                        <path d="M45.8 47.6 L44.1 45.2" />
                        <path d="M79.5 49.5 L82.2 47.4" />
                        <path d="M78.2 47.6 L79.9 45.2" />
                      </g>
                    )}

                    {isDramatic && (
                      <g stroke="#FDE047" strokeWidth="2.3" strokeLinecap="round">
                        <path d="M43.5 45.5 L54.5 48.5" />
                        <path d="M80.5 45.5 L69.5 48.5" />
                      </g>
                    )}
                  </g>
                )}

                {/* MOUTH */}
                {isLaughing || isCelebrate ? (
                  <g>
                    <path
                      d="M55 61.2 Q62 69.5 69 61.2 Z"
                      fill={p.eyeMain}
                      stroke={p.eyeBright}
                      strokeWidth="1.2"
                      strokeLinejoin="round"
                    />
                    <path d="M58.5 64.8 Q62 67 65.5 64.8" stroke="#FFFFFF" strokeWidth="1.2" strokeLinecap="round" opacity="0.82" />
                  </g>
                ) : isTwirling || isDizzy ? (
                  <ellipse cx="62" cy="63.5" rx="3.4" ry="4" fill={p.eyeMain} opacity="0.95" />
                ) : isDramatic ? (
                  <path
                    d="M56.5 64 Q59.2 61.2 62 64 Q64.8 66.8 67.5 64"
                    stroke={p.eyeBright}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                ) : isDancing || isWaving || isStretching ? (
                  <path
                    d="M56.5 61.5 Q62 66.8 67.5 61.5"
                    stroke={p.eyeBright}
                    strokeWidth="2.3"
                    strokeLinecap="round"
                    fill="none"
                  />
                ) : isSleeping ? (
                  <ellipse cx="62" cy="63.5" rx="2.2" ry="1.6" fill={p.eyeMain} opacity="0.7" />
                ) : isThinking ? (
                  <path d="M58.5 63.5 Q62 62.2 65.5 63.5" stroke={p.eyeBright} strokeWidth="2" strokeLinecap="round" fill="none" />
                ) : (
                  <path
                    d="M56.8 61.8 Q62 66.6 67.2 61.8"
                    stroke={p.eyeBright}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    fill="none"
                  />
                )}
              </g>

              {/* === SIGNATURE CROWN: NA'S BANGS/CURLS + CLIP vs NI'S FULL ACTOR CURLS & HAT === */}
              {isNa ? (
                naHairStyle === "long-curly" ? (
                  <g>
                    {/* Soft cast shadow under curly bangs */}
                    <path
                      d="M33 41 Q62 46 91 41"
                      stroke="#0A1833"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      opacity="0.24"
                    />
                    {/* Voluminous natural curly crown covering top head cleanly when hat is off */}
                    <path
                      d={
                        naHatStyle === "none"
                          ? "M24 52 C17 40 19 20 30 12 C39 5 51 4 62 7 C73 4 85 5 94 12 C105 20 107 40 100 52 C95 43 89 37 82 37 C76 31 69 36 62 39 C55 36 48 31 42 37 C35 37 29 43 24 52 Z"
                          : "M25 53 C20 40 22 25 32 20 C39 13 51 12 62 15 C73 12 85 13 92 20 C102 25 104 40 99 53 C95 45 89 37 82 37 C76 31 69 36 62 39 C55 36 48 31 42 37 C35 37 29 45 25 53 Z"
                      }
                      fill={`url(#hair-${uid})`}
                      stroke="#0D1E3B"
                      strokeWidth="1.25"
                    />
                    {/* Soft layered curly ringlets along crown & bangs */}
                    {naHatStyle === "none" && (
                      <path d="M35 15 C42 9 52 11 58 15 C64 9 75 9 83 14 C88 13 92 16 94 20" fill="none" stroke={p.hairSheen} strokeWidth="2.1" strokeLinecap="round" opacity="0.6" />
                    )}
                    <path d="M36 24 C43 19 52 21 57 26 C62 21 71 19 79 25 C84 22 90 25 93 30" fill="none" stroke={p.hairSheen} strokeWidth="2.1" strokeLinecap="round" opacity="0.62" />
                    <path d="M31 33 C37 28 45 31 50 35" fill="none" stroke={p.hairSheen} strokeWidth="1.7" strokeLinecap="round" opacity="0.5" />
                    <path d="M74 35 C79 31 87 28 93 33" fill="none" stroke={p.hairSheen} strokeWidth="1.7" strokeLinecap="round" opacity="0.5" />
                    {renderNaClip(activeAppearance.naClipStyle)}
                    {renderNaHat(false)}
                  </g>
                ) : naHairStyle === "curly-ponytail" ? (
                  <g>
                    {/* Soft cast shadow under swept bangs */}
                    <path
                      d="M34 40 Q62 45 90 40"
                      stroke="#0A1833"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      opacity="0.22"
                    />
                    {/* Sleek pulled-back crown lifted tightly toward the high ponytail */}
                    <path
                      d={
                        naHatStyle === "none"
                          ? "M25 51 C23 28 38 14 62 14 C86 14 101 28 99 51 C95 41 88 35 79 36 C71 31 64 36 62 39 C54 35 45 31 38 36 C31 38 27 44 25 51 Z"
                          : "M26 51 C26 31 40 20 62 20 C84 20 98 31 98 51 C95 41 88 35 79 36 C71 31 64 36 62 39 C54 35 45 31 38 36 C31 38 28 44 26 51 Z"
                      }
                      fill={`url(#hair-${uid})`}
                      stroke="#0D1E3B"
                      strokeWidth="1.25"
                    />
                    {/* Upward swept sheen strands reading clearly as pulled-up hair */}
                    <path d="M35 33 C42 23 51 18 59 17" fill="none" stroke={p.hairSheen} strokeWidth="2.0" strokeLinecap="round" opacity="0.62" />
                    <path d="M47 34 C53 24 58 19 62 17" fill="none" stroke={p.hairSheen} strokeWidth="1.8" strokeLinecap="round" opacity="0.54" />
                    <path d="M77 34 C71 24 66 19 62 17" fill="none" stroke={p.hairSheen} strokeWidth="1.8" strokeLinecap="round" opacity="0.54" />
                    <path d="M89 33 C82 23 73 18 65 17" fill="none" stroke={p.hairSheen} strokeWidth="2.0" strokeLinecap="round" opacity="0.62" />
                    {/* Cute wispy curly face-framing tendrils beside both temples */}
                    <path d="M31 43 C26 50 32 58 27 66 C25 70 28 74 31 73 C29 69 34 62 31 54 C30 49 33 45 31 43 Z" fill={`url(#hair-${uid})`} stroke="#0D1E3B" strokeWidth="0.9" />
                    <path d="M93 43 C98 50 92 58 97 66 C99 70 96 74 93 73 C95 69 90 62 93 54 C94 49 91 45 93 43 Z" fill={`url(#hair-${uid})`} stroke="#0D1E3B" strokeWidth="0.9" />
                    {renderNaClip(activeAppearance.naClipStyle)}
                    {renderNaHat(false)}
                  </g>
                ) : (
                  <g>
                    {/* Soft cast shadow under bangs */}
                    <path
                      d="M34 40 Q62 45 90 40"
                      stroke="#0A1833"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      opacity="0.22"
                    />
                    <path
                      d={
                        naHatStyle === "none"
                          ? "M26 52 C24 29 39 14 62 14 C85 14 100 29 98 52 C94 40 85 33 74 31 C68 37 56 41 44 37 C36 39 30 44 26 52 Z"
                          : "M27 52 C27 32 41 20 62 20 C83 20 97 32 97 52 C94 40 85 33 74 31 C68 37 56 41 44 37 C36 39 30 44 27 52 Z"
                      }
                      fill={`url(#hair-${uid})`}
                      stroke="#0D1E3B"
                      strokeWidth="1.2"
                    />
                    <path
                      d={naHatStyle === "none" ? "M42 21.5 C54 17.5 70 17.5 82 22" : "M44 26.5 C54 23 68 23 79 27"}
                      stroke={p.hairSheen}
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      opacity="0.65"
                    />
                    <path d="M31 44 C26 56 26 70 30 82 C33 76 34 64 34 52 Z" fill={`url(#hair-${uid})`} />
                    <path d="M93 44 C98 56 98 70 94 82 C91 76 90 64 90 52 Z" fill={`url(#hair-${uid})`} />
                    {/* Customizable Na hair clip / tiara + Season 1 Hat */}
                    {renderNaClip(activeAppearance.naClipStyle)}
                    {renderNaHat(false)}
                  </g>
                )
              ) : (
                <>
                  {niHairStyle === "movie-curly" && (
                    <g>
                      {/* Subtle shadow under actor curly fringe on top visor rim */}
                      <path
                        d="M32 39 Q62 44 92 39"
                        stroke="#050811"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        opacity="0.28"
                      />
                      {hatStyle === "none" ? (
                        /* FULL SCULPTED HEAD-OF-HAIR CROWN (Fills the entire top of Ni's head where the hat sits!) */
                        <>
                          <path
                            d="M24 46 C17 37 18 21 28 13 C35 5 48 3 60 6 C71 2 85 5 94 13 C104 21 107 37 100 46 C96 38 90 33 83 36 C77 41 69 36 63 39 C56 43 49 36 42 38 C35 34 28 38 24 46 Z"
                            fill={`url(#niHair-${uid})`}
                            stroke={p.niHairDeep}
                            strokeWidth="1.25"
                          />
                          {/* Sculpted top-of-crown curly volume puffs & 3D curl shadows */}
                          <path
                            d="M31 15 C37 9 46 10 51 15 C57 8 67 8 73 14 C79 9 88 10 92 16"
                            fill="none"
                            stroke={p.niHairDeep}
                            strokeWidth="1.9"
                            strokeLinecap="round"
                            opacity="0.52"
                          />
                          <path
                            d="M34 12 C40 6 49 8 54 12 C60 5 70 6 76 11 C82 7 89 9 92 14"
                            fill="none"
                            stroke={p.niHairSheen}
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            opacity="0.68"
                          />
                          {/* Mid-crown rich tousled curls */}
                          <path
                            d="M28 24 C36 17 45 21 51 27 C58 19 67 18 75 25 C82 19 91 21 96 27"
                            fill="none"
                            stroke={p.niHairSheen}
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            opacity="0.6"
                          />
                          {/* Front actor curl waves & highlights along brow */}
                          <path
                            d="M36 33 C43 28 50 35 58 29 C65 25 73 33 81 29 C86 27 91 30 94 34"
                            fill="none"
                            stroke={p.niHairSheen}
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            opacity="0.5"
                          />
                        </>
                      ) : (
                        /* Hat-ON mode: tucked curly bangs peeking naturally out from beneath the hat brim */
                        <>
                          <path
                            d="M25 46 C21 37 24 25 34 21 C44 17 53 16 62 17 C71 16 80 17 90 21 C100 25 103 37 99 46 C96 39 91 33 84 33 C77 38 69 30 62 35 C55 40 46 31 39 35 C32 34 28 39 25 46 Z"
                            fill={`url(#niHair-${uid})`}
                            stroke={p.niHairDeep}
                            strokeWidth="1.2"
                          />
                          <path d="M35 31 C42 26 49 32 56 27 C63 24 71 31 79 27 C84 26 88 29 91 32" fill="none" stroke={p.niHairSheen} strokeWidth="1.7" strokeLinecap="round" opacity="0.5" />
                        </>
                      )}
                    </g>
                  )}
                  {renderNiHat(false)}
                </>
              )}

              {/* Custom AI / Developer Head Additions (moves with head tilt!) */}
              <RenderVectorLayers layers={headCustomLayers} prefix={`head-${uid}`} />
            </g>

            {/* === EXPRESSIVE CONTEXTUAL FX PARTICLES (Pure SVG Shapes — ZERO Text!) === */}
            {isDizzy && (
              <g className={`nr-orbit-${uid}`}>
                <path
                  d="M36 14 L37.6 17.2 L41 17.7 L38.5 20 L39.2 23.4 L36 21.7 L32.8 23.4 L33.5 20 L31 17.7 L34.4 17.2 Z"
                  fill="#FACC15"
                />
                <path
                  d="M88 12 L89.3 14.6 L92.2 15 L90.1 17 L90.6 19.8 L88 18.4 L85.4 19.8 L85.9 17 L83.8 15 L86.7 14.6 Z"
                  fill="#FDE047"
                />
                <circle cx="62" cy="5" r="2.6" fill="#38BDF8" />
              </g>
            )}

            {isDancing && (
              <g>
                <g className={`nr-float-fx-${uid}`} transform="translate(96, 22)">
                  <path d="M4 12 V2 L12 0 V10" stroke={p.accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="2" cy="12" r="2.6" fill={p.accent} />
                  <circle cx="10" cy="10" r="2.6" fill={p.accent} />
                </g>
                <g className={`nr-float-fx2-${uid}`} transform="translate(10, 32)">
                  <path d="M5 10 V1 L10 3" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="3" cy="10" r="2.4" fill="#FACC15" />
                </g>
              </g>
            )}

            {isLoving && (
              <g>
                <path
                  className={`nr-float-fx-${uid}`}
                  d="M100 32 C100 32 93 27.8 93 23.8 C93 21.5 94.8 20 97 20 C98.3 20 99.4 20.8 100 21.8 C100.6 20.8 101.7 20 103 20 C105.2 20 107 21.5 107 23.8 C107 27.8 100 32 100 32 Z"
                  fill="#38BDF8"
                />
                <path
                  className={`nr-float-fx2-${uid}`}
                  d="M20 38 C20 38 15.5 35.2 15.5 32.6 C15.5 31.1 16.7 30 18.1 30 C19 30 19.6 30.5 20 31.2 C20.4 30.5 21 30 21.9 30 C23.3 30 24.5 31.1 24.5 32.6 C24.5 35.2 20 38 20 38 Z"
                  fill="#5EEAD4"
                />
              </g>
            )}

            {(isCelebrate || isLaughing || isTwirling) && (
              <g>
                <path
                  className={`nr-float-fx-${uid}`}
                  d="M102 22 L103.8 26.2 L108 28 L103.8 29.8 L102 34 L100.2 29.8 L96 28 L100.2 26.2 Z"
                  fill="#FDE047"
                />
                <path
                  className={`nr-float-fx2-${uid}`}
                  d="M18 26 L19.4 29.4 L22.8 30.8 L19.4 32.2 L18 35.6 L16.6 32.2 L13.2 30.8 L16.6 29.4 Z"
                  fill={p.eyeMain}
                />
              </g>
            )}

            {isDramatic && (
              <path
                className={`nr-float-fx-${uid}`}
                d="M99 18 L102 24 L108 22 L103.5 27 L107 32 L101 29.5 L97 34 L98.5 28 L93 25.5 L99 24.5 Z"
                fill="#F59E0B"
              />
            )}
          </g>
        </svg>
      </div>
    </div>
  );
});
