import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, ArrowUpRight, Stethoscope, Volume2 } from "lucide-react";
import { Link } from "react-router-dom";
import { speak } from "../lib/prefs";
import { medicalLabQuery } from "../lib/queries";
import { buildDefaultSpecialtyLabPayload } from "../lib/specialtyLabsData";
import { cn } from "../lib/utils";

function targetDir(lang: string): "rtl" | "ltr" {
  return lang === "ar" || lang === "fa" || lang === "ur" || lang === "ps" ? "rtl" : "ltr";
}

export function ClinicalVitalsLab({
  lang,
  uiLang = "ar",
}: {
  lang: string;
  uiLang?: string;
}) {
  const { data } = useQuery(medicalLabQuery(lang, uiLang));
  const lab = useMemo(
    () => data ?? buildDefaultSpecialtyLabPayload(lang, uiLang),
    [data, lang, uiLang],
  );
  const markers = lab.markers;
  const [selectedId, setSelectedId] = useState(markers[0].id);
  const [viewAbnormal, setViewAbnormal] = useState<"normal" | "high" | "low">("normal");
  const active = useMemo(
    () => markers.find((m) => m.id === selectedId) ?? markers[0],
    [markers, selectedId],
  );
  const tDir = targetDir(lang);

  return (
    <section className="space-y-4">
      {/* Direct 3D Anatomy Atlas Launch Card */}
      <Link
        to="/anatomy"
        className="block rounded-2xl border border-[#9E6E46]/45 bg-[#F7F1E3] p-4 text-[#3B2518] transition hover:border-[#4A3222] hover:bg-[#FAF6EE] active:scale-[0.99]"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#9E6E46]">
              أجهزة الجسم ثلاثية الأبعاد · تفاعلي 360°
            </p>
            <h3 className="mt-0.5 text-sm font-extrabold text-[#3B2518]">
              افتح أطلس التشريح 3D (العظام، العضلات، الأعصاب، الأعضاء)
            </h3>
            <p className="mt-0.5 text-[11px] text-[#755B4A]">
              لفّ المجسّم واضغط على أي عظمة أو عضلة أو عضو لسماع النطق الطبي والشرح الكامل.
            </p>
          </div>
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#4A3222] text-[#FAF6EE]">
            <ArrowUpRight className="size-5" />
          </span>
        </div>
        <p className="mt-2.5 rounded-xl border border-[#9E6E46]/30 bg-[#FAF6EE] px-2.5 py-1.5 text-[10.5px] font-semibold leading-relaxed text-[#755B4A]">
          هذه الفكرة مجرد توضيحية لكيفية الدراسة للطب ولا تكفي للمعلومات الطبية
        </p>
      </Link>

      {/* Authentic Clinical Lab Sheet */}
      <div className="rounded-2xl border border-border/75 bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">فاحص التحاليل والعلامات الحيوية</h3>
          </div>
          <span className="text-[11px] text-muted-foreground">اضغط لأي مؤشر</span>
        </div>

        <div className="mt-3 divide-y divide-border/55">
          {markers.map((m) => {
            const isSelected = m.id === active.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setSelectedId(m.id);
                  speak(m.targetName, lang);
                }}
                className={cn(
                  "flex w-full items-center justify-between gap-2 px-2 py-2.5 text-right transition",
                  isSelected ? "rounded-xl bg-primary/10" : "hover:bg-muted/45",
                )}
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-foreground">
                    <span dir="ltr" className="font-mono text-primary">
                      {m.abbr}
                    </span>{" "}
                    · {m.meaning}
                  </p>
                  <p
                    data-target-text="true"
                    dir={tDir}
                    className={cn(
                      "truncate font-display text-[11px] text-muted-foreground",
                      tDir === "rtl" ? "text-right" : "text-left",
                    )}
                  >
                    {m.targetName}
                    {m.pron ? ` · ${m.pron}` : ""}
                  </p>
                </div>
                <div className="shrink-0 text-left" dir="ltr">
                  <p className="font-mono text-xs font-bold tabular-nums text-foreground">
                    {m.sampleValue}{" "}
                    <span className="text-[10px] font-normal text-muted-foreground">{m.unit}</span>
                  </p>
                  <p className="font-mono text-[10px] tabular-nums text-muted-foreground">
                    Ref: {m.normalRange}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3 border-t border-border/55 pt-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p
                data-target-text="true"
                dir={tDir}
                className={cn(
                  "font-display text-sm font-bold text-foreground",
                  tDir === "rtl" ? "text-right" : "text-left",
                )}
              >
                {active.targetName} ({active.abbr})
              </p>
              <p className="text-xs text-primary">{active.meaning}</p>
            </div>
            <button
              type="button"
              aria-label={`استمع لنطق ${active.targetName}`}
              onClick={() => speak(active.targetPhrase, lang)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary/12 px-3 text-xs font-semibold text-primary whitespace-nowrap"
            >
              <Volume2 className="size-4" />
              <span>استمع للجملة</span>
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-xl bg-muted/70 p-1">
            {(
              [
                { id: "normal", label: "الطبيعي" },
                { id: "high", label: "عند الارتفاع" },
                { id: "low", label: "عند الانخفاض" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewAbnormal(opt.id)}
                className={cn(
                  "h-8 rounded-lg text-[11px] font-semibold transition whitespace-nowrap",
                  viewAbnormal === opt.id
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground",
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="mt-2.5 space-y-1 text-xs leading-relaxed text-foreground/90">
            {viewAbnormal === "normal" ? (
              <>
                <p>
                  <span>المدى المرجعي الطبيعي: </span>
                  <span dir="ltr" className="font-mono font-semibold">
                    {active.normalRange} {active.unit}
                  </span>
                </p>
                <p
                  data-target-text="true"
                  dir={tDir}
                  className={cn(
                    "font-medium text-primary",
                    tDir === "rtl" ? "text-right" : "text-left",
                  )}
                >
                  &ldquo;{active.targetPhrase}&rdquo;
                </p>
                {active.phrasePron && (
                  <p className="text-[11px] text-muted-foreground">{active.phrasePron}</p>
                )}
              </>
            ) : (
              <p>{viewAbnormal === "high" ? active.highMeaning : active.lowMeaning}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function MedicalClinicalCalculatorsLab({
  lang,
  uiLang = "ar",
}: {
  lang: string;
  uiLang?: string;
}) {
  const { data } = useQuery(medicalLabQuery(lang, uiLang));
  const lab = useMemo(
    () => data ?? buildDefaultSpecialtyLabPayload(lang, uiLang),
    [data, lang, uiLang],
  );
  const labRanges = lab.labRanges;
  const tDir = targetDir(lang);

  const [patientKg, setPatientKg] = useState(24);
  const [doseMgKgDay, setDoseMgKgDay] = useState(40);
  const [dosesPerDay, setDosesPerDay] = useState(3);
  const [ivVolMl, setIvVolMl] = useState(500);
  const [ivHours, setIvHours] = useState(4);
  const [dropFactor, setDropFactor] = useState<15 | 20 | 60>(20);
  const [markerIdx, setMarkerIdx] = useState(0);
  const [markerVal, setMarkerVal] = useState(labRanges[0].def);

  const totalDailyMg = patientKg * doseMgKgDay;
  const singleDoseMg = totalDailyMg / dosesPerDay;
  const gttPerMin = Math.round((ivVolMl * dropFactor) / (ivHours * 60));

  const marker = labRanges[markerIdx] ?? labRanges[0];
  const markerStatus =
    markerVal < marker.low
      ? { label: marker.lowLabel, cls: "text-amber-500" }
      : markerVal > marker.high
        ? { label: marker.highLabel, cls: "text-red-500" }
        : { label: "ضمن المدى الطبيعي السريري (Normal)", cls: "text-emerald-500" };

  return (
    <section className="rounded-2xl border border-border/70 bg-card p-4 space-y-4">
      <div className="flex items-center gap-2">
        <Stethoscope className="size-4 text-primary" />
        <h3 className="text-sm font-bold text-foreground">
          حاسبات سريرية شاملة (الجرعات الدوائية + التقطير الوريدي IV + قراءة التحاليل)
        </h3>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rounded-xl border border-border/60 bg-background/60 p-3 space-y-2">
          <p className="text-xs font-bold text-foreground">حاسبة الجرعة حسب الوزن (mg/kg/day)</p>
          <label className="block text-[11px]">
            <span className="flex justify-between">
              <span>وزن المريض</span>
              <span dir="ltr" className="font-mono text-primary">
                {patientKg} kg
              </span>
            </span>
            <input
              type="range"
              min={5}
              max={110}
              value={patientKg}
              onChange={(e) => setPatientKg(Number(e.target.value))}
              className="mt-1 w-full accent-primary"
            />
          </label>
          <label className="block text-[11px]">
            <span className="flex justify-between">
              <span>الجرعة اليومية</span>
              <span dir="ltr" className="font-mono text-primary">
                {doseMgKgDay} mg/kg
              </span>
            </span>
            <input
              type="range"
              min={5}
              max={100}
              step={5}
              value={doseMgKgDay}
              onChange={(e) => setDoseMgKgDay(Number(e.target.value))}
              className="mt-1 w-full accent-primary"
            />
          </label>
          <div className="flex gap-1">
            {[2, 3, 4].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDosesPerDay(d)}
                className={`h-7 flex-1 rounded-lg border text-[11px] font-bold ${
                  dosesPerDay === d
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                كل {24 / d} ساعات
              </button>
            ))}
          </div>
          <p className="text-xs text-foreground">
            الجرعة الواحدة:{" "}
            <strong dir="ltr" className="font-mono tabular-nums text-primary">
              {Math.round(singleDoseMg)} mg
            </strong>{" "}
            · اليومي:{" "}
            <strong dir="ltr" className="font-mono tabular-nums">
              {totalDailyMg} mg
            </strong>
          </p>
        </div>

        <div className="rounded-xl border border-border/60 bg-background/60 p-3 space-y-2">
          <p className="text-xs font-bold text-foreground">حاسبة التقطير الوريدي (IV Drip Rate)</p>
          <label className="block text-[11px]">
            <span className="flex justify-between">
              <span>حجم المغذّي</span>
              <span dir="ltr" className="font-mono text-primary">
                {ivVolMl} mL
              </span>
            </span>
            <input
              type="range"
              min={100}
              max={2000}
              step={50}
              value={ivVolMl}
              onChange={(e) => setIvVolMl(Number(e.target.value))}
              className="mt-1 w-full accent-primary"
            />
          </label>
          <label className="block text-[11px]">
            <span className="flex justify-between">
              <span>مدة التسريب</span>
              <span dir="ltr" className="font-mono text-primary">
                {ivHours} ساعات
              </span>
            </span>
            <input
              type="range"
              min={1}
              max={24}
              value={ivHours}
              onChange={(e) => setIvHours(Number(e.target.value))}
              className="mt-1 w-full accent-primary"
            />
          </label>
          <div className="flex gap-1">
            {([15, 20, 60] as const).map((df) => (
              <button
                key={df}
                type="button"
                onClick={() => setDropFactor(df)}
                className={`h-7 flex-1 rounded-lg border font-mono text-[11px] font-bold ${
                  dropFactor === df
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground"
                }`}
              >
                {df} gtt/mL
              </button>
            ))}
          </div>
          <p className="text-xs text-foreground">
            معدل التقطير:{" "}
            <strong dir="ltr" className="font-mono tabular-nums text-primary">
              {gttPerMin} نقطة/دقيقة (gtt/min)
            </strong>
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border/60 bg-background/60 p-3 space-y-2">
        <p className="text-xs font-bold text-foreground">فاحص المدى الطبيعي للتحاليل المخبرية</p>
        <div className="flex flex-wrap gap-1.5">
          {labRanges.map((m, idx) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMarkerIdx(idx);
                setMarkerVal(m.def);
              }}
              className={`min-h-[34px] rounded-lg border px-2.5 text-[11px] font-semibold ${
                markerIdx === idx
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground"
              }`}
            >
              {m.label.split("(")[0]}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            step="0.1"
            dir="ltr"
            value={markerVal}
            onChange={(e) => setMarkerVal(Number(e.target.value) || 0)}
            className="h-9 w-28 rounded-lg border border-border bg-card px-2.5 font-mono text-xs font-bold tabular-nums"
          />
          <span dir="ltr" className="font-mono text-xs text-muted-foreground">
            {marker.unit} ({marker.low}–{marker.high})
          </span>
        </div>
        <p className={`text-xs font-bold ${markerStatus.cls}`}>{markerStatus.label}</p>
      </div>

      <button
        type="button"
        onClick={() => speak(lab.infusionBanner.targetPhrase, lang)}
        className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-border/60 bg-muted/40 px-3 py-2 text-right transition hover:border-primary/40"
      >
        <div className="min-w-0">
          <p
            data-target-text="true"
            dir={tDir}
            className={cn(
              "truncate font-mono text-xs font-semibold text-foreground",
              tDir === "rtl" ? "text-right" : "text-left",
            )}
          >
            {lab.infusionBanner.targetPhrase}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            {lab.infusionBanner.meaning}
            {lab.infusionBanner.pron ? ` · ${lab.infusionBanner.pron}` : ""}
          </p>
        </div>
        <Volume2 className="size-4 shrink-0 text-primary" />
      </button>
    </section>
  );
}
