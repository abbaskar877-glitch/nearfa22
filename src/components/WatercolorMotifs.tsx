import React from "react";
import type { CompanionProp, FocalMotif, WatercolorPalette } from "../lib/storySceneComposer";

export function renderCompanionProp(prop: CompanionProp, palette: WatercolorPalette): React.ReactNode {
  const ink = palette.ink;
  switch (prop) {
    case "teacup":
      return (
        <g>
          <ellipse cx="0" cy="14" rx="18" ry="5" fill="#00000012" />
          <ellipse cx="0" cy="11" rx="15" ry="4.2" fill="#E8D8C3" stroke={ink} strokeWidth="1.3" />
          <path d="M -11 -4 L 11 -4 L 8 10 Q 0 13 -8 10 Z" fill="#FAF6EE" stroke={ink} strokeWidth="1.4" />
          <path d="M 11 -1 Q 18 -1 17 5 Q 16 9 9 8" fill="none" stroke={ink} strokeWidth="1.4" />
          <ellipse cx="0" cy="-4" rx="11" ry="3" fill="#B5744B" stroke={ink} strokeWidth="1.1" />
          <path d="M -4 -10 Q -6 -16 -2 -20 M 3 -10 Q 1 -16 5 -21" fill="none" stroke="#FFF9EE" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
        </g>
      );
    case "paper_plane":
      return (
        <g transform="rotate(-10)">
          <path d="M -22 8 L 22 -8 L -4 14 Z" fill="#FAF5EA" stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
          <path d="M -4 14 L 22 -8 L 4 18 Z" fill="#E3D7C3" stroke={ink} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M -38 14 Q -28 10 -22 12" fill="none" stroke={ink} strokeWidth="1" strokeDasharray="3 3" opacity="0.55" />
        </g>
      );
    case "open_book":
      return (
        <g>
          <ellipse cx="0" cy="14" rx="22" ry="5" fill="#00000012" />
          <path d="M -22 8 Q -11 2 0 7 Q 11 2 22 8 L 19 -10 Q 9 -14 0 -8 Q -9 -14 -19 -10 Z" fill="#FFFDF6" stroke={ink} strokeWidth="1.4" strokeLinejoin="round" />
          <line x1="0" y1="-8" x2="0" y2="8" stroke={ink} strokeWidth="1.2" />
          <path d="M -14 -4 L -5 -3 M -14 1 L -5 2 M 5 -3 L 14 -4 M 5 2 L 14 1" stroke={ink} strokeWidth="0.9" opacity="0.55" />
        </g>
      );
    case "butterfly":
      return (
        <g transform="rotate(-14)">
          <path d="M 0 0 C -14 -16 -22 -4 -8 4 C -18 10 -10 18 0 6 Z" fill="#F2B36D" stroke={ink} strokeWidth="1.2" />
          <path d="M 0 0 C 14 -16 22 -4 8 4 C 18 10 10 18 0 6 Z" fill="#E69A64" stroke={ink} strokeWidth="1.2" />
          <line x1="0" y1="-6" x2="0" y2="8" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    case "small_bird":
      return (
        <g>
          <ellipse cx="0" cy="14" rx="14" ry="4" fill="#00000012" />
          <path d="M -12 4 Q -4 -10 10 -6 Q 16 2 8 10 Q -6 12 -12 4 Z" fill="#F4C768" stroke={ink} strokeWidth="1.3" />
          <path d="M -12 4 L -22 -2 L -16 6 Z" fill="#DDA64B" stroke={ink} strokeWidth="1.2" />
          <polygon points="12,-5 19,-3 12,0" fill="#DF7E4C" stroke={ink} strokeWidth="1" />
          <circle cx="7" cy="-3" r="1.4" fill={ink} />
        </g>
      );
    case "potted_herb":
      return (
        <g>
          <ellipse cx="0" cy="16" rx="14" ry="4" fill="#00000012" />
          <polygon points="-10,-2 10,-2 7,15 -7,15" fill="#D48B62" stroke={ink} strokeWidth="1.3" />
          <rect x="-12" y="-5" width="24" height="5" rx="1.5" fill="#DF9C74" stroke={ink} strokeWidth="1.2" />
          <path d="M 0 -5 Q -8 -16 -14 -20 M 0 -5 Q 0 -20 0 -24 M 0 -5 Q 9 -16 14 -19" fill="none" stroke="#629864" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="-13" cy="-20" r="4" fill="#7DB57B" stroke={ink} strokeWidth="1" />
          <circle cx="0" cy="-24" r="4.5" fill="#89BF82" stroke={ink} strokeWidth="1" />
          <circle cx="13" cy="-19" r="4" fill="#72A871" stroke={ink} strokeWidth="1" />
        </g>
      );
    case "watering_can":
      return (
        <g>
          <ellipse cx="0" cy="15" rx="16" ry="4" fill="#00000012" />
          <rect x="-10" y="-6" width="20" height="20" rx="4" fill="#86BFA8" stroke={ink} strokeWidth="1.3" />
          <path d="M -10 6 L -22 -4" stroke="#86BFA8" strokeWidth="4" strokeLinecap="round" />
          <path d="M -10 6 L -22 -4" stroke={ink} strokeWidth="1.3" strokeLinecap="round" />
          <path d="M 10 -4 Q 20 -4 19 6 Q 18 12 10 10" fill="none" stroke={ink} strokeWidth="1.5" />
        </g>
      );
    case "lantern_mini":
      return (
        <g>
          <circle cx="0" cy="2" r="20" fill="#F9CE6C" opacity="0.24" />
          <rect x="-8" y="-10" width="16" height="22" rx="4" fill="#FBE08C" stroke={ink} strokeWidth="1.3" />
          <path d="M -10 -10 L 0 -17 L 10 -10 Z" fill="#C97C56" stroke={ink} strokeWidth="1.2" />
          <path d="M -4 -17 Q 0 -23 4 -17" fill="none" stroke={ink} strokeWidth="1.2" />
        </g>
      );
    case "seashell":
      return (
        <g>
          <path d="M -14 10 Q -18 -8 0 -12 Q 18 -8 14 10 Q 0 14 -14 10 Z" fill="#F5D7BE" stroke={ink} strokeWidth="1.3" />
          <line x1="0" y1="11" x2="-6" y2="-9" stroke={ink} strokeWidth="0.9" opacity="0.6" />
          <line x1="0" y1="11" x2="0" y2="-11" stroke={ink} strokeWidth="0.9" opacity="0.6" />
          <line x1="0" y1="11" x2="6" y2="-9" stroke={ink} strokeWidth="0.9" opacity="0.6" />
        </g>
      );
    case "compass":
      return (
        <g>
          <circle cx="0" cy="0" r="14" fill="#E8BE70" stroke={ink} strokeWidth="1.4" />
          <circle cx="0" cy="0" r="10.5" fill="#FAF4E6" stroke={ink} strokeWidth="1.1" />
          <polygon points="0,-8 3,0 0,8 -3,0" fill="#D46F5A" stroke={ink} strokeWidth="0.9" />
          <circle cx="0" cy="-16" r="3" fill="none" stroke={ink} strokeWidth="1.2" />
        </g>
      );
    case "music_notes":
      return (
        <g fill={palette.primaryTint} stroke={ink} strokeWidth="1.2">
          <circle cx="-10" cy="8" r="4" />
          <circle cx="4" cy="4" r="4" />
          <path d="M -6 8 L -6 -10 L 8 -14 L 8 4" fill="none" strokeWidth="1.6" />
          <circle cx="16" cy="-6" r="3" />
          <path d="M 19 -6 L 19 -18 L 24 -16" fill="none" strokeWidth="1.4" />
        </g>
      );
    case "autumn_leaf":
      return (
        <g transform="rotate(-18)">
          <path d="M 0 -16 Q 14 -6 10 8 Q 0 14 0 14 Q -12 8 -10 -4 Z" fill="#DE8255" stroke={ink} strokeWidth="1.3" />
          <line x1="0" y1="-12" x2="0" y2="18" stroke={ink} strokeWidth="1.2" />
        </g>
      );
    case "candle":
      return (
        <g>
          <circle cx="0" cy="-12" r="14" fill="#FCE08B" opacity="0.3" />
          <rect x="-6" y="-4" width="12" height="19" rx="2" fill="#FAF2DF" stroke={ink} strokeWidth="1.3" />
          <path d="M 0 -17 Q 4 -10 0 -6 Q -4 -10 0 -17 Z" fill="#F5AD55" stroke={ink} strokeWidth="1" />
          <ellipse cx="0" cy="15" rx="11" ry="3.5" fill="#C99E68" stroke={ink} strokeWidth="1.2" />
        </g>
      );
    case "apple_pair":
      return (
        <g>
          <circle cx="-8" cy="4" r="9.5" fill="#DD6E5D" stroke={ink} strokeWidth="1.3" />
          <circle cx="8" cy="6" r="8.5" fill="#E88E5A" stroke={ink} strokeWidth="1.3" />
          <path d="M -8 -6 Q -6 -12 -3 -12" fill="none" stroke={ink} strokeWidth="1.2" />
          <ellipse cx="-3" cy="-9" rx="4" ry="2.2" fill="#7DB57B" stroke={ink} strokeWidth="0.9" />
        </g>
      );
    case "envelope":
      return (
        <g transform="rotate(-6)">
          <rect x="-16" y="-10" width="32" height="20" rx="2" fill="#FAF2E2" stroke={ink} strokeWidth="1.3" />
          <polyline points="-16,-10 0,2 16,-10" fill="none" stroke={ink} strokeWidth="1.2" />
          <circle cx="0" cy="2" r="3.5" fill="#D56B5B" stroke={ink} strokeWidth="0.9" />
        </g>
      );
    case "paint_jar":
      return (
        <g>
          <rect x="-10" y="-2" width="20" height="17" rx="3" fill="#D8E5E8" stroke={ink} strokeWidth="1.3" />
          <rect x="-11" y="-5" width="22" height="4" rx="1.5" fill="#BA9772" stroke={ink} strokeWidth="1.1" />
          <line x1="-4" y1="-5" x2="-9" y2="-20" stroke="#9C714E" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="4" y1="-5" x2="10" y2="-19" stroke="#C9885B" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case "pinecone":
      return (
        <g>
          <ellipse cx="0" cy="2" rx="10" ry="14" fill="#A57B56" stroke={ink} strokeWidth="1.3" />
          <path d="M -8 -4 Q 0 0 8 -4 M -9 3 Q 0 7 9 3 M -7 10 Q 0 13 7 10" fill="none" stroke={ink} strokeWidth="1.1" />
        </g>
      );
    case "raindrop_puddle":
      return (
        <g>
          <ellipse cx="0" cy="10" rx="22" ry="6.5" fill="#89BDCE" opacity="0.65" stroke={ink} strokeWidth="1.1" />
          <path d="M -8 -12 Q -12 -3 -8 -1 Q -4 -3 -8 -12 Z" fill="#7FB5CB" stroke={ink} strokeWidth="1" />
          <path d="M 8 -16 Q 4 -7 8 -5 Q 12 -7 8 -16 Z" fill="#7FB5CB" stroke={ink} strokeWidth="1" />
        </g>
      );
    case "bread_roll":
      return (
        <g>
          <ellipse cx="0" cy="6" rx="17" ry="10" fill="#E3AA66" stroke={ink} strokeWidth="1.4" />
          <path d="M -7 -1 Q -2 3 0 8 M 3 -2 Q 8 2 10 7" fill="none" stroke={ink} strokeWidth="1.1" />
        </g>
      );
    case "star_cluster":
      return (
        <g fill="#FBE08B" stroke={ink} strokeWidth="0.9">
          <polygon points="0,-14 3,-5 12,-4 5,2 7,11 0,6 -7,11 -5,2 -12,-4 -3,-5" />
          <circle cx="16" cy="-10" r="2.2" />
          <circle cx="-15" cy="8" r="1.8" />
        </g>
      );
    case "scarf":
      return (
        <g>
          <path d="M -14 -4 Q 0 -10 14 -4 Q 16 4 0 6 Q -16 4 -14 -4 Z" fill="#D87867" stroke={ink} strokeWidth="1.3" />
          <path d="M 2 5 L 10 18 L 17 16 L 11 3 Z" fill="#C96A59" stroke={ink} strokeWidth="1.2" />
        </g>
      );
    case "key_tag":
      return (
        <g transform="rotate(-20)">
          <circle cx="-8" cy="0" r="6" fill="none" stroke="#DAA954" strokeWidth="2.5" />
          <circle cx="-8" cy="0" r="6" fill="none" stroke={ink} strokeWidth="1" />
          <line x1="-2" y1="0" x2="15" y2="0" stroke="#DAA954" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="9" y1="0" x2="9" y2="5" stroke="#DAA954" strokeWidth="2.2" />
          <line x1="14" y1="0" x2="14" y2="5" stroke="#DAA954" strokeWidth="2.2" />
        </g>
      );
    case "pebble_stack":
      return (
        <g>
          <ellipse cx="0" cy="11" rx="15" ry="5.5" fill="#B5A495" stroke={ink} strokeWidth="1.2" />
          <ellipse cx="-1" cy="2" rx="11" ry="4.5" fill="#CFC1B2" stroke={ink} strokeWidth="1.2" />
          <ellipse cx="1" cy="-6" rx="7" ry="3.6" fill="#9E9082" stroke={ink} strokeWidth="1.2" />
        </g>
      );
    case "lemon_glass":
      return (
        <g>
          <polygon points="-9,-10 9,-10 7,13 -7,13" fill="#F9E58B" stroke={ink} strokeWidth="1.3" />
          <line x1="3" y1="-18" x2="-1" y2="2" stroke="#D97C63" strokeWidth="2" strokeLinecap="round" />
          <circle cx="8" cy="-10" r="5" fill="#F5C953" stroke={ink} strokeWidth="1.1" />
        </g>
      );
  }
}

export function renderWatercolorMotif(motif: FocalMotif, palette: WatercolorPalette): React.ReactNode {
  const ink = palette.ink;
  const sw = 1.65;

  switch (motif) {
    // 1. Crow & Fountain (1002)
    case "crow_fountain":
      return (
        <g>
          <ellipse cx="0" cy="50" rx="56" ry="12" fill="#00000014" />
          {/* Stone fountain pedestal & basin */}
          <rect x="-14" y="16" width="28" height="32" fill="#C9BEB1" stroke={ink} strokeWidth={sw} />
          <ellipse cx="0" cy="14" rx="46" ry="14" fill="#D9CFC2" stroke={ink} strokeWidth={sw} />
          <ellipse cx="0" cy="12" rx="38" ry="9" fill="#82BFD1" stroke={ink} strokeWidth="1.2" />
          {/* Sparkling water ripples */}
          <ellipse cx="-8" cy="12" rx="12" ry="3" fill="none" stroke="#FFFDF6" strokeWidth="1.2" />
          {/* Smart black crow perched on basin edge dropping pebble */}
          <g transform="translate(22, -16)">
            <ellipse cx="0" cy="10" rx="16" ry="11" transform="rotate(-18)" fill="#434752" stroke={ink} strokeWidth={sw} />
            <circle cx="-11" cy="-4" r="8.5" fill="#434752" stroke={ink} strokeWidth={sw} />
            <polygon points="-18,-5 -27,-2 -18,1" fill="#6F6B66" stroke={ink} strokeWidth="1.2" />
            <circle cx="-13" cy="-5" r="1.7" fill="#FFFDF6" />
            <circle cx="-25" cy="9" r="2.6" fill="#C4B6A4" stroke={ink} strokeWidth="1" />
          </g>
        </g>
      );

    // 2. Chef Marco's Upside-Down Pizza (1003)
    case "pizza_oven":
      return (
        <g>
          <ellipse cx="0" cy="52" rx="64" ry="11" fill="#00000014" />
          {/* Brick pizza oven dome */}
          <path d="M -56 32 Q -56 -32 0 -34 Q 56 -32 56 32 Z" fill="#D58667" stroke={ink} strokeWidth={sw} />
          <path d="M -28 32 Q -28 -6 0 -8 Q 28 -6 28 32 Z" fill="#4F3D35" stroke={ink} strokeWidth={sw} />
          <ellipse cx="0" cy="24" rx="22" ry="6" fill="#F29E52" opacity="0.6" />
          {/* Wooden pizza peel & playful golden pizza */}
          <g transform="translate(8, 30) rotate(-6)">
            <rect x="-32" y="-3" width="68" height="7" rx="3" fill="#C79769" stroke={ink} strokeWidth="1.4" />
            <ellipse cx="-6" cy="-4" rx="26" ry="9" fill="#F2C76B" stroke={ink} strokeWidth="1.4" />
            <circle cx="-14" cy="-5" r="3.4" fill="#D8614E" />
            <circle cx="2" cy="-3" r="3.2" fill="#D8614E" />
            <ellipse cx="-4" cy="-6" rx="4" ry="2" fill="#70A36B" />
          </g>
        </g>
      );

    // 3. Penguin on Wrong Island (1004)
    case "penguin_island":
      return (
        <g>
          <ellipse cx="0" cy="48" rx="44" ry="10" fill="#00000014" />
          {/* Cute penguin body */}
          <ellipse cx="0" cy="14" rx="22" ry="28" fill="#424C5C" stroke={ink} strokeWidth={sw} />
          <ellipse cx="0" cy="18" rx="14" ry="21" fill="#FAF6EE" />
          <circle cx="0" cy="-16" r="15" fill="#424C5C" stroke={ink} strokeWidth={sw} />
          {/* Fun sunny sunglasses */}
          <rect x="-12" y="-21" width="10" height="7" rx="2" fill="#63B2C4" stroke={ink} strokeWidth="1.2" />
          <rect x="2" y="-21" width="10" height="7" rx="2" fill="#63B2C4" stroke={ink} strokeWidth="1.2" />
          <line x1="-2" y1="-18" x2="2" y2="-18" stroke={ink} strokeWidth="1.2" />
          <polygon points="-4,-13 4,-13 0,-7" fill="#F09B4B" stroke={ink} strokeWidth="1.1" />
          {/* Little orange feet */}
          <ellipse cx="-9" cy="42" rx="7" ry="4" fill="#F09B4B" stroke={ink} strokeWidth="1.2" />
          <ellipse cx="9" cy="42" rx="7" ry="4" fill="#F09B4B" stroke={ink} strokeWidth="1.2" />
        </g>
      );

    // 4. Talking Watch in Cairo (1005)
    case "cairo_watch":
      return (
        <g>
          {/* Warm desert pyramids silhouette behind */}
          <polygon points="-78,42 -42,-10 -6,42" fill="#DFBE8B" stroke={ink} strokeWidth="1.2" opacity="0.82" />
          <polygon points="10,42 46,-18 82,42" fill="#D5AF79" stroke={ink} strokeWidth="1.2" opacity="0.82" />
          {/* Ornate talking brass watch */}
          <rect x="-9" y="-44" width="18" height="22" rx="4" fill="#8C6248" stroke={ink} strokeWidth="1.4" />
          <rect x="-9" y="22" width="18" height="22" rx="4" fill="#8C6248" stroke={ink} strokeWidth="1.4" />
          <circle cx="0" cy="0" r="24" fill="#E8BA67" stroke={ink} strokeWidth={sw} />
          <circle cx="0" cy="0" r="18" fill="#FFFDF5" stroke={ink} strokeWidth="1.3" />
          <line x1="0" y1="0" x2="0" y2="-11" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
          <line x1="0" y1="0" x2="9" y2="5" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
          {/* Sound wave speech arcs */}
          <path d="M 30 -10 Q 37 0 30 10 M 36 -15 Q 45 0 36 15" fill="none" stroke="#E07D5C" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );

    // 5. Two Socks, One Robot (1006)
    case "robot_socks":
      return (
        <g>
          <ellipse cx="0" cy="52" rx="46" ry="9" fill="#00000014" />
          {/* Friendly vintage mint-blue robot */}
          <line x1="0" y1="-44" x2="0" y2="-32" stroke={ink} strokeWidth="1.6" />
          <circle cx="0" cy="-46" r="4" fill="#F2C668" stroke={ink} strokeWidth="1.2" />
          <rect x="-18" y="-32" width="36" height="26" rx="7" fill="#A6CBD1" stroke={ink} strokeWidth={sw} />
          <circle cx="-7" cy="-20" r="3.5" fill="#FFF9EE" stroke={ink} strokeWidth="1.2" />
          <circle cx="7" cy="-20" r="3.5" fill="#FFF9EE" stroke={ink} strokeWidth="1.2" />
          <path d="M -7 -12 Q 0 -9 7 -12" fill="none" stroke={ink} strokeWidth="1.3" strokeLinecap="round" />
          <rect x="-22" y="-2" width="44" height="36" rx="8" fill="#8DB9C2" stroke={ink} strokeWidth={sw} />
          {/* Holding two mismatched socks */}
          <g transform="translate(-34, 14) rotate(12)">
            <path d="M -4 -14 L 4 -14 L 4 4 L 11 10 L 5 15 L -4 6 Z" fill="#E6866A" stroke={ink} strokeWidth="1.2" />
          </g>
          <g transform="translate(34, 14) rotate(-12)">
            <path d="M -4 -14 L 4 -14 L 4 6 L -5 15 L -11 10 L -4 4 Z" fill="#F4C768" stroke={ink} strokeWidth="1.2" />
          </g>
        </g>
      );

    // 6. Snowflakes in Glass Jar (1007)
    case "snowflake_jar":
      return (
        <g>
          <ellipse cx="0" cy="48" rx="34" ry="8" fill="#00000014" />
          {/* Clear watercolor glass mason jar */}
          <path d="M -26 -24 L 26 -24 L 30 34 Q 30 44 0 44 Q -30 44 -30 34 Z" fill="#DDF0F7" fillOpacity="0.72" stroke={ink} strokeWidth={sw} />
          <rect x="-24" y="-33" width="48" height="10" rx="3" fill="#C99A6B" stroke={ink} strokeWidth="1.4" />
          {/* Crystalline glowing snowflakes inside */}
          {[
            [0, -2, 9],
            [-13, 18, 6],
            [14, 14, 7],
          ].map(([sx, sy, sr], idx) => (
            <g key={idx} transform={`translate(${sx}, ${sy})`} stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round">
              <line x1={-sr} y1="0" x2={sr} y2="0" />
              <line x1="0" y1={-sr} x2="0" y2={sr} />
              <line x1={-sr * 0.7} y1={-sr * 0.7} x2={sr * 0.7} y2={sr * 0.7} />
              <line x1={-sr * 0.7} y1={sr * 0.7} x2={sr * 0.7} y2={-sr * 0.7} />
            </g>
          ))}
        </g>
      );

    // 7. Parrot Who Ordered Groceries (1008)
    case "parrot_grocery":
      return (
        <g>
          <ellipse cx="0" cy="48" rx="48" ry="9" fill="#00000014" />
          {/* Brown grocery bag with baguette & greens */}
          <rect x="-4" y="2" width="38" height="42" rx="3" fill="#D5AC7D" stroke={ink} strokeWidth={sw} />
          <path d="M 4 2 L 10 -22 L 18 -20 L 14 2 Z" fill="#E6AE67" stroke={ink} strokeWidth="1.3" />
          <circle cx="24" cy="-6" r="8" fill="#77AE72" stroke={ink} strokeWidth="1.2" />
          {/* Colorful parrot perched beside bag */}
          <g transform="translate(-24, 6)">
            <ellipse cx="0" cy="8" rx="14" ry="22" fill="#6BB683" stroke={ink} strokeWidth={sw} />
            <circle cx="-2" cy="-16" r="11" fill="#E47C63" stroke={ink} strokeWidth={sw} />
            <path d="M 7 -18 Q 16 -16 14 -9 Q 8 -10 7 -13 Z" fill="#F2C868" stroke={ink} strokeWidth="1.2" />
            <circle cx="2" cy="-18" r="1.8" fill={ink} />
          </g>
        </g>
      );

    // 8. Night Lights in Planetarium (1009)
    case "planetarium_dome":
      return (
        <g>
          {/* Planetarium starry dome & ringed planet */}
          <path d="M -68 38 Q -68 -36 0 -38 Q 68 -36 68 38 Z" fill="#3B4D7A" stroke={ink} strokeWidth={sw} />
          <circle cx="-18" cy="-8" r="13" fill="#F0B972" stroke={ink} strokeWidth="1.2" />
          <ellipse cx="-18" cy="-8" rx="24" ry="5" transform="rotate(-18 -18 -8)" fill="none" stroke="#F8E29A" strokeWidth="2" />
          <circle cx="28" cy="-16" r="7" fill="#89B9D4" stroke={ink} strokeWidth="1.1" />
          <rect x="-76" y="36" width="152" height="12" rx="3" fill="#7B6A5E" stroke={ink} strokeWidth="1.4" />
        </g>
      );

    // 9. Red Kayak on Quiet Lake (1010)
    case "red_kayak":
      return (
        <g>
          <ellipse cx="0" cy="22" rx="68" ry="8" fill="#FFFFFF" opacity="0.35" />
          {/* Sleek red kayak */}
          <path d="M -68 12 Q 0 28 68 12 Q 44 2 0 4 Q -44 2 -68 12 Z" fill="#DC6654" stroke={ink} strokeWidth={sw} />
          <ellipse cx="0" cy="9" rx="16" ry="5" fill="#4B3E39" stroke={ink} strokeWidth="1.2" />
          {/* Wooden double paddle */}
          <line x1="-42" y1="-12" x2="42" y2="20" stroke="#9C714E" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="-44" cy="-13" rx="9" ry="4" transform="rotate(20 -44 -13)" fill="#D9A875" stroke={ink} strokeWidth="1.2" />
          <ellipse cx="44" cy="21" rx="9" ry="4" transform="rotate(20 44 21)" fill="#D9A875" stroke={ink} strokeWidth="1.2" />
        </g>
      );

    // 10. Violin & Strings (1013 / 2011)
    case "violin_bow":
    case "elevator_violin":
      return (
        <g>
          {motif === "elevator_violin" && (
            <rect x="-56" y="-44" width="112" height="94" rx="6" fill="#C9A276" fillOpacity="0.45" stroke={ink} strokeWidth="1.4" />
          )}
          <g transform="rotate(-14)">
            <ellipse cx="-4" cy="14" rx="19" ry="22" fill="#C97E49" stroke={ink} strokeWidth={sw} />
            <ellipse cx="-4" cy="-12" rx="14" ry="15" fill="#C97E49" stroke={ink} strokeWidth={sw} />
            <rect x="-8" y="-42" width="8" height="32" fill="#5D4438" stroke={ink} strokeWidth="1.2" />
            <circle cx="-4" cy="-45" r="5" fill="#C97E49" stroke={ink} strokeWidth="1.2" />
            <line x1="-6" y1="-38" x2="-6" y2="22" stroke="#FAF2DC" strokeWidth="0.9" />
            <line x1="-2" y1="-38" x2="-2" y2="22" stroke="#FAF2DC" strokeWidth="0.9" />
            <line x1="22" y1="-36" x2="26" y2="38" stroke="#8C6245" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        </g>
      );

    // 11. Mango Mystery Basket (1014)
    case "mango_basket":
      return (
        <g>
          <ellipse cx="0" cy="44" rx="46" ry="9" fill="#00000014" />
          {/* Golden mangoes heaped in woven basket */}
          <ellipse cx="-16" cy="-6" rx="14" ry="10" transform="rotate(-20 -16 -6)" fill="#F3B84F" stroke={ink} strokeWidth="1.4" />
          <ellipse cx="14" cy="-8" rx="14" ry="10" transform="rotate(18 14 -8)" fill="#EC8B5E" stroke={ink} strokeWidth="1.4" />
          <ellipse cx="0" cy="-14" rx="14" ry="10" fill="#F6C85A" stroke={ink} strokeWidth="1.4" />
          <path d="M -38 0 L 38 0 L 28 38 L -28 38 Z" fill="#D5A670" stroke={ink} strokeWidth={sw} />
          <line x1="-34" y1="12" x2="34" y2="12" stroke={ink} strokeWidth="1" opacity="0.55" />
          <line x1="-31" y1="24" x2="31" y2="24" stroke={ink} strokeWidth="1" opacity="0.55" />
        </g>
      );

    // 12. Night Post Van (1015)
    case "night_post_van":
      return (
        <g>
          <ellipse cx="0" cy="40" rx="56" ry="8" fill="#00000018" />
          <path d="M -52 24 L -52 -14 L 18 -14 L 46 6 L 52 24 Z" fill="#8EC4B5" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          <rect x="14" y="-8" width="22" height="16" rx="2" fill="#FAF4DF" stroke={ink} strokeWidth="1.2" />
          <circle cx="-30" cy="26" r="10" fill="#4A4542" stroke={ink} strokeWidth="1.4" />
          <circle cx="28" cy="26" r="10" fill="#4A4542" stroke={ink} strokeWidth="1.4" />
          <circle cx="52" cy="14" r="5" fill="#FBE088" />
          {/* Envelope emblem on van door */}
          <rect x="-32" y="-2" width="24" height="15" rx="2" fill="#FAF2DE" stroke={ink} strokeWidth="1.1" />
          <polyline points="-32,-2 -20,7 -8,-2" fill="none" stroke={ink} strokeWidth="1" />
        </g>
      );

    // 13. Boy Collecting Rain Sounds (1016)
    case "rain_recorder":
      return (
        <g>
          <ellipse cx="0" cy="46" rx="46" ry="8" fill="#00000014" />
          {/* Yellow raincoat hood & open glass jar catching rain */}
          <path d="M -28 40 L -18 -4 Q 0 -16 18 -4 L 28 40 Z" fill="#F1C55D" stroke={ink} strokeWidth={sw} />
          <circle cx="0" cy="-16" r="13" fill="#FCE5C9" stroke={ink} strokeWidth={sw} />
          <path d="M -14 -14 Q 0 -34 14 -14" fill="#F1C55D" stroke={ink} strokeWidth={sw} />
          {/* Jar held out */}
          <rect x="24" y="6" width="20" height="26" rx="4" fill="#CBE7F2" stroke={ink} strokeWidth="1.3" />
          <circle cx="34" cy="24" r="4" fill="#82BDD2" />
        </g>
      );

    // 14. Dinosaur Pancakes (1017)
    case "dino_pancakes":
      return (
        <g>
          <ellipse cx="0" cy="36" rx="54" ry="14" fill="#FAF6ED" stroke={ink} strokeWidth={sw} />
          {/* Cute golden pancake shaped like brontosaurus */}
          <ellipse cx="0" cy="18" rx="26" ry="13" fill="#E7AD61" stroke={ink} strokeWidth="1.5" />
          <path d="M -18 14 Q -28 -8 -16 -22 Q -6 -24 -6 -14 Q -8 -4 -8 10" fill="#E7AD61" stroke={ink} strokeWidth="1.5" />
          <path d="M 20 18 Q 36 16 40 10 Q 32 8 20 12" fill="#E7AD61" stroke={ink} strokeWidth="1.4" />
          <circle cx="-18" cy="-16" r="1.8" fill={ink} />
          <circle cx="-4" cy="14" r="5" fill="#F6DF87" stroke={ink} strokeWidth="1" />
        </g>
      );

    // 15. Ten Steps to Treehouse (1018)
    case "treehouse_ladder":
      return (
        <g>
          <rect x="-12" y="-4" width="24" height="58" fill="#926E4F" stroke={ink} strokeWidth={sw} />
          <circle cx="0" cy="-24" r="42" fill="#81B579" stroke={ink} strokeWidth="1.4" />
          {/* Wooden cabin nestled in branches */}
          <rect x="-26" y="-26" width="52" height="32" rx="3" fill="#D5A674" stroke={ink} strokeWidth={sw} />
          <polygon points="-32,-26 0,-48 32,-26" fill="#C97E5C" stroke={ink} strokeWidth={sw} />
          <rect x="-8" y="-16" width="16" height="14" rx="2" fill="#FFF2C4" stroke={ink} strokeWidth="1.2" />
          {/* Wooden ladder */}
          <line x1="-10" y1="6" x2="-10" y2="54" stroke="#6E4E37" strokeWidth="2.4" />
          <line x1="10" y1="6" x2="10" y2="54" stroke="#6E4E37" strokeWidth="2.4" />
          {[14, 24, 34, 44].map((ry) => (
            <line key={ry} x1="-10" y1={ry} x2="10" y2={ry} stroke="#6E4E37" strokeWidth="2" />
          ))}
        </g>
      );

    // 16. Dog by Blue Gate (1021) / Doorbell Dog (2008)
    case "blue_gate_dog":
    case "doorbell_dog":
      return (
        <g>
          {motif === "blue_gate_dog" ? (
            <g>
              <rect x="-52" y="-36" width="104" height="78" rx="4" fill="#6F9FC1" stroke={ink} strokeWidth={sw} />
              <line x1="-26" y1="-36" x2="-26" y2="42" stroke={ink} strokeWidth="1.2" />
              <line x1="0" y1="-36" x2="0" y2="42" stroke={ink} strokeWidth="1.2" />
              <line x1="26" y1="-36" x2="26" y2="42" stroke={ink} strokeWidth="1.2" />
            </g>
          ) : (
            <g>
              <rect x="-44" y="-44" width="88" height="88" rx="4" fill="#C6895E" stroke={ink} strokeWidth={sw} />
              <circle cx="32" cy="-6" r="6" fill="#F4CC6C" stroke={ink} strokeWidth="1.3" />
            </g>
          )}
          {/* Friendly dog sitting in front */}
          <g transform="translate(0, 22)">
            <ellipse cx="0" cy="10" rx="18" ry="18" fill="#D59A62" stroke={ink} strokeWidth={sw} />
            <circle cx="-4" cy="-12" r="14" fill="#D59A62" stroke={ink} strokeWidth={sw} />
            <ellipse cx="-16" cy="-10" rx="5" ry="10" fill="#9C6A40" stroke={ink} strokeWidth="1.3" />
            <ellipse cx="8" cy="-10" rx="5" ry="10" fill="#9C6A40" stroke={ink} strokeWidth="1.3" />
            <circle cx="-4" cy="-7" r="3" fill={ink} />
            <rect x="-12" y="0" width="18" height="5" rx="2" fill="#D56657" stroke={ink} strokeWidth="1" />
          </g>
        </g>
      );

    // 17. Blue Map (1042)
    case "blue_map":
      return (
        <g>
          <polygon points="-58,-28 0,-36 58,-24 52,32 -4,24 -54,34" fill="#CBE2EE" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          <line x1="0" y1="-36" x2="-4" y2="24" stroke={ink} strokeWidth="1.2" opacity="0.55" />
          <path d="M -36 12 Q -10 -12 18 4 Q 32 10 38 -8" fill="none" stroke="#D5624E" strokeWidth="2" strokeDasharray="4 4" />
          <circle cx="38" cy="-8" r="4" fill="#D5624E" />
        </g>
      );

    // 18. Night Ferry (2001)
    case "night_ferry":
      return (
        <g>
          <path d="M -68 12 L 68 12 L 54 34 L -52 34 Z" fill="#475D7A" stroke={ink} strokeWidth={sw} />
          <rect x="-46" y="-12" width="90" height="24" rx="4" fill="#FAF5EA" stroke={ink} strokeWidth={sw} />
          {[-30, -10, 10, 30].map((wx) => (
            <rect key={wx} x={wx} y="-5" width="12" height="10" rx="2" fill="#FCE089" stroke={ink} strokeWidth="1" />
          ))}
          <rect x="-10" y="-28" width="18" height="16" fill="#D97E62" stroke={ink} strokeWidth="1.3" />
        </g>
      );

    // 19. Chessboard Under Fig Tree (2002)
    case "chess_fig_tree":
      return (
        <g>
          <rect x="-46" y="4" width="92" height="14" rx="2" fill="#BA8B5E" stroke={ink} strokeWidth={sw} />
          <polygon points="-44,4 44,4 34,-14 -34,-14" fill="#EFE0C6" stroke={ink} strokeWidth={sw} />
          <line x1="-18" y1="-14" x2="-22" y2="4" stroke={ink} strokeWidth="1" />
          <line x1="0" y1="-14" x2="0" y2="4" stroke={ink} strokeWidth="1" />
          <line x1="18" y1="-14" x2="22" y2="4" stroke={ink} strokeWidth="1" />
          {/* Carved chess pieces */}
          <path d="M -16 -6 L -12 -24 L -8 -6 Z" fill="#FAF6EE" stroke={ink} strokeWidth="1.2" />
          <path d="M 10 -4 L 14 -26 L 18 -4 Z" fill="#5D4B42" stroke={ink} strokeWidth="1.2" />
        </g>
      );

    // 20. Two Tickets (2003)
    case "two_tickets":
      return (
        <g>
          <g transform="translate(-14, 0) rotate(-10)">
            <rect x="-32" y="-16" width="64" height="32" rx="4" fill="#F6D88C" stroke={ink} strokeWidth={sw} />
            <line x1="12" y1="-16" x2="12" y2="16" stroke={ink} strokeWidth="1.1" strokeDasharray="3 3" />
          </g>
          <g transform="translate(18, 12) rotate(8)">
            <rect x="-32" y="-16" width="64" height="32" rx="4" fill="#A9D1C7" stroke={ink} strokeWidth={sw} />
            <line x1="12" y1="-16" x2="12" y2="16" stroke={ink} strokeWidth="1.1" strokeDasharray="3 3" />
          </g>
        </g>
      );

    // 21. Bakery Cinnamon Rolls (2004)
    case "bakery_cinnamon":
      return (
        <g>
          <ellipse cx="0" cy="36" rx="56" ry="12" fill="#D5A672" stroke={ink} strokeWidth={sw} />
          {[-22, 0, 22].map((cx, i) => (
            <g key={cx} transform={`translate(${cx}, ${14 + (i === 1 ? -6 : 0)})`}>
              <ellipse cx="0" cy="0" rx="16" ry="12" fill="#DF9C5B" stroke={ink} strokeWidth="1.4" />
              <path d="M -6 -2 Q 0 -7 6 -2 Q 8 4 0 5 Q -6 4 -4 0" fill="none" stroke={ink} strokeWidth="1.3" />
            </g>
          ))}
        </g>
      );

    // 22. Cedar Skateboard (2005)
    case "cedar_skateboard":
      return (
        <g transform="rotate(-12)">
          <rect x="-58" y="-12" width="116" height="22" rx="11" fill="#C97F52" stroke={ink} strokeWidth={sw} />
          <line x1="-38" y1="-2" x2="38" y2="-2" stroke="#9B5836" strokeWidth="1.2" opacity="0.55" />
          <circle cx="-32" cy="16" r="8" fill="#6F9A8D" stroke={ink} strokeWidth="1.4" />
          <circle cx="32" cy="16" r="8" fill="#6F9A8D" stroke={ink} strokeWidth="1.4" />
        </g>
      );

    // 23. Forgotten Locker 44 (2006)
    case "locker_44":
      return (
        <g>
          <rect x="-56" y="-42" width="36" height="86" fill="#77A7A9" stroke={ink} strokeWidth={sw} />
          <rect x="-20" y="-42" width="40" height="86" fill="#5D8F94" stroke={ink} strokeWidth={sw} />
          <rect x="20" y="-42" width="36" height="86" fill="#77A7A9" stroke={ink} strokeWidth={sw} />
          <rect x="-12" y="-32" width="24" height="14" rx="2" fill="#FAF4E6" stroke={ink} strokeWidth="1.1" />
          <text x="0" y="-21" textAnchor="middle" fontSize="11" fontWeight="bold" fill={ink}>44</text>
        </g>
      );

    // 24. Solar Lantern Trail (2007)
    case "solar_lantern_trail":
      return (
        <g>
          {[-38, 0, 38].map((lx, idx) => (
            <g key={lx} transform={`translate(${lx}, ${idx === 1 ? -8 : 8})`}>
              <circle cx="0" cy="0" r="24" fill="#FCE089" opacity="0.28" />
              <line x1="0" y1="12" x2="0" y2="42" stroke={ink} strokeWidth="2.2" />
              <rect x="-10" y="-12" width="20" height="24" rx="4" fill="#FCE089" stroke={ink} strokeWidth="1.4" />
              <polygon points="-13,-12 0,-21 13,-12" fill="#5A6C7E" stroke={ink} strokeWidth="1.3" />
            </g>
          ))}
        </g>
      );

    // 25. Underwater Mailbox (2009)
    case "underwater_mailbox":
      return (
        <g>
          <rect x="-6" y="16" width="12" height="32" fill="#8C7E74" stroke={ink} strokeWidth={sw} />
          <path d="M -22 18 L -22 -16 Q -22 -34 0 -34 Q 22 -34 22 -16 L 22 18 Z" fill="#D95B4D" stroke={ink} strokeWidth={sw} />
          <rect x="-12" y="-18" width="24" height="6" rx="2" fill="#463732" />
          <circle cx="34" cy="-14" r="4" fill="#FFFFFF" opacity="0.7" />
          <circle cx="42" cy="-28" r="3" fill="#FFFFFF" opacity="0.7" />
        </g>
      );

    // 26. Camp Tent & Fire (2010)
    case "camp_tent_fire":
      return (
        <g>
          <polygon points="-58,36 -12,-34 34,36" fill="#E39B62" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          <polygon points="-12,-34 0,36 -24,36" fill="#5B4438" stroke={ink} strokeWidth="1.3" />
          <g transform="translate(46, 26)">
            <path d="M 0 -22 Q 10 -8 0 8 Q -10 -8 0 -22 Z" fill="#F2954B" stroke={ink} strokeWidth="1.2" />
            <rect x="-12" y="6" width="24" height="6" rx="2" fill="#7D5B44" stroke={ink} strokeWidth="1.1" />
          </g>
        </g>
      );

    // 27. Goat & Radio (2012)
    case "goat_radio":
      return (
        <g>
          {/* Vintage wooden radio */}
          <g transform="translate(26, 12)">
            <rect x="-24" y="-18" width="48" height="34" rx="5" fill="#B97D51" stroke={ink} strokeWidth={sw} />
            <rect x="-18" y="-12" width="24" height="22" rx="3" fill="#EBD7B4" stroke={ink} strokeWidth="1.2" />
            <circle cx="15" cy="-4" r="4" fill="#5C4438" />
            <circle cx="15" cy="7" r="4" fill="#5C4438" />
          </g>
          {/* Cute white goat */}
          <g transform="translate(-26, 16)">
            <ellipse cx="0" cy="4" rx="20" ry="14" fill="#FAF5EA" stroke={ink} strokeWidth={sw} />
            <circle cx="-14" cy="-12" r="10" fill="#FAF5EA" stroke={ink} strokeWidth={sw} />
            <path d="M -18 -20 Q -24 -30 -16 -32" fill="none" stroke="#9C846E" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="-17" cy="-14" r="1.5" fill={ink} />
          </g>
        </g>
      );

    // 28. Dictionary & Warm Coats (2013)
    case "dictionary_coats":
      return (
        <g>
          <rect x="-46" y="-8" width="54" height="44" rx="4" fill="#6F8FAD" stroke={ink} strokeWidth={sw} />
          <rect x="-40" y="-2" width="42" height="32" rx="2" fill="#FAF4E4" stroke={ink} strokeWidth="1.2" />
          {/* Warm winter coat on hanger */}
          <path d="M 14 -16 L 34 -30 L 54 -16 L 48 36 L 20 36 Z" fill="#C9735A" stroke={ink} strokeWidth={sw} />
        </g>
      );

    // 29. Garage Paintbrushes (2014)
    case "garage_brushes":
      return (
        <g>
          <rect x="-26" y="-4" width="52" height="46" rx="5" fill="#C9A886" stroke={ink} strokeWidth={sw} />
          <line x1="-14" y1="-4" x2="-24" y2="-40" stroke="#7A5B43" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="0" y1="-4" x2="0" y2="-44" stroke="#9C6A4A" strokeWidth="3.8" strokeLinecap="round" />
          <line x1="14" y1="-4" x2="24" y2="-38" stroke="#6E8BA3" strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="-24" cy="-40" rx="5" ry="7" fill="#E37C5F" stroke={ink} strokeWidth="1.1" />
          <ellipse cx="0" cy="-44" rx="5" ry="7" fill="#F2C763" stroke={ink} strokeWidth="1.1" />
          <ellipse cx="24" cy="-38" rx="5" ry="7" fill="#6AA89E" stroke={ink} strokeWidth="1.1" />
        </g>
      );

    // 30. Missing Stamp Envelope (2015)
    case "missing_stamp":
      return (
        <g>
          <rect x="-54" y="-26" width="108" height="64" rx="5" fill="#FAF2E1" stroke={ink} strokeWidth={sw} />
          <polyline points="-54,-26 0,8 54,-26" fill="none" stroke={ink} strokeWidth="1.4" />
          <rect x="26" y="-18" width="20" height="24" rx="2" fill="#E29478" stroke={ink} strokeWidth="1.2" strokeDasharray="2 2" />
          <circle cx="-12" cy="10" r="16" fill="#DDF0F5" fillOpacity="0.6" stroke={ink} strokeWidth="2" />
          <line x1="-2" y1="22" x2="12" y2="38" stroke="#7E5E49" strokeWidth="4" strokeLinecap="round" />
        </g>
      );

    // 31. Night Market Umbrellas (2016)
    case "night_market_umbrellas":
      return (
        <g>
          <g transform="translate(-22, -4)">
            <path d="M -32 8 Q 0 -28 32 8 Z" fill="#E6886E" stroke={ink} strokeWidth={sw} />
            <line x1="0" y1="-10" x2="0" y2="42" stroke={ink} strokeWidth="2" />
          </g>
          <g transform="translate(24, 6)">
            <path d="M -28 8 Q 0 -24 28 8 Z" fill="#F2C767" stroke={ink} strokeWidth={sw} />
            <line x1="0" y1="-8" x2="0" y2="38" stroke={ink} strokeWidth="2" />
          </g>
        </g>
      );

    // 32. Marrakech Rooftop Telescope (2017)
    case "marrakech_telescope":
      return (
        <g>
          <line x1="0" y1="0" x2="-22" y2="42" stroke={ink} strokeWidth="2.4" />
          <line x1="0" y1="0" x2="22" y2="42" stroke={ink} strokeWidth="2.4" />
          <g transform="rotate(-28)">
            <rect x="-42" y="-9" width="84" height="18" rx="4" fill="#D9A758" stroke={ink} strokeWidth={sw} />
            <rect x="38" y="-11" width="10" height="22" rx="2" fill="#89BDD0" stroke={ink} strokeWidth="1.4" />
          </g>
        </g>
      );

    // 33. Runner on Track (2018)
    case "runner_track":
      return (
        <g>
          <path d="M -78 24 Q 0 12 78 26" fill="none" stroke="#D58668" strokeWidth="26" strokeLinecap="round" />
          <path d="M -78 24 Q 0 12 78 26" fill="none" stroke="#FFFDF6" strokeWidth="1.5" strokeDasharray="6 6" />
          {/* Stopwatch */}
          <circle cx="0" cy="-12" r="20" fill="#FAF5EA" stroke={ink} strokeWidth={sw} />
          <rect x="-6" y="-38" width="12" height="6" rx="2" fill="#D9A758" stroke={ink} strokeWidth="1.2" />
          <line x1="0" y1="-12" x2="0" y2="-24" stroke={ink} strokeWidth="1.6" />
          <line x1="0" y1="-12" x2="10" y2="-8" stroke="#D56657" strokeWidth="1.6" />
        </g>
      );

    // --- Core 32 Illustrated Story Motifs (rich multi-layer fine ink & watercolor) ---
    case "cat":
      return (
        <g>
          <ellipse cx="0" cy="40" rx="50" ry="12" fill="#00000012" />
          {/* Soft folded cream knit blanket */}
          <path d="M -52 24 Q 0 14 52 24 L 46 42 Q 0 46 -46 42 Z" fill="#F2E7D2" stroke={ink} strokeWidth="1.4" />
          {/* Curled ginger tabby cat */}
          <path d="M 28 24 Q 54 22 48 4 Q 40 -4 30 10" fill="none" stroke="#E49658" strokeWidth="8" strokeLinecap="round" />
          <path d="M 28 24 Q 54 22 48 4 Q 40 -4 30 10" fill="none" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
          <ellipse cx="4" cy="14" rx="29" ry="20" fill="#F1A96A" stroke={ink} strokeWidth={sw} />
          <circle cx="-16" cy="-8" r="17" fill="#F1A96A" stroke={ink} strokeWidth={sw} />
          <polygon points="-30,-18 -26,-36 -14,-23" fill="#F1A96A" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          <polygon points="-14,-23 -4,-36 -1,-18" fill="#F1A96A" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          <path d="M -22 -10 Q -19 -13 -16 -10 M -12 -10 Q -9 -13 -6 -10" fill="none" stroke={ink} strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="-14" cy="-4" r="2" fill="#D57363" />
          <path d="M -32 -4 L -44 -6 M -32 0 L -44 1" stroke={ink} strokeWidth="1" opacity="0.65" />
        </g>
      );

    case "rabbit":
      return (
        <g>
          <ellipse cx="0" cy="42" rx="34" ry="9" fill="#00000012" />
          <ellipse cx="-10" cy="-34" rx="7.5" ry="22" transform="rotate(-10 -10 -34)" fill="#FAF3E5" stroke={ink} strokeWidth={sw} />
          <ellipse cx="8" cy="-35" rx="7.5" ry="22" transform="rotate(9 8 -35)" fill="#FAF3E5" stroke={ink} strokeWidth={sw} />
          <ellipse cx="-10" cy="-34" rx="3.5" ry="14" transform="rotate(-10 -10 -34)" fill="#F0C2BC" />
          <ellipse cx="8" cy="-35" rx="3.5" ry="14" transform="rotate(9 8 -35)" fill="#F0C2BC" />
          <ellipse cx="0" cy="16" rx="25" ry="24" fill="#FAF3E5" stroke={ink} strokeWidth={sw} />
          <circle cx="-1" cy="-12" r="18" fill="#FAF3E5" stroke={ink} strokeWidth={sw} />
          <circle cx="-7" cy="-14" r="2" fill={ink} />
          <circle cx="6" cy="-14" r="2" fill={ink} />
          <circle cx="0" cy="-9" r="2.2" fill="#E28B87" />
        </g>
      );

    case "bird":
      return (
        <g>
          {/* Blossoming tree branch */}
          <path d="M -66 26 Q -12 16 64 24" fill="none" stroke="#8C6A4D" strokeWidth="6" strokeLinecap="round" />
          <path d="M -66 26 Q -12 16 64 24" fill="none" stroke={ink} strokeWidth="1.4" />
          {/* Warm songbird perched */}
          <g transform="translate(0, -2)">
            <path d="M -22 10 Q -8 -18 18 -12 Q 28 4 14 18 Q -8 22 -22 10 Z" fill="#F4C768" stroke={ink} strokeWidth={sw} />
            <path d="M -22 10 L -42 -2 L -30 14 Z" fill="#DFA248" stroke={ink} strokeWidth="1.4" />
            <polygon points="22,-10 34,-6 22,-2" fill="#DF7D4C" stroke={ink} strokeWidth="1.2" />
            <circle cx="14" cy="-6" r="2.2" fill={ink} />
            <path d="M -6 2 Q 8 -4 14 8" fill="none" stroke={ink} strokeWidth="1.2" />
          </g>
        </g>
      );

    case "dog":
      return (
        <g>
          <ellipse cx="0" cy="44" rx="40" ry="10" fill="#00000012" />
          <ellipse cx="4" cy="16" rx="26" ry="22" fill="#D59A62" stroke={ink} strokeWidth={sw} />
          <circle cx="-6" cy="-14" r="18" fill="#D59A62" stroke={ink} strokeWidth={sw} />
          <ellipse cx="-21" cy="-12" rx="6" ry="13" fill="#9B673D" stroke={ink} strokeWidth="1.4" />
          <ellipse cx="9" cy="-12" rx="6" ry="13" fill="#9B673D" stroke={ink} strokeWidth="1.4" />
          <circle cx="-11" cy="-17" r="2" fill={ink} />
          <circle cx="0" cy="-17" r="2" fill={ink} />
          <ellipse cx="-5" cy="-10" rx="3.5" ry="2.5" fill={ink} />
          <rect x="-15" y="1" width="22" height="6" rx="2.5" fill="#D86557" stroke={ink} strokeWidth="1.1" />
        </g>
      );

    case "fox":
      return (
        <g>
          <ellipse cx="0" cy="44" rx="44" ry="10" fill="#00000018" />
          {/* Fluffy white-tipped tail */}
          <path d="M 18 28 Q 52 24 46 2 Q 36 -6 22 14 Z" fill="#DE7549" stroke={ink} strokeWidth={sw} />
          <circle cx="44" cy="5" r="7" fill="#FAF4E6" />
          {/* Sitting red fox */}
          <ellipse cx="-2" cy="18" rx="21" ry="22" fill="#E37C4F" stroke={ink} strokeWidth={sw} />
          <ellipse cx="-4" cy="20" rx="11" ry="15" fill="#FAF4E6" />
          <circle cx="-4" cy="-12" r="17" fill="#E37C4F" stroke={ink} strokeWidth={sw} />
          <polygon points="-18,-22 -16,-40 -5,-26" fill="#DE7549" stroke={ink} strokeWidth={sw} />
          <polygon points="0,-26 11,-40 12,-22" fill="#DE7549" stroke={ink} strokeWidth={sw} />
          <circle cx="-9" cy="-14" r="2" fill={ink} />
          <circle cx="2" cy="-14" r="2" fill={ink} />
          <circle cx="-4" cy="-7" r="2.3" fill={ink} />
        </g>
      );

    case "fish":
      return (
        <g>
          <ellipse cx="-16" cy="20" rx="24" ry="8" fill="#8CC586" stroke={ink} strokeWidth="1.2" />
          <g transform="translate(8, -6)">
            <ellipse cx="0" cy="0" rx="24" ry="13" fill="#F0985D" stroke={ink} strokeWidth={sw} />
            <polygon points="-22,0 -38,-12 -34,0 -38,12" fill="#E27A48" stroke={ink} strokeWidth="1.4" />
            <circle cx="12" cy="-3" r="2.2" fill={ink} />
          </g>
          <g transform="translate(-20, 14) scale(0.75)">
            <ellipse cx="0" cy="0" rx="24" ry="13" fill="#F5C466" stroke={ink} strokeWidth={sw} />
            <polygon points="-22,0 -36,-10 -36,10" fill="#E5AA4B" stroke={ink} strokeWidth="1.4" />
            <circle cx="12" cy="-3" r="2.2" fill={ink} />
          </g>
        </g>
      );

    case "cup":
      return (
        <g>
          <ellipse cx="0" cy="36" rx="46" ry="10" fill="#00000012" />
          <ellipse cx="0" cy="28" rx="42" ry="10" fill="#EADAC2" stroke={ink} strokeWidth={sw} />
          <path d="M -26 -10 L 26 -10 L 18 24 Q 0 31 -18 24 Z" fill="#FAF6EE" stroke={ink} strokeWidth={sw} />
          <path d="M 24 -2 Q 42 -2 40 12 Q 38 22 20 18" fill="none" stroke={ink} strokeWidth="2.4" />
          <ellipse cx="0" cy="-10" rx="26" ry="6.5" fill="#B5754A" stroke={ink} strokeWidth="1.3" />
          <path d="M -8 -24 Q -12 -36 -4 -44 M 6 -24 Q 2 -36 10 -44" fill="none" stroke="#FFF9EE" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case "bread":
      return (
        <g>
          <ellipse cx="0" cy="38" rx="56" ry="12" fill="#00000014" />
          {/* Warm linen bread basket & golden crusty loaves */}
          <path d="M -48 12 L 48 12 L 38 38 L -38 38 Z" fill="#D4A672" stroke={ink} strokeWidth={sw} />
          <ellipse cx="-14" cy="4" rx="26" ry="16" fill="#E4AA64" stroke={ink} strokeWidth={sw} />
          <ellipse cx="18" cy="8" rx="22" ry="13" fill="#DC984E" stroke={ink} strokeWidth={sw} />
          <path d="M -22 -4 Q -14 2 -12 10 M -6 -6 Q 2 0 4 8" fill="none" stroke={ink} strokeWidth="1.3" />
        </g>
      );

    case "apple":
      return (
        <g>
          <ellipse cx="0" cy="40" rx="48" ry="11" fill="#00000012" />
          <path d="M -42 6 L 42 6 L 34 38 L -34 38 Z" fill="#D5A670" stroke={ink} strokeWidth={sw} />
          <circle cx="-16" cy="-4" r="14" fill="#DC6658" stroke={ink} strokeWidth="1.5" />
          <circle cx="16" cy="-2" r="14" fill="#E37C58" stroke={ink} strokeWidth="1.5" />
          <circle cx="0" cy="-12" r="15" fill="#D65649" stroke={ink} strokeWidth="1.5" />
          <path d="M 0 -27 Q 4 -36 8 -36" fill="none" stroke={ink} strokeWidth="1.6" />
          <ellipse cx="9" cy="-32" rx="7" ry="3.5" fill="#77AE72" stroke={ink} strokeWidth="1.1" />
        </g>
      );

    case "cake":
      return (
        <g>
          <ellipse cx="0" cy="38" rx="52" ry="11" fill="#EADBC4" stroke={ink} strokeWidth={sw} />
          <rect x="-34" y="0" width="68" height="32" rx="6" fill="#F2D7B5" stroke={ink} strokeWidth={sw} />
          <path d="M -36 2 Q -24 14 -12 4 Q 0 16 12 4 Q 24 14 36 2 L 36 -8 L -36 -8 Z" fill="#FAF4E8" stroke={ink} strokeWidth="1.4" />
          <rect x="-3" y="-32" width="6" height="24" rx="2" fill="#E58F79" stroke={ink} strokeWidth="1.2" />
          <path d="M 0 -46 Q 5 -38 0 -33 Q -5 -38 0 -46 Z" fill="#F7B856" stroke={ink} strokeWidth="1" />
          <circle cx="-18" cy="-10" r="4.5" fill="#D65850" stroke={ink} strokeWidth="1" />
          <circle cx="18" cy="-10" r="4.5" fill="#D65850" stroke={ink} strokeWidth="1" />
        </g>
      );

    case "flower":
      return (
        <g>
          <ellipse cx="0" cy="44" rx="46" ry="9" fill="#00000012" />
          {[-26, 0, 26].map((fx, i) => (
            <g key={fx} transform={`translate(${fx}, ${i === 1 ? -4 : 6})`}>
              <polygon points="-13,6 13,6 10,36 -10,36" fill="#D48860" stroke={ink} strokeWidth="1.4" />
              <line x1="0" y1="6" x2="0" y2="-22" stroke="#5E9560" strokeWidth="2.4" />
              <circle cx="0" cy="-24" r="10" fill={["#E78D88", "#F4CA69", "#A68FC5"][i]} stroke={ink} strokeWidth="1.3" />
              <circle cx="0" cy="-24" r="4" fill="#F9DF8B" />
            </g>
          ))}
        </g>
      );

    case "tree":
      return (
        <g>
          <ellipse cx="0" cy="48" rx="44" ry="9" fill="#00000012" />
          <path d="M -11 -2 L -8 46 L 10 46 L 11 -2 Z" fill="#8B684E" stroke={ink} strokeWidth={sw} />
          <circle cx="0" cy="-28" r="36" fill="#7DB57B" stroke={ink} strokeWidth={sw} />
          <circle cx="-26" cy="-14" r="24" fill="#90C489" stroke={ink} strokeWidth="1.4" />
          <circle cx="26" cy="-14" r="24" fill="#6EA66E" stroke={ink} strokeWidth="1.4" />
        </g>
      );

    case "sun":
    case "house":
    case "new_house":
      return (
        <g>
          <ellipse cx="0" cy="48" rx="58" ry="10" fill="#00000012" />
          <rect x="-46" y="-8" width="92" height="54" rx="3" fill="#F8ECD6" stroke={ink} strokeWidth={sw} />
          <polygon points="-54,-6 0,-46 54,-6" fill="#D57D5E" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          <rect x="24" y="-36" width="12" height="22" fill="#B8765B" stroke={ink} strokeWidth="1.3" />
          <rect x="-12" y="12" width="24" height="34" rx="3" fill="#82AE9E" stroke={ink} strokeWidth="1.4" />
          <rect x="-36" y="4" width="16" height="16" rx="2" fill="#FFF3C6" stroke={ink} strokeWidth="1.2" />
          <rect x="20" y="4" width="16" height="16" rx="2" fill="#FFF3C6" stroke={ink} strokeWidth="1.2" />
        </g>
      );

    case "moon":
      return (
        <g>
          <circle cx="0" cy="0" r="38" fill="#FBE08A" opacity="0.22" />
          <path d="M -8 -28 A 28 28 0 1 0 24 16 A 22 22 0 1 1 -8 -28 Z" fill="#FCE59B" stroke={ink} strokeWidth={sw} />
        </g>
      );

    case "rain":
    case "umbrella":
      return (
        <g>
          <ellipse cx="0" cy="46" rx="48" ry="8" fill="#89BDCE" opacity="0.55" />
          <path d="M -46 -4 Q 0 -46 46 -4 Q 24 -10 0 -4 Q -24 -10 -46 -4 Z" fill="#F3C760" stroke={ink} strokeWidth={sw} />
          <line x1="0" y1="-34" x2="0" y2="34" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M 0 34 Q 0 42 8 42 Q 14 42 14 36" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case "window":
      return (
        <g>
          <rect x="-46" y="-42" width="92" height="84" rx="4" fill="#CBE5F2" stroke={ink} strokeWidth={sw} />
          <path d="M -44 26 Q -12 4 44 26 L 44 40 L -44 40 Z" fill="#92C08D" />
          <line x1="0" y1="-42" x2="0" y2="42" stroke="#F8F1E3" strokeWidth="5" />
          <line x1="0" y1="-42" x2="0" y2="42" stroke={ink} strokeWidth="1.3" />
          <line x1="-46" y1="0" x2="46" y2="0" stroke="#F8F1E3" strokeWidth="5" />
          <line x1="-46" y1="0" x2="46" y2="0" stroke={ink} strokeWidth="1.3" />
        </g>
      );

    case "book":
      return (
        <g>
          <ellipse cx="0" cy="36" rx="54" ry="10" fill="#00000014" />
          <path d="M -52 24 Q -26 12 0 22 Q 26 12 52 24 L 46 -20 Q 22 -28 0 -18 Q -22 -28 -46 -20 Z" fill="#FFFDF5" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          <line x1="0" y1="-18" x2="0" y2="24" stroke={ink} strokeWidth="1.5" />
          <path d="M -34 -10 L -10 -7 M -34 0 L -10 3 M 10 -7 L 34 -10 M 10 3 L 34 0" stroke={ink} strokeWidth="1.1" opacity="0.55" />
        </g>
      );

    case "bicycle":
      return (
        <g>
          <ellipse cx="0" cy="38" rx="58" ry="8" fill="#00000012" />
          <circle cx="-34" cy="18" r="20" fill="none" stroke={ink} strokeWidth="2.4" />
          <circle cx="34" cy="18" r="20" fill="none" stroke={ink} strokeWidth="2.4" />
          <polyline points="-34,18 -6,-10 26,-10 34,18" fill="none" stroke="#6FB6A6" strokeWidth="3.5" strokeLinejoin="round" />
          <line x1="-6" y1="-10" x2="2" y2="18" stroke="#6FB6A6" strokeWidth="3.2" />
          <line x1="-34" y1="18" x2="2" y2="18" stroke="#6FB6A6" strokeWidth="3.2" />
          {/* Wicker front basket */}
          <rect x="20" y="-22" width="18" height="14" rx="2" fill="#D5A670" stroke={ink} strokeWidth="1.3" />
        </g>
      );

    case "train":
      return (
        <g>
          <ellipse cx="0" cy="34" rx="68" ry="8" fill="#00000014" />
          <rect x="-58" y="-12" width="46" height="32" rx="4" fill="#95C7C4" stroke={ink} strokeWidth={sw} />
          <rect x="-8" y="-20" width="58" height="40" rx="5" fill="#95C7C4" stroke={ink} strokeWidth={sw} />
          <rect x="30" y="-32" width="10" height="12" fill="#E8C26E" stroke={ink} strokeWidth="1.3" />
          <circle cx="-38" cy="24" r="8" fill="#524A45" stroke={ink} strokeWidth="1.3" />
          <circle cx="6" cy="24" r="9" fill="#524A45" stroke={ink} strokeWidth="1.3" />
          <circle cx="32" cy="24" r="9" fill="#524A45" stroke={ink} strokeWidth="1.3" />
          <rect x="2" y="-12" width="18" height="14" rx="2" fill="#FAF3D4" stroke={ink} strokeWidth="1.2" />
          <rect x="-48" y="-4" width="26" height="12" rx="2" fill="#FAF3D4" stroke={ink} strokeWidth="1.2" />
        </g>
      );

    case "boat":
      return (
        <g>
          <path d="M -52 14 L 52 14 L 38 34 L -36 34 Z" fill="#E28466" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          <line x1="0" y1="14" x2="0" y2="-42" stroke={ink} strokeWidth="2.2" />
          <polygon points="2,-38 36,8 2,8" fill="#FFFDF5" stroke={ink} strokeWidth="1.4" />
          <polygon points="-3,-32 -28,8 -3,8" fill="#F2EAD8" stroke={ink} strokeWidth="1.4" />
        </g>
      );

    case "bus":
      return (
        <g>
          <rect x="-58" y="-22" width="116" height="48" rx="9" fill="#F4C75C" stroke={ink} strokeWidth={sw} />
          <rect x="-46" y="-12" width="24" height="16" rx="2" fill="#D5ECF5" stroke={ink} strokeWidth="1.2" />
          <rect x="-14" y="-12" width="24" height="16" rx="2" fill="#D5ECF5" stroke={ink} strokeWidth="1.2" />
          <rect x="18" y="-12" width="26" height="16" rx="2" fill="#D5ECF5" stroke={ink} strokeWidth="1.2" />
          <circle cx="-32" cy="28" r="10" fill="#4A4542" stroke={ink} strokeWidth="1.4" />
          <circle cx="32" cy="28" r="10" fill="#4A4542" stroke={ink} strokeWidth="1.4" />
        </g>
      );

    case "lantern":
      return (
        <g>
          <circle cx="0" cy="4" r="42" fill="#FCE089" opacity="0.26" />
          <ellipse cx="0" cy="4" rx="22" ry="28" fill="#F6C86C" stroke={ink} strokeWidth={sw} />
          <rect x="-12" y="-28" width="24" height="6" rx="2" fill="#6D5446" stroke={ink} strokeWidth="1.2" />
          <rect x="-10" y="30" width="20" height="6" rx="2" fill="#6D5446" stroke={ink} strokeWidth="1.2" />
          <line x1="0" y1="-28" x2="0" y2="-46" stroke={ink} strokeWidth="1.5" />
        </g>
      );

    case "bench":
      return (
        <g>
          <rect x="-54" y="-14" width="108" height="18" rx="3" fill="#B5865C" stroke={ink} strokeWidth={sw} />
          <rect x="-58" y="8" width="116" height="10" rx="2" fill="#C99A6D" stroke={ink} strokeWidth={sw} />
          <line x1="-44" y1="18" x2="-44" y2="42" stroke={ink} strokeWidth="3" />
          <line x1="44" y1="18" x2="44" y2="42" stroke={ink} strokeWidth="3" />
        </g>
      );

    case "bag":
      return (
        <g>
          <path d="M -14 -24 Q 0 -40 14 -24" fill="none" stroke={ink} strokeWidth="3" />
          <rect x="-28" y="-22" width="56" height="62" rx="10" fill="#6F9AB8" stroke={ink} strokeWidth={sw} />
          <rect x="-20" y="4" width="40" height="24" rx="5" fill="#89B4CE" stroke={ink} strokeWidth="1.3" />
        </g>
      );

    case "clock":
      return (
        <g>
          <circle cx="0" cy="0" r="32" fill="#D5A664" stroke={ink} strokeWidth={sw} />
          <circle cx="0" cy="0" r="24" fill="#FFFDF5" stroke={ink} strokeWidth="1.4" />
          <line x1="0" y1="0" x2="0" y2="-15" stroke={ink} strokeWidth="2" strokeLinecap="round" />
          <line x1="0" y1="0" x2="12" y2="6" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case "music":
      return (
        <g>
          <rect x="-46" y="-28" width="92" height="66" rx="4" fill="#9E6E49" stroke={ink} strokeWidth={sw} />
          <rect x="-42" y="10" width="84" height="14" fill="#FFFDF6" stroke={ink} strokeWidth="1.3" />
          {[-30, -14, 4, 20].map((kx) => (
            <rect key={kx} x={kx} y="10" width="7" height="9" fill="#443B35" />
          ))}
        </g>
      );

    case "letter":
      return (
        <g>
          <rect x="-48" y="-26" width="96" height="58" rx="4" fill="#FAF2E0" stroke={ink} strokeWidth={sw} />
          <polyline points="-48,-26 0,6 48,-26" fill="none" stroke={ink} strokeWidth="1.5" />
          <circle cx="0" cy="8" r="7" fill="#D46658" stroke={ink} strokeWidth="1.2" />
        </g>
      );

    case "star":
      return (
        <g>
          <circle cx="0" cy="0" r="40" fill="#FBE089" opacity="0.22" />
          <polygon points="0,-32 9,-10 32,-8 14,6 20,29 0,16 -20,29 -14,6 -32,-8 -9,-10" fill="#F8D26A" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
        </g>
      );

    case "pot":
      return (
        <g>
          <ellipse cx="0" cy="36" rx="36" ry="8" fill="#00000012" />
          <path d="M -28 -6 L 28 -6 Q 32 34 0 36 Q -32 34 -28 -6 Z" fill="#D5865E" stroke={ink} strokeWidth={sw} />
          <rect x="-32" y="-12" width="64" height="8" rx="3" fill="#E39A72" stroke={ink} strokeWidth="1.4" />
        </g>
      );

    case "shoe":
      return (
        <g>
          <path d="M -40 16 L -34 -14 L -10 -14 L -2 4 Q 26 2 34 16 Q 34 26 16 26 L -40 26 Z" fill="#F2C65F" stroke={ink} strokeWidth={sw} strokeLinejoin="round" />
          <rect x="-40" y="22" width="74" height="6" rx="2" fill="#FAF5EA" stroke={ink} strokeWidth="1.3" />
        </g>
      );
  }
}
