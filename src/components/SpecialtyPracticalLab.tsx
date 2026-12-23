import { lazy, Suspense, useState } from "react";
import { BookMarked, FlaskConical, Loader2 } from "lucide-react";
import type { SpecialtyDomain } from "../lib/queries";

const ClinicalVitalsLab = lazy(() =>
  import("./SpecialtyInteractiveTools").then((m) => ({ default: m.ClinicalVitalsLab })),
);
const MedicalClinicalCalculatorsLab = lazy(() =>
  import("./SpecialtyInteractiveTools").then((m) => ({
    default: m.MedicalClinicalCalculatorsLab,
  })),
);
const SpecialtyCaseAndFormulaLab = lazy(() =>
  import("./SpecialtyCaseAndFormulaLab").then((m) => ({
    default: m.SpecialtyCaseAndFormulaLab,
  })),
);

function LabPaneFallback() {
  return (
    <div className="flex items-center justify-center gap-2 rounded-2xl border border-border/60 bg-card/70 py-10 text-xs text-muted-foreground">
      <Loader2 className="size-4 animate-spin text-primary" />
      <span>جارٍ فتح القسم…</span>
    </div>
  );
}

export function SpecialtyPracticalLab({
  lang,
  uiLang = "ar",
}: {
  specialtyId?: string;
  domain?: SpecialtyDomain;
  lang: string;
  uiLang?: string;
}) {
  const [subTab, setSubTab] = useState<"tools" | "cases">("tools");

  return (
    <div className="mt-4 space-y-4">
      <div className="border-b border-border/55 pb-3">
        <p className="text-[11px] font-semibold text-primary">المختبر الطبي وأطلس التشريح 3D</p>
        <h2 className="mt-0.5 text-base font-bold text-foreground">
          التشريح ثلاثي الأبعاد والجرعات والتحاليل السريرية
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          افتح أطلس التشريح التفاعلي (العظام، العضلات، الأعصاب، والأعضاء) أو احسب الجرعات وافحص القيم المخبرية والحالات السريرية.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="أقسام المختبر الطبي"
        className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "tools"}
          onClick={() => setSubTab("tools")}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition whitespace-nowrap ${
            subTab === "tools"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <FlaskConical className="size-3.5 shrink-0" />
          <span>المختبر والجرعات</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === "cases"}
          onClick={() => setSubTab("cases")}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition whitespace-nowrap ${
            subTab === "cases"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <BookMarked className="size-3.5 shrink-0" />
          <span>حالات وقوانين طبية</span>
        </button>
      </div>

      {subTab === "tools" && (
        <div className="space-y-4">
          <Suspense fallback={<LabPaneFallback />}>
            <ClinicalVitalsLab lang={lang} uiLang={uiLang} />
            <MedicalClinicalCalculatorsLab lang={lang} uiLang={uiLang} />
          </Suspense>
        </div>
      )}

      {subTab === "cases" && (
        <Suspense fallback={<LabPaneFallback />}>
          <SpecialtyCaseAndFormulaLab lang={lang} uiLang={uiLang} />
        </Suspense>
      )}
    </div>
  );
}
