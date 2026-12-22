import React from "react";
import type { StoryEnvironment, WatercolorPalette } from "../lib/storySceneComposer";

interface EnvRenderProps {
  uid: string;
  environment: StoryEnvironment;
  palette: WatercolorPalette;
  skySeed: number;
  foregroundTrim: number;
  isRainy?: boolean;
  isSnowy?: boolean;
}

function renderSkyDetails(
  uid: string,
  palette: WatercolorPalette,
  skySeed: number,
  isRainy?: boolean,
  isSnowy?: boolean,
) {
  const sunX = 72 + ((skySeed * 29) % 256);
  const sunY = 44 + ((skySeed * 17) % 42);
  const cloudShift = (skySeed * 23) % 60;

  return (
    <g>
      {/* Base sky watercolor gradient */}
      <rect width="400" height="300" fill={`url(#${uid}-sky)`} />

      {/* Soft translucent watercolor pigment blooms */}
      <ellipse
        cx={sunX}
        cy={sunY + 12}
        rx="110"
        ry="65"
        fill={palette.bloomA}
        opacity={palette.isNight ? "0.22" : "0.34"}
      />
      <ellipse
        cx={400 - sunX * 0.65}
        cy={115}
        rx="125"
        ry="55"
        fill={palette.bloomB}
        opacity="0.28"
      />

      {palette.isNight ? (
        /* Crescent moon & delicate twinkling ink stars */
        <g>
          <circle cx={sunX} cy={sunY} r="28" fill={palette.accentWarm} opacity="0.16" />
          <path
            d={`M ${sunX - 4} ${sunY - 14} A 14 14 0 1 0 ${sunX + 12} ${sunY + 8} A 11 11 0 1 1 ${sunX - 4} ${sunY - 14} Z`}
            fill="#FFF3C4"
            stroke={palette.ink}
            strokeWidth="1.2"
          />
          {Array.from({ length: 14 }).map((_, i) => {
            const sx = 24 + ((skySeed * 43 + i * 37) % 352);
            const sy = 16 + ((skySeed * 19 + i * 29) % 105);
            const r = i % 3 === 0 ? 2.1 : 1.3;
            return (
              <g key={i} opacity={0.55 + (i % 3) * 0.15}>
                <circle cx={sx} cy={sy} r={r} fill="#FFF7D6" />
                {i % 4 === 0 && (
                  <path
                    d={`M ${sx - 4} ${sy} L ${sx + 4} ${sy} M ${sx} ${sy - 4} L ${sx} ${sy + 4}`}
                    stroke="#FFF7D6"
                    strokeWidth="0.9"
                    strokeLinecap="round"
                  />
                )}
              </g>
            );
          })}
        </g>
      ) : (
        /* Soft daytime watercolor clouds & warm sun glow */
        <g>
          {!isRainy && (
            <>
              <circle cx={sunX} cy={sunY} r="32" fill={palette.accentWarm} opacity="0.22" />
              <circle
                cx={sunX}
                cy={sunY}
                r="16"
                fill={palette.accentWarm}
                opacity="0.65"
                stroke={palette.ink}
                strokeWidth="1.1"
                strokeOpacity="0.35"
              />
            </>
          )}
          {/* Painterly fluffy cloud 1 */}
          <g transform={`translate(${54 + cloudShift}, ${48 + (skySeed % 3) * 10})`} opacity="0.82">
            <path
              d="M -32 10 Q -36 0 -22 -2 Q -16 -14 0 -12 Q 14 -16 22 -4 Q 36 -4 34 8 Z"
              fill="#FFFDF8"
              stroke={palette.ink}
              strokeWidth="1"
              strokeOpacity="0.25"
            />
          </g>
          {/* Painterly fluffy cloud 2 */}
          <g transform={`translate(${275 - cloudShift * 0.6}, ${38 + ((skySeed + 1) % 3) * 11})`} opacity="0.72">
            <path
              d="M -26 8 Q -28 -1 -16 -3 Q -8 -13 6 -10 Q 20 -12 24 0 Q 32 1 28 8 Z"
              fill="#FFFDF8"
              stroke={palette.ink}
              strokeWidth="1"
              strokeOpacity="0.22"
            />
          </g>
        </g>
      )}

      {/* Gentle rain streaks or snowflakes when weather applies */}
      {isRainy && (
        <g stroke="#6E95AD" strokeWidth="1.15" strokeLinecap="round" opacity="0.45">
          {Array.from({ length: 18 }).map((_, i) => {
            const rx = 18 + ((i * 23 + skySeed * 11) % 364);
            const ry = 22 + ((i * 31 + skySeed * 7) % 165);
            return <line key={i} x1={rx} y1={ry} x2={rx - 5} y2={ry + 14} />;
          })}
        </g>
      )}
      {isSnowy && (
        <g fill="#FFFFFF" opacity="0.82">
          {Array.from({ length: 22 }).map((_, i) => {
            const rx = 14 + ((i * 19 + skySeed * 17) % 372);
            const ry = 18 + ((i * 29 + skySeed * 13) % 210);
            return (
              <circle
                key={i}
                cx={rx}
                cy={ry}
                r={i % 3 === 0 ? 2.6 : 1.7}
                stroke={palette.ink}
                strokeWidth="0.4"
                strokeOpacity="0.22"
              />
            );
          })}
        </g>
      )}
    </g>
  );
}

