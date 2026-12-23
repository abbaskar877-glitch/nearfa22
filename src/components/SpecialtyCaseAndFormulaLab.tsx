import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  BookMarked,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  Volume2,
  XCircle,
} from "lucide-react";
import { speak } from "../lib/prefs";
import { medicalLabQuery } from "../lib/queries";
import { buildDefaultSpecialtyLabPayload } from "../lib/specialtyLabsData";
import { cn } from "../lib/utils";

type MedicalUnitCat = "mass" | "temp" | "pressure";

export function SpecialtyCaseAndFormulaLab({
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
  const cases = lab.cases;
  const formulas = lab.formulas;
  const tDir =
    lang === "ar" || lang === "fa" || lang === "ur" || lang === "ps" ? "rtl" : "ltr";

  const [caseIdx, setCaseIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [solvedMap, setSolvedMap] = useState<Record<string, boolean>>({});

  const [unitCat, setUnitCat] = useState<MedicalUnitCat>("mass");
  const [inputVal, setInputVal] = useState<number>(70);

  const activeCase = cases[caseIdx % cases.length];
  const solvedCount = Object.values(solvedMap).filter(Boolean).length;

  const conversions = useMemo(() => {
    const v = Number.isFinite(inputVal) ? inputVal : 0;
    switch (unitCat) {
      case "mass":
        return [
          { label: "كيلوغرام (kg)", val: `${v.toFixed(2)} kg` },
          { label: "باوند (lb)", val: `${(v * 2.20462).toFixed(2)} lb` },
          { label: "ملليغرام (mg) من غرام", val: `${Math.round(v * 1000).toLocaleString("en")} mg` },
        ];
      case "temp":
        return [
          { label: "مئوية (°C)", val: `${v.toFixed(1)} °C` },
          { label: "فهرنهايت (°F)", val: `${((v * 9) / 5 + 32).toFixed(1)} °F` },
          { label: "كلفن (K)", val: `${(v + 273.15).toFixed(2)} K` },
        ];
      case "pressure":
        return [
          { label: "ملم زئبق (mmHg)", val: `${v.toFixed(0)} mmHg` },
          { label: "كيلوباسكال (kPa)", val: `${(v * 0.133322).toFixed(2)} kPa` },
          { label: "سنتيمتر ماء (cmH₂O)", val: `${(v * 1.35951).toFixed(1)} cmH₂O` },
        ];
    }
  }, [unitCat, inputVal]);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-border/70 bg-card p-4 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="size-4 text-primary" />
            <h3 className="text-sm font-bold text-foreground">تحدّي الحالات السريرية الحقيقية</h3>
          </div>
          <span className="text-[11px] font-semibold tabular-nums text-muted-foreground">
            {solvedCount}/{cases.length} مكتمل
          </span>
        </div>

        <div className="flex gap-1.5">
          {cases.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCaseIdx(idx);
                setSelectedOpt(null);
              }}
              className={`min-h-[36px] flex-1 rounded-xl border px-2 text-xs font-semibold transition ${
                caseIdx === idx
                  ? "border-primary bg-primary text-primary-foreground"
                  : solvedMap[c.id]
                    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "border-border bg-background text-muted-foreground"
              }`}
            >
              حالة {idx + 1} {solvedMap[c.id] ? "✓" : ""}
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-border/60 bg-background/70 p-3 space-y-1.5">
          <p className="text-xs font-bold text-primary">{activeCase.title}</p>
          <p className="text-xs leading-relaxed text-foreground">{activeCase.scenario}</p>
        </div>

        <div className="space-y-2">
          {activeCase.options.map((opt, idx) => {
            const isPicked = selectedOpt === idx;
            const isCorrect = idx === activeCase.correctIdx;
            const showResult = selectedOpt !== null;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setSelectedOpt(idx);
                  if (idx === activeCase.correctIdx) {
                    setSolvedMap((prev) => ({ ...prev, [activeCase.id]: true }));
                  }
                }}
                className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-right text-xs transition ${
                  !showResult
                    ? "border-border/70 bg-background hover:border-primary/50"
                    : isCorrect
                      ? "border-emerald-500 bg-emerald-500/10 font-semibold text-foreground"
                      : isPicked
                        ? "border-red-500 bg-red-500/10 text-foreground"
                        : "border-border/40 bg-background/40 text-muted-foreground"
                }`}
              >
                <span className="leading-relaxed">{opt}</span>
                {showResult && isCorrect && (
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-500" />
                )}
                {showResult && isPicked && !isCorrect && (
                  <XCircle className="size-4 shrink-0 text-red-500" />
                )}
              </button>
            );
          })}
        </div>

        {selectedOpt !== null && (
          <div className="rounded-xl border border-border/60 bg-background/75 p-3 space-y-2">
            <p className="text-xs font-bold text-foreground">
              {selectedOpt === activeCase.correctIdx
                ? "قرار سريري سليم ومطابق للبروتوكول الطبي!"
                : "انتبه — الإجراء الطبي الصحيح محدّد بالأخضر أعلاه:"}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {activeCase.explanation}
            </p>
            <button
              type="button"
              onClick={() => speak(activeCase.targetKeyPhrase, lang)}
              className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl border border-primary/35 bg-primary/5 px-3 py-2 text-right transition hover:bg-primary/10"
            >
              <div className="min-w-0">
                <p
                  data-target-text="true"
                  dir={tDir}
                  className={cn(
                    "text-[11px] font-semibold text-primary",
                    tDir === "rtl" ? "text-right" : "text-left",
                  )}
                >
                  {activeCase.targetKeyPhrase}
                </p>
                {activeCase.keyPhrasePron && (
                  <p className="text-[10.5px] text-muted-foreground">{activeCase.keyPhrasePron}</p>
                )}
                <p className="text-[11px] text-muted-foreground">
                  {activeCase.keyPhraseMeaning}
                </p>
              </div>
              <Volume2 className="size-4 shrink-0 text-primary" />
            </button>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setCaseIdx((i) => (i + 1) % cases.length);
                  setSelectedOpt(null);
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[11px] font-semibold text-foreground hover:border-primary/50"
              >
                <RotateCcw className="size-3" />
                <span>الحالة التالية</span>
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border/70 bg-card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <BookMarked className="size-4 text-primary" />
          <h3 className="text-sm font-bold text-foreground">المعادلات والقوانين الطبية السريعة</h3>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {formulas.map((f) => (
            <button
              key={f.en}
              type="button"
              onClick={() => speak(f.targetName, lang)}
              className="flex flex-col items-start gap-1 rounded-xl border border-border/60 bg-background/70 p-3 text-right transition hover:border-primary/45"
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground">{f.name}</span>
                <Volume2 className="size-3.5 shrink-0 text-primary" />
              </div>
              <p
                data-target-text="true"
                dir={tDir}
                className={cn(
                  "text-[11px] font-semibold text-muted-foreground",
                  tDir === "rtl" ? "text-right" : "text-left",
                )}
              >
                {f.targetName}
                {f.pron ? ` · ${f.pron}` : ""}
              </p>
              <p dir="ltr" className="w-full font-mono text-[11px] font-bold text-primary">
                {f.formula}
              </p>
              <p className="text-[11px] leading-snug text-muted-foreground">{f.note}</p>
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border/70 bg-card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="size-4 text-primary" />
          <h3 className="text-sm font-bold text-foreground">محوّل الوحدات الطبية والسريرية</h3>
        </div>

        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {(
            [
              { id: "mass", label: "الوزن والجرعة" },
              { id: "temp", label: "الحرارة" },
              { id: "pressure", label: "الضغط" },
            ] as const
          ).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setUnitCat(c.id);
                setInputVal(c.id === "temp" ? 37 : c.id === "pressure" ? 120 : 70);
              }}
              className={`min-h-[36px] shrink-0 rounded-xl border px-3 text-[11px] font-semibold transition whitespace-nowrap ${
                unitCat === c.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="shrink-0 text-xs font-semibold text-muted-foreground">القيمة:</label>
          <input
            type="number"
            dir="ltr"
            value={inputVal}
            onChange={(e) => setInputVal(Number(e.target.value) || 0)}
            className="h-10 w-32 rounded-xl border border-border bg-background px-3 font-mono text-xs font-bold tabular-nums text-foreground outline-none focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          {conversions.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-border/60 bg-background/70 p-2.5 text-center"
            >
              <p className="text-[10px] text-muted-foreground">{item.label}</p>
              <p dir="ltr" className="mt-0.5 font-mono text-xs font-bold tabular-nums text-primary">
                {item.val}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
