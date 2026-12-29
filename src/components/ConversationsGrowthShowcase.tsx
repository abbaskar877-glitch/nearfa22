import React from "react";
import { Link } from "react-router-dom";
import { prefetchRoute } from "../lib/routePrefetch";

type GrowthKind = "roleplay" | "idioms" | "notebook";

interface GrowthRowDef {
  to: string;
  title: string;
  sub: string;
  badge: string;
  medallionSide: "left" | "right";
  kind: GrowthKind;
  label: string;
  clipId: string;
}

const GROWTH_ROWS: GrowthRowDef[] = [
  {
    to: "/roleplay",
    title: "مواقف المحادثة",
    sub: "مقابلات وحوارات واقعية • حوار تفاعلي",
    badge: "محادثة تفاعلية",
    medallionSide: "left",
    kind: "roleplay",
    label: "مواقف المحادثة التفاعلية",
    clipId: "growth-clip-roleplay",
  },
  {
    to: "/idioms",
    title: "التعابير الاصطلاحية",
    sub: "+440 تعبيراً يومياً • عبارات شائعة",
    badge: "تعبيرات حية",
    medallionSide: "right",
    kind: "idioms",
    label: "كتاب التعابير الاصطلاحية",
    clipId: "growth-clip-idioms",
  },
  {
    to: "/notebook",
    title: "ملاحظاتي",
    sub: "دفتر كلماتي والمحفوظات • سجل مراجعتك",
    badge: "محفوظاتي الخاصة",
    medallionSide: "left",
    kind: "notebook",
    label: "دفتر الملاحظات والمحفوظات",
    clipId: "growth-clip-notebook",
  },
];