function renderHillsBase(palette: WatercolorPalette, skySeed: number) {
  const h1 = 166 + (skySeed % 4) * 5;
  const h2 = 192 + ((skySeed + 2) % 4) * 5;
  return (
    <g>
      <path
        d={`M 0 ${h1} Q 105 ${h1 - 24} 215 ${h1 - 6} Q 315 ${h1 + 12} 400 ${h1 - 14} L 400 300 L 0 300 Z`}
        fill={palette.hillFar}
        opacity="0.88"
      />
      <path
        d={`M 0 ${h2} Q 125 ${h2 - 18} 255 ${h2} Q 340 ${h2 + 10} 400 ${h2 - 12} L 400 300 L 0 300 Z`}
        fill={palette.hillNear}
        stroke={palette.ink}
        strokeWidth="1"
        strokeOpacity="0.22"
      />
      <path
        d="M 0 228 Q 145 214 275 224 Q 350 230 400 220 L 400 300 L 0 300 Z"
        fill={palette.groundTint}
        opacity="0.86"
      />
    </g>
  );
}

export function renderWatercolorEnvironment({
  uid,
  environment,
  palette,
  skySeed,
  foregroundTrim,
  isRainy,
  isSnowy,
}: EnvRenderProps): React.ReactNode {
  const ink = palette.ink;
  const sideFlip = skySeed % 2 === 1;

  return (
    <g>
      {renderSkyDetails(uid, palette, skySeed, isRainy, isSnowy)}

      {environment === "interior_window" && (
        <g>
          {/* Soft pastel room plaster wall */}
          <rect width="400" height="232" fill={palette.skyTop} opacity="0.35" />
          {/* Wooden casement window looking onto sunny garden */}
          <g transform={sideFlip ? "translate(32, 22)" : "translate(212, 22)"}>
            <rect
              x="0"
              y="0"
              width="148"
              height="168"
              rx="4"
              fill={palette.skyMid}
              stroke={ink}
              strokeWidth="1.6"
            />
            {/* Outdoor foliage silhouette through window panes */}
            <path d="M 4 128 Q 40 96 78 122 Q 112 94 144 126 L 144 164 L 4 164 Z" fill={palette.hillNear} opacity="0.82" />
            <circle cx="38" cy="112" r="24" fill={palette.hillFar} opacity="0.7" />
            <circle cx="114" cy="108" r="22" fill={palette.hillFar} opacity="0.65" />
            {/* Window crossbars */}
            <line x1="74" y1="0" x2="74" y2="168" stroke="#F7F1E4" strokeWidth="6" />
            <line x1="74" y1="0" x2="74" y2="168" stroke={ink} strokeWidth="1.4" />
            <line x1="0" y1="84" x2="148" y2="84" stroke="#F7F1E4" strokeWidth="6" />
            <line x1="0" y1="84" x2="148" y2="84" stroke={ink} strokeWidth="1.4" />
            {/* Soft linen curtain */}
            <path
              d="M -10 -4 Q 24 44 14 92 Q 8 134 22 174 L -14 174 Z"
              fill="#FBF6EA"
              stroke={ink}
              strokeWidth="1.4"
            />
            <path d="M 2 24 Q 10 72 6 124" fill="none" stroke={ink} strokeWidth="0.9" opacity="0.45" />
          </g>
          {/* Warm oak table / windowsill */}
          <rect x="0" y="218" width="400" height="82" fill="#D5B28C" stroke={ink} strokeWidth="1.5" />
          <line x1="0" y1="226" x2="400" y2="226" stroke="#BA926A" strokeWidth="1.2" opacity="0.6" />
          <line x1="0" y1="252" x2="400" y2="252" stroke={ink} strokeWidth="0.7" opacity="0.25" />
        </g>
      )}

      {environment === "kitchen_bakery" && (
        <g>
          {/* Warm cream & tile bakery wall */}
          <rect width="400" height="228" fill="#F7ECD9" opacity="0.88" />
          <rect x="0" y="138" width="400" height="84" fill="#EFE0C9" opacity="0.7" />
          {/* Wooden shelf with jars */}
          <g transform={sideFlip ? "translate(230, 56)" : "translate(32, 56)"}>
            <rect x="0" y="42" width="136" height="9" rx="2" fill="#C49A6E" stroke={ink} strokeWidth="1.4" />
            <rect x="14" y="14" width="22" height="28" rx="4" fill="#E9B872" stroke={ink} strokeWidth="1.2" />
            <rect x="46" y="18" width="20" height="24" rx="4" fill="#A5C9B6" stroke={ink} strokeWidth="1.2" />
            <circle cx="96" cy="28" r="14" fill="#FBF6EC" stroke={ink} strokeWidth="1.2" />
            <rect x="86" y="12" width="20" height="5" rx="2" fill="#B88356" stroke={ink} strokeWidth="1.1" />
          </g>
          {/* Striped bakery awning accent */}
          <path d="M 0 0 L 400 0 L 400 22 Q 360 32 320 22 Q 280 32 240 22 Q 200 32 160 22 Q 120 32 80 22 Q 40 32 0 22 Z" fill="#E3976F" opacity="0.78" stroke={ink} strokeWidth="1.2" />
          {/* Oak counter */}
          <rect x="0" y="216" width="400" height="84" fill="#D4AA7D" stroke={ink} strokeWidth="1.5" />
          <rect x="0" y="216" width="400" height="10" fill="#E6C39A" stroke={ink} strokeWidth="1.2" />
        </g>
      )}

      {environment === "street_village" && (
        <g>
          {renderHillsBase(palette, skySeed)}
          {/* Cozy village cottages along street */}
          <g transform={sideFlip ? "translate(238, 126)" : "translate(28, 126)"}>
            <rect x="0" y="34" width="118" height="72" fill="#F8EBD5" stroke={ink} strokeWidth="1.5" />
            <polygon points="-8,36 59,-4 126,36" fill="#D98B6C" stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
            <rect x="46" y="64" width="24" height="42" rx="3" fill="#8DB7A6" stroke={ink} strokeWidth="1.3" />
            <rect x="14" y="54" width="22" height="22" rx="2" fill="#FFF3C9" stroke={ink} strokeWidth="1.2" />
            <rect x="82" y="54" width="22" height="22" rx="2" fill="#FFF3C9" stroke={ink} strokeWidth="1.2" />
          </g>
          {/* Distant cobblestone lane */}
          <path d="M 0 232 Q 180 218 400 234 L 400 300 L 0 300 Z" fill="#D9CBB9" stroke={ink} strokeWidth="1.2" />
          <ellipse cx="110" cy="264" rx="14" ry="5" fill="#C4B5A3" opacity="0.55" />
          <ellipse cx="270" cy="276" rx="18" ry="5" fill="#C4B5A3" opacity="0.5" />
        </g>
      )}

      {environment === "meadow_garden" && (
        <g>
          {renderHillsBase(palette, skySeed)}
          {/* Soft leafy garden tree silhouette on far side */}
          <g transform={sideFlip ? "translate(52, 134)" : "translate(328, 134)"}>
            <path d="M -5 44 L -3 94 L 7 94 L 5 44 Z" fill="#8C6D53" stroke={ink} strokeWidth="1.3" />
            <circle cx="0" cy="18" r="34" fill="#90BF88" stroke={ink} strokeWidth="1.3" />
            <circle cx="-18" cy="28" r="22" fill="#A4CE98" stroke={ink} strokeWidth="1.2" />
            <circle cx="20" cy="28" r="22" fill="#7EAE7B" stroke={ink} strokeWidth="1.2" />
          </g>
          {/* Garden flower dots */}
          <g opacity="0.82">
            {[42, 96, 152, 248, 305, 358].map((fx, idx) => (
              <g key={fx} transform={`translate(${fx}, ${246 + ((idx + skySeed) % 3) * 12})`}>
                <circle cx="0" cy="0" r="3.4" fill={idx % 2 === 0 ? "#F6C86E" : "#E79796"} stroke={ink} strokeWidth="0.7" />
              </g>
            ))}
          </g>
        </g>
      )}

      {environment === "coastal_bay" && (
        <g>
          {/* Distant coastal headland */}
          <path d="M 0 156 Q 75 130 158 158 L 0 172 Z" fill={palette.hillFar} stroke={ink} strokeWidth="1.1" strokeOpacity="0.4" />
          <path d="M 248 156 Q 332 126 400 152 L 400 172 L 235 172 Z" fill={palette.hillNear} stroke={ink} strokeWidth="1.1" strokeOpacity="0.4" />
          {/* Tranquil turquoise watercolor sea */}
          <rect x="0" y="164" width="400" height="84" fill="#82C3D1" opacity="0.78" />
          <path d="M 0 218 Q 160 202 280 226 Q 355 240 400 228 L 400 300 L 0 300 Z" fill="#EAD7B3" stroke={ink} strokeWidth="1.2" />
          {/* Shimmering watercolor ripples */}
          <g stroke="#FFFDF6" strokeWidth="1.4" strokeLinecap="round" opacity="0.65">
            <line x1="64" y1="184" x2="122" y2="184" />
            <line x1="210" y1="194" x2="292" y2="194" />
            <line x1="128" y1="205" x2="178" y2="205" />
          </g>
        </g>
      )}

      {environment === "mountain_trail" && (
        <g>
          {/* Layered alpine peaks */}
          <polygon points="0,192 86,102 178,192" fill={palette.hillFar} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="122,196 226,88 338,196" fill={palette.hillNear} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
          <polygon points="246,198 342,112 400,174 400,198" fill={palette.hillFar} stroke={ink} strokeWidth="1.3" strokeLinejoin="round" />
          {/* Mountain snow caps */}
          <polygon points="200,115 226,88 254,116 238,110 226,118 214,110" fill="#FFFDF9" opacity="0.8" />
          {/* Winding hillside path */}
          <path d="M 0 206 Q 160 184 400 210 L 400 300 L 0 300 Z" fill={palette.groundTint} stroke={ink} strokeWidth="1.3" />
          <path d="M 150 300 Q 195 250 175 215 Q 162 198 195 190" fill="none" stroke="#CBB18D" strokeWidth="26" strokeLinecap="round" opacity="0.7" />
        </g>
      )}

      {environment === "city_market" && (
        <g>
          {renderHillsBase(palette, skySeed)}
          {/* Market arches & warm striped stalls */}
          <g transform="translate(22, 118)">
            <rect x="0" y="28" width="110" height="82" fill="#F2DEC2" stroke={ink} strokeWidth="1.4" />
            <path d="M -6 30 Q 22 4 55 30 Q 88 4 116 30 Z" fill="#DC8362" stroke={ink} strokeWidth="1.3" />
            <rect x="242" y="24" width="118" height="86" fill="#EFE0C6" stroke={ink} strokeWidth="1.4" />
            <path d="M 236 26 Q 272 2 301 26 Q 332 2 366 26 Z" fill="#6AA59A" stroke={ink} strokeWidth="1.3" />
          </g>
          {/* Overhead string lanterns */}
          <path d="M 120 128 Q 200 156 272 124" fill="none" stroke={ink} strokeWidth="1.2" />
          {[156, 198, 240].map((lx, idx) => (
            <circle key={lx} cx={lx} cy={140 + (idx === 1 ? 6 : 0)} r="7" fill="#F9CE73" stroke={ink} strokeWidth="1.1" />
          ))}
          <rect x="0" y="224" width="400" height="76" fill="#DFCBB3" stroke={ink} strokeWidth="1.3" />
        </g>
      )}

      {environment === "train_countryside" && (
        <g>
          {renderHillsBase(palette, skySeed)}
          {/* Curved scenic bay sliver in background like story_a2_seaside_train */}
          <path d="M 228 170 Q 320 164 400 175 L 400 202 Q 306 206 235 186 Z" fill="#82C3D1" opacity="0.72" />
          {/* Curved railway track embankment */}
          <path d="M 18 202 Q 160 228 395 278" fill="none" stroke="#9D836E" strokeWidth="18" strokeLinecap="round" opacity="0.72" />
          <path d="M 18 197 Q 160 223 395 273" fill="none" stroke={ink} strokeWidth="1.6" />
          <path d="M 18 206 Q 160 232 395 282" fill="none" stroke={ink} strokeWidth="1.6" />
        </g>
      )}

      {environment === "river_bridge" && (
        <g>
          {renderHillsBase(palette, skySeed)}
          {/* Calm turquoise river channel */}
          <path d="M 0 198 Q 160 184 400 198 L 400 278 Q 180 288 0 272 Z" fill="#7ABBD0" opacity="0.82" stroke={ink} strokeWidth="1.2" />
          {/* Soft stone arch bridge in distance */}
          <g transform="translate(230, 154)" opacity="0.9">
            <path d="M 0 44 Q 60 18 124 44 L 124 58 L 96 58 Q 62 34 28 58 L 0 58 Z" fill="#D4C2AE" stroke={ink} strokeWidth="1.4" />
          </g>
          {/* Reeds on bank */}
          <g stroke="#5F8B5B" strokeWidth="1.5" strokeLinecap="round">
            <line x1="34" y1="264" x2="28" y2="232" />
            <line x1="42" y1="266" x2="46" y2="230" />
            <line x1="364" y1="266" x2="358" y2="234" />
          </g>
        </g>
      )}

      {environment === "forest_glade" && (
        <g>
          {renderHillsBase(palette, skySeed)}
          {/* Tall woodland trunks & sunlit canopy */}
          {[32, 92, 316, 366].map((tx, i) => (
            <g key={tx}>
              <rect x={tx - 7} y="90" width="14" height="140" fill={i % 2 === 0 ? "#8A6C54" : "#7A5E48"} stroke={ink} strokeWidth="1.3" />
              <circle cx={tx} cy="82" r={i % 2 === 0 ? 44 : 36} fill={i % 2 === 0 ? "#7BB17B" : "#91C388"} opacity="0.88" stroke={ink} strokeWidth="1.2" />
            </g>
          ))}
        </g>
      )}

      {environment === "library_study" && (
        <g>
          <rect width="400" height="226" fill="#F4E6D1" />
          {/* Wooden bookshelves with warm pastel spines */}
          <g transform={sideFlip ? "translate(236, 28)" : "translate(24, 28)"}>
            <rect x="0" y="0" width="142" height="176" rx="3" fill="#B98E66" stroke={ink} strokeWidth="1.5" />
            <rect x="8" y="10" width="126" height="48" fill="#8C6747" />
            <rect x="8" y="68" width="126" height="48" fill="#8C6747" />
            <rect x="8" y="126" width="126" height="42" fill="#8C6747" />
            {[14, 28, 44, 62, 78, 96, 112].map((bx, i) => (
              <rect
                key={bx}
                x={bx}
                y="18"
                width="11"
                height="39"
                rx="1.5"
                fill={["#78A99A", "#DF8A6B", "#E8BC69", "#7496B5", "#C78D96", "#8CB57F", "#D99F66"][i]}
                stroke={ink}
                strokeWidth="1"
              />
            ))}
            {[16, 34, 52, 72, 92, 108].map((bx, i) => (
              <rect
                key={bx}
                x={bx}
                y="76"
                width="13"
                height="39"
                rx="1.5"
                fill={["#E6B767", "#7CA3B8", "#D47F68", "#8AB28A", "#C491A2", "#78A49B"][i]}
                stroke={ink}
                strokeWidth="1"
              />
            ))}
          </g>
          {/* Study oak desk */}
          <rect x="0" y="218" width="400" height="82" fill="#C99E74" stroke={ink} strokeWidth="1.5" />
          <line x1="0" y1="227" x2="400" y2="227" stroke="#A67C54" strokeWidth="1.4" />
        </g>
      )}

      {environment === "rooftop_night" && (
        <g>
          {/* Silhouetted town roofs & domes under starry twilight */}
          <path
            d="M 0 210 L 0 174 L 54 154 L 112 178 L 112 162 L 154 162 L 170 132 L 186 162 L 246 168 L 298 144 L 352 168 L 400 156 L 400 218 Z"
            fill={palette.hillFar}
            stroke={ink}
            strokeWidth="1.2"
          />
          {/* Tiny warm glowing cottage windows */}
          <rect x="34" y="180" width="9" height="11" fill="#FBE08B" />
          <rect x="284" y="172" width="9" height="11" fill="#FBE08B" />
          <rect x="330" y="182" width="8" height="10" fill="#FBE08B" />
          {/* Rooftop parapet terrace */}
          <rect x="0" y="212" width="400" height="88" fill="#8B7268" stroke={ink} strokeWidth="1.5" />
          <rect x="0" y="210" width="400" height="10" fill="#A88A7C" stroke={ink} strokeWidth="1.2" />
        </g>
      )}

      {environment === "planetarium_sky" && (
        <g>
          {/* Subtle glowing constellation lines */}
          <g stroke="#B8CEEA" strokeWidth="0.9" strokeDasharray="3 3" opacity="0.5">
            <polyline points="46,66 94,42 142,74 198,48" fill="none" />
            <polyline points="264,54 308,36 356,68 332,102" fill="none" />
          </g>
          {/* Curved observatory floor & distant dome hill */}
          <path d="M 0 220 Q 200 198 400 220 L 400 300 L 0 300 Z" fill="#3B496B" stroke={ink} strokeWidth="1.4" />
        </g>
      )}

      {environment === "tropical_island" && (
        <g>
          {/* Bright turquoise lagoon horizon */}
          <rect x="0" y="170" width="400" height="68" fill="#77C8D2" opacity="0.82" />
          <path d="M 52 246 Q 200 198 348 246 Q 380 264 400 282 L 400 300 L 0 300 L 0 282 Z" fill="#F4DFAF" stroke={ink} strokeWidth="1.4" />
          {/* Graceful palm tree */}
          <g transform={sideFlip ? "translate(74, 218)" : "translate(322, 218)"}>
            <path d="M 0 0 Q -12 -52 -24 -102" fill="none" stroke="#9B7554" strokeWidth="8" strokeLinecap="round" />
            <path d="M 0 0 Q -12 -52 -24 -102" fill="none" stroke={ink} strokeWidth="1.4" />
            {[-48, -12, 26, 145, 185].map((ang) => (
              <path
                key={ang}
                d="M 0 0 Q 26 -14 48 4 Q 24 6 0 0 Z"
                transform={`translate(-24, -102) rotate(${ang})`}
                fill="#7EB774"
                stroke={ink}
                strokeWidth="1.2"
              />
            ))}
          </g>
        </g>
      )}

      {environment === "snowy_winter" && (
        <g>
          <path d="M 0 176 Q 112 148 225 174 Q 318 192 400 162 L 400 300 L 0 300 Z" fill="#D8E4EE" stroke={ink} strokeWidth="1.1" />
          <path d="M 0 218 Q 140 198 280 216 Q 350 226 400 210 L 400 300 L 0 300 Z" fill="#F6FAFC" stroke={ink} strokeWidth="1.2" />
          {/* Frosted pine silhouettes */}
          {[56, 338].map((px) => (
            <g key={px} transform={`translate(${px}, 182)`}>
              <polygon points="0,-42 -20,10 20,10" fill="#7D9EA6" stroke={ink} strokeWidth="1.2" />
              <polygon points="0,-42 -11,-14 11,-14" fill="#FFFFFF" opacity="0.85" />
            </g>
          ))}
        </g>
      )}

      {environment === "garage_workshop" && (
        <g>
          <rect width="400" height="224" fill="#EFE4D2" />
          {/* Sunlit open workshop window/doorway */}
          <rect x="34" y="28" width="128" height="150" fill={palette.skyTop} stroke={ink} strokeWidth="1.5" />
          <path d="M 34 148 Q 84 128 162 148 L 162 178 L 34 178 Z" fill="#A5C496" />
          {/* Pegboard / wooden shelf */}
          <rect x="218" y="42" width="144" height="72" rx="3" fill="#DEC8AA" stroke={ink} strokeWidth="1.4" />
          <rect x="0" y="218" width="400" height="82" fill="#C9A37B" stroke={ink} strokeWidth="1.5" />
        </g>
      )}

      {/* Unique foreground botanical / surface trim per scene */}
      {foregroundTrim % 4 === 0 && (
        <g stroke="#5F8D59" strokeWidth="1.5" strokeLinecap="round" opacity="0.75">
          <path d="M 22 296 Q 18 278 12 272 M 26 296 Q 29 276 36 270" fill="none" />
          <path d="M 368 296 Q 362 278 355 272 M 374 296 Q 379 275 388 269" fill="none" />
        </g>
      )}
      {foregroundTrim % 4 === 1 && (
        <g opacity="0.65">
          <ellipse cx="44" cy="282" rx="9" ry="4.5" fill="#B5A492" stroke={ink} strokeWidth="1" />
          <ellipse cx="352" cy="284" rx="11" ry="4.5" fill="#C2B1A0" stroke={ink} strokeWidth="1" />
          <ellipse cx="366" cy="280" rx="6" ry="3.2" fill="#A89888" stroke={ink} strokeWidth="0.9" />
        </g>
      )}
      {foregroundTrim % 4 === 2 && (
        <g opacity="0.75">
          <circle cx="34" cy="278" r="4" fill="#F4CC70" stroke={ink} strokeWidth="0.9" />
          <circle cx="366" cy="276" r="4.2" fill="#E39789" stroke={ink} strokeWidth="0.9" />
        </g>
      )}

      {/* Subtle warm watercolor cold-pressed paper border vignette */}
      <rect
        x="4"
        y="4"
        width="392"
        height="292"
        rx="12"
        fill="none"
        stroke={palette.paperBg}
        strokeWidth="8"
        opacity="0.78"
      />
      <rect
        x="8"
        y="8"
        width="384"
        height="284"
        rx="9"
        fill="none"
        stroke={ink}
        strokeWidth="0.8"
        strokeOpacity="0.18"
      />
    </g>
  );
}
