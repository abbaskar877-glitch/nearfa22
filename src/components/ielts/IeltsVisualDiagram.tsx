import React from "react";
import { ArrowRight, MapPin } from "lucide-react";

export interface ChartSeriesPoint {
  label: string;
  a: number;
  b?: number;
  aName?: string;
  bName?: string;
}

export interface VisualDiagramProps {
  visualKind: "line" | "bar" | "process" | "map";
  visualTitle: string;
  visualSubtitle: string;
  chartSeries?: ChartSeriesPoint[];
  steps?: string[];
  mapCompare?: { before: string[]; after: string[] };
}

export function IeltsVisualDiagram({
  visualKind,
  visualTitle,
  visualSubtitle,
  chartSeries,
  steps,
  mapCompare,
}: VisualDiagramProps) {
  const series = chartSeries ?? [];
  const maxVal = Math.max(
    10,
    ...series.flatMap((d) => [d.a, d.b ?? 0]),
  );
  const roundedTop = Math.ceil(maxVal / 10) * 10 || 100;
  const aName = series[0]?.aName ?? "Series A";
  const bName = series[0]?.bName;

  return (
    <div
      dir="ltr"
      className="rounded-3xl border border-border bg-card p-3.5 text-left shadow-xs"
    >
      <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 pb-2">
        <div>
          <p className="text-xs font-extrabold text-foreground">{visualTitle}</p>
          <p className="text-[11px] text-muted-foreground">{visualSubtitle}</p>
        </div>
        {(visualKind === "line" || visualKind === "bar") && series.length > 0 && (
          <div className="flex items-center gap-3 text-[10.5px] font-bold">
            <span className="inline-flex items-center gap-1 text-primary">
              <span className="size-2 rounded-full bg-primary" />
              {aName}
            </span>
            {bName && (
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <span className="size-2 rounded-full bg-amber-500" />
                {bName}
              </span>
            )}
          </div>
        )}
      </div>

      {visualKind === "line" && series.length > 1 && (() => {
        const w = 320;
        const h = 136;
        const padL = 28;
        const padR = 14;
        const padT = 14;
        const padB = 24;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const xFor = (i: number) =>
          padL + (i / Math.max(1, series.length - 1)) * plotW;
        const yFor = (val: number) =>
          padT + plotH - (val / roundedTop) * plotH;

        const pathA = series
          .map((pt, i) => `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(pt.a).toFixed(1)}`)
          .join(" ");
        const hasB = series.some((pt) => typeof pt.b === "number");
        const pathB = hasB
          ? series
              .map(
                (pt, i) =>
                  `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(pt.b ?? 0).toFixed(1)}`,
              )
              .join(" ")
          : "";

        return (
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="h-36 w-full overflow-visible"
            role="img"
            aria-label={visualTitle}
          >
            {[0, 0.5, 1].map((frac) => {
              const y = padT + plotH * (1 - frac);
              const val = Math.round(roundedTop * frac);
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    x2={w - padR}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity={0.12}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 5}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="9"
                    fill="currentColor"
                    opacity={0.55}
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {hasB && (
              <path
                d={pathB}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            <path
              d={pathA}
              fill="none"
              stroke="hsl(var(--primary))"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {series.map((pt, i) => {
              const cx = xFor(i);
              const cyA = yFor(pt.a);
              const cyB = typeof pt.b === "number" ? yFor(pt.b) : null;
              return (
                <g key={pt.label}>
                  <circle cx={cx} cy={cyA} r="3.4" fill="hsl(var(--primary))" />
                  <text
                    x={cx}
                    y={cyA - 7}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="700"
                    fill="hsl(var(--primary))"
                  >
                    {pt.a}
                  </text>
                  {cyB !== null && (
                    <>
                      <circle cx={cx} cy={cyB} r="3.4" fill="#f59e0b" />
                      <text
                        x={cx}
                        y={cyB - 7}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="700"
                        fill="#d97706"
                      >
                        {pt.b}
                      </text>
                    </>
                  )}
                  <text
                    x={cx}
                    y={h - 6}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fill="currentColor"
                    opacity={0.75}
                  >
                    {pt.label}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      })()}

      {visualKind === "bar" && series.length > 0 && (() => {
        const w = 320;
        const h = 138;
        const padL = 28;
        const padR = 10;
        const padT = 16;
        const padB = 26;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const groupW = plotW / series.length;
        const hasB = series.some((d) => typeof d.b === "number");
        const barW = hasB ? Math.min(24, groupW * 0.3) : Math.min(34, groupW * 0.45);

        return (
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="h-36 w-full overflow-visible"
            role="img"
            aria-label={visualTitle}
          >
            {[0, 0.5, 1].map((frac) => {
              const y = padT + plotH * (1 - frac);
              return (
                <g key={frac}>
                  <line
                    x1={padL}
                    x2={w - padR}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity={0.12}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 5}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="9"
                    fill="currentColor"
                    opacity={0.55}
                  >
                    {Math.round(roundedTop * frac)}
                  </text>
                </g>
              );
            })}

            {series.map((d, i) => {
              const gx = padL + i * groupW + groupW / 2;
              const hA = (d.a / roundedTop) * plotH;
              const yA = padT + plotH - hA;
              const xA = hasB ? gx - barW - 2 : gx - barW / 2;
              const hB = typeof d.b === "number" ? (d.b / roundedTop) * plotH : 0;
              const yB = padT + plotH - hB;
              const xB = gx + 2;

              return (
                <g key={d.label}>
                  <rect
                    x={xA}
                    y={yA}
                    width={barW}
                    height={Math.max(2, hA)}
                    rx="4"
                    fill="hsl(var(--primary))"
                  />
                  <text
                    x={xA + barW / 2}
                    y={yA - 4}
                    textAnchor="middle"
                    fontSize="9"
                    fontWeight="700"
                    fill="hsl(var(--primary))"
                  >
                    {d.a}
                  </text>
                  {hasB && (
                    <>
                      <rect
                        x={xB}
                        y={yB}
                        width={barW}
                        height={Math.max(2, hB)}
                        rx="4"
                        fill="#f59e0b"
                      />
                      <text
                        x={xB + barW / 2}
                        y={yB - 4}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="700"
                        fill="#d97706"
                      >
                        {d.b}
                      </text>
                    </>
                  )}
                  <text
                    x={gx}
                    y={h - 6}
                    textAnchor="middle"
                    fontSize="9.5"
                    fontWeight="600"
                    fill="currentColor"
                    opacity={0.78}
                  >
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        );
      })()}

      {visualKind === "process" && steps && (
        <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
          {steps.map((st, idx) => (
            <div
              key={idx}
              className="flex items-center gap-2 rounded-xl border border-border/70 bg-muted/45 px-2.5 py-2 text-[11.5px] font-semibold text-foreground"
            >
              <ArrowRight className="size-3.5 shrink-0 text-primary" />
              <span>{st}</span>
            </div>
          ))}
        </div>
      )}

      {visualKind === "map" && mapCompare && (
        <div className="grid grid-cols-2 gap-2.5 text-[11px]">
          <div className="rounded-2xl border border-border/70 bg-muted/45 p-2.5">
            <p className="mb-1.5 font-extrabold text-muted-foreground">Before (Baseline)</p>
            <ul className="space-y-1">
              {mapCompare.before.map((item, i) => (
                <li key={i} className="flex items-start gap-1.5 text-foreground/85">
                  <MapPin className="mt-0.5 size-3 shrink-0 text-muted-foreground" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-primary/40 bg-primary/5 p-2.5">
            <p className="mb-1.5 font-extrabold text-primary">After (Redeveloped)</p>
            <ul className="space-y-1">
              {mapCompare.after.map((item, i) => (
                <li key={i} className="flex items-start gap-1.5 font-semibold text-foreground">
                  <MapPin className="mt-0.5 size-3 shrink-0 text-primary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