function MedallionIllustration({ kind, label }: { kind: GrowthKind; label: string }) {
  if (kind === "roleplay") {
    return (
      <svg viewBox="0 0 96 96" role="img" aria-label={label} className="size-full p-2.5 transition-transform duration-300 group-hover:scale-105">
        <path d="M18 24 H60 C66 24 70 28 70 34 V52 C70 58 66 62 60 62 H42 L29 73 V62 H18 C12 62 8 58 8 52 V34 C8 28 12 24 18 24 Z" fill="#E8CFA7" stroke="#4A3222" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M36 42 H76 C82 42 86 46 86 52 V68 C86 74 82 78 76 78 H68 L74 87 L59 78 H36 C30 78 26 74 26 68 V52 C26 46 30 42 36 42 Z" fill="#FAF6EE" stroke="#6E4425" strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="44" cy="60" r="3.2" fill="#8A5A34" />
        <circle cx="56" cy="60" r="3.2" fill="#8A5A34" />
        <circle cx="68" cy="60" r="3.2" fill="#8A5A34" />
      </svg>
    );
  }
  if (kind === "idioms") {
    return (
      <svg viewBox="0 0 96 96" role="img" aria-label={label} className="size-full p-2.5 transition-transform duration-300 group-hover:scale-105">
        <path d="M14 26 C26 20 38 22 48 28 C58 22 70 20 82 26 V72 C70 67 58 68 48 75 C38 68 26 67 14 72 Z" fill="#FAF6EE" stroke="#4A3222" strokeWidth="2.2" strokeLinejoin="round" />
        <path d="M48 28 V75" stroke="#8A5A34" strokeWidth="2.2" />
        <path d="M22 38 H40 M22 47 H40 M22 56 H38" stroke="#9E6E46" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M56 38 H74 M56 47 H74 M56 56 H70" stroke="#9E6E46" strokeWidth="2.1" strokeLinecap="round" />
        <path d="M59 17 H67 V40 L63 36 L59 40 Z" fill="#B55239" stroke="#4A3222" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 96 96" role="img" aria-label={label} className="size-full p-2.5 transition-transform duration-300 group-hover:scale-105">
      <rect x="24" y="16" width="50" height="64" rx="8" fill="#E3C493" stroke="#4A3222" strokeWidth="2.2" />
      <rect x="30" y="20" width="40" height="56" rx="5" fill="#FAF6EE" />
      <path d="M20 28 H28 M20 40 H28 M20 52 H28 M20 64 H28" stroke="#4A3222" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M38 34 H62 M38 45 H62 M38 56 H54" stroke="#8A5A34" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M57 62 L77 32 C79 29 83 32 81 35 L62 66 Z" fill="#C99B63" stroke="#4A3222" strokeWidth="1.6" strokeLinejoin="round" />
      <polygon points="57,62 62,66 55,69" fill="#4A3222" />
    </svg>
  );
}

function CrescentMedallion({ row }: { row: GrowthRowDef }) {
  const isLeft = row.medallionSide === "left";

  return (
    <div
      className={`relative z-10 flex h-[112px] w-[124px] shrink-0 items-center justify-center sm:h-[132px] sm:w-[146px] ${
        isLeft ? "-mr-5 sm:-mr-6" : "-ml-5 sm:-ml-6"
      }`}
    >
      <svg
        viewBox="0 0 160 144"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full drop-shadow-[0_10px_18px_rgba(59,37,24,0.16)] ${
          isLeft ? "" : "-scale-x-100"
        }`}
      >
        <defs>
          <linearGradient id={`rim-${row.clipId}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#E4C6A0" />
            <stop offset="38%" stopColor="#9E6E46" />
            <stop offset="72%" stopColor="#7C502E" />
            <stop offset="100%" stopColor="#D7B284" />
          </linearGradient>
        </defs>
        <path d="M 102 6 A 70 68 0 0 0 6 72 A 70 68 0 0 0 102 138" fill="none" stroke="#C89E72" strokeWidth="1.3" opacity="0.55" />
        <path d="M 148 16 L 78 16 A 56 56 0 0 0 78 128 L 148 128 A 74 74 0 0 1 148 16 Z" fill="#FBF6EC" stroke={`url(#rim-${row.clipId})`} strokeWidth="2.4" />
        <path d="M 78 16 A 56 56 0 0 0 78 128 A 60 58 0 0 1 78 16 Z" fill={`url(#rim-${row.clipId})`} />
        <circle cx="116" cy="136" r="3" fill="#B58458" opacity="0.85" />
      </svg>

      <div
        className={`relative z-10 h-[82px] w-[82px] overflow-hidden rounded-full bg-[#FBF6EC] sm:h-[96px] sm:w-[96px] ${
          isLeft ? "-translate-x-0.5" : "translate-x-0.5"
        }`}
      >
        <MedallionIllustration kind={row.kind} label={row.label} />
      </div>
    </div>
  );
}

export const ConversationsGrowthShowcase = React.memo(
  function ConversationsGrowthShowcase() {
    const hoverPrefetch = (path: string) => ({
      onMouseEnter: () => prefetchRoute(path),
      onTouchStart: () => prefetchRoute(path),
    });

    return (
      <section
        dir="rtl"
        aria-label="محادثات وتطوير مستمر"
        className="keep-cream-ink relative overflow-hidden rounded-[26px] bg-[#FAF6EE] px-2 py-5 sm:px-4 sm:py-6"
      >
        <div className="relative mb-6 text-center sm:mb-7">
          <div className="inline-flex items-start justify-center gap-1.5">
            <h2 className="font-display text-[22px] leading-tight font-black tracking-tight text-[#3B2518] sm:text-[26px]">
              محادثات وتطوير مستمر
            </h2>
            <svg viewBox="0 0 42 36" className="-mt-2 size-7 shrink-0 sm:size-8" aria-hidden="true">
              <path d="M17 14h16a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-2v4l-5-4h-9a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4Z" fill="#C49A6C" stroke="#6E4425" strokeWidth="1.2" />
              <rect x="5" y="9" width="19" height="13" rx="3.5" fill="#FAF6EE" stroke="#8F633C" strokeWidth="1.3" />
              <path d="M9 13.5h11M9 16.5h8" stroke="#8F633C" strokeWidth="1.2" strokeLinecap="round" />
              <path d="M35 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3Z" fill="#C49A6C" />
              <circle cx="38" cy="27" r="1.4" fill="#C49A6C" />
            </svg>
          </div>
          <p className="mt-1 text-[13px] font-semibold text-[#5C4332] sm:text-[14.5px]">
            عزّز مهاراتك اللغوية يومياً
          </p>
        </div>

        <div className="relative space-y-5 sm:space-y-6">
          <svg viewBox="0 0 420 420" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
            <path d="M 85 110 C 4 132, 6 208, 62 215 C 122 222, 310 198, 368 232 C 420 264, 412 332, 320 338 C 218 345, 58 296, 20 360" fill="none" stroke="#C9A27C" strokeWidth="2" strokeDasharray="6 7" strokeLinecap="round" opacity="0.58" />
            <circle cx="14" cy="264" r="3" fill="#C9A27C" opacity="0.65" />
            <circle cx="404" cy="144" r="3" fill="#C9A27C" opacity="0.65" />
          </svg>

          {GROWTH_ROWS.map((row) => {
            const isLeft = row.medallionSide === "left";

            const textCard = (
              <div
                className={`flex min-h-[104px] min-w-0 flex-1 flex-col justify-center rounded-[22px] border border-[#D4B38E]/80 bg-[#FBF6EC] py-3.5 shadow-[inset_0_0_24px_rgba(201,155,99,0.12),0_10px_22px_-16px_rgba(59,37,24,0.28)] transition duration-200 group-hover:border-[#9E6E46] group-hover:bg-[#FDF9F1] sm:min-h-[118px] sm:py-4 ${
                  isLeft ? "pr-4 pl-8 text-right sm:pr-6 sm:pl-10" : "pr-8 pl-4 text-left sm:pr-10 sm:pl-6"
                }`}
              >
                <h3 className="font-display text-[17.5px] leading-snug font-black text-[#3B2518] sm:text-[21px]">
                  {row.title}
                </h3>
                <p className="mt-1 text-[11px] font-semibold text-[#6F5341] sm:text-[12.5px]">
                  {row.sub}
                </p>
                <div className={`mt-2.5 flex ${isLeft ? "justify-start" : "justify-end"}`}>
                  <span className="inline-flex items-center rounded-full bg-[#EFE0C7] px-3 py-1 text-[10.5px] font-extrabold text-[#4A3222] transition group-hover:bg-[#E6D1AE] sm:px-3.5 sm:text-[11.5px]">
                    {row.badge}
                  </span>
                </div>
              </div>
            );

            const medallion = <CrescentMedallion row={row} />;

            return (
              <Link
                key={row.to}
                to={row.to}
                {...hoverPrefetch(row.to)}
                className="group relative flex items-center transition duration-200 hover:-translate-y-0.5 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9E6E46] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF6EE]"
              >
                {isLeft ? (
                  <>
                    {textCard}
                    {medallion}
                  </>
                ) : (
                  <>
                    {medallion}
                    {textCard}
                  </>
                )}
              </Link>
            );
          })}
        </div>
      </section>
    );
  },
);
