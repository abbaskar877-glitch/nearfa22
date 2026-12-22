import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  GraduationCap,
  Maximize2,
  Moon,
  Sun,
  Volume2,
  X,
} from "lucide-react";
import type { BoneRecord } from "../lib/anatomyData";
import {
  getCachedAnatomyTranslation,
  isRtlLang,
  translateAnatomyFieldsBatch,
  type AnatomyUiLabels,
  type ExplainLangMode,
} from "../lib/anatomyI18n";
import type { UniversityBoneDetail } from "../lib/boneUniversityData";
import type { OxfordBoneLecture } from "../lib/boneUniversityOxford";
import type { MuscleRecord } from "../lib/muscleData";
import type { UniversityMuscleDetail } from "../lib/muscleUniversityData";
import type { NerveRecord } from "../lib/nerveData";
import type { UniversityNerveDetail } from "../lib/nerveUniversityData";
import type { AnatomicalSide } from "../lib/skeleton3d";
import type { VisceralRecord, VisceralSystemId } from "../lib/visceralSystemsData";
import type { UniversityVisceralDetail } from "../lib/visceralSystemsUniversity";
import { cn } from "../lib/utils";
import { getUniversityAtlasImagesForSelection } from "../lib/anatomyAtlasImages";
import {
  AnatomyCutawayPlate,
  getCutawayPartsForKind,
  type CutawaySystemKind,
} from "./AnatomyCutawayPlate";

export type ModalSystemMode = "skeleton" | "muscles" | "nervous" | VisceralSystemId;

interface AnatomyFullPageModalProps {
  open: boolean;
  onClose: () => void;
  onFocus3D: () => void;
  onSpeak: () => void;
  onToggleReview: () => void;
  isSavedToReview: boolean;
  mode: ModalSystemMode;
  side: AnatomicalSide;
  meshName?: string;
  meshNameAr?: string;
  meshNameEn?: string;
  fmaId?: string;
  selectedBone: BoneRecord | null;
  selectedBoneOxford: OxfordBoneLecture | null;
  selectedBoneUni: UniversityBoneDetail | null;
  selectedMuscle: MuscleRecord | null;
  selectedMuscleUni: UniversityMuscleDetail | null;
  selectedNerve: NerveRecord | null;
  selectedNerveUni: UniversityNerveDetail | null;
  selectedVisceral?: VisceralRecord | null;
  selectedVisceralUni?: UniversityVisceralDetail | null;
  explainLangMode: ExplainLangMode;
  onChangeExplainLang: (mode: ExplainLangMode) => void;
  activeLangBadge: string;
  effectiveExplainLang: string;
  translateTargetLang: string;
  uiLabels: AnatomyUiLabels;
  initialAtlasLightTheme: boolean;
}

function resolveBodyZone(
  mode: ModalSystemMode,
  bone: BoneRecord | null,
  muscle: MuscleRecord | null,
  nerve: NerveRecord | null,
  visceral: VisceralRecord | null,
): "head" | "thorax" | "spine" | "upper" | "pelvis" | "lower" | "abdomen" | "systemic" | "skin" {
  if (mode === "skeleton" && bone) {
    if (bone.region === "skull") return "head";
    if (bone.region === "spine") return "spine";
    if (bone.region === "thorax") return "thorax";
    if (bone.region === "upper_limb") return "upper";
    if (bone.region === "pelvis") return "pelvis";
    return "lower";
  }
  if (mode === "muscles" && muscle) {
    if (muscle.region === "head_neck") return "head";
    if (muscle.region === "thorax_abdomen" || muscle.region === "back_shoulder") return "thorax";
    if (muscle.region === "upper_limb") return "upper";
    if (muscle.region === "pelvis_thigh") return "pelvis";
    return "lower";
  }
  if (mode === "nervous" && nerve) {
    if (nerve.region === "brain_lobes" || nerve.region === "cranial_nerves") return "head";
    if (nerve.region === "brainstem_cord") return "spine";
    if (nerve.region === "thoracic_autonomic") return "thorax";
    if (nerve.region === "brachial_upper") return "upper";
    return "lower";
  }
  if (mode === "cardiovascular") return visceral?.region === "heart_coronary" || visceral?.region === "great_vessels" ? "thorax" : "systemic";
  if (mode === "respiratory") return visceral?.region === "upper_airway" ? "head" : "thorax";
  if (mode === "urinary") return visceral?.region === "lower_tract" ? "pelvis" : "abdomen";
  if (mode === "endocrine") {
    if (visceral?.region === "cranial_endo" || visceral?.region === "cervical_endo") return "head";
    return "abdomen";
  }
  if (mode === "lymphatic") return "systemic";
  if (mode === "reproductive") return "pelvis";
  if (mode === "integumentary") return "skin";
  return "lower";
}

function resolveCutawayKind(
  mode: ModalSystemMode,
  bone: BoneRecord | null,
  nerve: NerveRecord | null,
): CutawaySystemKind {
  if (mode === "muscles") return "muscle";
  if (mode === "nervous") {
    return nerve?.division === "cns" ? "nervous_cns" : "nervous_peripheral";
  }
  if (
    mode === "cardiovascular" ||
    mode === "respiratory" ||
    mode === "urinary" ||
    mode === "endocrine" ||
    mode === "lymphatic" ||
    mode === "reproductive" ||
    mode === "integumentary"
  ) {
    return mode;
  }
  if (bone && (bone.classification === "flat" || bone.classification === "irregular" || bone.classification === "sesamoid")) {
    return "bone_flat";
  }
  return "bone_long";
}

