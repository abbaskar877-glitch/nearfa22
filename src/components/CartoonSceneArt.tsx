import type {
  CartoonAction,
  CartoonCharacter,
  CartoonSceneId,
} from "../lib/cartoons";
import { cn } from "../lib/utils";

function SceneBackdrop({
  scene,
  palette,
}: {
  scene: CartoonSceneId;
  palette: [string, string, string];
}) {
  const [sky, accent, deep] = palette;

  return (
    <>
      <defs>
        <linearGradient id={`sky-${scene}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={sky} />
          <stop offset="72%" stopColor={sky} stopOpacity="0.45" />
          <stop offset="100%" stopColor={deep} stopOpacity="0.22" />
        </linearGradient>
        <linearGradient id={`ground-${scene}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.28" />
          <stop offset="100%" stopColor={deep} stopOpacity="0.88" />
        </linearGradient>
      </defs>

      {/* Atmospheric sky */}
      <rect width="640" height="360" fill={`url(#sky-${scene})`} />

      {/* Ground stage */}
      <path
        d="M0 264 Q320 248 640 264 L640 360 L0 360 Z"
        fill={`url(#ground-${scene})`}
      />
      <path
        d="M0 264 Q320 248 640 264"
        stroke={deep}
        strokeOpacity="0.25"
        strokeWidth="3"
        fill="none"
      />

      {/* Scene-specific layered scenery */}
      {scene === "paris-bistro" && (
        <g>
          {/* Eiffel silhouette in distance */}
          <path
            d="M495 256 L518 118 L524 118 L547 256 M506 205 H536 M512 168 H530"
            stroke={deep}
            strokeOpacity="0.22"
            strokeWidth="4"
            fill="none"
          />
          {/* Bistro awning */}
          <rect x="34" y="64" width="210" height="196" rx="8" fill="#fff7ed" stroke={deep} strokeOpacity="0.2" strokeWidth="2" />
          <path d="M24 64 H254 L264 98 H14 Z" fill={accent} />
          {[32, 72, 112, 152, 192, 232].map((x) => (
            <rect key={x} x={x} y="64" width="18" height="34" fill="#ffffff" fillOpacity="0.7" />
          ))}
          <rect x="64" y="122" width="146" height="82" rx="10" fill="#bae6fd" fillOpacity="0.65" stroke={deep} strokeOpacity="0.3" strokeWidth="2" />
          {/* Cafe table */}
          <ellipse cx="320" cy="242" rx="46" ry="10" fill="#fffbeb" stroke={deep} strokeWidth="2" />
          <rect x="316" y="248" width="8" height="38" fill={deep} />
          <ellipse cx="320" cy="286" rx="22" ry="5" fill={deep} />
          <circle cx="310" cy="237" r="6" fill="#d97706" />
          <rect x="326" y="230" width="12" height="10" rx="2" fill="#ffffff" stroke={deep} strokeWidth="1.5" />
        </g>
      )}

      {scene === "bamboo-dojo" && (
        <g>
          {/* Rising sun / moon */}
          <circle cx="520" cy="78" r="34" fill="#fef08a" fillOpacity="0.85" />
          {/* Bamboo stalks */}
          {[56, 94, 548, 584].map((x, idx) => (
            <g key={x}>
              <rect x={x} y={32 + idx * 8} width="12" height="230" rx="4" fill="#15803d" fillOpacity="0.45" />
              <line x1={x} y1="110" x2={x + 12} y2="110" stroke="#052e16" strokeOpacity="0.35" strokeWidth="2" />
              <line x1={x} y1="175" x2={x + 12} y2="175" stroke="#052e16" strokeOpacity="0.35" strokeWidth="2" />
              <ellipse cx={x + 18} cy={88 + idx * 14} rx="16" ry="5" transform={`rotate(-18 ${x + 18} ${88 + idx * 14})`} fill="#22c55e" fillOpacity="0.5" />
            </g>
          ))}
          {/* Pagoda arch */}
          <path d="M196 108 Q320 76 444 108 L428 122 H212 Z" fill={deep} fillOpacity="0.72" />
          <rect x="230" y="122" width="180" height="134" fill="#fffbeb" fillOpacity="0.72" />
          <rect x="275" y="156" width="90" height="100" rx="4" fill={accent} fillOpacity="0.22" stroke={deep} strokeOpacity="0.3" strokeWidth="2" />
        </g>
      )}

      {scene === "lantern-plaza" && (
        <g>
          <rect width="640" height="264" fill={deep} fillOpacity="0.45" />
          <circle cx="540" cy="68" r="28" fill="#fef9c3" fillOpacity="0.85" />
          <path d="M20 74 Q320 116 620 74" stroke="#f59e0b" strokeOpacity="0.6" strokeWidth="2.5" fill="none" />
          {[95, 195, 320, 445, 545].map((x, idx) => {
            const y = idx === 2 ? 96 : idx === 1 || idx === 3 ? 91 : 80;
            return (
              <g key={x}>
                <line x1={x} y1={y} x2={x} y2={y + 14} stroke="#fbbf24" strokeWidth="2" />
                <ellipse cx={x} cy={y + 30} rx="18" ry="22" fill={idx % 2 === 0 ? "#ef4444" : "#f59e0b"} />
                <ellipse cx={x} cy={y + 30} rx="9" ry="20" fill="#fef08a" fillOpacity="0.4" />
                <rect x={x - 7} y={y + 8} width="14" height="5" rx="2" fill="#451a03" />
                <rect x={x - 7} y={y + 49} width="14" height="5" rx="2" fill="#451a03" />
              </g>
            );
          })}
        </g>
      )}

      {(scene === "ice-palace" || scene === "starship") && (
        <g>
          {scene === "starship" && <rect width="640" height="264" fill="#0f172a" fillOpacity="0.84" />}
          {[
            [70, 52],
            [142, 84],
            [260, 42],
            [390, 68],
            [470, 40],
            [564, 92],
            [310, 108],
          ].map(([cx, cy], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={i % 2 === 0 ? 3 : 2}
              fill="#ffffff"
              fillOpacity="0.8"
            />
          ))}
          {scene === "ice-palace" ? (
            <>
              <polygon points="40,264 150,115 260,264" fill="#ffffff" fillOpacity="0.65" />
              <polygon points="360,264 495,95 620,264" fill="#bae6fd" fillOpacity="0.7" />
              <polygon points="240,264 320,145 400,264" fill="#e0f2fe" fillOpacity="0.8" />
            </>
          ) : (
            <>
              <circle cx="515" cy="96" r="44" fill="#38bdf8" fillOpacity="0.75" />
              <ellipse cx="515" cy="96" rx="68" ry="14" transform="rotate(-14 515 96)" stroke="#fde047" strokeWidth="4" fill="none" />
              <rect x="60" y="218" width="520" height="24" rx="12" fill="#334155" />
            </>
          )}
        </g>
      )}

      {(scene === "blossom-camp" || scene === "clubhouse" || scene === "jungle-falls" || scene === "map-trail") && (
        <g>
          <circle cx="540" cy="70" r="32" fill="#fde047" fillOpacity="0.85" />
          <circle cx="96" cy="95" r="56" fill={accent} fillOpacity="0.25" />
          <circle cx="144" cy="116" r="44" fill={accent} fillOpacity="0.3" />
          <rect x="92" y="132" width="16" height="132" rx="6" fill="#78350f" fillOpacity="0.6" />
          <circle cx="545" cy="130" r="48" fill={accent} fillOpacity="0.24" />
          <rect x="538" y="160" width="14" height="104" rx="5" fill="#78350f" fillOpacity="0.55" />
          {[220, 290, 385, 455].map((x, i) => (
            <circle key={x} cx={x} cy={66 + (i % 2) * 28} r="5" fill="#ffffff" fillOpacity="0.7" />
          ))}
        </g>
      )}

      {(scene === "magic-bazaar" || scene === "royal-clock" || scene === "desert-canyon" || scene === "swamp-castle") && (
        <g>
          <circle cx="525" cy="72" r="30" fill="#fef08a" fillOpacity="0.85" />
          <path d="M90 260 V138 Q155 82 220 138 V260 Z" fill="#fffbeb" fillOpacity="0.58" stroke={deep} strokeOpacity="0.25" strokeWidth="3" />
          <path d="M420 260 V138 Q485 82 550 138 V260 Z" fill="#fffbeb" fillOpacity="0.58" stroke={deep} strokeOpacity="0.25" strokeWidth="3" />
          {scene === "royal-clock" && (
            <g>
              <circle cx="320" cy="108" r="42" fill="#fffbeb" stroke={deep} strokeWidth="4" />
              <line x1="320" y1="108" x2="320" y2="82" stroke={deep} strokeWidth="3.5" strokeLinecap="round" />
              <line x1="320" y1="108" x2="342" y2="112" stroke={accent} strokeWidth="3" strokeLinecap="round" />
            </g>
          )}
        </g>
      )}

      {(scene === "balloon-sky" || scene === "island-boat" || scene === "racetrack" || scene === "detective-express") && (
        <g>
          <circle cx="110" cy="72" r="32" fill="#fde047" fillOpacity="0.85" />
          {scene === "balloon-sky" && (
            <>
              {[
                { x: 245, y: 84, c: "#ef4444" },
                { x: 355, y: 62, c: "#0ea5e9" },
                { x: 465, y: 98, c: "#eab308" },
              ].map((b, i) => (
                <g key={i}>
                  <circle cx={b.x} cy={b.y} r="24" fill={b.c} />
                  <rect x={b.x - 8} y={b.y + 30} width="16" height="12" rx="2" fill="#78350f" />
                  <line x1={b.x - 10} y1={b.y + 20} x2={b.x - 6} y2={b.y + 30} stroke="#451a03" strokeWidth="1.5" />
                  <line x1={b.x + 10} y1={b.y + 20} x2={b.x + 6} y2={b.y + 30} stroke="#451a03" strokeWidth="1.5" />
                </g>
              ))}
            </>
          )}
          {scene === "island-boat" && (
            <path d="M0 245 Q80 232 160 245 T320 245 T480 245 T640 245 L640 280 H0 Z" fill="#0ea5e9" fillOpacity="0.45" />
          )}
          {scene === "racetrack" && (
            <path d="M0 286 H640" stroke="#ffffff" strokeWidth="5" strokeDasharray="24 18" strokeOpacity="0.8" />
          )}
          {scene === "detective-express" && (
            <g>
              <rect x="205" y="156" width="230" height="86" rx="14" fill={deep} fillOpacity="0.72" />
              {[230, 285, 340, 390].map((x) => (
                <rect key={x} x={x} y="176" width="32" height="28" rx="5" fill="#fef08a" fillOpacity="0.85" />
              ))}
            </g>
          )}
        </g>
      )}

      {(scene === "kitchen-chase" || scene === "elmore-school" || scene === "minion-lab" || scene === "woodshop") && (
        <g>
          <rect x="78" y="68" width="484" height="184" rx="14" fill="#ffffff" fillOpacity="0.5" stroke={deep} strokeOpacity="0.16" strokeWidth="2" />
          {scene === "elmore-school" && (
            <rect x="200" y="92" width="240" height="96" rx="8" fill="#14532d" stroke="#92400e" strokeWidth="5" />
          )}
          {scene === "minion-lab" && (
            <g>
              <rect x="230" y="96" width="180" height="72" rx="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="3" />
              <path d="M250 132 L285 118 L325 144 L375 112" stroke="#22d3ee" strokeWidth="3" fill="none" />
            </g>
          )}
          {scene === "kitchen-chase" && (
            <g>
              <rect x="248" y="142" width="144" height="106" rx="10" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
              <circle cx="320" cy="196" r="24" fill="#fde68a" />
            </g>
          )}
        </g>
      )}
    </>
  );
}

function CharacterFigureSvg({
  char,
  x,
  y,
  facing = 1,
  isSpeaking,
  action = "talk",
  scale = 1,
}: {
  char: CartoonCharacter;
  x: number;
  y: number;
  facing?: 1 | -1;
  isSpeaking: boolean;
  action?: CartoonAction;
  scale?: number;
}) {
  const kind = char.kind ?? "human";
  const acc = char.accessory ?? "none";
  const isAnimalWithEars =
    kind === "cat" || kind === "panda" || kind === "rabbit" || kind === "bear" || kind === "dog" || kind === "mouse";

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      className={cn(
        "transition-transform duration-300",
        isSpeaking && "-translate-y-1.5",
      )}
    >
      {/* Subtle floor shadow */}
      <ellipse
        cx="0"
        cy="92"
        rx={isSpeaking ? 38 : 34}
        ry="8"
        fill="#000000"
        fillOpacity={isSpeaking ? 0.24 : 0.14}
      />

      {/* Active spotlight aura */}
      {isSpeaking && (
        <circle
          cx="0"
          cy="14"
          r="66"
          fill="#ffffff"
          fillOpacity="0.16"
          stroke="#ffffff"
          strokeOpacity="0.45"
          strokeWidth="2"
        />
      )}

      {/* Cape if knight/hero */}
      {acc === "cape" && (
        <path
          d="M-24 22 L-42 84 L42 84 L24 22 Z"
          fill="#dc2626"
          stroke="#991b1b"
          strokeWidth="2"
        />
      )}

      {/* Legs */}
      <rect x="-18" y="58" width="13" height="28" rx="6" fill="#1e293b" />
      <rect x="5" y="58" width="13" height="28" rx="6" fill="#1e293b" />

      {/* Torso */}
      <rect
        x="-26"
        y="14"
        width="52"
        height="50"
        rx="20"
        fill={char.shirt}
        stroke="#0f172a"
        strokeOpacity="0.22"
        strokeWidth="2.5"
      />

      {/* Tie accessory */}
      {acc === "tie" && (
        <polygon points="0,18 -6,34 0,46 6,34" fill="#ef4444" />
      )}

      {/* Left & Right Arms */}
      <path
        d={
          action === "wave" || action === "happy"
            ? "M-24 26 Q-50 2 -42 -16"
            : action === "point" && facing === -1
              ? "M-24 28 L-58 18"
              : "M-24 28 Q-38 42 -32 54"
        }
        stroke={char.skin}
        strokeWidth="11"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d={
          action === "point" && facing === 1
            ? "M24 28 L58 18"
            : action === "wave" && isSpeaking
              ? "M24 26 Q48 4 44 -14"
              : "M24 28 Q38 42 32 54"
        }
        stroke={char.skin}
        strokeWidth="11"
        strokeLinecap="round"
        fill="none"
      />

      {/* Drink cup prop */}
      {action === "drink" && (
        <g transform={`translate(${facing * 36}, 36)`}>
          <rect x="-8" y="-8" width="16" height="15" rx="3" fill="#ffffff" stroke="#475569" strokeWidth="1.5" />
          <path d="M-3 -14 Q0 -19 -2 -23 M3 -13 Q6 -18 4 -22" stroke="#ffffff" strokeOpacity="0.7" strokeWidth="2" fill="none" />
        </g>
      )}

      {/* Magnifying glass prop */}
      {action === "examine" && (
        <g transform={`translate(${facing * 42}, 14)`}>
          <circle cx="0" cy="0" r="11" fill="#e0f2fe" fillOpacity="0.7" stroke="#334155" strokeWidth="3" />
          <line x1="-6" y1="9" x2="-14" y2="20" stroke="#78350f" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {/* Ears / Horns / Antenna behind head */}
      {kind === "cat" && (
        <>
          <polygon points="-28,-22 -34,-54 -8,-36" fill={char.skin} stroke="#0f172a" strokeOpacity="0.2" strokeWidth="2" />
          <polygon points="28,-22 34,-54 8,-36" fill={char.skin} stroke="#0f172a" strokeOpacity="0.2" strokeWidth="2" />
        </>
      )}
      {kind === "rabbit" && (
        <>
          <ellipse cx="-14" cy="-58" rx="9" ry="26" fill={char.skin} stroke="#cbd5e1" strokeWidth="2" />
          <ellipse cx="-14" cy="-58" rx="4.5" ry="18" fill="#fbcfe8" />
          <ellipse cx="14" cy="-58" rx="9" ry="26" fill={char.skin} stroke="#cbd5e1" strokeWidth="2" />
          <ellipse cx="14" cy="-58" rx="4.5" ry="18" fill="#fbcfe8" />
        </>
      )}
      {(kind === "panda" || kind === "bear" || kind === "mouse") && (
        <>
          <circle cx="-26" cy="-40" r={kind === "mouse" ? 16 : 12} fill={kind === "panda" ? "#0f172a" : char.hair} />
          <circle cx="26" cy="-40" r={kind === "mouse" ? 16 : 12} fill={kind === "panda" ? "#0f172a" : char.hair} />
        </>
      )}
      {kind === "robot" && (
        <g>
          <line x1="0" y1="-48" x2="0" y2="-66" stroke="#475569" strokeWidth="3.5" />
          <circle cx="0" cy="-68" r="6" fill={isSpeaking ? "#22d3ee" : "#f59e0b"} />
        </g>
      )}
      {kind === "dragon" && (
        <>
          <polygon points="-20,-42 -26,-62 -8,-46" fill="#f59e0b" />
          <polygon points="20,-42 26,-62 8,-46" fill="#f59e0b" />
        </>
      )}

      {/* Head */}
      <circle
        cx="0"
        cy="-16"
        r="34"
        fill={char.skin}
        stroke="#0f172a"
        strokeOpacity="0.22"
        strokeWidth="2.5"
      />

      {/* Hair top for non-animal characters */}
      {!isAnimalWithEars && kind !== "robot" && (
        <path
          d="M-34 -18 C-34 -52 34 -52 34 -18 C24 -30 -24 -30 -34 -18 Z"
          fill={char.hair}
        />
      )}

      {/* Panda eye patches */}
      {kind === "panda" && (
        <>
          <ellipse cx="-12" cy="-18" rx="8.5" ry="10" transform="rotate(-15 -12 -18)" fill="#0f172a" />
          <ellipse cx="12" cy="-18" rx="8.5" ry="10" transform="rotate(15 12 -18)" fill="#0f172a" />
        </>
      )}

      {/* Eyes */}
      <circle cx={-11 + facing * 2} cy="-18" r="4.5" fill={kind === "panda" ? "#ffffff" : "#0f172a"} />
      <circle cx={11 + facing * 2} cy="-18" r="4.5" fill={kind === "panda" ? "#ffffff" : "#0f172a"} />
      <circle cx={-10 + facing * 2} cy="-19.5" r="1.5" fill={kind === "panda" ? "#0f172a" : "#ffffff"} />
      <circle cx={12 + facing * 2} cy="-19.5" r="1.5" fill={kind === "panda" ? "#0f172a" : "#ffffff"} />

      {/* Cheeks */}
      <ellipse cx="-19" cy="-8" rx="5.5" ry="3.2" fill="#fb7185" fillOpacity="0.45" />
      <ellipse cx="19" cy="-8" rx="5.5" ry="3.2" fill="#fb7185" fillOpacity="0.45" />

      {/* Whiskers for cat/mouse */}
      {(kind === "cat" || kind === "mouse") && (
        <g stroke="#334155" strokeOpacity="0.55" strokeWidth="1.5">
          <line x1="-22" y1="-10" x2="-38" y2="-13" />
          <line x1="-22" y1="-6" x2="-38" y2="-5" />
          <line x1="22" y1="-10" x2="38" y2="-13" />
          <line x1="22" y1="-6" x2="38" y2="-5" />
        </g>
      )}

      {/* Glasses / Goggles / Visor */}
      {acc === "glasses" && (
        <g stroke="#0f172a" strokeWidth="2.4" fill="none">
          <circle cx="-11" cy="-18" r="9" />
          <circle cx="11" cy="-18" r="9" />
          <line x1="-2" y1="-18" x2="2" y2="-18" />
        </g>
      )}
      {(acc === "goggles" || acc === "visor") && (
        <rect
          x="-24"
          y="-27"
          width="48"
          height="17"
          rx="8"
          fill="#38bdf8"
          fillOpacity="0.38"
          stroke="#0284c7"
          strokeWidth="2.5"
        />
      )}

      {/* Mouth: animated talking mouth when speaking, friendly smile otherwise */}
      {isSpeaking ? (
        <ellipse
          cx="0"
          cy="1"
          rx="8"
          ry="6"
          fill="#991b1b"
          className="animate-pulse"
        />
      ) : (
        <path
          d="M-9 -2 Q0 6 9 -2"
          stroke="#0f172a"
          strokeWidth="2.5"
          strokeLinecap="round"
          fill="none"
        />
      )}

      {/* Hats & Accessories on top of head */}
      {acc === "chefhat" && (
        <g transform="translate(0, -48)">
          <ellipse cx="0" cy="-8" rx="22" ry="15" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
          <rect x="-18" y="-2" width="36" height="14" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
        </g>
      )}
      {acc === "hat" && (
        <g transform="translate(0, -45)">
          <ellipse cx="0" cy="4" rx="34" ry="7" fill="#334155" />
          <rect x="-18" y="-16" width="36" height="20" rx="6" fill="#475569" />
          <rect x="-18" y="-2" width="36" height="5" fill="#f59e0b" />
        </g>
      )}
      {acc === "crown" && (
        <polygon
          points="-16,-44 -14,-62 -5,-51 0,-65 5,-51 14,-62 16,-44"
          fill="#facc15"
          stroke="#ca8a04"
          strokeWidth="2"
        />
      )}
      {acc === "bow" && (
        <g transform="translate(18, -42)">
          <polygon points="0,0 -10,-7 -10,7" fill="#f43f5e" />
          <polygon points="0,0 10,-7 10,7" fill="#f43f5e" />
          <circle cx="0" cy="0" r="3.5" fill="#fda4af" />
        </g>
      )}
      {acc === "bandana" && (
        <rect x="-33" y="-36" width="66" height="9" rx="4" fill="#ef4444" />
      )}
    </g>
  );
}

export function CartoonThumbnailSvg({
  scene,
  palette,
  characters,
  className,
}: {
  scene: CartoonSceneId;
  palette: [string, string, string];
  characters: { a: CartoonCharacter; b: CartoonCharacter };
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 640 360"
      className={cn("h-full w-full object-cover", className)}
      aria-hidden="true"
    >
      <SceneBackdrop scene={scene} palette={palette} />
      <CharacterFigureSvg
        char={characters.a}
        x={205}
        y={215}
        facing={1}
        isSpeaking={false}
        action="wave"
        scale={1.08}
      />
      <CharacterFigureSvg
        char={characters.b}
        x={435}
        y={215}
        facing={-1}
        isSpeaking={false}
        action="happy"
        scale={1.08}
      />
    </svg>
  );
}

export function CartoonTheaterSvg({
  scene,
  palette,
  characters,
  activeSpeaker,
  activeAction = "talk",
  isPlaying,
  activeLineText,
  isRtlTarget,
}: {
  scene: CartoonSceneId;
  palette: [string, string, string];
  characters: { a: CartoonCharacter; b: CartoonCharacter };
  activeSpeaker: "a" | "b" | null;
  activeAction?: CartoonAction;
  isPlaying: boolean;
  activeLineText?: string;
  isRtlTarget?: boolean;
}) {
  const speakerA = activeSpeaker === "a";
  const speakerB = activeSpeaker === "b";

  return (
    <div className="relative h-full w-full select-none overflow-hidden">
      <svg
        viewBox="0 0 640 360"
        className="h-full w-full object-cover"
        aria-label="مشهد كرتوني متحرك"
      >
        <SceneBackdrop scene={scene} palette={palette} />

        {/* Speaker A on Left */}
        <CharacterFigureSvg
          char={characters.a}
          x={185}
          y={202}
          facing={1}
          isSpeaking={speakerA && isPlaying}
          action={speakerA ? activeAction : "talk"}
          scale={1.15}
        />

        {/* Speaker B on Right */}
        <CharacterFigureSvg
          char={characters.b}
          x={455}
          y={202}
          facing={-1}
          isSpeaking={speakerB && isPlaying}
          action={speakerB ? activeAction : "talk"}
          scale={1.15}
        />

        {/* Character Nameplates */}
        <g transform="translate(185, 316)">
          <rect
            x="-58"
            y="-14"
            width="116"
            height="24"
            rx="12"
            fill={speakerA ? palette[1] : "#0f172a"}
            fillOpacity={speakerA ? 0.94 : 0.68}
          />
          <text
            x="0"
            y="2"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="12"
            fontWeight="700"
          >
            {characters.a.nameAr}
          </text>
        </g>

        <g transform="translate(455, 316)">
          <rect
            x="-58"
            y="-14"
            width="116"
            height="24"
            rx="12"
            fill={speakerB ? palette[1] : "#0f172a"}
            fillOpacity={speakerB ? 0.94 : 0.68}
          />
          <text
            x="0"
            y="2"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="12"
            fontWeight="700"
          >
            {characters.b.nameAr}
          </text>
        </g>
      </svg>

      {/* Subtle Floating Comic Speech Bubble over active character */}
      {activeLineText && activeSpeaker && (
        <div
          className={cn(
            "pointer-events-none absolute top-9 max-w-[66%] rounded-2xl border border-black/10 bg-white/94 px-3 py-1.5 text-slate-900 shadow-md backdrop-blur-xs transition-all duration-200",
            activeSpeaker === "a" ? "left-3 sm:left-5" : "right-3 sm:right-5",
          )}
        >
          <p
            dir={isRtlTarget ? "rtl" : "ltr"}
            className="line-clamp-2 text-[11px] font-bold leading-snug sm:text-xs"
          >
            {activeLineText}
          </p>
        </div>
      )}
    </div>
  );
}