export function AnatomyFullPageModal({
  open,
  onClose,
  onFocus3D,
  onSpeak,
  onToggleReview,
  isSavedToReview,
  mode,
  side,
  meshName,
  meshNameAr,
  meshNameEn,
  fmaId,
  selectedBone,
  selectedBoneOxford,
  selectedBoneUni,
  selectedMuscle,
  selectedMuscleUni,
  selectedNerve,
  selectedNerveUni,
  selectedVisceral = null,
  selectedVisceralUni = null,
  explainLangMode,
  onChangeExplainLang,
  activeLangBadge,
  effectiveExplainLang,
  translateTargetLang,
  uiLabels,
  initialAtlasLightTheme,
}: AnatomyFullPageModalProps) {
  const [lightPaper, setLightPaper] = useState<boolean>(true);
  const [fullTrDict, setFullTrDict] = useState<Record<string, string>>({});
  const [translatingFull, setTranslatingFull] = useState(false);

  useEffect(() => {
    if (open) setLightPaper(true);
  }, [open, initialAtlasLightTheme]);

  // Close cleanly on Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const cutawayKind = resolveCutawayKind(mode, selectedBone, selectedNerve);
  const cutawayParts = useMemo(() => getCutawayPartsForKind(cutawayKind), [cutawayKind]);
  const atlasImages = useMemo(
    () =>
      getUniversityAtlasImagesForSelection({
        mode,
        bone: selectedBone,
        muscle: selectedMuscle,
        nerve: selectedNerve,
        visceral: selectedVisceral,
      }),
    [mode, selectedBone, selectedMuscle, selectedNerve, selectedVisceral],
  );

  const showAr = effectiveExplainLang === "ar" || effectiveExplainLang === "both";
  const showTr = effectiveExplainLang !== "ar";
  const isRtl = isRtlLang(effectiveExplainLang);
  const trDir = isRtlLang(translateTargetLang) ? "rtl" : "ltr";

  const activeId =
    selectedBone?.id ??
    selectedMuscle?.id ??
    selectedNerve?.id ??
    selectedVisceral?.id ??
    "";

  // Translate all full-page fields (cutaway + easy + university) when target language != "ar"
  useEffect(() => {
    if (!open || !activeId || translateTargetLang === "ar") {
      setFullTrDict({});
      setTranslatingFull(false);
      return;
    }

    const fields: Record<string, string> = {};

    if (mode === "skeleton" && selectedBone) {
      fields.sum = selectedBone.summaryAr;
      fields.cls = `${selectedBone.classificationAr} · العدد في الجسم: ${selectedBone.countInBody}`;
      fields.art = selectedBone.articulationsAr.join(" · ");
      fields.clin = selectedBone.clinicalNotesAr;
      if (selectedBoneOxford) {
        fields.oxArch = selectedBoneOxford.structuralArchitectureAr;
        fields.oxBio = selectedBoneOxford.biomechanicsAr;
        fields.oxEmb = selectedBoneOxford.embryologyOriginAr;
        fields.oxPearls = selectedBoneOxford.examPearlsAr.join("\n");
      }
      if (selectedBoneUni) {
        fields.uParts = selectedBoneUni.osteologyPartsAr.join("\n");
        fields.uPos = selectedBoneUni.anatomicalPositionAndSideAr;
        fields.uOrig = selectedBoneUni.musclesAndLigamentsAr.origins.join("\n");
        fields.uIns = selectedBoneUni.musclesAndLigamentsAr.insertions.join("\n");
        fields.uLig = selectedBoneUni.musclesAndLigamentsAr.ligaments.join("\n");
        fields.uArt = selectedBoneUni.neurovascularAr.arteries.join("\n");
        fields.uNerv = selectedBoneUni.neurovascularAr.nerves.join("\n");
        fields.uOss = selectedBoneUni.ossificationAr;
        fields.uClin = selectedBoneUni.advancedClinicalAr.join("\n");
      }
    } else if (mode === "muscles" && selectedMuscle) {
      fields.sum = selectedMuscle.summaryAr;
      fields.orig = selectedMuscle.originAr;
      fields.ins = selectedMuscle.insertionAr;
      fields.inn = selectedMuscle.innervationEnAr;
      fields.act = selectedMuscle.actionAr;
      fields.clin = selectedMuscle.clinicalNotesAr;
      if (selectedMuscleUni) {
        fields.mArch = selectedMuscleUni.architectureAndFiberTypeAr;
        fields.mBio = selectedMuscleUni.biomechanicsAndLeverAr;
        fields.mEmb = selectedMuscleUni.embryologyMyotomeAr;
        fields.mPearls = selectedMuscleUni.examPearlsAr.join("\n");
        fields.mOrig = selectedMuscleUni.originExactAr;
        fields.mIns = selectedMuscleUni.insertionExactAr;
        fields.mRel = selectedMuscleUni.relationsAr;
        fields.mAct = selectedMuscleUni.primaryActionsAr;
        fields.mSyn = selectedMuscleUni.synergistsAndAntagonistsAr;
        fields.mTest = selectedMuscleUni.functionalTestAr;
        fields.mInn = selectedMuscleUni.motorInnervationAr;
        fields.mMyo = selectedMuscleUni.myotomeAndReflexAr;
        fields.mArt = selectedMuscleUni.arterialSupplyAr;
        fields.mVen = selectedMuscleUni.venousLymphaticAr;
        fields.mCore = selectedMuscleUni.clinicalCoreAr;
        fields.mClin = selectedMuscleUni.clinicalSyndromesAr.join("\n");
      }
    } else if (mode === "nervous" && selectedNerve) {
      fields.sum = selectedNerve.summaryAr;
      fields.div = selectedNerve.divisionAr;
      if (selectedNerveUni) {
        fields.orig = selectedNerveUni.originAndRootsAr;
        fields.course = selectedNerveUni.courseAndForaminaAr;
        fields.branches = selectedNerveUni.branchesAndTargetsAr;
        fields.blood = selectedNerveUni.arterialSupplyAr;
        fields.clin = selectedNerveUni.clinicalCoreAr;
        fields.nArch = selectedNerveUni.overviewAndArchitectureAr;
        fields.nPath = selectedNerveUni.pathwaysAndTractsAr;
        fields.nEmb = selectedNerveUni.embryologyNeuralTubeAr;
        fields.nPearls = selectedNerveUni.examPearlsAr.join("\n");
        fields.nMod = selectedNerveUni.modalitiesAndReflexesAr;
        fields.nExam = selectedNerveUni.bedsideNeuroExamAr;
        fields.nVen = selectedNerveUni.venousCsfDrainageAr;
        fields.nClin = selectedNerveUni.clinicalSyndromesAr.join("\n");
      }
    } else if (selectedVisceral) {
      fields.sum = selectedVisceral.summaryAr;
      fields.vLvl = selectedVisceral.anatomicalLevelAr;
      fields.vFunc = selectedVisceral.primaryFunctionAr;
      fields.vSup = selectedVisceral.keyRelationsOrSupplyAr;
      fields.clin = selectedVisceral.clinicalNotesAr;
      if (selectedVisceralUni) {
        fields.vArch = selectedVisceralUni.overviewAndHistologyAr;
        fields.vPhys = selectedVisceralUni.physiologyAndRegulationAr;
        fields.vEmb = selectedVisceralUni.embryologyAr;
        fields.vRel = selectedVisceralUni.anatomicalRelationsAr;
        fields.vArt = selectedVisceralUni.arterialSupplyAr;
        fields.vVen = selectedVisceralUni.venousLymphaticAr;
        fields.vInn = selectedVisceralUni.innervationAr;
        fields.vExam = selectedVisceralUni.bedsideExamAr;
        fields.vCore = selectedVisceralUni.clinicalCoreAr;
        fields.vClin = selectedVisceralUni.clinicalSyndromesAr.join("\n");
        fields.vPearls = selectedVisceralUni.examPearlsAr.join("\n");
      }
    }

    // Translate cutaway labels only when language is neither Arabic nor English (English already has native strings)
    if (translateTargetLang !== "en") {
      for (const p of cutawayParts) {
        fields[`cut_${p.id}_t`] = p.titleAr;
        fields[`cut_${p.id}_d`] = p.descAr;
      }
    }

    const cacheKey = `${mode}:${activeId}:${meshName || "base"}:${translateTargetLang}`;
    const cached = getCachedAnatomyTranslation(cacheKey);
    if (cached) setFullTrDict(cached);

    const missing = Object.entries(fields).filter(
      ([k, v]) => v.trim().length > 0 && !cached?.[k],
    ).length;
    if (missing === 0) {
      setTranslatingFull(false);
      return;
    }

    let cancelled = false;
    setTranslatingFull(true);
    void translateAnatomyFieldsBatch(cacheKey, fields, translateTargetLang)
      .then((res) => {
        if (!cancelled) {
          setFullTrDict(res);
          setTranslatingFull(false);
        }
      })
      .catch(() => {
        if (!cancelled) setTranslatingFull(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    open,
    activeId,
    mode,
    meshName,
    translateTargetLang,
    selectedBone,
    selectedBoneOxford,
    selectedBoneUni,
    selectedMuscle,
    selectedMuscleUni,
    selectedNerve,
    selectedNerveUni,
    selectedVisceral,
    selectedVisceralUni,
    cutawayParts,
  ]);

  if (!open || (!selectedBone && !selectedMuscle && !selectedNerve && !selectedVisceral)) {
    return null;
  }

  const titleAr =
    meshNameAr ||
    selectedBone?.nameAr ||
    selectedMuscle?.nameAr ||
    selectedNerve?.nameAr ||
    selectedVisceral?.nameAr ||
    "";
  const titleEn =
    meshNameEn ||
    selectedBone?.nameEn ||
    selectedMuscle?.nameEn ||
    selectedNerve?.nameEn ||
    selectedVisceral?.nameEn ||
    "";
  const nameLatin =
    selectedBone?.nameLatin ||
    selectedMuscle?.nameLatin ||
    selectedNerve?.nameLatin ||
    selectedVisceral?.nameLatin ||
    "";
  const bodyZone = resolveBodyZone(
    mode,
    selectedBone,
    selectedMuscle,
    selectedNerve,
    selectedVisceral,
  );

  const sideText =
    side === "right"
      ? uiLabels.sideRight
      : side === "left"
        ? uiLabels.sideLeft
        : uiLabels.sideMidline;

  const renderText = (arText: string, fieldKey: string, enFallback?: string) => {
    const trText = fullTrDict[fieldKey] || (translateTargetLang === "en" ? enFallback : undefined);
    if (showAr && !showTr) {
      return <p className="leading-[1.85]" dir="rtl">{arText}</p>;
    }
    if (showTr && !showAr) {
      return (
        <p className="leading-[1.8]" dir={trDir}>
          {trText || arText}
        </p>
      );
    }
    return (
      <div className="space-y-1.5">
        <p className="leading-[1.85]" dir="rtl">{arText}</p>
        {trText && (
          <p className={cn("text-[13px] leading-[1.7]", lightPaper ? "text-[#334155]" : "text-slate-300")} dir={trDir}>
            {trText}
          </p>
        )}
      </div>
    );
  };

  const renderList = (arLines: string[], fieldKey: string) => {
    const trLines = fullTrDict[fieldKey]?.split("\n").map((s) => s.trim()).filter(Boolean);
    const items = !showAr && trLines && trLines.length > 0 ? trLines : arLines;
    const itemDir = !showAr && trLines && trLines.length > 0 ? trDir : "rtl";
    return (
      <div className="space-y-2">
        <ul className="space-y-1.5" dir={itemDir}>
          {items.map((line, i) => (
            <li key={`${fieldKey}-${i}`} className="flex items-start gap-2 leading-relaxed">
              <span className={cn("mt-2 size-1.5 shrink-0 rounded-full", lightPaper ? "bg-[#0f766e]" : "bg-teal-400")} />
              <span>{line}</span>
            </li>
          ))}
        </ul>
        {showAr && showTr && trLines && trLines.length > 0 && (
          <ul
            className={cn(
              "space-y-1 border-t pt-2 text-[12.5px]",
              lightPaper ? "border-slate-200 text-[#334155]" : "border-white/10 text-slate-300",
            )}
            dir={trDir}
          >
            {trLines.map((line, i) => (
              <li key={`${fieldKey}-tr-${i}`} className="flex items-start gap-2 leading-relaxed">
                <span className="mt-2 size-1 shrink-0 rounded-full bg-current opacity-50" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  const cardCls = cn(
    "rounded-2xl border p-4 sm:p-5",
    lightPaper ? "border-[#d8e0ea] bg-white" : "border-white/10 bg-[#111824]",
  );
  const accentHeadingCls = cn(
    "text-xs font-extrabold uppercase tracking-wide",
    mode === "nervous"
      ? lightPaper ? "text-[#3730a3]" : "text-indigo-300"
      : mode === "muscles"
        ? lightPaper ? "text-[#9f1239]" : "text-rose-300"
        : lightPaper ? "text-[#0f766e]" : "text-teal-300",
  );
  const mutedCls = lightPaper ? "text-[#475569]" : "text-slate-400";

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      role="dialog"
      aria-modal="true"
      aria-label={titleAr}
      className={cn(
        "fixed inset-0 z-50 overflow-y-auto",
        lightPaper ? "bg-[#f4f6f9] text-[#0f172a]" : "bg-[#0a0f17] text-[#f8fafc]",
      )}
    >
      {/* Sticky Full-Page Header */}
      <header
        className={cn(
          "sticky top-0 z-20 border-b",
          lightPaper ? "border-[#d8e0ea] bg-white/95" : "border-white/10 bg-[#111824]/95",
        )}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors",
                lightPaper
                  ? "border-[#cbd5e1] bg-[#f8fafc] text-[#0f172a] hover:bg-[#eef2f6]"
                  : "border-white/15 bg-white/5 text-white hover:bg-white/10",
              )}
            >
              <ArrowRight className={cn("size-4", !isRtl && "rotate-180")} />
              <span>{uiLabels.backTo3DBtn}</span>
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold sm:text-base">
                {showAr && !showTr ? titleAr : titleEn}
              </p>
              <p className={cn("truncate text-[11px] italic", mutedCls)} dir="ltr">
                {nameLatin} {fmaId ? `· ${fmaId}` : ""}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onFocus3D}
              title={selectedBone ? uiLabels.focusCameraBone : selectedMuscle ? uiLabels.focusCameraMuscle : uiLabels.focusCameraNerve}
              className={cn(
                "hidden h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold sm:inline-flex",
                mode === "nervous"
                  ? "bg-indigo-600 text-white"
                  : mode === "muscles"
                    ? "bg-rose-700 text-white"
                    : "bg-teal-700 text-white",
              )}
            >
              <Maximize2 className="size-3.5" />
              <span>3D</span>
            </button>
            <button
              type="button"
              onClick={onSpeak}
              aria-label="نطق / Pronounce"
              className={cn(
                "grid size-9 place-items-center rounded-xl border transition-colors",
                lightPaper ? "border-[#cbd5e1] hover:bg-[#f1f5f9]" : "border-white/15 hover:bg-white/10",
              )}
            >
              <Volume2 className="size-4" />
            </button>
            <button
              type="button"
              onClick={onToggleReview}
              aria-label="حفظ"
              className={cn(
                "grid size-9 place-items-center rounded-xl border transition-colors",
                lightPaper ? "border-[#cbd5e1] hover:bg-[#f1f5f9]" : "border-white/15 hover:bg-white/10",
              )}
            >
              {isSavedToReview ? <BookmarkCheck className="size-4 text-teal-600" /> : <Bookmark className="size-4" />}
            </button>
            <button
              type="button"
              onClick={() => setLightPaper((v) => !v)}
              aria-label="تبديل ورق الكتاب"
              className={cn(
                "grid size-9 place-items-center rounded-xl border transition-colors",
                lightPaper ? "border-[#cbd5e1] hover:bg-[#f1f5f9]" : "border-white/15 hover:bg-white/10",
              )}
            >
              {lightPaper ? <Moon className="size-4" /> : <Sun className="size-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className={cn(
                "grid size-9 place-items-center rounded-xl border transition-colors",
                lightPaper ? "border-[#cbd5e1] hover:bg-rose-50 hover:text-rose-700" : "border-white/15 hover:bg-rose-500/20",
              )}
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Language Selector Bar */}
        <div
          className={cn(
            "mx-auto flex max-w-5xl items-center justify-between gap-2 border-t px-3 py-1.5 sm:px-6",
            lightPaper ? "border-[#e2e8f0]" : "border-white/10",
          )}
        >
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            {(
              [
                { id: "app" as const, label: `${uiLabels.langFollow} (${activeLangBadge})` },
                { id: "ar" as const, label: uiLabels.langAr },
                { id: "en" as const, label: uiLabels.langEn },
                { id: "both" as const, label: uiLabels.langBoth },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeExplainLang(item.id)}
                className={cn(
                  "h-7 shrink-0 rounded-lg px-2.5 text-[11px] font-bold whitespace-nowrap transition-colors",
                  explainLangMode === item.id
                    ? mode === "nervous"
                      ? "bg-indigo-600 text-white"
                      : mode === "muscles"
                        ? "bg-rose-700 text-white"
                        : "bg-teal-700 text-white"
                    : lightPaper
                      ? "bg-[#eef2f6] text-[#334155] hover:bg-[#e2e8f0]"
                      : "bg-white/10 text-slate-300 hover:bg-white/15",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
          {translatingFull && (
            <span className={cn("shrink-0 text-[11px] font-semibold", mutedCls)}>
              {uiLabels.translatingNote}
            </span>
          )}
        </div>
      </header>

      {/* Main Full-Page Atlas Content */}
      <main className="mx-auto max-w-5xl space-y-5 px-3 py-5 pb-16 sm:px-6">
        {/* Hero Overview Card */}
        <section className={cardCls}>
          <div className={cn("flex flex-wrap items-center gap-2 text-xs font-bold", mutedCls)}>
            <span>{sideText}</span>
            <span>·</span>
            <span>
              {selectedBone
                ? selectedBone.division === "axial"
                  ? uiLabels.divAxial
                  : uiLabels.divAppendicular
                : selectedMuscle
                  ? uiLabels.divMuscular
                  : selectedNerve
                    ? showAr
                      ? selectedNerve.divisionAr
                      : selectedNerve.division.toUpperCase()
                    : selectedVisceral
                      ? showAr
                        ? selectedVisceral.divisionLabelAr
                        : selectedVisceral.divisionLabelEn
                      : ""}
            </span>
            {selectedBone && (
              <>
                <span>·</span>
                <span className="font-mono">×{selectedBone.countInBody}</span>
              </>
            )}
          </div>

          <h1 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
            {showAr && !showTr ? titleAr : titleEn}
          </h1>
          <p className={cn("mt-0.5 text-sm font-semibold", mutedCls)}>
            {showAr && !showTr ? `${titleEn} — ` : `${titleAr} — `}
            <span className="italic" dir="ltr">{nameLatin}</span>
          </p>

          <div className="mt-3 text-[14.5px]">
            {selectedBone &&
              renderText(
                selectedBone.summaryAr,
                "sum",
                `${selectedBone.nameEn} (${selectedBone.nameLatin}) — ${selectedBone.classification} bone in the ${selectedBone.division} skeleton.`,
              )}
            {selectedMuscle &&
              renderText(
                selectedMuscle.summaryAr,
                "sum",
                `${selectedMuscle.nameEn} (${selectedMuscle.nameLatin}) — ${selectedMuscle.innervationEnAr}.`,
              )}
            {selectedNerve &&
              renderText(
                selectedNerve.summaryAr,
                "sum",
                `${selectedNerve.nameEn} (${selectedNerve.nameLatin}) — ${selectedNerve.rootsOrOriginEn}.`,
              )}
            {selectedVisceral &&
              renderText(
                selectedVisceral.summaryAr,
                "sum",
                `${selectedVisceral.nameEn} (${selectedVisceral.nameLatin}) — ${selectedVisceral.divisionLabelEn}.`,
              )}
          </div>
        </section>

        {/* SECTION 1: ILLUSTRATED CUTAWAY TEXTBOOK POSTER PLATE */}
        <AnatomyCutawayPlate
          kind={cutawayKind}
          titleAr={titleAr}
          titleEn={titleEn}
          subtitleAr={
            selectedBone
              ? `${selectedBone.classificationAr} · البنية العظمية المقطعية والمجهرية`
              : selectedMuscle
                ? `البنية الليفية المقطعية والقسيم العضلي`
                : selectedNerve
                  ? `البنية العصبية الطبقية والنقل القفزي`
                  : `${selectedVisceral?.regionLabelAr ?? ""} · الأطلس التشريحي المقطعي والنسيجي`
          }
          subtitleEn={
            selectedBone
              ? `${selectedBone.classification.toUpperCase()} BONE — Macroscopic Cutaway & Microscopic Osteon`
              : selectedMuscle
                ? `SKELETAL MUSCLE — Fascicular Cutaway & Sarcomere`
                : selectedNerve
                  ? `NEURAL STRUCTURE — Protective Sheaths, Tracts & Myelin`
                  : `${selectedVisceral?.divisionLabelEn ?? "ORGAN SYSTEM"} — Macroscopic Cutaway & University Histology`
          }
          bodyZone={bodyZone}
          showAr={showAr}
          showTr={showTr}
          isRtl={isRtl}
          lightPaper={lightPaper}
          translatedOverrides={fullTrDict}
          atlasImages={atlasImages}
        />

        {/* SECTION 2: ESSENTIAL ANATOMICAL FACTS GRID */}
        <section className="grid gap-4 md:grid-cols-2">
          {selectedBone && (
            <>
              <div className={cardCls}>
                <h2 className={accentHeadingCls}>{uiLabels.landmarks}</h2>
                <ul className="mt-2.5 space-y-1.5 text-sm">
                  {selectedBone.landmarks.map((lm) => (
                    <li key={lm.en} className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-bold" dir="ltr">{lm.en}</span>
                      {showAr && <span className={mutedCls} dir="rtl">— {lm.ar}</span>}
                    </li>
                  ))}
                </ul>
              </div>
              <div className={cardCls}>
                <h2 className={accentHeadingCls}>{uiLabels.articulations} &amp; {uiLabels.typeAndCount}</h2>
                <div className="mt-2.5 space-y-2.5 text-sm">
                  {renderText(
                    `${selectedBone.classificationAr} · العدد في الجسم: ${selectedBone.countInBody}`,
                    "cls",
                    `${selectedBone.classification.toUpperCase()} bone · Count in body: ${selectedBone.countInBody}`,
                  )}
                  {renderText(selectedBone.articulationsAr.join(" · "), "art")}
                </div>
              </div>
            </>
          )}

          {selectedMuscle && (
            <>
              <div className={cardCls}>
                <h2 className={accentHeadingCls}>{uiLabels.origin} &amp; {uiLabels.insertion}</h2>
                <div className="mt-2.5 space-y-3 text-sm">
                  <div>
                    <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.origin}</p>
                    {renderText(selectedMuscle.originAr, "orig")}
                  </div>
                  <div>
                    <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.insertion}</p>
                    {renderText(selectedMuscle.insertionAr, "ins")}
                  </div>
                </div>
              </div>
              <div className={cardCls}>
                <h2 className={accentHeadingCls}>{uiLabels.innervation} &amp; {uiLabels.action}</h2>
                <div className="mt-2.5 space-y-3 text-sm">
                  <div>
                    <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.innervation}</p>
                    {renderText(selectedMuscle.innervationEnAr, "inn", selectedMuscle.innervationEnAr)}
                  </div>
                  <div>
                    <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.action}</p>
                    {renderText(selectedMuscle.actionAr, "act")}
                  </div>
                </div>
              </div>
            </>
          )}

          {selectedNerve && selectedNerveUni && (
            <>
              <div className={cardCls}>
                <h2 className={accentHeadingCls}>{uiLabels.rootsOrigin} &amp; {uiLabels.courseForamina}</h2>
                <div className="mt-2.5 space-y-3 text-sm">
                  <p className="font-mono text-xs font-bold" dir="ltr">{selectedNerve.rootsOrOriginEn}</p>
                  {renderText(selectedNerveUni.originAndRootsAr, "orig")}
                  {renderText(selectedNerveUni.courseAndForaminaAr, "course")}
                </div>
              </div>
              <div className={cardCls}>
                <h2 className={accentHeadingCls}>{uiLabels.branchesTargets} &amp; {uiLabels.bloodSupply}</h2>
                <div className="mt-2.5 space-y-3 text-sm">
                  {renderText(selectedNerveUni.branchesAndTargetsAr, "branches")}
                  {renderText(selectedNerveUni.arterialSupplyAr, "blood")}
                </div>
              </div>
            </>
          )}

          {selectedVisceral && (
            <>
              <div className={cardCls}>
                <h2 className={accentHeadingCls}>{uiLabels.anatLevel}</h2>
                <div className="mt-2.5 space-y-3 text-sm">
                  {renderText(selectedVisceral.anatomicalLevelAr, "vLvl")}
                  <div>
                    <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.primaryFunction}</p>
                    {renderText(selectedVisceral.primaryFunctionAr, "vFunc")}
                  </div>
                </div>
              </div>
              <div className={cardCls}>
                <h2 className={accentHeadingCls}>{uiLabels.keyRelations}</h2>
                <div className="mt-2.5 space-y-3 text-sm">
                  {renderText(selectedVisceral.keyRelationsOrSupplyAr, "vSup")}
                  <div>
                    <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.clinicalNote}</p>
                    {renderText(selectedVisceral.clinicalNotesAr, "clin")}
                  </div>
                </div>
              </div>
            </>
          )}
        </section>

        {/* SECTION 3: COMPLETE UNIVERSITY LECTURE & CLINICAL ATLAS */}
        <section className={cardCls}>
          <div className="flex items-center gap-2 border-b pb-3 border-current/10">
            <GraduationCap className="size-5 text-amber-600 dark:text-amber-400" />
            <h2 className="text-base font-extrabold sm:text-lg">{uiLabels.clinicalAtlasTitle}</h2>
          </div>

          <div className="mt-4 grid gap-5 md:grid-cols-2 text-sm">
            {selectedBone && (
              <>
                {selectedBoneOxford && (
                  <div className="space-y-3">
                    <h3 className={accentHeadingCls}>{uiLabels.uniSecArch}</h3>
                    {renderText(selectedBoneOxford.structuralArchitectureAr, "oxArch")}
                    <div>
                      <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.biomechanics}</p>
                      {renderText(selectedBoneOxford.biomechanicsAr, "oxBio")}
                    </div>
                    <div>
                      <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.embryology}</p>
                      {renderText(selectedBoneOxford.embryologyOriginAr, "oxEmb")}
                    </div>
                  </div>
                )}

                {selectedBoneUni && (
                  <div className="space-y-3">
                    <h3 className={accentHeadingCls}>{uiLabels.uniSecDetail}</h3>
                    {renderList(selectedBoneUni.osteologyPartsAr, "uParts")}
                    <div>
                      <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.rightLeftGuide}</p>
                      {renderText(selectedBoneUni.anatomicalPositionAndSideAr, "uPos")}
                    </div>
                  </div>
                )}

                {selectedBoneUni && (
                  <div className="space-y-3">
                    <h3 className={accentHeadingCls}>{uiLabels.uniSecAttach}</h3>
                    <div>
                      <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.originsList}</p>
                      {renderList(selectedBoneUni.musclesAndLigamentsAr.origins, "uOrig")}
                    </div>
                    <div>
                      <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.insertionsList}</p>
                      {renderList(selectedBoneUni.musclesAndLigamentsAr.insertions, "uIns")}
                    </div>
                    <div>
                      <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.ligamentsList}</p>
                      {renderList(selectedBoneUni.musclesAndLigamentsAr.ligaments, "uLig")}
                    </div>
                  </div>
                )}

                {selectedBoneUni && (
                  <div className="space-y-3">
                    <h3 className={accentHeadingCls}>{uiLabels.uniSecVascular}</h3>
                    <div>
                      <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.arteriesList}</p>
                      {renderList(selectedBoneUni.neurovascularAr.arteries, "uArt")}
                    </div>
                    <div>
                      <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.nervesList}</p>
                      {renderList(selectedBoneUni.neurovascularAr.nerves, "uNerv")}
                    </div>
                    <div>
                      <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.ossification}</p>
                      {renderText(selectedBoneUni.ossificationAr, "uOss")}
                    </div>
                  </div>
                )}

                <div className="space-y-3 md:col-span-2">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecClinical}</h3>
                  {renderText(selectedBone.clinicalNotesAr, "clin")}
                  {selectedBoneUni && renderList(selectedBoneUni.advancedClinicalAr, "uClin")}
                  {selectedBoneOxford && (
                    <div className={cn("rounded-xl border p-3.5", lightPaper ? "border-amber-200 bg-amber-50/70" : "border-amber-400/25 bg-amber-500/10")}>
                      <p className={cn("mb-2 text-xs font-extrabold", accentHeadingCls)}>{uiLabels.examPearls}</p>
                      {renderList(selectedBoneOxford.examPearlsAr, "oxPearls")}
                    </div>
                  )}
                  {selectedBoneUni && (
                    <div className={cn("pt-1 text-xs", mutedCls)} dir="ltr">
                      <span className="inline-flex items-center gap-1 font-bold"><BookOpen className="size-3.5" /> {uiLabels.references}:</span>{" "}
                      {selectedBoneUni.references.join(" · ")}
                    </div>
                  )}
                </div>
              </>
            )}

            {selectedMuscle && selectedMuscleUni && (
              <>
                <div className="space-y-3">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecArch}</h3>
                  {renderText(selectedMuscleUni.architectureAndFiberTypeAr, "mArch")}
                  {renderText(selectedMuscleUni.biomechanicsAndLeverAr, "mBio")}
                  {renderText(selectedMuscleUni.embryologyMyotomeAr, "mEmb")}
                </div>
                <div className="space-y-3">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecDetail}</h3>
                  {renderText(selectedMuscleUni.originExactAr, "mOrig")}
                  {renderText(selectedMuscleUni.insertionExactAr, "mIns")}
                  {renderText(selectedMuscleUni.relationsAr, "mRel")}
                </div>
                <div className="space-y-3">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecAttach}</h3>
                  {renderText(selectedMuscleUni.primaryActionsAr, "mAct")}
                  {renderText(selectedMuscleUni.synergistsAndAntagonistsAr, "mSyn")}
                  {renderText(selectedMuscleUni.functionalTestAr, "mTest")}
                </div>
                <div className="space-y-3">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecVascular}</h3>
                  {renderText(selectedMuscleUni.motorInnervationAr, "mInn")}
                  {renderText(selectedMuscleUni.myotomeAndReflexAr, "mMyo")}
                  {renderText(selectedMuscleUni.arterialSupplyAr, "mArt")}
                  {renderText(selectedMuscleUni.venousLymphaticAr, "mVen")}
                </div>
                <div className="space-y-3 md:col-span-2">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecClinical}</h3>
                  {renderText(selectedMuscleUni.clinicalCoreAr, "mCore")}
                  {renderList(selectedMuscleUni.clinicalSyndromesAr, "mClin")}
                  <div className={cn("rounded-xl border p-3.5", lightPaper ? "border-amber-200 bg-amber-50/70" : "border-amber-400/25 bg-amber-500/10")}>
                    <p className={cn("mb-2 text-xs font-extrabold", accentHeadingCls)}>{uiLabels.examPearls}</p>
                    {renderList(selectedMuscleUni.examPearlsAr, "mPearls")}
                  </div>
                  <div className={cn("pt-1 text-xs", mutedCls)} dir="ltr">
                    <span className="inline-flex items-center gap-1 font-bold"><BookOpen className="size-3.5" /> {uiLabels.references}:</span>{" "}
                    {selectedMuscleUni.references.join(" · ")}
                  </div>
                </div>
              </>
            )}

            {selectedNerve && selectedNerveUni && (
              <>
                <div className="space-y-3">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecArch}</h3>
                  {renderText(selectedNerveUni.overviewAndArchitectureAr, "nArch")}
                  {renderText(selectedNerveUni.pathwaysAndTractsAr, "nPath")}
                  {renderText(selectedNerveUni.embryologyNeuralTubeAr, "nEmb")}
                </div>
                <div className="space-y-3">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecAttach}</h3>
                  {renderText(selectedNerveUni.modalitiesAndReflexesAr, "nMod")}
                  {renderText(selectedNerveUni.bedsideNeuroExamAr, "nExam")}
                </div>
                <div className="space-y-3 md:col-span-2">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecVascular} &amp; {uiLabels.uniSecClinical}</h3>
                  {renderText(selectedNerveUni.venousCsfDrainageAr, "nVen")}
                  {renderText(selectedNerveUni.clinicalCoreAr, "clin")}
                  {renderList(selectedNerveUni.clinicalSyndromesAr, "nClin")}
                  <div className={cn("rounded-xl border p-3.5", lightPaper ? "border-amber-200 bg-amber-50/70" : "border-amber-400/25 bg-amber-500/10")}>
                    <p className={cn("mb-2 text-xs font-extrabold", accentHeadingCls)}>{uiLabels.examPearls}</p>
                    {renderList(selectedNerveUni.examPearlsAr, "nPearls")}
                  </div>
                  <div className={cn("pt-1 text-xs", mutedCls)} dir="ltr">
                    <span className="inline-flex items-center gap-1 font-bold"><BookOpen className="size-3.5" /> {uiLabels.references}:</span>{" "}
                    {selectedNerveUni.references.join(" · ")}
                  </div>
                </div>
              </>
            )}

            {selectedVisceral && selectedVisceralUni && (
              <>
                <div className="space-y-3">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecArch}</h3>
                  {renderText(selectedVisceralUni.overviewAndHistologyAr, "vArch")}
                  <div>
                    <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.embryology}</p>
                    {renderText(selectedVisceralUni.embryologyAr, "vEmb")}
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecDetail}</h3>
                  <div>
                    <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.physiology}</p>
                    {renderText(selectedVisceralUni.physiologyAndRegulationAr, "vPhys")}
                  </div>
                  {renderText(selectedVisceralUni.anatomicalRelationsAr, "vRel")}
                </div>
                <div className="space-y-3">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecAttach}</h3>
                  <div>
                    <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.bedsideTest}</p>
                    {renderText(selectedVisceralUni.bedsideExamAr, "vExam")}
                  </div>
                </div>
                <div className="space-y-3">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecVascular}</h3>
                  <div>
                    <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.arteriesList}</p>
                    {renderText(selectedVisceralUni.arterialSupplyAr, "vArt")}
                  </div>
                  <div>
                    <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.venousDrainage}</p>
                    {renderText(selectedVisceralUni.venousLymphaticAr, "vVen")}
                  </div>
                  <div>
                    <p className={cn("text-xs font-bold", mutedCls)}>{uiLabels.innervation}</p>
                    {renderText(selectedVisceralUni.innervationAr, "vInn")}
                  </div>
                </div>
                <div className="space-y-3 md:col-span-2">
                  <h3 className={accentHeadingCls}>{uiLabels.uniSecClinical}</h3>
                  {renderText(selectedVisceralUni.clinicalCoreAr, "vCore")}
                  <div>
                    <p className={cn("mb-1.5 text-xs font-bold", mutedCls)}>{uiLabels.clinicalSyndromes}</p>
                    {renderList(selectedVisceralUni.clinicalSyndromesAr, "vClin")}
                  </div>
                  <div className={cn("rounded-xl border p-3.5", lightPaper ? "border-amber-200 bg-amber-50/70" : "border-amber-400/25 bg-amber-500/10")}>
                    <p className={cn("mb-2 text-xs font-extrabold", accentHeadingCls)}>{uiLabels.examPearls}</p>
                    {renderList(selectedVisceralUni.examPearlsAr, "vPearls")}
                  </div>
                  <div className={cn("pt-1 text-xs", mutedCls)} dir="ltr">
                    <span className="inline-flex items-center gap-1 font-bold"><BookOpen className="size-3.5" /> {uiLabels.references}:</span>{" "}
                    {selectedVisceralUni.references.join(" · ")}
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
