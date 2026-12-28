import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Award,
  Bone,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Brain,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Columns2,
  Compass,
  Dna,
  Droplets,
  Dumbbell,
  Eye,
  EyeOff,
  FileText,
  FlaskConical,
  GraduationCap,
  HeartPulse,
  HelpCircle,
  Layers,
  Maximize2,
  Moon,
  RotateCcw,
  Scan,
  Search,
  ShieldCheck,
  Sun,
  Tag,
  Unplug,
  User,
  Volume2,
  Wind,
  X,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { AnatomyFullPageModal } from "../components/AnatomyFullPageModal";
import {
  ANATOMY_BONES,
  BONE_BY_ID,
  BONE_REGIONS,
  SKELETON_STATS,
  type BoneRecord,
  type BoneRegionId,
} from "../lib/anatomyData";
import {
  ANATOMY_MUSCLES,
  MUSCLE_BY_ID,
  MUSCLE_REGIONS,
  type MuscleRecord,
  type MuscleRegionId,
} from "../lib/muscleData";
import {
  loadHumanMuscles,
  type MuscleController,
  type MuscleDissectProfile,
  type SelectedMuscleTarget,
} from "../lib/muscles3d";
import { resolveMuscleMeshAnatomy } from "../lib/muscleMeshMap";
import { getUniversityMuscleDetail } from "../lib/muscleUniversityData";
import {
  ANATOMY_NERVES,
  NERVE_BY_ID,
  NERVE_REGIONS,
  NERVE_STATS,
  type NerveRecord,
  type NerveRegionId,
} from "../lib/nerveData";
import {
  loadHumanNervousSystem,
  type NervousController,
  type SelectedNerveTarget,
} from "../lib/nervous3d";
import { resolveNerveMeshAnatomy } from "../lib/nerveMeshMap";
import { getUniversityNerveDetail } from "../lib/nerveUniversityData";
import {
  loadVisceralSystem,
  type SelectedVisceralTarget,
  type VisceralController,
} from "../lib/visceralSystems3d";
import {
  getVisceralRecordsForSystem,
  VISCERAL_BY_ID,
  VISCERAL_SYSTEM_META,
  VISCERAL_SYSTEM_ORDER,
  type VisceralRecord,
  type VisceralSystemId,
} from "../lib/visceralSystemsData";
import { getUniversityVisceralDetail } from "../lib/visceralSystemsUniversity";
import {
  getAnatomyUiLabels,
  getCachedAnatomyTranslation,
  getLangDisplayBadge,
  isRtlLang,
  loadLocalizedAnatomyLabels,
  resolveEffectiveTargetLang,
  translateAnatomyFieldsBatch,
  type AnatomyUiLabels,
  type ExplainLangMode,
} from "../lib/anatomyI18n";
import { speak, usePrefs } from "../lib/prefs";
import {
  isItemMarkedDifficult,
  toggleDifficultItem,
  useReviewStore,
} from "../lib/reviewStore";
import {
  loadHumanSkeleton,
  type AnatomicalSide,
  type AtlasCalloutAnchor,
  type SelectedBoneTarget,
  type SkeletonController,
  type SkeletonDissectWindow,
} from "../lib/skeleton3d";
import { getUniversityBoneDetail } from "../lib/boneUniversityData";
import { getOxfordBoneLecture } from "../lib/boneUniversityOxford";
import { resolveMeshAnatomy } from "../lib/skeletonMeshMap";
import { getUniversityAtlasImagesForSelection } from "../lib/anatomyAtlasImages";
import { getOrganBilingualInfo } from "../lib/anatomyPrimaryFunctionsEn";
import { cn } from "../lib/utils";

type AnatomySystemMode = "skeleton" | "muscles" | "nervous" | VisceralSystemId;
type CameraPreset = "front" | "back" | "side" | "head" | "reset";
type BodyDissectionMode = "in_body" | "extracted" | "isolated";

function supportsInBodyContext(mode: AnatomySystemMode): boolean {
  return (
    mode === "nervous" ||
    mode === "cardiovascular" ||
    mode === "respiratory" ||
    mode === "urinary" ||
    mode === "endocrine" ||
    mode === "lymphatic"
  );
}

function getDissectionForSystem(
  mode: AnatomySystemMode,
  openWindow: boolean,
): { skelWindow: SkeletonDissectWindow; muscleProfile: MuscleDissectProfile } {
  if (!openWindow) {
    return { skelWindow: "none", muscleProfile: "none" };
  }
  switch (mode) {
    case "urinary":
      return { skelWindow: "anterior_thorax", muscleProfile: "abdomen" };
    case "cardiovascular":
    case "lymphatic":
      return { skelWindow: "anterior_thorax", muscleProfile: "vascular_reveal" };
    case "respiratory":
      return { skelWindow: "anterior_thorax", muscleProfile: "thorax_abdomen_neck" };
    case "endocrine":
      return { skelWindow: "thorax_and_skull", muscleProfile: "cranio_visceral" };
    case "nervous":
      return { skelWindow: "thorax_and_skull", muscleProfile: "nervous_reveal" };
    default:
      return { skelWindow: "none", muscleProfile: "none" };
  }
}

function getDefaultCameraForSystemState(
  mode: AnatomySystemMode,
  dissectMode: BodyDissectionMode,
): { pos: [number, number, number]; look: [number, number, number] } {
  if (supportsInBodyContext(mode)) {
    if (dissectMode === "in_body") {
      switch (mode) {
        case "cardiovascular":
          return { pos: [0.16, 1.32, 1.18], look: [0, 1.24, 0] };
        case "respiratory":
          return { pos: [0.14, 1.36, 1.14], look: [0, 1.32, 0] };
        case "urinary":
          return { pos: [0.16, 1.00, 1.16], look: [0, 0.98, 0] };
        case "endocrine":
          return { pos: [0.18, 1.34, 1.26], look: [0, 1.32, 0] };
        case "lymphatic":
          return { pos: [0.18, 1.26, 1.28], look: [0.06, 1.24, 0] };
        default:
          return { pos: [0.08, 0.96, 2.38], look: [0, 0.90, 0] };
      }
    }
    if (dissectMode === "extracted") {
      return { pos: [0.0, 0.96, 2.70], look: [0, 0.92, 0] };
    }
  }
  if (isVisceralMode(mode)) {
    return VISCERAL_SYSTEM_META[mode].defaultCamera;
  }
  return { pos: [0.08, 0.96, 2.38], look: [0, 0.90, 0] };
}

function isVisceralMode(mode: string | null | undefined): mode is VisceralSystemId {
  return (
    mode === "cardiovascular" ||
    mode === "respiratory" ||
    mode === "urinary" ||
    mode === "endocrine" ||
    mode === "lymphatic" ||
    mode === "reproductive" ||
    mode === "integumentary"
  );
}

const VISCERAL_SYSTEM_ICONS: Record<VisceralSystemId, typeof HeartPulse> = {
  cardiovascular: HeartPulse,
  respiratory: Wind,
  urinary: Droplets,
  endocrine: FlaskConical,
  lymphatic: ShieldCheck,
  reproductive: Dna,
  integumentary: Scan,
};

interface ActiveSelection {
  mode: AnatomySystemMode;
  id: string;
  side: AnatomicalSide;
  meshName?: string;
  meshNameAr?: string;
  meshNameEn?: string;
  fmaId?: string;
}

interface CameraFlight {
  active: boolean;
  targetPos: THREE.Vector3;
  targetLook: THREE.Vector3;
}

const SKELETON_REGION_CAMERA: Record<
  BoneRegionId | "all",
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  all: { pos: [0.06, 0.96, 2.38], look: [0, 0.90, 0] },
  skull: { pos: [0.16, 1.72, 0.56], look: [0, 1.69, 0.01] },
  spine: { pos: [0.85, 1.24, 0.72], look: [0, 1.22, -0.02] },
  thorax: { pos: [0.24, 1.40, 0.92], look: [0, 1.38, 0.02] },
  upper_limb: { pos: [0.36, 1.24, 1.18], look: [0.18, 1.18, 0] },
  pelvis: { pos: [0.24, 0.99, 0.78], look: [0, 0.95, 0] },
  lower_limb: { pos: [0.24, 0.54, 1.34], look: [0, 0.48, 0.02] },
};

const MUSCLE_REGION_CAMERA: Record<
  MuscleRegionId | "all",
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  all: { pos: [0.06, 0.96, 2.38], look: [0, 0.90, 0] },
  head_neck: { pos: [0.22, 1.66, 0.62], look: [0, 1.63, 0.01] },
  thorax_abdomen: { pos: [0.22, 1.22, 1.02], look: [0, 1.20, 0.02] },
  back_shoulder: { pos: [0.28, 1.32, -1.08], look: [0, 1.28, -0.02] },
  upper_limb: { pos: [0.36, 1.24, 1.18], look: [0.18, 1.18, 0] },
  pelvis_thigh: { pos: [0.28, 0.80, 1.12], look: [0, 0.75, 0] },
  leg_foot: { pos: [0.28, 0.34, 0.96], look: [0, 0.28, 0] },
};

const NERVE_REGION_CAMERA: Record<
  NerveRegionId | "all",
  { pos: [number, number, number]; look: [number, number, number] }
> = {
  all: { pos: [0.06, 0.96, 2.38], look: [0, 0.90, 0] },
  brain_lobes: { pos: [0.24, 1.69, 0.42], look: [0, 1.65, -0.02] },
  brainstem_cord: { pos: [0.68, 1.34, -0.82], look: [0, 1.32, -0.02] },
  cranial_nerves: { pos: [0.20, 1.56, 0.46], look: [0, 1.56, 0.01] },
  thoracic_autonomic: { pos: [0.34, 1.26, 0.96], look: [0, 1.24, 0.0] },
  brachial_upper: { pos: [0.42, 1.22, 1.10], look: [0.20, 1.16, 0] },
  lumbosacral_lower: { pos: [0.30, 0.62, -1.24], look: [0, 0.56, 0] },
};

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    return false;
  }
}

function createGroundShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    4,
    size / 2,
    size / 2,
    size / 2,
  );
  grad.addColorStop(0, "rgba(0, 0, 0, 0.28)");
  grad.addColorStop(0.5, "rgba(0, 0, 0, 0.12)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0.0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function sideLabelAr(side: AnatomicalSide): string {
  if (side === "right") return "الجانب الأيمن (Right)";
  if (side === "left") return "الجانب الأيسر (Left)";
  return "محوري (Midline)";
}

export function Anatomy3DPage() {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const [searchParams, setSearchParams] = useSearchParams();
  const canvasHostRef = useRef<HTMLDivElement>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const skeletonRef = useRef<SkeletonController | null>(null);
  const musclesRef = useRef<MuscleController | null>(null);
  const nervousRef = useRef<NervousController | null>(null);
  const visceralRef = useRef<VisceralController | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const pedestalRingMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const flightRef = useRef<CameraFlight>({
    active: false,
    targetPos: new THREE.Vector3(),
    targetLook: new THREE.Vector3(),
  });
  const requestRenderRef = useRef<() => void>(() => {});
  const isSoftwareGlRef = useRef<boolean>(false);

  // Imperative DOM refs for 60fps zero-re-render Atlas Callouts & Hover Tooltip
  const atlasLineRefs = useRef<Record<string, SVGPolylineElement | null>>({});
  const atlasDotRefs = useRef<Record<string, SVGCircleElement | null>>({});
  const atlasBadgeRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const tooltipElRef = useRef<HTMLDivElement | null>(null);
  const tooltipTitleRef = useRef<HTMLParagraphElement | null>(null);
  const tooltipSubRef = useRef<HTMLParagraphElement | null>(null);
  const ensureMusclesRef = useRef<() => void>(() => {});
  const ensureSkeletonRef = useRef<() => void>(() => {});
  const ensureNervousRef = useRef<() => void>(() => {});
  const ensureVisceralRef = useRef<(sysId: VisceralSystemId) => void>(() => {});

  // 10-System & Atlas UI State (Only skeleton, muscles, nervous active for regular users; 7 visceral unlocked for developer)
  const [systemMode, setSystemMode] = useState<AnatomySystemMode>(() => {
    const sys = searchParams.get("system");
    if (isDev && isVisceralMode(sys)) return sys;
    if (sys === "nervous") return "nervous";
    if (sys === "muscles") return "muscles";
    return "skeleton";
  });
  const [atlasLightTheme, setAtlasLightTheme] = useState(true);
  const [showAtlasLabels, setShowAtlasLabels] = useState(false);

  const [skeletonLoaded, setSkeletonLoaded] = useState(false);
  const [skeletonProgress, setSkeletonProgress] = useState(0);
  const [skeletonLoadError, setSkeletonLoadError] = useState<string | null>(null);

  const [musclesLoaded, setMusclesLoaded] = useState(false);
  const [musclesProgress, setMusclesProgress] = useState(0);
  const [musclesLoadError, setMusclesLoadError] = useState<string | null>(null);

  const [nervousLoaded, setNervousLoaded] = useState(false);
  const [nervousProgress, setNervousProgress] = useState(0);
  const [nervousLoadError, setNervousLoadError] = useState<string | null>(null);

  const [visceralLoaded, setVisceralLoaded] = useState(false);
  const [visceralProgress, setVisceralProgress] = useState(0);
  const [visceralLoadError, setVisceralLoadError] = useState<string | null>(null);

  const [showBonesLayer, setShowBonesLayer] = useState(true);
  const [showCartilageLayer, setShowCartilageLayer] = useState(true);

  const [showNervousCnsLayer, setShowNervousCnsLayer] = useState(true);
  const [showNervousCranialLayer, setShowNervousCranialLayer] = useState(true);
  const [showNervousPeripheralLayer, setShowNervousPeripheralLayer] = useState(true);
  const [translucentCortex, setTranslucentCortex] = useState(false);

  // Full-Body Solid Dissection & System Separation State (Zero ghosting)
  const [bodyDissectionMode, setBodyDissectionMode] = useState<BodyDissectionMode>("in_body");
  const [showContextMuscles, setShowContextMuscles] = useState(true);
  const [showContextSkeleton, setShowContextSkeleton] = useState(true);
  const [openBodyWindow, setOpenBodyWindow] = useState(true);

  const [selected, setSelected] = useState<ActiveSelection | null>(null);
  const [boneRegion, setBoneRegion] = useState<BoneRegionId | "all">("all");
  const [muscleRegion, setMuscleRegion] = useState<MuscleRegionId | "all">("all");
  const [nerveRegion, setNerveRegion] = useState<NerveRegionId | "all">("all");
  const [visceralRegion, setVisceralRegion] = useState<string>("all");
  const [xRayOthers, setXRayOthers] = useState(false);
  const [showBonesUnderMuscles, setShowBonesUnderMuscles] = useState(false);
  const [explodeAmount, setExplodeAmount] = useState(0);
  const [activeToolPanel, setActiveToolPanel] = useState<"none" | "regions" | "tools">("none");
  const [hideHud, setHideHud] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sheetExpanded, setSheetExpanded] = useState(true);
  const [prefs] = usePrefs();
  const [explainLangMode, setExplainLangMode] = useState<ExplainLangMode>(() => {
    try {
      const saved = localStorage.getItem("nearfa-anatomy-explain-lang");
      if (saved === "app" || saved === "ar" || saved === "en" || saved === "both") {
        return saved;
      }
    } catch {
      // ignore
    }
    return "app";
  });
  const [dossierView, setDossierView] = useState<"easy" | "university">("easy");
  const [infoWindowOpen, setInfoWindowOpen] = useState(true);
  const [dossierDrawerOpen, setDossierDrawerOpen] = useState(false);
  const [fullPageOpen, setFullPageOpen] = useState(false);
  const [openUniSection, setOpenUniSection] = useState<string>("arch");
  const [translatedDict, setTranslatedDict] = useState<Record<string, string>>({});
  const [translatingExplain, setTranslatingExplain] = useState(false);
  const [translateRetryTick, setTranslateRetryTick] = useState(0);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Quiz state
  const [quizActive, setQuizActive] = useState(false);
  const [quizTargetId, setQuizTargetId] = useState<string | null>(null);
  const [quizScore, setQuizScore] = useState({ correct: 0, attempts: 0, streak: 0 });
  const [quizFeedback, setQuizFeedback] = useState<{
    status: "correct" | "wrong";
    message: string;
  } | null>(null);

  const { items: reviewItems } = useReviewStore();

  // Refs synced for render loop & pointer events (avoids React re-render churn!)
  const systemModeRef = useRef(systemMode);
  systemModeRef.current = systemMode;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const boneRegionRef = useRef(boneRegion);
  boneRegionRef.current = boneRegion;
  const muscleRegionRef = useRef(muscleRegion);
  muscleRegionRef.current = muscleRegion;
  const nerveRegionRef = useRef(nerveRegion);
  nerveRegionRef.current = nerveRegion;
  const visceralRegionRef = useRef(visceralRegion);
  visceralRegionRef.current = visceralRegion;
  const xRayOthersRef = useRef(xRayOthers);
  xRayOthersRef.current = xRayOthers;
  const showBonesUnderMusclesRef = useRef(showBonesUnderMuscles);
  showBonesUnderMusclesRef.current = showBonesUnderMuscles;
  const bodyDissectionModeRef = useRef(bodyDissectionMode);
  bodyDissectionModeRef.current = bodyDissectionMode;
  const showContextMusclesRef = useRef(showContextMuscles);
  showContextMusclesRef.current = showContextMuscles;
  const showContextSkeletonRef = useRef(showContextSkeleton);
  showContextSkeletonRef.current = showContextSkeleton;
  const openBodyWindowRef = useRef(openBodyWindow);
  openBodyWindowRef.current = openBodyWindow;
  const translucentCortexRef = useRef(translucentCortex);
  translucentCortexRef.current = translucentCortex;
  const showAtlasLabelsRef = useRef(showAtlasLabels);
  showAtlasLabelsRef.current = showAtlasLabels;
  const hideHudRef = useRef(hideHud);
  hideHudRef.current = hideHud;
  const hoveredRef = useRef<ActiveSelection | null>(null);
  const showBonesLayerRef = useRef(showBonesLayer);
  showBonesLayerRef.current = showBonesLayer;
  const showCartilageLayerRef = useRef(showCartilageLayer);
  showCartilageLayerRef.current = showCartilageLayer;
  const showNervousCnsLayerRef = useRef(showNervousCnsLayer);
  showNervousCnsLayerRef.current = showNervousCnsLayer;
  const showNervousCranialLayerRef = useRef(showNervousCranialLayer);
  showNervousCranialLayerRef.current = showNervousCranialLayer;
  const showNervousPeripheralLayerRef = useRef(showNervousPeripheralLayer);
  showNervousPeripheralLayerRef.current = showNervousPeripheralLayer;
  const explodeAmountRef = useRef(explodeAmount);
  explodeAmountRef.current = explodeAmount;
  const tooltipPosRef = useRef({ x: 0, y: 0 });
  const quizRef = useRef({ active: quizActive, targetId: quizTargetId });
  quizRef.current = { active: quizActive, targetId: quizTargetId };

  const selectedBone: BoneRecord | null =
    selected?.mode === "skeleton" ? BONE_BY_ID[selected.id] ?? null : null;
  const selectedBoneUni = useMemo(() => {
    if (selected?.mode !== "skeleton") return null;
    return getUniversityBoneDetail(selected.id, selected.meshName);
  }, [selected]);
  const selectedBoneOxford = useMemo(() => {
    if (selected?.mode !== "skeleton") return null;
    return getOxfordBoneLecture(selected.id);
  }, [selected]);
  const selectedMuscle: MuscleRecord | null =
    selected?.mode === "muscles" ? MUSCLE_BY_ID[selected.id] ?? null : null;
  const selectedMuscleUni = useMemo(() => {
    if (selected?.mode !== "muscles") return null;
    return getUniversityMuscleDetail(selected.id, selected.meshName);
  }, [selected]);
  const selectedNerve: NerveRecord | null =
    selected?.mode === "nervous" ? NERVE_BY_ID[selected.id] ?? null : null;
  const selectedNerveUni = useMemo(() => {
    if (selected?.mode !== "nervous") return null;
    return getUniversityNerveDetail(selected.id, selected.meshName);
  }, [selected]);
  const selectedVisceral: VisceralRecord | null =
    selected && isVisceralMode(selected.mode) ? VISCERAL_BY_ID[selected.id] ?? null : null;
  const selectedVisceralUni = useMemo(() => {
    if (!selected || !isVisceralMode(selected.mode)) return null;
    return getUniversityVisceralDetail(selected.id);
  }, [selected]);

  const dossierAtlasImages = useMemo(() => {
    if (!selected) return [];
    return getUniversityAtlasImagesForSelection({
      mode: selected.mode,
      bone: selectedBone,
      muscle: selectedMuscle,
      nerve: selectedNerve,
      visceral: selectedVisceral,
    });
  }, [selected, selectedBone, selectedMuscle, selectedNerve, selectedVisceral]);

  const selectedBilingualInfo = useMemo(() => {
    if (!selected) return null;
    return getOrganBilingualInfo({
      id: selected.id,
      bone: selectedBone,
      muscle: selectedMuscle,
      nerve: selectedNerve,
      visceral: selectedVisceral,
      meshNameAr: selected.meshNameAr,
      meshNameEn: selected.meshNameEn,
    });
  }, [selected, selectedBone, selectedMuscle, selectedNerve, selectedVisceral]);

  const activeRecordTitleEn =
    selected?.meshNameEn ??
    selectedBone?.nameEn ??
    selectedMuscle?.nameEn ??
    selectedNerve?.nameEn ??
    selectedVisceral?.nameEn ??
    "";
  const activeRecordId =
    selectedBone?.id ?? selectedMuscle?.id ?? selectedNerve?.id ?? selectedVisceral?.id ?? "";

  const isSavedToReview = useMemo(() => {
    if (!activeRecordId || !activeRecordTitleEn) return false;
    return isItemMarkedDifficult(reviewItems, {
      id: `anatomy:${systemMode}:${activeRecordId}`,
      kind: "word",
      target: activeRecordTitleEn,
      lang: "en",
    });
  }, [activeRecordId, activeRecordTitleEn, reviewItems, systemMode]);

  // Imperative 60fps projection for Atlas Callouts (like Image 2)
  const syncAtlasCalloutsRef = useRef<() => void>(() => {});
  const _projVec = useMemo(() => new THREE.Vector3(), []);

  const syncAtlasCallouts = useCallback(() => {
    if (!showAtlasLabelsRef.current || hideHudRef.current) return;
    const cam = cameraRef.current;
    const host = canvasHostRef.current;
    if (!cam || !host) return;

    const w = host.clientWidth;
    const h = host.clientHeight;
    if (w <= 0 || h <= 0) return;

    const anchors: AtlasCalloutAnchor[] =
      systemModeRef.current === "skeleton"
        ? skeletonRef.current?.getAtlasAnchors() ?? []
        : systemModeRef.current === "muscles"
          ? musclesRef.current?.getAtlasAnchors() ?? []
          : systemModeRef.current === "nervous"
            ? nervousRef.current?.getAtlasAnchors() ?? []
            : visceralRef.current?.getAtlasAnchors() ?? [];

    const leftItems: Array<{ anchor: AtlasCalloutAnchor; ax: number; ay: number }> = [];
    const rightItems: Array<{ anchor: AtlasCalloutAnchor; ax: number; ay: number }> = [];

    for (const a of anchors) {
      _projVec.copy(a.localPos);
      // Add current group explode offset cleanly
      _projVec.add(a.group.position);
      _projVec.project(cam);

      const visible =
        _projVec.z >= -1 &&
        _projVec.z <= 1 &&
        _projVec.x >= -0.95 &&
        _projVec.x <= 0.95 &&
        _projVec.y >= -0.95 &&
        _projVec.y <= 0.95;

      if (!visible) {
        const lineEl = atlasLineRefs.current[a.id];
        const dotEl = atlasDotRefs.current[a.id];
        const badgeEl = atlasBadgeRefs.current[a.id];
        if (lineEl) lineEl.style.display = "none";
        if (dotEl) dotEl.style.display = "none";
        if (badgeEl) badgeEl.style.display = "none";
        continue;
      }

      const ax = (_projVec.x * 0.5 + 0.5) * w;
      const ay = (-_projVec.y * 0.5 + 0.5) * h;

      if (ax < w * 0.5) {
        leftItems.push({ anchor: a, ax, ay });
      } else {
        rightItems.push({ anchor: a, ax, ay });
      }
    }

    const layoutColumn = (
      items: Array<{ anchor: AtlasCalloutAnchor; ax: number; ay: number }>,
      isLeftCol: boolean,
    ) => {
      items.sort((a, b) => a.ay - b.ay);
      const topPad = w < 640 ? 108 : 68;
      const botPad = h - 110;
      const minGap = w < 640 ? 26 : 30;

      // Distribute vertically so leader labels never collide
      const ys = items.map((it) => THREE.MathUtils.clamp(it.ay, topPad, botPad));
      for (let i = 1; i < ys.length; i++) {
        if (ys[i] - ys[i - 1] < minGap) {
          ys[i] = ys[i - 1] + minGap;
        }
      }
      if (ys.length > 0 && ys[ys.length - 1] > botPad) {
        ys[ys.length - 1] = botPad;
        for (let i = ys.length - 2; i >= 0; i--) {
          if (ys[i + 1] - ys[i] < minGap) {
            ys[i] = ys[i + 1] - minGap;
          }
        }
      }

      const badgeW = w < 640 ? 104 : 152;
      const marginX = w < 640 ? 8 : 18;
      const labelEdgeX = isLeftCol ? marginX + badgeW : w - marginX - badgeW;

      for (let i = 0; i < items.length; i++) {
        const { anchor, ax, ay } = items[i];
        const ly = ys[i];
        const hiddenByOverlap = ly < topPad - 10 || ly > botPad + 10;

        const lineEl = atlasLineRefs.current[anchor.id];
        const dotEl = atlasDotRefs.current[anchor.id];
        const badgeEl = atlasBadgeRefs.current[anchor.id];

        if (hiddenByOverlap) {
          if (lineEl) lineEl.style.display = "none";
          if (dotEl) dotEl.style.display = "none";
          if (badgeEl) badgeEl.style.display = "none";
          continue;
        }

        const elbowX = isLeftCol
          ? Math.min(ax - 12, labelEdgeX + 18)
          : Math.max(ax + 12, labelEdgeX - 18);

        if (lineEl) {
          lineEl.style.display = "block";
          lineEl.setAttribute(
            "points",
            `${ax.toFixed(1)},${ay.toFixed(1)} ${elbowX.toFixed(1)},${ly.toFixed(1)} ${labelEdgeX.toFixed(1)},${ly.toFixed(1)}`,
          );
        }
        if (dotEl) {
          dotEl.style.display = "block";
          dotEl.setAttribute("cx", ax.toFixed(1));
          dotEl.setAttribute("cy", ay.toFixed(1));
        }
        if (badgeEl) {
          badgeEl.style.display = "flex";
          const bx = isLeftCol ? marginX : labelEdgeX;
          badgeEl.style.transform = `translate3d(${bx.toFixed(1)}px, ${(ly - 13).toFixed(1)}px, 0)`;
          badgeEl.style.width = `${badgeW}px`;
        }
      }
    };

    layoutColumn(leftItems, true);
    layoutColumn(rightItems, false);
  }, [_projVec]);

  syncAtlasCalloutsRef.current = syncAtlasCallouts;

  const flyToLookAt = useCallback(
    (pos: [number, number, number], look: [number, number, number]) => {
      flightRef.current.targetPos.set(pos[0], pos[1], pos[2]);
      flightRef.current.targetLook.set(look[0], look[1], look[2]);
      flightRef.current.active = true;
      requestRenderRef.current();
    },
    [],
  );

  const _focusDir = useMemo(() => new THREE.Vector3(), []);

  const focusTarget = useCallback((sel: ActiveSelection) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;

    let focus: { center: THREE.Vector3; radius: number } | null = null;
    let prefOffset: [number, number, number] | undefined;

    if (sel.mode === "skeleton") {
      const skel = skeletonRef.current;
      if (skel) {
        const target: SelectedBoneTarget = {
          boneId: sel.id,
          side: sel.side,
          meshName: sel.meshName,
        };
        focus = skel.getFocusTarget(target);
        if (!focus && sel.id === "coccyx") {
          focus = skel.getFocusTarget({ boneId: "sacrum", side: "midline" });
        }
        prefOffset = BONE_BY_ID[sel.id]?.preferredViewOffset;
      }
      } else if (sel.mode === "muscles") {
      const musc = musclesRef.current;
      if (musc) {
        const target: SelectedMuscleTarget = {
          muscleId: sel.id,
          side: sel.side,
          meshName: sel.meshName,
        };
        focus = musc.getFocusTarget(target);
        prefOffset = MUSCLE_BY_ID[sel.id]?.preferredViewOffset;
      }
      } else if (sel.mode === "nervous") {
      const nerv = nervousRef.current;
      if (nerv) {
        const target: SelectedNerveTarget = {
          nerveId: sel.id,
          side: sel.side,
          meshName: sel.meshName,
        };
        focus = nerv.getFocusTarget(target);
        prefOffset = NERVE_BY_ID[sel.id]?.preferredViewOffset;
      }
    } else if (isVisceralMode(sel.mode)) {
      const visc = visceralRef.current;
      if (visc && visc.systemId === sel.mode) {
        const target: SelectedVisceralTarget = {
          visceralId: sel.id,
          systemId: sel.mode,
          side: sel.side,
          meshName: sel.meshName,
        };
        focus = visc.getFocusTarget(target);
        prefOffset = VISCERAL_BY_ID[sel.id]?.preferredViewOffset;
      }
    }

    if (!focus) return;

    if (prefOffset) {
      const [ox, oy, oz] = prefOffset;
      const sx = sel.side === "right" ? -Math.abs(ox) : Math.abs(ox);
      _focusDir.set(sel.side === "midline" ? ox : sx, oy, oz).normalize();
    } else {
      _focusDir.subVectors(cam.position, ctrl.target);
      if (_focusDir.lengthSq() < 1e-4) _focusDir.set(0.3, 0.1, 1);
      _focusDir.normalize();
    }

    const fovRad = THREE.MathUtils.degToRad(cam.fov);
    const fitDist = (focus.radius * 1.48) / Math.sin(fovRad * 0.5);
    const clampedDist = THREE.MathUtils.clamp(fitDist, 0.28, 2.3);
    flightRef.current.targetPos
      .copy(focus.center)
      .addScaledVector(_focusDir, clampedDist);
    flightRef.current.targetPos.y = Math.max(0.08, flightRef.current.targetPos.y);
    flightRef.current.targetLook.copy(focus.center);
    flightRef.current.active = true;
    requestRenderRef.current();
  }, [_focusDir]);

  const pickNextQuizTarget = useCallback(
    (mode: AnatomySystemMode) => {
      if (mode === "skeleton") {
        const pool =
          boneRegion === "all"
            ? ANATOMY_BONES
            : ANATOMY_BONES.filter((b) => b.region === boneRegion);
        const list = pool.length > 0 ? pool : ANATOMY_BONES;
        const filtered = list.filter((b) => b.id !== quizRef.current.targetId);
        const next = (filtered.length > 0 ? filtered : list)[
          Math.floor(Math.random() * (filtered.length > 0 ? filtered.length : list.length))
        ];
        setQuizTargetId(next.id);
      } else if (mode === "muscles") {
        const pool =
          muscleRegion === "all"
            ? ANATOMY_MUSCLES
            : ANATOMY_MUSCLES.filter((m) => m.region === muscleRegion);
        const list = pool.length > 0 ? pool : ANATOMY_MUSCLES;
        const filtered = list.filter((m) => m.id !== quizRef.current.targetId);
        const next = (filtered.length > 0 ? filtered : list)[
          Math.floor(Math.random() * (filtered.length > 0 ? filtered.length : list.length))
        ];
        setQuizTargetId(next.id);
      } else if (mode === "nervous") {
        const pool =
          nerveRegion === "all"
            ? ANATOMY_NERVES
            : ANATOMY_NERVES.filter((n) => n.region === nerveRegion);
        const list = pool.length > 0 ? pool : ANATOMY_NERVES;
        const filtered = list.filter((n) => n.id !== quizRef.current.targetId);
        const next = (filtered.length > 0 ? filtered : list)[
          Math.floor(Math.random() * (filtered.length > 0 ? filtered.length : list.length))
        ];
        setQuizTargetId(next.id);
      } else {
        const allForSys = getVisceralRecordsForSystem(mode);
        const availableSet = new Set(visceralRef.current?.getAvailableRecordIds() ?? []);
        const meshBacked =
          availableSet.size > 0
            ? allForSys.filter((v) => availableSet.has(v.id))
            : allForSys;
        const pool =
          visceralRegion === "all"
            ? meshBacked
            : meshBacked.filter((v) => v.region === visceralRegion);
        const list = pool.length > 0 ? pool : meshBacked;
        const filtered = list.filter((v) => v.id !== quizRef.current.targetId);
        const next = (filtered.length > 0 ? filtered : list)[
          Math.floor(Math.random() * (filtered.length > 0 ? filtered.length : list.length))
        ];
        if (next) setQuizTargetId(next.id);
      }
      setQuizFeedback(null);
    },
    [boneRegion, muscleRegion, nerveRegion, visceralRegion],
  );

  // Mount & manage lightweight 60fps WebGL scene
  useEffect(() => {
    const container = canvasHostRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglError("تعذّر تهيئة محرك الرسوميات ثلاثي الأبعاد (WebGL) على هذا المتصفح.");
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareWebGL(gl);
    isSoftwareGlRef.current = isSoftwareGl;

    const initW = Math.max(1, container.clientWidth);
    const initH = Math.max(1, container.clientHeight);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.25),
    );
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#eef2f6");
    sceneRef.current = scene;

    const initialCamCfg = getDefaultCameraForSystemState(
      systemModeRef.current,
      bodyDissectionModeRef.current,
    );
    const camera = new THREE.PerspectiveCamera(41, initW / initH, 0.04, 20);
    camera.position.set(...initialCamCfg.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialCamCfg.look);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.12;
    controls.minDistance = 0.24;
    controls.maxDistance = 4.2;
    controls.maxPolarAngle = Math.PI * 0.57;
    controls.minPolarAngle = 0.08;
    controls.rotateSpeed = 0.9;
    controls.zoomSpeed = 1.05;
    controls.panSpeed = 0.8;
    controls.update();
    controlsRef.current = controls;

    // Studio IBL
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.56;

    // Medical Atlas 3-Point + Soft Underfill Studio Lighting (highlights cortical bone, wet visceral tissues & striations)
    const hemiLight = new THREE.HemisphereLight("#ffffff", "#c4b69d", 1.04);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight("#fffaf0", 1.72);
    keyLight.position.set(1.8, 2.7, 2.4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight("#dbeafe", 0.96);
    rimLight.position.set(-2.0, 2.0, -2.2);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight("#fef3c7", 0.52);
    fillLight.position.set(-1.4, 0.6, 1.8);
    scene.add(fillLight);

    // Subtle grounding shadow disc
    const shadowTex = createGroundShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.set(0, 0.001, 0);
    scene.add(shadowDisc);

    const pedestalRingGeo = new THREE.RingGeometry(0.32, 0.326, 64);
    const pedestalRingMat = new THREE.MeshBasicMaterial({
      color: "#64748b",
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    pedestalRingMatRef.current = pedestalRingMat;
    const pedestalRing = new THREE.Mesh(pedestalRingGeo, pedestalRingMat);
    pedestalRing.rotation.x = -Math.PI / 2;
    pedestalRing.position.set(0, 0.002, 0);
    scene.add(pedestalRing);

    let skeletonLoading = false;
    const ensureSkeleton = () => {
      if (skeletonRef.current || skeletonLoading) return;
      skeletonLoading = true;
      setSkeletonLoadError(null);
      setSkeletonProgress(0);
      void loadHumanSkeleton((ratio) => {
        if (!disposed) setSkeletonProgress(Math.round(ratio * 100));
      })
        .then((skel) => {
          if (disposed) {
            skel.dispose();
            return;
          }
          const curMode = systemModeRef.current;
          const inBodyCtx =
            supportsInBodyContext(curMode) && bodyDissectionModeRef.current !== "isolated";
          const extractedCtx =
            supportsInBodyContext(curMode) && bodyDissectionModeRef.current === "extracted";
          const dissectCfg = inBodyCtx
            ? getDissectionForSystem(curMode, openBodyWindowRef.current)
            : { skelWindow: "none" as const, muscleProfile: "none" as const };
          skel.root.visible =
            curMode === "skeleton" ||
            (curMode === "muscles" && showBonesUnderMusclesRef.current) ||
            (inBodyCtx && showContextSkeletonRef.current);
          skel.setLayerVisibility({
            bones: curMode === "skeleton" ? showBonesLayerRef.current : true,
            cartilage: curMode === "skeleton" ? showCartilageLayerRef.current : true,
          });
          skel.setExplode(curMode === "skeleton" ? explodeAmountRef.current : 0);
          skel.setOffsetX(extractedCtx ? -0.36 : 0);
          const sel = selectedRef.current;
          const hov = hoveredRef.current;
          skel.setSelectionState({
            selected:
              sel?.mode === "skeleton"
                ? { boneId: sel.id, side: sel.side, meshName: sel.meshName }
                : null,
            hovered:
              hov?.mode === "skeleton"
                ? { boneId: hov.id, side: hov.side, meshName: hov.meshName }
                : null,
            activeRegion: curMode === "skeleton" ? boneRegionRef.current : "all",
            xRayOthers: curMode === "skeleton" ? xRayOthersRef.current : false,
            translucentAll: false,
            dissectWindow: dissectCfg.skelWindow,
            contextTone: curMode !== "skeleton",
          });
          scene.add(skel.root);
          skeletonRef.current = skel;
          if (!isSoftwareGl) renderer.compile(scene, camera);
          setSkeletonLoaded(true);
          setSkeletonProgress(100);
          requestRender();
        })
        .catch(() => {
          if (!disposed) {
            skeletonLoading = false;
            setSkeletonLoadError("تعذّر تحميل ملف النموذج التشريحي ثلاثي الأبعاد (skeleton.glb).");
          }
        });
    };

    let musclesLoading = false;
    const ensureMuscles = () => {
      if (musclesRef.current || musclesLoading) return;
      musclesLoading = true;
      setMusclesLoadError(null);
      setMusclesProgress(0);
      void loadHumanMuscles((ratio) => {
        if (!disposed) setMusclesProgress(Math.round(ratio * 100));
      })
        .then((musc) => {
          if (disposed) {
            musc.dispose();
            return;
          }
          const curMode = systemModeRef.current;
          const inBodyCtx =
            supportsInBodyContext(curMode) && bodyDissectionModeRef.current !== "isolated";
          const extractedCtx =
            supportsInBodyContext(curMode) && bodyDissectionModeRef.current === "extracted";
          const dissectCfg = inBodyCtx
            ? getDissectionForSystem(curMode, openBodyWindowRef.current)
            : {
                skelWindow: "none" as const,
                muscleProfile:
                  curMode === "muscles" && showBonesUnderMusclesRef.current
                    ? ("thorax_abdomen_neck" as const)
                    : ("none" as const),
              };
          musc.root.visible =
            curMode === "muscles" || (inBodyCtx && showContextMusclesRef.current);
          musc.setExplode(curMode === "muscles" ? explodeAmountRef.current : 0);
          musc.setOffsetX(extractedCtx ? -0.36 : 0);
          const sel = selectedRef.current;
          const hov = hoveredRef.current;
          musc.setSelectionState({
            selected:
              sel?.mode === "muscles"
                ? { muscleId: sel.id, side: sel.side, meshName: sel.meshName }
                : null,
            hovered:
              hov?.mode === "muscles"
                ? { muscleId: hov.id, side: hov.side, meshName: hov.meshName }
                : null,
            activeRegion: curMode === "muscles" ? muscleRegionRef.current : "all",
            xRayOthers: curMode === "muscles" ? xRayOthersRef.current : false,
            translucentSkin: false,
            dissectProfile: dissectCfg.muscleProfile,
            contextTone: curMode !== "muscles",
          });
          scene.add(musc.root);
          musclesRef.current = musc;
          if (!isSoftwareGl) renderer.compile(scene, camera);
          setMusclesLoaded(true);
          setMusclesProgress(100);
          requestRender();
        })
        .catch(() => {
          if (!disposed) {
            musclesLoading = false;
            setMusclesLoadError("تعذّر تحميل ملف نموذج الجهاز العضلي ثلاثي الأبعاد (muscles.glb).");
          }
        });
    };

    let nervousLoading = false;
    const ensureNervous = () => {
      if (nervousRef.current || nervousLoading) return;
      nervousLoading = true;
      setNervousLoadError(null);
      setNervousProgress(0);
      void loadHumanNervousSystem((ratio) => {
        if (!disposed) setNervousProgress(Math.round(ratio * 100));
      })
        .then((nerv) => {
          if (disposed) {
            nerv.dispose();
            return;
          }
          nerv.root.visible = systemModeRef.current === "nervous";
          nerv.setLayerVisibility({
            cns: showNervousCnsLayerRef.current,
            cranial: showNervousCranialLayerRef.current,
            peripheral: showNervousPeripheralLayerRef.current,
          });
          nerv.setExplode(explodeAmountRef.current);
          nerv.setOffsetX(
            systemModeRef.current === "nervous" &&
              bodyDissectionModeRef.current === "extracted"
              ? 0.36
              : 0,
          );
          const sel = selectedRef.current;
          const hov = hoveredRef.current;
          nerv.setSelectionState({
            selected:
              sel?.mode === "nervous"
                ? { nerveId: sel.id, side: sel.side, meshName: sel.meshName }
                : null,
            hovered:
              hov?.mode === "nervous"
                ? { nerveId: hov.id, side: hov.side, meshName: hov.meshName }
                : null,
            activeRegion: systemModeRef.current === "nervous" ? nerveRegionRef.current : "all",
            xRayOthers: systemModeRef.current === "nervous" ? xRayOthersRef.current : false,
            translucentCortex: translucentCortexRef.current,
          });
          scene.add(nerv.root);
          nervousRef.current = nerv;
          if (!isSoftwareGl) renderer.compile(scene, camera);
          setNervousLoaded(true);
          setNervousProgress(100);
          requestRender();
        })
        .catch(() => {
          if (!disposed) {
            nervousLoading = false;
            setNervousLoadError(
              "تعذّر تحميل ملفات نموذج الجهاز العصبي ثلاثي الأبعاد (brain / spinal-cord / nerves).",
            );
          }
        });
    };

    let visceralLoadToken = 0;
    let visceralLoadingSys: VisceralSystemId | null = null;
    const ensureVisceral = (sysId: VisceralSystemId) => {
      if (visceralRef.current?.systemId === sysId) return;
      if (visceralLoadingSys === sysId) return;
      visceralLoadingSys = sysId;
      const myToken = ++visceralLoadToken;

      if (visceralRef.current) {
        scene.remove(visceralRef.current.root);
        visceralRef.current.dispose();
        visceralRef.current = null;
      }

      setVisceralLoaded(false);
      setVisceralLoadError(null);
      setVisceralProgress(0);

      void loadVisceralSystem(sysId, (ratio) => {
        if (!disposed && myToken === visceralLoadToken) {
          setVisceralProgress(Math.round(ratio * 100));
        }
      })
        .then((vCtrl) => {
          if (disposed || myToken !== visceralLoadToken || systemModeRef.current !== sysId) {
            vCtrl.dispose();
            return;
          }
          visceralLoadingSys = null;
          vCtrl.root.visible = systemModeRef.current === sysId;
          vCtrl.setExplode(explodeAmountRef.current);
          vCtrl.setOffsetX(
            supportsInBodyContext(sysId) &&
              bodyDissectionModeRef.current === "extracted"
              ? 0.36
              : 0,
          );
          const sel = selectedRef.current;
          const hov = hoveredRef.current;
          vCtrl.setSelectionState({
            selected:
              sel?.mode === sysId
                ? {
                    visceralId: sel.id,
                    systemId: sysId,
                    side: sel.side,
                    meshName: sel.meshName,
                  }
                : null,
            hovered:
              hov?.mode === sysId
                ? {
                    visceralId: hov.id,
                    systemId: sysId,
                    side: hov.side,
                    meshName: hov.meshName,
                  }
                : null,
            activeRegion: visceralRegionRef.current,
            xRayOthers: xRayOthersRef.current,
          });
          scene.add(vCtrl.root);
          visceralRef.current = vCtrl;
          if (!isSoftwareGl) renderer.compile(scene, camera);
          setVisceralLoaded(true);
          setVisceralProgress(100);
          requestRender();
        })
        .catch(() => {
          if (!disposed && myToken === visceralLoadToken) {
            visceralLoadingSys = null;
            setVisceralLoadError(
              `تعذّر تحميل المجسم التشريحي ثلاثي الأبعاد لـ ${VISCERAL_SYSTEM_META[sysId].titleAr}.`,
            );
          }
        });
    };

    ensureSkeletonRef.current = ensureSkeleton;
    ensureMusclesRef.current = ensureMuscles;
    ensureNervousRef.current = ensureNervous;
    ensureVisceralRef.current = ensureVisceral;

    if (systemModeRef.current === "muscles") {
      ensureMuscles();
    } else if (systemModeRef.current === "nervous") {
      ensureNervous();
    } else {
      ensureSkeleton();
    }
    if (
      supportsInBodyContext(systemModeRef.current) &&
      bodyDissectionModeRef.current !== "isolated"
    ) {
      if (showContextSkeletonRef.current) ensureSkeleton();
      if (showContextMusclesRef.current) ensureMuscles();
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNDC = new THREE.Vector2();

    let rafId = 0;
    let swTimerId = 0;
    let lastTime = performance.now();
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    const prevCamPos = new THREE.Vector3();
    const prevCtrlTgt = new THREE.Vector3();

    const afterDrawAsync = (cb: () => void) => {
      if (!isSoftwareGl) {
        cb();
        return;
      }
      const gl2 = gl as WebGL2RenderingContext;
      const sync = gl2.fenceSync?.(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync || !gl2.getSyncParameter) {
        swTimerId = window.setTimeout(cb, 80);
        return;
      }
      gl2.flush();
      const poll = () => {
        if (disposed) return;
        const state = gl2.getSyncParameter(sync, gl2.SYNC_STATUS);
        if (state === gl2.UNSIGNALED) {
          swTimerId = window.setTimeout(poll, 5);
        } else {
          gl2.deleteSync(sync);
          swTimerId = window.setTimeout(cb, 80);
        }
      };
      swTimerId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      rafId = 0;
      if (disposed) return;
      renderDirty = false;

      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let needsMore = false;

      if (flightRef.current.active) {
        const lambda = isSoftwareGl ? 24 : 11;
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          flightRef.current.targetPos.x,
          lambda,
          dt,
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          flightRef.current.targetPos.y,
          lambda,
          dt,
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          flightRef.current.targetPos.z,
          lambda,
          dt,
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          flightRef.current.targetLook.x,
          lambda,
          dt,
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          flightRef.current.targetLook.y,
          lambda,
          dt,
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          flightRef.current.targetLook.z,
          lambda,
          dt,
        );

        const posDist = camera.position.distanceTo(flightRef.current.targetPos);
        const lookDist = controls.target.distanceTo(flightRef.current.targetLook);
        if (posDist < 0.004 && lookDist < 0.004) {
          camera.position.copy(flightRef.current.targetPos);
          controls.target.copy(flightRef.current.targetLook);
          flightRef.current.active = false;
        } else {
          needsMore = true;
        }
      }

      prevCamPos.copy(camera.position);
      prevCtrlTgt.copy(controls.target);
      const ctrlActive = controls.update();
      if (
        ctrlActive &&
        (prevCamPos.distanceToSquared(camera.position) > 1e-7 ||
          prevCtrlTgt.distanceToSquared(controls.target) > 1e-7)
      ) {
        needsMore = true;
      }

      renderer.render(scene, camera);
      syncAtlasCalloutsRef.current();

      afterDrawAsync(() => {
        if (disposed) return;
        renderBusy = false;
        if (needsMore || renderDirty) {
          requestRender();
        }
      });
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };
    requestRenderRef.current = requestRender;

    let isOrbitActive = false;
    const onControlStart = () => {
      isOrbitActive = true;
      flightRef.current.active = false;
    };
    const onControlEnd = () => {
      isOrbitActive = false;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener("start", onControlStart);
    controls.addEventListener("end", onControlEnd);
    controls.addEventListener("change", onControlChange);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(1, Math.floor(entry.contentRect.width));
        const h = Math.max(1, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    let downPos = { x: 0, y: 0 };
    let isDragging = false;
    let lastHoverCheck = 0;

    const castSelectionAtXY = (
      clientX: number,
      clientY: number,
      rect: DOMRect,
      targets: THREE.Mesh[],
      mode: AnatomySystemMode,
    ): ActiveSelection | null => {
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);

      // Non-recursive flat raycast against pre-collected meshes!
      const hits = raycaster.intersectObjects(targets, false);

      for (const hit of hits) {
        if (mode === "skeleton") {
          const side = (hit.object.userData?.side as AnatomicalSide | undefined) ?? "midline";
          const boneId = hit.object.userData?.boneId as string | undefined;
          if (boneId && BONE_BY_ID[boneId]) {
            return {
              mode: "skeleton",
              id: boneId,
              side,
              meshName: hit.object.userData?.meshName as string | undefined,
              meshNameAr: hit.object.userData?.nameAr as string | undefined,
              meshNameEn: hit.object.userData?.nameEn as string | undefined,
              fmaId: hit.object.userData?.fmaId as string | undefined,
            };
          }
        } else if (mode === "muscles") {
          const muscleId = hit.object.userData?.muscleId as string | undefined;
          if (muscleId && MUSCLE_BY_ID[muscleId]) {
            const bilateral = Boolean(hit.object.userData?.bilateral);
            const muscleSide: AnatomicalSide = !bilateral
              ? "midline"
              : hit.point.x > 0.015
                ? "left"
                : hit.point.x < -0.015
                  ? "right"
                  : "midline";
            return {
              mode: "muscles",
              id: muscleId,
              side: muscleSide,
              meshName: hit.object.userData?.meshName as string | undefined,
              meshNameAr: hit.object.userData?.nameAr as string | undefined,
              meshNameEn: hit.object.userData?.nameEn as string | undefined,
              fmaId: hit.object.userData?.fmaId as string | undefined,
            };
          }
        } else if (mode === "nervous") {
          const nerveId = hit.object.userData?.nerveId as string | undefined;
          if (nerveId && NERVE_BY_ID[nerveId]) {
            const fixedSide = hit.object.userData?.fixedSide as AnatomicalSide | undefined;
            const bilateral = Boolean(hit.object.userData?.bilateral);
            const nerveSide: AnatomicalSide = fixedSide
              ? fixedSide
              : !bilateral
                ? "midline"
                : hit.point.x > 0.015
                  ? "left"
                  : hit.point.x < -0.015
                    ? "right"
                    : "midline";
            return {
              mode: "nervous",
              id: nerveId,
              side: nerveSide,
              meshName: hit.object.userData?.meshName as string | undefined,
              meshNameAr: hit.object.userData?.nameAr as string | undefined,
              meshNameEn: hit.object.userData?.nameEn as string | undefined,
              fmaId: hit.object.userData?.fmaId as string | undefined,
            };
          }
        } else if (isVisceralMode(mode)) {
          const visceralId = hit.object.userData?.visceralId as string | undefined;
          if (visceralId && VISCERAL_BY_ID[visceralId]) {
            const fixedSide = hit.object.userData?.fixedSide as AnatomicalSide | undefined;
            const bilateral = Boolean(hit.object.userData?.bilateral);
            const vSide: AnatomicalSide = fixedSide
              ? fixedSide
              : !bilateral
                ? "midline"
                : hit.point.x > 0.015
                  ? "left"
                  : hit.point.x < -0.015
                    ? "right"
                    : "midline";
            return {
              mode,
              id: visceralId,
              side: vSide,
              meshName: hit.object.userData?.meshName as string | undefined,
              meshNameAr: hit.object.userData?.nameAr as string | undefined,
              meshNameEn: hit.object.userData?.nameEn as string | undefined,
              fmaId: hit.object.userData?.fmaId as string | undefined,
            };
          }
        }
      }
      return null;
    };

    const pickAtClientXY = (
      clientX: number,
      clientY: number,
      allowFuzzyForThinNerves = false,
    ): ActiveSelection | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;

      const mode = systemModeRef.current;
      const targets =
        mode === "muscles"
          ? musclesRef.current?.getRaycastMeshes() ?? []
          : mode === "nervous"
            ? nervousRef.current?.getRaycastMeshes() ?? []
            : isVisceralMode(mode)
              ? visceralRef.current?.getRaycastMeshes() ?? []
              : skeletonRef.current?.getRaycastMeshes() ?? [];
      if (targets.length === 0) return null;

      const exact = castSelectionAtXY(clientX, clientY, rect, targets, mode);
      if (exact) return exact;

      // Thin cranial/peripheral nerves & distal vessels benefit from a small touch tolerance ring
      if (
        allowFuzzyForThinNerves &&
        (mode === "nervous" || mode === "cardiovascular" || mode === "lymphatic")
      ) {
        const offsets = [
          [6, 0],
          [-6, 0],
          [0, 6],
          [0, -6],
          [11, 11],
          [-11, -11],
        ];
        for (const [dx, dy] of offsets) {
          const nearHit = castSelectionAtXY(clientX + dx, clientY + dy, rect, targets, mode);
          if (nearHit) return nearHit;
        }
      }

      return null;
    };

    const applyHoverVisuals = (hit: ActiveSelection | null) => {
      const sel = selectedRef.current;
      const curMode = systemModeRef.current;
      const inBodyCtx =
        supportsInBodyContext(curMode) && bodyDissectionModeRef.current !== "isolated";
      const dissectCfg = inBodyCtx
        ? getDissectionForSystem(curMode, openBodyWindowRef.current)
        : {
            skelWindow: "none" as const,
            muscleProfile:
              curMode === "muscles" && showBonesUnderMusclesRef.current
                ? ("thorax_abdomen_neck" as const)
                : ("none" as const),
          };
      if (curMode === "skeleton") {
        skeletonRef.current?.setSelectionState({
          selected:
            sel?.mode === "skeleton"
              ? { boneId: sel.id, side: sel.side, meshName: sel.meshName }
              : null,
          hovered:
            hit?.mode === "skeleton"
              ? { boneId: hit.id, side: hit.side, meshName: hit.meshName }
              : null,
          activeRegion: boneRegionRef.current,
          xRayOthers: xRayOthersRef.current,
          dissectWindow: "none",
          contextTone: false,
        });
      } else if (curMode === "muscles") {
        musclesRef.current?.setSelectionState({
          selected:
            sel?.mode === "muscles"
              ? { muscleId: sel.id, side: sel.side, meshName: sel.meshName }
              : null,
          hovered:
            hit?.mode === "muscles"
              ? { muscleId: hit.id, side: hit.side, meshName: hit.meshName }
              : null,
          activeRegion: muscleRegionRef.current,
          xRayOthers: xRayOthersRef.current,
          translucentSkin: false,
          dissectProfile: dissectCfg.muscleProfile,
          contextTone: false,
        });
      } else if (curMode === "nervous") {
        nervousRef.current?.setSelectionState({
          selected:
            sel?.mode === "nervous"
              ? { nerveId: sel.id, side: sel.side, meshName: sel.meshName }
              : null,
          hovered:
            hit?.mode === "nervous"
              ? { nerveId: hit.id, side: hit.side, meshName: hit.meshName }
              : null,
          activeRegion: nerveRegionRef.current,
          xRayOthers: xRayOthersRef.current,
          translucentCortex: translucentCortexRef.current,
        });
      } else if (isVisceralMode(curMode)) {
        visceralRef.current?.setSelectionState({
          selected:
            sel?.mode === curMode
              ? { visceralId: sel.id, systemId: curMode, side: sel.side, meshName: sel.meshName }
              : null,
          hovered:
            hit?.mode === curMode
              ? { visceralId: hit.id, systemId: curMode, side: hit.side, meshName: hit.meshName }
              : null,
          activeRegion: visceralRegionRef.current,
          xRayOthers: xRayOthersRef.current,
        });
      }
      requestRender();
    };

    const updateTooltipDOM = (hit: ActiveSelection | null, clientX: number, clientY: number) => {
      const el = tooltipElRef.current;
      if (!el) return;
      if (!hit || hideHudRef.current) {
        el.style.display = "none";
        return;
      }
      const rec =
        hit.mode === "skeleton"
          ? BONE_BY_ID[hit.id]
          : hit.mode === "muscles"
            ? MUSCLE_BY_ID[hit.id]
            : hit.mode === "nervous"
              ? NERVE_BY_ID[hit.id]
              : VISCERAL_BY_ID[hit.id];
      if (!rec) {
        el.style.display = "none";
        return;
      }
      if (tooltipTitleRef.current) {
        tooltipTitleRef.current.textContent = hit.meshNameAr ?? rec.nameAr;
      }
      if (tooltipSubRef.current) {
        tooltipSubRef.current.textContent = hit.meshName
          ? `${hit.meshNameEn ?? rec.nameEn} · [${hit.meshName}]`
          : `${rec.nameEn} · ${rec.nameLatin}`;
      }
      const tx = Math.min(window.innerWidth - 240, clientX + 14);
      const minTop = window.innerWidth < 640 ? 108 : 68;
      const ty = Math.max(minTop, clientY - 44);
      el.style.display = "block";
      el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    };

    const positionTooltipImperatively = (clientX: number, clientY: number) => {
      tooltipPosRef.current.x = clientX;
      tooltipPosRef.current.y = clientY;
      const el = tooltipElRef.current;
      if (el && hoveredRef.current && !hideHudRef.current) {
        const tx = Math.min(window.innerWidth - 240, clientX + 14);
        const minTop = window.innerWidth < 640 ? 108 : 68;
        const ty = Math.max(minTop, clientY - 44);
        el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
      isDragging = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (
        isDragging ||
        isOrbitActive ||
        e.buttons !== 0 ||
        flightRef.current.active ||
        isSoftwareGl ||
        e.pointerType === "touch"
      ) {
        return;
      }

      if (hoveredRef.current) {
        positionTooltipImperatively(e.clientX, e.clientY);
      }

      const now = performance.now();
      if (now - lastHoverCheck < 75) return;
      lastHoverCheck = now;

      const hit = pickAtClientXY(e.clientX, e.clientY);
      const prev = hoveredRef.current;
      if (
        (hit?.id ?? null) !== (prev?.id ?? null) ||
        (hit?.side ?? null) !== (prev?.side ?? null) ||
        (hit?.meshName ?? null) !== (prev?.meshName ?? null) ||
        (hit?.mode ?? null) !== (prev?.mode ?? null)
      ) {
        hoveredRef.current = hit;
        tooltipPosRef.current.x = e.clientX;
        tooltipPosRef.current.y = e.clientY;
        updateTooltipDOM(hit, e.clientX, e.clientY);
        applyHoverVisuals(hit);
        renderer.domElement.style.cursor = hit ? "pointer" : "grab";
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return;

      const hit = pickAtClientXY(e.clientX, e.clientY, true);
      if (!hit) return;

      const quizState = quizRef.current;
      if (quizState.active && quizState.targetId) {
        const isCorrect = hit.id === quizState.targetId;
        setSelected(hit);

        const targetName =
          hit.mode === "skeleton"
            ? BONE_BY_ID[quizState.targetId]
            : hit.mode === "muscles"
              ? MUSCLE_BY_ID[quizState.targetId]
              : hit.mode === "nervous"
                ? NERVE_BY_ID[quizState.targetId]
                : VISCERAL_BY_ID[quizState.targetId];
        const pickedName =
          hit.mode === "skeleton"
            ? BONE_BY_ID[hit.id]
            : hit.mode === "muscles"
              ? MUSCLE_BY_ID[hit.id]
              : hit.mode === "nervous"
                ? NERVE_BY_ID[hit.id]
                : VISCERAL_BY_ID[hit.id];

        if (isCorrect && targetName) {
          setQuizScore((s) => ({
            correct: s.correct + 1,
            attempts: s.attempts + 1,
            streak: s.streak + 1,
          }));
          setQuizFeedback({
            status: "correct",
            message: `أحسنت! ${targetName.nameAr} (${targetName.nameEn})`,
          });
          focusTarget(hit);
        } else if (targetName) {
          setQuizScore((s) => ({ ...s, attempts: s.attempts + 1, streak: 0 }));
          setQuizFeedback({
            status: "wrong",
            message: `نقرت على: ${pickedName?.nameAr ?? hit.id} — المطلوب: ${targetName.nameAr}`,
          });
        }
        return;
      }

      setSelected(hit);
      setInfoWindowOpen(true);
      setSheetExpanded(true);
      setActiveToolPanel("none");
      setSearchOpen(false);
      focusTarget(hit);
    };

    const onPointerLeave = () => {
      isDragging = false;
      if (hoveredRef.current) {
        hoveredRef.current = null;
        updateTooltipDOM(null, 0, 0);
        applyHoverVisuals(null);
      }
      renderer.domElement.style.cursor = "grab";
    };

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      renderBusy = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (swTimerId) {
        window.clearTimeout(swTimerId);
        swTimerId = 0;
      }
    };

    const onContextRestored = () => {
      requestRender();
    };

    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    requestRender();

    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      if (swTimerId) window.clearTimeout(swTimerId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", onControlStart);
      controls.removeEventListener("end", onControlEnd);
      controls.removeEventListener("change", onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);

      skeletonRef.current?.dispose();
      musclesRef.current?.dispose();
      nervousRef.current?.dispose();
      visceralRef.current?.dispose();
      shadowTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      pedestalRingGeo.dispose();
      pedestalRingMat.dispose();
      envRT.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
      skeletonRef.current = null;
      musclesRef.current = null;
      nervousRef.current = null;
      visceralRef.current = null;
      controlsRef.current = null;
      cameraRef.current = null;
      pedestalRingMatRef.current = null;
    };
  }, [focusTarget]);

  // Sync Scene Background Theme (Clinical Alabaster vs Surgical Obsidian)
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    scene.background = new THREE.Color(atlasLightTheme ? "#eef2f6" : "#0a0f17");
    if (pedestalRingMatRef.current) {
      pedestalRingMatRef.current.color.set(atlasLightTheme ? "#64748b" : "#2dd4bf");
      pedestalRingMatRef.current.opacity = atlasLightTheme ? 0.22 : 0.18;
    }
    requestRenderRef.current();
  }, [atlasLightTheme]);

  // Trigger overlay projection whenever atlas labels toggle on
  useEffect(() => {
    if (showAtlasLabels) {
      requestRenderRef.current();
      window.setTimeout(() => syncAtlasCalloutsRef.current(), 20);
    }
  }, [showAtlasLabels, systemMode, hideHud]);

  // Sync URL ?system= & ?bone= or ?muscle= or ?nerve= (visceral systems locked as Coming Soon)
  useEffect(() => {
    const sysParam = searchParams.get("system");
    const boneParam = searchParams.get("bone");
    const muscleParam = searchParams.get("muscle");
    const nerveParam = searchParams.get("nerve");
    const organParam = searchParams.get("organ");
    if (nerveParam && NERVE_BY_ID[nerveParam]) {
      setSystemMode("nervous");
      const target: ActiveSelection = {
        mode: "nervous",
        id: nerveParam,
        side: NERVE_BY_ID[nerveParam].paired ? "left" : "midline",
      };
      setSelected(target);
      setInfoWindowOpen(true);
      window.setTimeout(() => focusTarget(target), 100);
    } else if (muscleParam && MUSCLE_BY_ID[muscleParam]) {
      setSystemMode("muscles");
      const target: ActiveSelection = {
        mode: "muscles",
        id: muscleParam,
        side: MUSCLE_BY_ID[muscleParam].paired ? "left" : "midline",
      };
      setSelected(target);
      setInfoWindowOpen(true);
      window.setTimeout(() => focusTarget(target), 100);
    } else if (boneParam && BONE_BY_ID[boneParam]) {
      setSystemMode("skeleton");
      const target: ActiveSelection = {
        mode: "skeleton",
        id: boneParam,
        side: BONE_BY_ID[boneParam].paired ? "left" : "midline",
      };
      setSelected(target);
      setInfoWindowOpen(true);
      window.setTimeout(() => focusTarget(target), 100);
    } else if (sysParam === "nervous") {
      setSystemMode("nervous");
    } else if (sysParam === "muscles") {
      setSystemMode("muscles");
    } else if (isDev && isVisceralMode(sysParam)) {
      setSystemMode(sysParam);
    } else if (sysParam === "skeleton" || organParam || isVisceralMode(sysParam)) {
      setSystemMode("skeleton");
    }
  }, [focusTarget, isDev, searchParams]);

  // Sync model visibility, full-body solid dissection context, extraction offset & highlights
  useEffect(() => {
    const visceralMode = isVisceralMode(systemMode);
    const inBodySupported = supportsInBodyContext(systemMode);
    const inBodyCtx = inBodySupported && bodyDissectionMode !== "isolated";
    const extractedCtx = inBodySupported && bodyDissectionMode === "extracted";
    const dissectCfg = inBodyCtx
      ? getDissectionForSystem(systemMode, openBodyWindow)
      : {
          skelWindow: "none" as const,
          muscleProfile:
            systemMode === "muscles" && showBonesUnderMuscles
              ? ("thorax_abdomen_neck" as const)
              : ("none" as const),
        };

    const showSkel =
      systemMode === "skeleton" ||
      (systemMode === "muscles" && showBonesUnderMuscles) ||
      (inBodyCtx && showContextSkeleton);
    const showMusc =
      systemMode === "muscles" || (inBodyCtx && showContextMuscles);
    const showNerv = systemMode === "nervous";

    if (showSkel && !skeletonRef.current) {
      ensureSkeletonRef.current();
    }
    if (showMusc && !musclesRef.current) {
      ensureMusclesRef.current();
    }
    if (showNerv && !nervousRef.current) {
      ensureNervousRef.current();
    }

    const bodyOffsetX = extractedCtx ? -0.36 : 0;
    const systemOffsetX = extractedCtx ? 0.36 : 0;

    const scene = sceneRef.current;
    if (visceralMode && scene) {
      if (!visceralRef.current || visceralRef.current.systemId !== systemMode) {
        ensureVisceralRef.current(systemMode);
      } else {
        visceralRef.current.root.visible = true;
        visceralRef.current.setOffsetX(systemOffsetX);
        visceralRef.current.setSelectionState({
          selected:
            selected?.mode === systemMode
              ? {
                  visceralId: selected.id,
                  systemId: systemMode,
                  side: selected.side,
                  meshName: selected.meshName,
                }
              : null,
          hovered:
            hoveredRef.current?.mode === systemMode
              ? {
                  visceralId: hoveredRef.current.id,
                  systemId: systemMode,
                  side: hoveredRef.current.side,
                  meshName: hoveredRef.current.meshName,
                }
              : null,
          activeRegion: visceralRegion,
          xRayOthers,
        });
      }
    } else if (visceralRef.current) {
      if (scene) scene.remove(visceralRef.current.root);
      visceralRef.current.dispose();
      visceralRef.current = null;
      setVisceralLoaded(false);
    }

    const skel = skeletonRef.current;
    const musc = musclesRef.current;
    const nerv = nervousRef.current;

    if (skel) {
      skel.root.visible = showSkel;
      skel.setOffsetX(bodyOffsetX);
      skel.setExplode(systemMode === "skeleton" ? explodeAmount : 0);
      skel.setLayerVisibility({
        bones: systemMode === "skeleton" ? showBonesLayer : true,
        cartilage: systemMode === "skeleton" ? showCartilageLayer : true,
      });
      skel.setSelectionState({
        selected:
          selected?.mode === "skeleton"
            ? { boneId: selected.id, side: selected.side, meshName: selected.meshName }
            : null,
        hovered:
          hoveredRef.current?.mode === "skeleton"
            ? {
                boneId: hoveredRef.current.id,
                side: hoveredRef.current.side,
                meshName: hoveredRef.current.meshName,
              }
            : null,
        activeRegion: systemMode === "skeleton" ? boneRegion : "all",
        xRayOthers: systemMode === "skeleton" ? xRayOthers : false,
        translucentAll: false,
        dissectWindow: dissectCfg.skelWindow,
        contextTone: systemMode !== "skeleton",
      });
    }

    if (musc) {
      musc.root.visible = showMusc;
      musc.setOffsetX(bodyOffsetX);
      musc.setExplode(systemMode === "muscles" ? explodeAmount : 0);
      musc.setSelectionState({
        selected:
          selected?.mode === "muscles"
            ? { muscleId: selected.id, side: selected.side, meshName: selected.meshName }
            : null,
        hovered:
          hoveredRef.current?.mode === "muscles"
            ? {
                muscleId: hoveredRef.current.id,
                side: hoveredRef.current.side,
                meshName: hoveredRef.current.meshName,
              }
            : null,
        activeRegion: systemMode === "muscles" ? muscleRegion : "all",
        xRayOthers: systemMode === "muscles" ? xRayOthers : false,
        translucentSkin: false,
        dissectProfile: dissectCfg.muscleProfile,
        contextTone: systemMode !== "muscles",
      });
    }

    if (nerv) {
      nerv.root.visible = showNerv;
      nerv.setOffsetX(systemOffsetX);
      nerv.setLayerVisibility({
        cns: showNervousCnsLayer,
        cranial: showNervousCranialLayer,
        peripheral: showNervousPeripheralLayer,
      });
      nerv.setSelectionState({
        selected:
          selected?.mode === "nervous"
            ? { nerveId: selected.id, side: selected.side, meshName: selected.meshName }
            : null,
        hovered:
          hoveredRef.current?.mode === "nervous"
            ? {
                nerveId: hoveredRef.current.id,
                side: hoveredRef.current.side,
                meshName: hoveredRef.current.meshName,
              }
            : null,
        activeRegion: nerveRegion,
        xRayOthers,
        translucentCortex,
      });
    }

    requestRenderRef.current();
  }, [
    systemMode,
    skeletonLoaded,
    musclesLoaded,
    nervousLoaded,
    visceralLoaded,
    showBonesLayer,
    showCartilageLayer,
    showNervousCnsLayer,
    showNervousCranialLayer,
    showNervousPeripheralLayer,
    translucentCortex,
    bodyDissectionMode,
    showContextMuscles,
    showContextSkeleton,
    openBodyWindow,
    selected,
    boneRegion,
    muscleRegion,
    nerveRegion,
    visceralRegion,
    xRayOthers,
    showBonesUnderMuscles,
    explodeAmount,
  ]);

  // Sync explode slider (only explode background body when inspecting skeleton/muscles directly)
  useEffect(() => {
    if (systemModeRef.current === "skeleton") {
      skeletonRef.current?.setExplode(explodeAmount);
    }
    if (systemModeRef.current === "muscles") {
      musclesRef.current?.setExplode(explodeAmount);
    }
    nervousRef.current?.setExplode(explodeAmount);
    visceralRef.current?.setExplode(explodeAmount);
    requestRenderRef.current();
  }, [explodeAmount]);

  const activeAtlasAnchors: AtlasCalloutAnchor[] = useMemo(() => {
    if (systemMode === "skeleton") {
      return skeletonRef.current?.getAtlasAnchors() ?? [];
    }
    if (systemMode === "muscles") {
      return musclesRef.current?.getAtlasAnchors() ?? [];
    }
    if (systemMode === "nervous") {
      return nervousRef.current?.getAtlasAnchors() ?? [];
    }
    return visceralRef.current?.getAtlasAnchors() ?? [];
    // Re-read after mount/render when mode or GLB load changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [systemMode, showAtlasLabels, skeletonLoaded, musclesLoaded, nervousLoaded, visceralLoaded]);

  const userAppLang = (prefs.uiLang || "ar").trim().toLowerCase();
  const effectiveExplainLang = resolveEffectiveTargetLang(
    explainLangMode,
    userAppLang,
  );
  const translateTargetLang =
    effectiveExplainLang === "ar"
      ? "ar"
      : effectiveExplainLang === "both"
        ? userAppLang && userAppLang !== "ar"
          ? userAppLang.startsWith("en-")
            ? "en"
            : userAppLang
          : "en"
        : effectiveExplainLang;
  const [dynamicUiLabels, setDynamicUiLabels] = useState<AnatomyUiLabels>(() =>
    getAnatomyUiLabels(effectiveExplainLang),
  );
  useEffect(() => {
    let cancelled = false;
    setDynamicUiLabels(getAnatomyUiLabels(effectiveExplainLang));
    if (
      effectiveExplainLang !== "ar" &&
      effectiveExplainLang !== "both" &&
      effectiveExplainLang !== "en" &&
      !effectiveExplainLang.startsWith("en-")
    ) {
      void loadLocalizedAnatomyLabels(effectiveExplainLang).then((next) => {
        if (!cancelled) setDynamicUiLabels(next);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [effectiveExplainLang]);
  const uiLabels = dynamicUiLabels;
  const explanationRtl = isRtlLang(effectiveExplainLang);
  const activeLangBadge = getLangDisplayBadge(userAppLang);

  const handleChangeExplainLang = (mode: ExplainLangMode) => {
    setExplainLangMode(mode);
    try {
      localStorage.setItem("nearfa-anatomy-explain-lang", mode);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    if (!selected || translateTargetLang === "ar") {
      setTranslatedDict({});
      setTranslatingExplain(false);
      return;
    }

    const easyFields: Record<string, string> = {};
    const uniFields: Record<string, string> = {};

    if (selected.mode === "skeleton" && selectedBone) {
      easyFields.sum = selectedBone.summaryAr;
      easyFields.cls = selectedBone.classificationAr;
      easyFields.art = selectedBone.articulationsAr.join(" · ");
      easyFields.clin = selectedBone.clinicalNotesAr;
      if (selectedBone.countNoteAr) easyFields.cntNote = selectedBone.countNoteAr;

      if (dossierView === "university") {
        if (selectedBoneOxford) {
          uniFields.oxArch = selectedBoneOxford.structuralArchitectureAr;
          uniFields.oxBio = selectedBoneOxford.biomechanicsAr;
          uniFields.oxEmb = selectedBoneOxford.embryologyOriginAr;
          uniFields.oxPearls = selectedBoneOxford.examPearlsAr.join("\n");
        }
        if (selectedBoneUni) {
          uniFields.uParts = selectedBoneUni.osteologyPartsAr.join("\n");
          uniFields.uPos = selectedBoneUni.anatomicalPositionAndSideAr;
          uniFields.uOrig = selectedBoneUni.musclesAndLigamentsAr.origins.join("\n");
          uniFields.uIns = selectedBoneUni.musclesAndLigamentsAr.insertions.join("\n");
          uniFields.uLig = selectedBoneUni.musclesAndLigamentsAr.ligaments.join("\n");
          uniFields.uArt = selectedBoneUni.neurovascularAr.arteries.join("\n");
          uniFields.uNerv = selectedBoneUni.neurovascularAr.nerves.join("\n");
          uniFields.uOss = selectedBoneUni.ossificationAr;
          uniFields.uClin = selectedBoneUni.advancedClinicalAr.join("\n");
        }
      }
    } else if (selected.mode === "muscles" && selectedMuscle) {
      easyFields.sum = selectedMuscle.summaryAr;
      easyFields.orig = selectedMuscle.originAr;
      easyFields.ins = selectedMuscle.insertionAr;
      easyFields.inn = selectedMuscle.innervationEnAr;
      easyFields.act = selectedMuscle.actionAr;
      easyFields.clin = selectedMuscle.clinicalNotesAr;

      if (dossierView === "university" && selectedMuscleUni) {
        uniFields.mArch = selectedMuscleUni.architectureAndFiberTypeAr;
        uniFields.mBio = selectedMuscleUni.biomechanicsAndLeverAr;
        uniFields.mEmb = selectedMuscleUni.embryologyMyotomeAr;
        uniFields.mPearls = selectedMuscleUni.examPearlsAr.join("\n");
        uniFields.mOrig = selectedMuscleUni.originExactAr;
        uniFields.mIns = selectedMuscleUni.insertionExactAr;
        uniFields.mRel = selectedMuscleUni.relationsAr;
        uniFields.mAct = selectedMuscleUni.primaryActionsAr;
        uniFields.mSyn = selectedMuscleUni.synergistsAndAntagonistsAr;
        uniFields.mTest = selectedMuscleUni.functionalTestAr;
        uniFields.mInn = selectedMuscleUni.motorInnervationAr;
        uniFields.mMyo = selectedMuscleUni.myotomeAndReflexAr;
        uniFields.mArt = selectedMuscleUni.arterialSupplyAr;
        uniFields.mVen = selectedMuscleUni.venousLymphaticAr;
        uniFields.mCore = selectedMuscleUni.clinicalCoreAr;
        uniFields.mClin = selectedMuscleUni.clinicalSyndromesAr.join("\n");
      }
    } else if (selected.mode === "nervous" && selectedNerve) {
      easyFields.sum = selectedNerve.summaryAr;
      easyFields.div = selectedNerve.divisionAr;
      if (selectedNerveUni) {
        easyFields.orig = selectedNerveUni.originAndRootsAr;
        easyFields.course = selectedNerveUni.courseAndForaminaAr;
        easyFields.branches = selectedNerveUni.branchesAndTargetsAr;
        easyFields.blood = selectedNerveUni.arterialSupplyAr;
        easyFields.clin = selectedNerveUni.clinicalCoreAr;

        if (dossierView === "university") {
          uniFields.nArch = selectedNerveUni.overviewAndArchitectureAr;
          uniFields.nPath = selectedNerveUni.pathwaysAndTractsAr;
          uniFields.nEmb = selectedNerveUni.embryologyNeuralTubeAr;
          uniFields.nPearls = selectedNerveUni.examPearlsAr.join("\n");
          uniFields.nMod = selectedNerveUni.modalitiesAndReflexesAr;
          uniFields.nExam = selectedNerveUni.bedsideNeuroExamAr;
          uniFields.nVen = selectedNerveUni.venousCsfDrainageAr;
          uniFields.nClin = selectedNerveUni.clinicalSyndromesAr.join("\n");
        }
      }
    } else if (isVisceralMode(selected.mode) && selectedVisceral) {
      easyFields.sum = selectedVisceral.summaryAr;
      easyFields.vLvl = selectedVisceral.anatomicalLevelAr;
      easyFields.vFunc = selectedVisceral.primaryFunctionAr;
      easyFields.vSup = selectedVisceral.keyRelationsOrSupplyAr;
      easyFields.clin = selectedVisceral.clinicalNotesAr;

      if (dossierView === "university" && selectedVisceralUni) {
        uniFields.vArch = selectedVisceralUni.overviewAndHistologyAr;
        uniFields.vPhys = selectedVisceralUni.physiologyAndRegulationAr;
        uniFields.vEmb = selectedVisceralUni.embryologyAr;
        uniFields.vRel = selectedVisceralUni.anatomicalRelationsAr;
        uniFields.vArt = selectedVisceralUni.arterialSupplyAr;
        uniFields.vVen = selectedVisceralUni.venousLymphaticAr;
        uniFields.vInn = selectedVisceralUni.innervationAr;
        uniFields.vExam = selectedVisceralUni.bedsideExamAr;
        uniFields.vCore = selectedVisceralUni.clinicalCoreAr;
        uniFields.vClin = selectedVisceralUni.clinicalSyndromesAr.join("\n");
        uniFields.vPearls = selectedVisceralUni.examPearlsAr.join("\n");
      }
    }

    const fieldsToTranslate =
      dossierView === "university" ? { ...easyFields, ...uniFields } : easyFields;
    const cacheKey = `${selected.mode}:${selected.id}:${selected.meshName || "base"}:${translateTargetLang}`;

    const cached = getCachedAnatomyTranslation(cacheKey);
    if (cached) {
      setTranslatedDict(cached);
    } else {
      setTranslatedDict({});
    }

    const missingCount = Object.entries(fieldsToTranslate).filter(
      ([k, v]) => v.trim().length > 0 && !cached?.[k],
    ).length;

    if (missingCount === 0) {
      setTranslatingExplain(false);
      return;
    }

    let cancelled = false;
    setTranslatingExplain(true);

    void translateAnatomyFieldsBatch(cacheKey, fieldsToTranslate, translateTargetLang)
      .then((res) => {
        if (!cancelled) {
          setTranslatedDict(res);
          setTranslatingExplain(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTranslatingExplain(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    selected,
    selectedBone,
    selectedBoneOxford,
    selectedBoneUni,
    selectedMuscle,
    selectedMuscleUni,
    selectedNerve,
    selectedNerveUni,
    selectedVisceral,
    selectedVisceralUni,
    dossierView,
    translateTargetLang,
    translateRetryTick,
  ]);

  const getDefaultCameraForState = (
    mode: AnatomySystemMode,
    dissectMode: BodyDissectionMode,
  ): { pos: [number, number, number]; look: [number, number, number] } =>
    getDefaultCameraForSystemState(mode, dissectMode);

  const handleSetBodyDissectionMode = (nextDissect: BodyDissectionMode) => {
    if (nextDissect === bodyDissectionMode) return;
    bodyDissectionModeRef.current = nextDissect;
    setBodyDissectionMode(nextDissect);
    if (nextDissect === "in_body") {
      setExplodeAmount(0);
    }
    if (!selected) {
      const camCfg = getDefaultCameraForState(systemMode, nextDissect);
      flyToLookAt(camCfg.pos, camCfg.look);
    } else if (nextDissect === "extracted") {
      flyToLookAt([0.0, 0.96, 2.70], [0, 0.92, 0]);
    } else {
      window.setTimeout(() => focusTarget(selected), 40);
    }
    requestRenderRef.current();
  };

  const handleSwitchSystem = (nextMode: AnatomySystemMode) => {
    if ((!isDev && isVisceralMode(nextMode)) || nextMode === systemMode) return;
    systemModeRef.current = nextMode;
    setSystemMode(nextMode);
    setSelected(null);
    setDossierDrawerOpen(false);
    setInfoWindowOpen(true);
    setFullPageOpen(false);
    setDossierView("easy");
    setOpenUniSection("arch");
    hoveredRef.current = null;
    if (tooltipElRef.current) tooltipElRef.current.style.display = "none";
    setSearchOpen(false);
    setSearchQuery("");
    setActiveToolPanel("none");
    setExplodeAmount(0);
    setXRayOthers(false);
    setVisceralRegion("all");
    setSearchParams({ system: nextMode }, { replace: true });
    const camCfg = getDefaultCameraForState(nextMode, bodyDissectionMode);
    flyToLookAt(camCfg.pos, camCfg.look);
    if (quizActive) {
      pickNextQuizTarget(nextMode);
    }
    requestRenderRef.current();
  };

  const handleBoneRegionSelect = (reg: BoneRegionId | "all") => {
    setBoneRegion(reg);
    const preset = SKELETON_REGION_CAMERA[reg];
    flyToLookAt(preset.pos, preset.look);
  };

  const handleMuscleRegionSelect = (reg: MuscleRegionId | "all") => {
    setMuscleRegion(reg);
    const preset = MUSCLE_REGION_CAMERA[reg];
    flyToLookAt(preset.pos, preset.look);
  };

  const handleNerveRegionSelect = (reg: NerveRegionId | "all") => {
    setNerveRegion(reg);
    const preset = NERVE_REGION_CAMERA[reg];
    const xOff = bodyDissectionMode === "extracted" ? 0.36 : 0;
    flyToLookAt(
      [preset.pos[0] + xOff, preset.pos[1], preset.pos[2]],
      [preset.look[0] + xOff, preset.look[1], preset.look[2]],
    );
  };

  const handleVisceralRegionSelect = (reg: string) => {
    setVisceralRegion(reg);
    if (!isVisceralMode(systemMode)) return;
    const meta = VISCERAL_SYSTEM_META[systemMode];
    const preset = meta.regionCameras[reg] ?? meta.defaultCamera;
    const xOff =
      supportsInBodyContext(systemMode) && bodyDissectionMode === "extracted" ? 0.36 : 0;
    flyToLookAt(
      [preset.pos[0] + xOff, preset.pos[1], preset.pos[2]],
      [preset.look[0] + xOff, preset.look[1], preset.look[2]],
    );
  };

  const handleCameraPreset = (preset: CameraPreset) => {
    const xOff =
      supportsInBodyContext(systemMode) && bodyDissectionMode === "extracted"
        ? 0.0
        : 0;
    if (preset === "front") {
      flyToLookAt([0 + xOff, 0.96, 2.38], [0 + xOff, 0.90, 0]);
    } else if (preset === "back") {
      flyToLookAt([0 + xOff, 0.96, -2.38], [0 + xOff, 0.90, 0]);
    } else if (preset === "side") {
      flyToLookAt([2.25, 0.96, 0.15], [0, 0.90, 0]);
    } else if (preset === "head") {
      const hxOff =
        supportsInBodyContext(systemMode) && bodyDissectionMode === "extracted"
          ? 0.36
          : 0;
      flyToLookAt([0.20 + hxOff, 1.68, 0.58], [hxOff, 1.66, 0.01]);
    } else {
      setSelected(null);
      setDossierDrawerOpen(false);
      setBoneRegion("all");
      setMuscleRegion("all");
      setNerveRegion("all");
      setVisceralRegion("all");
      setExplodeAmount(0);
      setXRayOthers(false);
      const camCfg = getDefaultCameraForState(systemMode, bodyDissectionMode);
      flyToLookAt(camCfg.pos, camCfg.look);
    }
  };

  const handleJumpToBone = (bone: BoneRecord) => {
    const target: ActiveSelection = {
      mode: "skeleton",
      id: bone.id,
      side: bone.paired ? "left" : "midline",
    };
    setBoneRegion("all");
    setSelected(target);
    setInfoWindowOpen(true);
    setSheetExpanded(true);
    setSearchOpen(false);
    setSearchQuery("");
    setSearchParams({ bone: bone.id }, { replace: true });
    if (bone.id === "coccyx") {
      toast.info("نموذج BodyParts3D يدمج نهاية العجز والعصعص معاً؛ تم التوجيه إلى العجز.");
    }
    focusTarget(target);
  };

  const handleJumpToMuscle = (muscle: MuscleRecord) => {
    const target: ActiveSelection = {
      mode: "muscles",
      id: muscle.id,
      side: muscle.paired ? "left" : "midline",
    };
    setMuscleRegion("all");
    setSelected(target);
    setInfoWindowOpen(true);
    setSheetExpanded(true);
    setSearchOpen(false);
    setSearchQuery("");
    setSearchParams({ system: "muscles", muscle: muscle.id }, { replace: true });
    focusTarget(target);
  };

  const handleJumpToNerve = (nerve: NerveRecord) => {
    const target: ActiveSelection = {
      mode: "nervous",
      id: nerve.id,
      side: nerve.paired ? "left" : "midline",
    };
    setNerveRegion("all");
    setSelected(target);
    setInfoWindowOpen(true);
    setSheetExpanded(true);
    setSearchOpen(false);
    setSearchQuery("");
    setSearchParams({ system: "nervous", nerve: nerve.id }, { replace: true });
    focusTarget(target);
  };

  const handleJumpToVisceral = (rec: VisceralRecord) => {
    const target: ActiveSelection = {
      mode: rec.system,
      id: rec.id,
      side: rec.paired ? "left" : "midline",
    };
    setVisceralRegion("all");
    setSelected(target);
    setInfoWindowOpen(true);
    setSheetExpanded(true);
    setSearchOpen(false);
    setSearchQuery("");
    setSearchParams({ system: rec.system, organ: rec.id }, { replace: true });
    focusTarget(target);
  };

  const handleAtlasLabelClick = (anchor: AtlasCalloutAnchor) => {
    const meshInfo =
      systemMode === "skeleton" && anchor.meshName
        ? resolveMeshAnatomy(anchor.meshName)
        : systemMode === "muscles" && anchor.meshName
          ? resolveMuscleMeshAnatomy(anchor.meshName)
          : systemMode === "nervous" && anchor.meshName
            ? resolveNerveMeshAnatomy(
                anchor.meshName,
                anchor.meshName === "spinal-cord"
                  ? "spinal_cord"
                  : anchor.meshName.includes("frontal") ||
                      anchor.meshName.includes("parietal") ||
                      anchor.meshName.includes("temporal") ||
                      anchor.meshName.includes("occipital") ||
                      anchor.meshName.includes("hippocampus") ||
                      anchor.meshName.includes("ventricle") ||
                      anchor.meshName.includes("aqueduct") ||
                      anchor.meshName === "cerebellum" ||
                      anchor.meshName === "midbrain" ||
                      anchor.meshName === "pons" ||
                      anchor.meshName === "medulla"
                    ? "brain"
                    : "nerves",
              )
            : null;
    const visceralRec = isVisceralMode(systemMode) ? VISCERAL_BY_ID[anchor.targetId] : undefined;
    const target: ActiveSelection = {
      mode: systemMode,
      id: anchor.targetId,
      side: anchor.side,
      meshName: anchor.meshName,
      meshNameAr: meshInfo?.nameAr ?? visceralRec?.nameAr ?? anchor.labelAr,
      meshNameEn: meshInfo?.nameEn ?? visceralRec?.nameEn ?? anchor.labelEn,
      fmaId: visceralRec?.fmaId,
    };
    setSelected(target);
    setInfoWindowOpen(true);
    setSheetExpanded(true);
    setActiveToolPanel("none");
    setSearchOpen(false);
    focusTarget(target);
  };

  const handleToggleReview = () => {
    if (selectedBone) {
      const res = toggleDifficultItem({
        id: `anatomy:skeleton:${selectedBone.id}`,
        kind: "word",
        target: selectedBone.nameEn,
        meaningAr: `${selectedBone.nameAr} (${selectedBone.nameLatin})`,
        noteAr: selectedBone.clinicalNotesAr,
        lang: "en",
        sourceType: "specialty",
        sourceLabelAr: "التشريح ثلاثي الأبعاد · العظام",
        sourceUrl: `/anatomy?bone=${selectedBone.id}`,
      });
      toast.success(
        res.added
          ? `تم حفظ «${selectedBone.nameAr}» في المراجعة المتباعدة`
          : `أُزيل «${selectedBone.nameAr}» من المراجعة`,
      );
    } else if (selectedMuscle) {
      const res = toggleDifficultItem({
        id: `anatomy:muscles:${selectedMuscle.id}`,
        kind: "word",
        target: selectedMuscle.nameEn,
        meaningAr: `${selectedMuscle.nameAr} (${selectedMuscle.nameLatin})`,
        noteAr: `${selectedMuscle.innervationEnAr} — ${selectedMuscle.clinicalNotesAr}`,
        lang: "en",
        sourceType: "specialty",
        sourceLabelAr: "التشريح ثلاثي الأبعاد · العضلات",
        sourceUrl: `/anatomy?system=muscles&muscle=${selectedMuscle.id}`,
      });
      toast.success(
        res.added
          ? `تم حفظ «${selectedMuscle.nameAr}» في المراجعة المتباعدة`
          : `أُزيل «${selectedMuscle.nameAr}» من المراجعة`,
      );
    } else if (selectedNerve) {
      const res = toggleDifficultItem({
        id: `anatomy:nervous:${selectedNerve.id}`,
        kind: "word",
        target: selectedNerve.nameEn,
        meaningAr: `${selectedNerve.nameAr} (${selectedNerve.nameLatin})`,
        noteAr: `${selectedNerve.rootsOrOriginEn} — ${selectedNerve.summaryAr}`,
        lang: "en",
        sourceType: "specialty",
        sourceLabelAr: "التشريح ثلاثي الأبعاد · الجهاز العصبي",
        sourceUrl: `/anatomy?system=nervous&nerve=${selectedNerve.id}`,
      });
      toast.success(
        res.added
          ? `تم حفظ «${selectedNerve.nameAr}» في المراجعة المتباعدة`
          : `أُزيل «${selectedNerve.nameAr}» من المراجعة`,
      );
    } else if (selectedVisceral) {
      const sysMeta = VISCERAL_SYSTEM_META[selectedVisceral.system];
      const res = toggleDifficultItem({
        id: `anatomy:${selectedVisceral.system}:${selectedVisceral.id}`,
        kind: "word",
        target: selectedVisceral.nameEn,
        meaningAr: `${selectedVisceral.nameAr} (${selectedVisceral.nameLatin})`,
        noteAr: `${selectedVisceral.primaryFunctionAr} — ${selectedVisceral.clinicalNotesAr}`,
        lang: "en",
        sourceType: "specialty",
        sourceLabelAr: `التشريح ثلاثي الأبعاد · ${sysMeta.shortTitleAr}`,
        sourceUrl: `/anatomy?system=${selectedVisceral.system}&organ=${selectedVisceral.id}`,
      });
      toast.success(
        res.added
          ? `تم حفظ «${selectedVisceral.nameAr}» في المراجعة المتباعدة`
          : `أُزيل «${selectedVisceral.nameAr}» من المراجعة`,
      );
    }
  };

  const handleSpeakSelected = () => {
    if (!selected) return;
    const enTitle =
      selected.meshNameEn ??
      selectedBone?.nameEn ??
      selectedMuscle?.nameEn ??
      selectedNerve?.nameEn ??
      selectedVisceral?.nameEn ??
      "";
    const arTitle =
      selected.meshNameAr ??
      selectedBone?.nameAr ??
      selectedMuscle?.nameAr ??
      selectedNerve?.nameAr ??
      selectedVisceral?.nameAr ??
      enTitle;
    if (effectiveExplainLang === "ar") {
      speak(arTitle, "ar", 0.9);
      return;
    }
    const sum = translatedDict.sum;
    const targetSpoken = sum ? `${enTitle}. ${sum}` : enTitle;
    speak(targetSpoken, translateTargetLang, 0.9);
  };

  const handleToggleQuiz = () => {
    if (quizActive) {
      setQuizActive(false);
      setQuizFeedback(null);
      return;
    }
    setQuizActive(true);
    setShowAtlasLabels(false); // Don't spoil answers during quiz!
    setSelected(null);
    setSearchOpen(false);
    setActiveToolPanel("none");
    pickNextQuizTarget(systemMode);
  };

  const filteredSearchBones = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ANATOMY_BONES;
    return ANATOMY_BONES.filter(
      (b) =>
        b.nameAr.includes(q) ||
        b.nameEn.toLowerCase().includes(q) ||
        b.nameLatin.toLowerCase().includes(q) ||
        b.landmarks.some((l) => l.ar.includes(q) || l.en.toLowerCase().includes(q)),
    );
  }, [searchQuery]);

  const filteredSearchMuscles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ANATOMY_MUSCLES;
    return ANATOMY_MUSCLES.filter(
      (m) =>
        m.nameAr.includes(q) ||
        m.nameEn.toLowerCase().includes(q) ||
        m.nameLatin.toLowerCase().includes(q) ||
        m.innervationEnAr.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const filteredSearchNerves = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ANATOMY_NERVES;
    return ANATOMY_NERVES.filter(
      (n) =>
        n.nameAr.includes(q) ||
        n.nameEn.toLowerCase().includes(q) ||
        n.nameLatin.toLowerCase().includes(q) ||
        n.rootsOrOriginEn.toLowerCase().includes(q) ||
        n.summaryAr.includes(q),
    );
  }, [searchQuery]);

  const filteredSearchVisceral = useMemo(() => {
    if (!isVisceralMode(systemMode)) return [];
    const list = getVisceralRecordsForSystem(systemMode);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (v) =>
        v.nameAr.includes(q) ||
        v.nameEn.toLowerCase().includes(q) ||
        v.nameLatin.toLowerCase().includes(q) ||
        v.summaryAr.includes(q) ||
        v.primaryFunctionAr.includes(q),
    );
  }, [searchQuery, systemMode]);

  const quizTargetRecord = useMemo(() => {
    if (!quizTargetId) return null;
    if (systemMode === "skeleton") return BONE_BY_ID[quizTargetId] ?? null;
    if (systemMode === "muscles") return MUSCLE_BY_ID[quizTargetId] ?? null;
    if (systemMode === "nervous") return NERVE_BY_ID[quizTargetId] ?? null;
    return VISCERAL_BY_ID[quizTargetId] ?? null;
  }, [quizTargetId, systemMode]);

  // Calibrated Clinical Atlas Tokens (60% neutral lab canvas, 30% matte panels, 10% clinical system accent)
  const isMuscles = systemMode === "muscles";
  const isNervous = systemMode === "nervous";
  const visceralMeta = isVisceralMode(systemMode) ? VISCERAL_SYSTEM_META[systemMode] : null;
  const panelSurface = atlasLightTheme
    ? "border-[#d8e0ea] bg-[#ffffff]/96 text-[#0f172a] shadow-[0_14px_34px_-12px_rgba(15,23,42,0.14)]"
    : "border-white/10 bg-[#111824]/96 text-[#f8fafc] shadow-[0_18px_42px_-12px_rgba(0,0,0,0.68)]";
  const subtleSurface = atlasLightTheme
    ? "bg-[#f8fafc] border-[#e2e8f0]"
    : "bg-white/[0.03] border-white/10";
  const hairline = atlasLightTheme ? "border-[#e2e8f0]" : "border-white/10";
  const divideHairline = atlasLightTheme ? "divide-[#e2e8f0]" : "divide-white/10";
  const mutedText = atlasLightTheme ? "text-[#475569]" : "text-slate-400";
  const accentText = visceralMeta
    ? atlasLightTheme
      ? visceralMeta.accentLightText
      : visceralMeta.accentDarkText
    : isNervous
      ? atlasLightTheme
        ? "text-[#3730a3]"
        : "text-indigo-300"
      : isMuscles
        ? atlasLightTheme
          ? "text-[#9f1239]"
          : "text-rose-300"
        : atlasLightTheme
          ? "text-[#0f766e]"
          : "text-teal-300";
  const accentBg = visceralMeta
    ? atlasLightTheme
      ? visceralMeta.accentLightBg
      : visceralMeta.accentDarkBg
    : isNervous
      ? atlasLightTheme
        ? "bg-[#4338ca] text-white"
        : "bg-indigo-400 text-slate-950"
      : isMuscles
        ? atlasLightTheme
          ? "bg-[#9f1239] text-white"
          : "bg-rose-500 text-slate-950"
        : atlasLightTheme
          ? "bg-[#0f766e] text-white"
          : "bg-teal-400 text-slate-950";
  const activeTabBorder = visceralMeta
    ? atlasLightTheme
      ? visceralMeta.accentLightBorder
      : visceralMeta.accentDarkBorder
    : isNervous
      ? atlasLightTheme
        ? "border-[#4338ca] text-[#3730a3]"
        : "border-indigo-400 text-indigo-300"
      : isMuscles
        ? atlasLightTheme
          ? "border-[#9f1239] text-[#9f1239]"
          : "border-rose-400 text-rose-300"
        : atlasLightTheme
          ? "border-[#0f766e] text-[#0f766e]"
          : "border-teal-400 text-teal-300";
  const atlasDotColor = visceralMeta
    ? atlasLightTheme
      ? visceralMeta.dotColorLight
      : visceralMeta.dotColorDark
    : isNervous
      ? atlasLightTheme
        ? "#4338ca"
        : "#818cf8"
      : isMuscles
        ? atlasLightTheme
          ? "#9f1239"
          : "#fb7185"
        : atlasLightTheme
          ? "#0f766e"
          : "#2dd4bf";
  const sliderAccentClass = visceralMeta
    ? visceralMeta.accentSlider
    : isNervous
      ? "accent-[#4338ca]"
      : isMuscles
        ? "accent-[#9f1239]"
        : "accent-[#0f766e]";
  const hasSelectionRecord = Boolean(
    selected && (selectedBone || selectedMuscle || selectedNerve || selectedVisceral) && !quizActive,
  );
  const hasInfoWindow = hasSelectionRecord && infoWindowOpen;
  const hasOpenDossier = hasSelectionRecord && dossierDrawerOpen;

  return (
    <div
      dir="rtl"
      className={cn(
        "relative h-[100dvh] w-screen overflow-hidden select-none",
        atlasLightTheme ? "bg-[#eef2f6] text-[#0f172a]" : "bg-[#0a0f17] text-[#f8fafc]",
      )}
    >
      {/* Isolated WebGL Host — Zero React children inside */}
      <div ref={canvasHostRef} className="absolute inset-0" />

      {/* Atlas Callout Overlay (Calibrated technical leader lines + hairline labels) */}
      {!hideHud && showAtlasLabels && !quizActive && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" dir="ltr">
          <svg className="h-full w-full">
            {activeAtlasAnchors.map((a) => (
              <g key={a.id}>
                <polyline
                  ref={(el) => {
                    atlasLineRefs.current[a.id] = el;
                  }}
                  fill="none"
                  stroke={atlasLightTheme ? "#475569" : "#94a3b8"}
                  strokeOpacity={atlasLightTheme ? 0.55 : 0.45}
                  strokeWidth="1"
                  style={{ display: "none" }}
                />
                <circle
                  ref={(el) => {
                    atlasDotRefs.current[a.id] = el;
                  }}
                  r="2.6"
                  fill={atlasDotColor}
                  stroke={atlasLightTheme ? "#ffffff" : "#0a0f17"}
                  strokeWidth="1"
                  style={{ display: "none" }}
                />
              </g>
            ))}
          </svg>

          {activeAtlasAnchors.map((a) => {
            const isSel = selected?.id === a.targetId;
            return (
              <button
                key={a.id}
                ref={(el) => {
                  atlasBadgeRefs.current[a.id] = el;
                }}
                type="button"
                onClick={() => handleAtlasLabelClick(a)}
                style={{ display: "none" }}
                className={cn(
                  "pointer-events-auto absolute left-0 top-0 items-center justify-between gap-1.5 rounded border px-2 py-0.5 text-left transition-colors duration-150",
                  isSel
                    ? cn("border-transparent shadow-sm", accentBg)
                    : atlasLightTheme
                      ? "border-[#cbd5e1] bg-white/95 text-[#0f172a] hover:border-[#0f766e]"
                      : "border-white/15 bg-[#111824]/95 text-slate-100 hover:border-teal-400",
                )}
              >
                <span className="truncate text-[10px] font-semibold leading-tight">
                  {a.labelEn}
                </span>
                <span
                  className={cn(
                    "hidden shrink-0 text-[10px] font-medium sm:inline",
                    isSel ? "opacity-90" : mutedText,
                  )}
                  dir="rtl"
                >
                  {a.labelAr}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {webglError && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0a0f17] p-6 text-center text-white">
          <div className="max-w-sm rounded-xl border border-white/10 bg-[#111824] p-6">
            <p className="text-base font-bold text-teal-300">تعذّر تشغيل العرض ثلاثي الأبعاد</p>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">{webglError}</p>
            <Link
              to="/"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-400 px-4 py-2 text-xs font-bold text-slate-950"
            >
              العودة للرئيسية
            </Link>
          </div>
        </div>
      )}

      {/* Real GLB Model Loading / Error Overlay across all 10 anatomical systems */}
      {((systemMode === "skeleton" && !skeletonLoaded) ||
        (systemMode === "muscles" && !musclesLoaded) ||
        (systemMode === "nervous" && !nervousLoaded) ||
        (isVisceralMode(systemMode) &&
          (!visceralLoaded || visceralRef.current?.systemId !== systemMode))) &&
        !webglError && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
            <div
              className={cn(
                "pointer-events-auto w-full max-w-sm rounded-xl border p-5 text-center",
                panelSurface,
              )}
            >
              {(systemMode === "skeleton"
                ? skeletonLoadError
                : systemMode === "muscles"
                  ? musclesLoadError
                  : systemMode === "nervous"
                    ? nervousLoadError
                    : visceralLoadError) ? (
                <>
                  <p
                    className={cn(
                      "text-sm font-bold",
                      atlasLightTheme ? "text-rose-700" : "text-rose-400",
                    )}
                  >
                    {systemMode === "skeleton"
                      ? skeletonLoadError
                      : systemMode === "muscles"
                        ? musclesLoadError
                        : systemMode === "nervous"
                          ? nervousLoadError
                          : visceralLoadError}
                  </p>
                  <p className={cn("mt-1.5 text-xs", mutedText)}>
                    تأكد من اتصال الشبكة وتوفر ملفات BodyParts3D / HuBMAP ثم أعد المحاولة.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      if (systemMode === "skeleton") {
                        setSkeletonLoadError(null);
                        ensureSkeletonRef.current();
                      } else if (systemMode === "muscles") {
                        setMusclesLoadError(null);
                        ensureMusclesRef.current();
                      } else if (systemMode === "nervous") {
                        setNervousLoadError(null);
                        ensureNervousRef.current();
                      } else if (isVisceralMode(systemMode)) {
                        setVisceralLoadError(null);
                        ensureVisceralRef.current(systemMode);
                      }
                    }}
                    className={cn(
                      "mt-4 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold",
                      accentBg,
                    )}
                  >
                    <RotateCcw className="size-3.5" />
                    إعادة تحميل النموذج
                  </button>
                </>
              ) : (
                <>
                  {systemMode === "skeleton" ? (
                    <Bone className={cn("mx-auto size-6", accentText)} />
                  ) : systemMode === "muscles" ? (
                    <Dumbbell className={cn("mx-auto size-6", accentText)} />
                  ) : systemMode === "nervous" ? (
                    <Brain className={cn("mx-auto size-6", accentText)} />
                  ) : (
                    (() => {
                      const VIcon = VISCERAL_SYSTEM_ICONS[systemMode];
                      return <VIcon className={cn("mx-auto size-6", accentText)} />;
                    })()
                  )}
                  <p className="mt-2.5 text-sm font-bold">
                    {systemMode === "skeleton"
                      ? "جاري تهيئة الهيكل العظمي التشريحي"
                      : systemMode === "muscles"
                        ? "جاري تهيئة الجهاز العضلي التشريحي"
                        : systemMode === "nervous"
                          ? "جاري تهيئة الجهاز العصبي التشريحي"
                          : `جاري تحميل مجسم ${visceralMeta?.titleAr ?? ""}`}
                  </p>
                  <p className={cn("mt-1 font-mono text-[11px] tabular-nums", mutedText)} dir="ltr">
                    {systemMode === "skeleton"
                      ? `BodyParts3D · 242 Meshes · ${skeletonProgress}%`
                      : systemMode === "muscles"
                        ? `BodyParts3D · 177 Meshes · ${musclesProgress}%`
                        : systemMode === "nervous"
                          ? `BodyParts3D · Z-Anatomy · ${NERVE_STATS.totalMeshes} Meshes · ${nervousProgress}%`
                          : `BodyParts3D / HuBMAP · ${visceralMeta?.totalMeshesLabel ?? ""} · ${visceralProgress}%`}
                  </p>
                  <div
                    className={cn(
                      "mt-3.5 h-1.5 w-full overflow-hidden rounded-full",
                      atlasLightTheme ? "bg-[#e2e8f0]" : "bg-white/10",
                    )}
                  >
                    <div
                      className={cn(
                        "h-full transition-all duration-150",
                        isNervous
                          ? atlasLightTheme
                            ? "bg-[#4338ca]"
                            : "bg-indigo-400"
                          : isMuscles
                            ? atlasLightTheme
                              ? "bg-[#9f1239]"
                              : "bg-rose-400"
                            : systemMode === "skeleton"
                              ? atlasLightTheme
                                ? "bg-[#0f766e]"
                                : "bg-teal-400"
                              : accentBg.split(" ")[0],
                      )}
                      style={{
                        width: `${Math.max(
                          6,
                          systemMode === "skeleton"
                            ? skeletonProgress
                            : systemMode === "muscles"
                              ? musclesProgress
                              : systemMode === "nervous"
                                ? nervousProgress
                                : visceralProgress,
                        )}%`,
                      }}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        )}

      {/* Imperative GPU-positioned Hover Tooltip (Zero React re-renders) */}
      <div
        ref={tooltipElRef}
        style={{ display: "none" }}
        className={cn(
          "pointer-events-none fixed left-0 top-0 z-30 rounded-lg border px-3 py-1.5 will-change-transform",
          panelSurface,
        )}
      >
        <p ref={tooltipTitleRef} className="text-xs font-bold leading-snug" />
        <p ref={tooltipSubRef} className={cn("text-[10.5px] font-medium", accentText)} dir="ltr" />
      </div>

      {/* Top Precision Atlas Bar — Wraps cleanly onto 2 non-overlapping rows on narrow phones */}
      {!hideHud && (
        <>
        <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:flex-nowrap sm:px-5">
          {/* Start Zone: Back */}
          <Link
            to="/specialties"
            aria-label="رجوع للتخصصات الطبية"
            className={cn(
              "pointer-events-auto order-1 grid size-9 shrink-0 place-items-center rounded-lg border transition-colors",
              panelSurface,
              atlasLightTheme ? "hover:bg-[#f8fafc]" : "hover:bg-[#1a2433]",
            )}
          >
            <ChevronRight className="size-4" />
          </Link>

          {/* System Segmented Switcher — 10 Ordered Systems (Scrollable Single Row) */}
          <div
            role="tablist"
            aria-label="اختيار المجسم التشريحي"
            className={cn(
              "no-scrollbar pointer-events-auto order-3 flex w-full items-center gap-0.5 overflow-x-auto rounded-lg border p-0.5 sm:order-2 sm:w-auto sm:max-w-[calc(100vw-290px)]",
              panelSurface,
            )}
          >
            <button
              type="button"
              role="tab"
              aria-selected={systemMode === "skeleton"}
              onClick={() => handleSwitchSystem("skeleton")}
              className={cn(
                "flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors",
                systemMode === "skeleton"
                  ? atlasLightTheme
                    ? "bg-[#0f766e] text-white"
                    : "bg-teal-400 text-slate-950"
                  : cn(mutedText, atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white"),
              )}
            >
              <Bone className="size-3.5 shrink-0" />
              <span>الهيكل العظمي</span>
              <span className="hidden font-mono text-[10px] tabular-nums opacity-75 xl:inline">
                {SKELETON_STATS.totalBones}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={systemMode === "muscles"}
              onClick={() => handleSwitchSystem("muscles")}
              className={cn(
                "flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors",
                systemMode === "muscles"
                  ? atlasLightTheme
                    ? "bg-[#9f1239] text-white"
                    : "bg-rose-500 text-slate-950"
                  : cn(mutedText, atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white"),
              )}
            >
              <Dumbbell className="size-3.5 shrink-0" />
              <span>الجهاز العضلي</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={systemMode === "nervous"}
              onClick={() => handleSwitchSystem("nervous")}
              className={cn(
                "flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors",
                systemMode === "nervous"
                  ? atlasLightTheme
                    ? "bg-[#4338ca] text-white"
                    : "bg-indigo-400 text-slate-950"
                  : cn(mutedText, atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white"),
              )}
            >
              <Brain className="size-3.5 shrink-0" />
              <span>الجهاز العصبي</span>
            </button>

            {VISCERAL_SYSTEM_ORDER.map((sysId) => {
              const meta = VISCERAL_SYSTEM_META[sysId];
              const Icon = VISCERAL_SYSTEM_ICONS[sysId];
              const isActive = systemMode === sysId;
              if (!isDev) {
                return (
                  <button
                    key={sysId}
                    type="button"
                    role="tab"
                    disabled
                    aria-disabled="true"
                    aria-selected={false}
                    title="قريباً"
                    className={cn(
                      "flex h-8 shrink-0 cursor-not-allowed items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap opacity-60",
                      mutedText,
                    )}
                  >
                    <Icon className="size-3.5 shrink-0 opacity-75" />
                    <span>{meta.titleAr}</span>
                    <span
                      className={cn(
                        "rounded border px-1 py-0.5 text-[9.5px] font-bold leading-none",
                        atlasLightTheme
                          ? "border-slate-300 bg-slate-100 text-slate-600"
                          : "border-white/15 bg-white/5 text-slate-300",
                      )}
                    >
                      قريباً
                    </span>
                  </button>
                );
              }
              return (
                <button
                  key={sysId}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSwitchSystem(sysId)}
                  className={cn(
                    "flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap transition-colors",
                    isActive
                      ? atlasLightTheme
                        ? "bg-[#0f172a] text-white"
                        : "bg-white text-slate-950"
                      : cn(mutedText, atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white"),
                  )}
                >
                  <Icon className="size-3.5 shrink-0" />
                  <span>{meta.titleAr}</span>
                </button>
              );
            })}
          </div>

          {/* End Zone: Unified Utility Strip */}
          <div
            className={cn(
              "pointer-events-auto order-2 flex shrink-0 items-center overflow-hidden rounded-lg border sm:order-3 sm:mr-auto",
              panelSurface,
            )}
          >
            <button
              type="button"
              onClick={() => {
                setSearchOpen((v) => !v);
                setActiveToolPanel("none");
              }}
              aria-label="بحث في الأطلس"
              title="بحث"
              className={cn(
                "flex h-9 items-center gap-1.5 px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors sm:px-3",
                searchOpen
                  ? accentBg
                  : atlasLightTheme
                    ? "hover:bg-[#f1f5f9]"
                    : "hover:bg-white/8",
              )}
            >
              <Search className="size-3.5 shrink-0" />
              <span className="hidden md:inline">بحث</span>
            </button>

            <div className={cn("h-5 w-px shrink-0", atlasLightTheme ? "bg-[#e2e8f0]" : "bg-white/10")} />

            <button
              type="button"
              onClick={() => setShowAtlasLabels((v) => !v)}
              aria-pressed={showAtlasLabels}
              aria-label={showAtlasLabels ? "إخفاء التسميات" : "عرض التسميات"}
              title={showAtlasLabels ? "إخفاء التسميات" : "التسميات التشريحية"}
              className={cn(
                "flex h-9 items-center gap-1.5 px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors sm:px-3",
                showAtlasLabels
                  ? accentBg
                  : atlasLightTheme
                    ? "hover:bg-[#f1f5f9]"
                    : "hover:bg-white/8",
              )}
            >
              <Tag className="size-3.5 shrink-0" />
              <span className="hidden md:inline">
                {showAtlasLabels ? "إخفاء التسميات" : "التسميات"}
              </span>
            </button>

            <div className={cn("h-5 w-px shrink-0", atlasLightTheme ? "bg-[#e2e8f0]" : "bg-white/10")} />

            <button
              type="button"
              onClick={() => setAtlasLightTheme((v) => !v)}
              aria-label={atlasLightTheme ? "الوضع الداكن" : "الوضع الفاتح"}
              title={atlasLightTheme ? "وضع الإظلام الجراحي" : "وضع الأطلس السريري"}
              className={cn(
                "grid size-9 place-items-center shrink-0 transition-colors",
                atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/8",
              )}
            >
              {atlasLightTheme ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
            </button>

            <div className={cn("hidden h-5 w-px shrink-0 sm:block", atlasLightTheme ? "bg-[#e2e8f0]" : "bg-white/10")} />

            <button
              type="button"
              onClick={() => {
                setActiveToolPanel("none");
                setSearchOpen(false);
                setHideHud(true);
              }}
              aria-label="إخفاء الواجهة"
              title="وضع التركيز (إخفاء الأدوات)"
              className={cn(
                "hidden size-9 place-items-center shrink-0 transition-colors sm:grid",
                atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/8",
              )}
            >
              <EyeOff className="size-3.5" />
            </button>
          </div>
        </header>

        {/* Mandatory Educational Disclaimer Banner */}
        <div
          role="note"
          className={cn(
            "pointer-events-none absolute inset-x-3 top-[100px] z-20 flex justify-center sm:top-[62px]",
          )}
        >
          <p
            className={cn(
              "max-w-xl rounded-xl border px-3 py-1.5 text-center text-[11px] font-semibold leading-snug shadow-sm backdrop-blur-md",
              atlasLightTheme
                ? "border-[#9E6E46]/45 bg-[#FAF6EE]/95 text-[#3B2518]"
                : "border-[#C99B63]/45 bg-[#2A1910]/90 text-[#FAF6EE]",
            )}
          >
            هذه الفكرة مجرد توضيحية لكيفية الدراسة للطب ولا تكفي للمعلومات الطبية
          </p>
        </div>
        </>
      )}

      {hideHud && (
        <button
          type="button"
          onClick={() => setHideHud(false)}
          className={cn(
            "absolute left-4 top-4 z-30 flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors",
            panelSurface,
            atlasLightTheme ? "hover:bg-[#f8fafc]" : "hover:bg-[#1a2433]",
          )}
        >
          <Eye className="size-3.5" />
          <span>إظهار الأدوات</span>
        </button>
      )}

      {/* Search Directory Popover */}
      {!hideHud && searchOpen && (
        <div
          className={cn(
            "absolute left-3 right-3 top-[104px] z-30 mx-auto flex max-h-[calc(100dvh-185px)] max-w-md flex-col rounded-xl border p-3 sm:left-5 sm:right-auto sm:top-16 sm:max-h-none sm:w-96",
            panelSurface,
          )}
        >
          <div
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3",
              subtleSurface,
            )}
          >
            <Search className={cn("size-4 shrink-0", mutedText)} />
            <input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                systemMode === "skeleton"
                  ? "ابحث باسم العظم (عربي / English / Latin)..."
                  : systemMode === "muscles"
                    ? "ابحث باسم العضلة أو العصب المغذي..."
                    : systemMode === "nervous"
                      ? "ابحث باسم الفص أو العصب القحفي أو الطرفي..."
                      : `ابحث في ${visceralMeta?.titleAr ?? "الأطلس"} (عربي / English)...`
              }
              className="h-10 min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:opacity-55"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="مسح البحث"
                className={cn("hover:opacity-100", mutedText)}
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          <ul className={cn("mt-2 max-h-72 divide-y overflow-y-auto", divideHairline)}>
            {systemMode === "skeleton"
              ? filteredSearchBones.map((bone) => (
                  <li key={bone.id}>
                    <button
                      type="button"
                      onClick={() => handleJumpToBone(bone)}
                      className={cn(
                        "flex w-full items-center justify-between gap-2 px-2 py-2.5 text-right transition-colors",
                        atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/5",
                      )}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{bone.nameAr}</p>
                        <p className={cn("truncate text-[11px]", accentText)} dir="ltr">
                          {bone.nameEn}{" "}
                          <span className={cn("font-normal", mutedText)}>
                            · {bone.nameLatin}
                          </span>
                        </p>
                      </div>
                      <span className={cn("shrink-0 font-mono text-[11px] tabular-nums", mutedText)}>
                        ×{bone.countInBody}
                      </span>
                    </button>
                  </li>
                ))
              : systemMode === "muscles"
                ? filteredSearchMuscles.map((muscle) => (
                    <li key={muscle.id}>
                      <button
                        type="button"
                        onClick={() => handleJumpToMuscle(muscle)}
                        className={cn(
                          "flex w-full items-center justify-between gap-2 px-2 py-2.5 text-right transition-colors",
                          atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/5",
                        )}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold">{muscle.nameAr}</p>
                          <p className={cn("truncate text-[11px]", accentText)} dir="ltr">
                            {muscle.nameEn}{" "}
                            <span className={cn("font-normal", mutedText)}>
                              · {muscle.nameLatin}
                            </span>
                          </p>
                        </div>
                      </button>
                    </li>
                  ))
                : systemMode === "nervous"
                  ? filteredSearchNerves.map((nerve) => (
                      <li key={nerve.id}>
                        <button
                          type="button"
                          onClick={() => handleJumpToNerve(nerve)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 px-2 py-2.5 text-right transition-colors",
                            atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/5",
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">{nerve.nameAr}</p>
                            <p className={cn("truncate text-[11px]", accentText)} dir="ltr">
                              {nerve.nameEn}{" "}
                              <span className={cn("font-normal", mutedText)}>
                                · {nerve.nameLatin}
                              </span>
                            </p>
                          </div>
                        </button>
                      </li>
                    ))
                  : filteredSearchVisceral.map((rec) => (
                      <li key={rec.id}>
                        <button
                          type="button"
                          onClick={() => handleJumpToVisceral(rec)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 px-2 py-2.5 text-right transition-colors",
                            atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/5",
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold">{rec.nameAr}</p>
                            <p className={cn("truncate text-[11px]", accentText)} dir="ltr">
                              {rec.nameEn}{" "}
                              <span className={cn("font-normal", mutedText)}>
                                · {rec.nameLatin}
                              </span>
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
            {((systemMode === "skeleton" && filteredSearchBones.length === 0) ||
              (systemMode === "muscles" && filteredSearchMuscles.length === 0) ||
              (systemMode === "nervous" && filteredSearchNerves.length === 0) ||
              (isVisceralMode(systemMode) && filteredSearchVisceral.length === 0)) && (
              <li className={cn("py-8 text-center text-xs", mutedText)}>
                لا توجد نتائج مطابقة للبحث
              </li>
            )}
          </ul>
        </div>
      )}

      {/* Clinical Assessment Quiz Bar */}
      {!hideHud && quizActive && quizTargetRecord && (
        <div
          className={cn(
            "absolute inset-x-3 top-[104px] z-20 mx-auto max-w-lg rounded-xl border p-4 sm:top-16",
            panelSurface,
          )}
        >
          <div className={cn("flex items-center justify-between gap-2 border-b pb-2", hairline)}>
            <span className={cn("inline-flex items-center gap-1.5 text-xs font-bold", accentText)}>
              <Award className="size-3.5" />
              {systemMode === "skeleton"
                ? "التقييم العملي · تحديد العظام"
                : systemMode === "muscles"
                  ? "التقييم العملي · تحديد العضلات"
                  : systemMode === "nervous"
                    ? "التقييم العملي · تشريح الأعصاب والدماغ"
                    : `التقييم العملي · ${visceralMeta?.titleAr ?? ""}`}
            </span>
            <span className={cn("font-mono text-[11px] font-semibold tabular-nums", mutedText)}>
              {quizScore.correct}/{quizScore.attempts} · سلسلة {quizScore.streak}
            </span>
          </div>

          <p className="mt-2.5 text-xs font-bold sm:text-sm">
            انقر على المجسم لتحديد:
            <span className={cn("mx-1.5", accentText)}>{quizTargetRecord.nameAr}</span>
            <span className={cn("text-xs font-medium", mutedText)} dir="ltr">
              ({quizTargetRecord.nameEn})
            </span>
          </p>
          <p className={cn("mt-1 line-clamp-2 text-[11.5px] leading-relaxed", mutedText)}>
            تلميح: {quizTargetRecord.summaryAr}
          </p>

          {quizFeedback && (
            <div
              className={cn(
                "mt-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold",
                quizFeedback.status === "correct"
                  ? atlasLightTheme
                    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : atlasLightTheme
                    ? "border-rose-200 bg-rose-50 text-rose-900"
                    : "border-rose-500/30 bg-rose-500/10 text-rose-300",
              )}
            >
              <span>{quizFeedback.message}</span>
              <button
                type="button"
                onClick={() => pickNextQuizTarget(systemMode)}
                className={cn(
                  "shrink-0 rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors",
                  accentBg,
                )}
              >
                التالي
              </button>
            </div>
          )}
        </div>
      )}

      {/* Bilingual Organ Info Window (نافذة معلومات العضو — English & Arabic Name + Primary Function) */}
      {!hideHud &&
        hasInfoWindow &&
        selected &&
        selectedBilingualInfo && (
          <section
            role="dialog"
            aria-label="نافذة معلومات العضو"
            className={cn(
              "absolute z-30 flex-col overflow-hidden rounded-xl border",
              hasOpenDossier ? "hidden lg:flex" : "flex",
              "md:right-4 md:top-16 md:bottom-auto md:left-auto md:w-[348px] md:max-h-[calc(100dvh-90px)]",
              "inset-x-2.5 bottom-3 max-h-[52dvh]",
              panelSurface,
            )}
          >
            {/* Header */}
            <div className={cn("flex shrink-0 items-start justify-between gap-2 border-b px-3.5 py-2.5", hairline)}>
              <div className="min-w-0 flex-1">
                <div className={cn("flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold", mutedText)}>
                  <span className={accentText}>
                    {selected.side === "right"
                      ? uiLabels.sideRight
                      : selected.side === "left"
                        ? uiLabels.sideLeft
                        : uiLabels.sideMidline}
                  </span>
                  {selected.fmaId && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{selected.fmaId}</span>
                    </>
                  )}
                </div>
                <h2 className="mt-0.5 text-sm font-bold leading-snug sm:text-base">
                  {selectedBilingualInfo.nameAr}
                </h2>
                <p className={cn("mt-0.5 text-xs font-semibold leading-snug", accentText)} dir="ltr">
                  {selectedBilingualInfo.nameEn}
                </p>
                <p className={cn("text-[10.5px] italic", mutedText)} dir="ltr">
                  {selectedBilingualInfo.nameLatin}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={handleSpeakSelected}
                  title="نطق / Pronounce"
                  aria-label="نطق / Pronounce"
                  className={cn(
                    "grid size-7 place-items-center rounded-lg transition-colors",
                    mutedText,
                    atlasLightTheme ? "hover:bg-[#f1f5f9] hover:text-[#0f172a]" : "hover:bg-white/10 hover:text-white",
                  )}
                >
                  <Volume2 className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInfoWindowOpen(false);
                    if (!dossierDrawerOpen) {
                      setSelected(null);
                      setSearchParams(
                        systemMode === "skeleton" ? {} : { system: systemMode },
                        { replace: true },
                      );
                    }
                  }}
                  aria-label="إغلاق نافذة المعلومات"
                  className={cn(
                    "grid size-7 place-items-center rounded-lg transition-colors",
                    mutedText,
                    atlasLightTheme ? "hover:bg-rose-50 hover:text-rose-700" : "hover:bg-rose-500/15 hover:text-rose-300",
                  )}
                >
                  <X className="size-3.5" />
                </button>
              </div>
            </div>

            {/* Body: Bilingual Primary Functions + University Atlas Reference Preview */}
            <div className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3">
              <div className={cn("rounded-lg border p-2.5", subtleSurface)} dir="rtl">
                <p className={cn("text-[10.5px] font-bold", accentText)}>
                  الوظيفة الأساسية
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  {selectedBilingualInfo.functionAr}
                </p>
              </div>

              <div className={cn("rounded-lg border p-2.5", subtleSurface)} dir="ltr">
                <p className={cn("text-[10.5px] font-bold uppercase tracking-wider", accentText)}>
                  Primary Function
                </p>
                <p className="mt-1 text-xs leading-relaxed">
                  {selectedBilingualInfo.functionEn}
                </p>
              </div>

              {dossierAtlasImages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setFullPageOpen(true)}
                  className={cn(
                    "group flex w-full items-center gap-2.5 rounded-lg border p-1.5 text-right transition-colors",
                    subtleSurface,
                    atlasLightTheme ? "hover:border-[#94a3b8]" : "hover:border-white/25",
                  )}
                >
                  <img
                    src={dossierAtlasImages[0].src}
                    alt={dossierAtlasImages[0].captionAr}
                    loading="lazy"
                    className="h-14 w-20 shrink-0 rounded border border-black/10 bg-white object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-[10px] font-bold", accentText)}>
                      لوحة أطلس جامعية معتمدة
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] font-medium leading-snug">
                      {dossierAtlasImages[0].captionAr}
                    </p>
                  </div>
                </button>
              )}
            </div>

            {/* Footer Actions */}
            <div className={cn("flex shrink-0 items-center gap-1.5 border-t px-3 py-2", hairline)}>
              <button
                type="button"
                onClick={() => setDossierDrawerOpen((v) => !v)}
                className={cn(
                  "flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg text-[11.5px] font-bold whitespace-nowrap transition-opacity hover:opacity-90",
                  accentBg,
                )}
              >
                <GraduationCap className="size-3.5 shrink-0" />
                <span>{dossierDrawerOpen ? "إخفاء الشرح" : "الشرح الجامعي"}</span>
              </button>
              <button
                type="button"
                onClick={() => focusTarget(selected)}
                className={cn(
                  "flex h-8 shrink-0 items-center justify-center gap-1 rounded-lg border px-2.5 text-[11.5px] font-semibold whitespace-nowrap transition-colors",
                  subtleSurface,
                  atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/10",
                )}
              >
                <Maximize2 className="size-3.5 shrink-0" />
                <span>تركيز</span>
              </button>
              <button
                type="button"
                onClick={() => setFullPageOpen(true)}
                className={cn(
                  "flex h-8 shrink-0 items-center justify-center gap-1 rounded-lg border px-2.5 text-[11.5px] font-semibold whitespace-nowrap transition-colors",
                  subtleSurface,
                  accentText,
                  atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/10",
                )}
              >
                <FileText className="size-3.5 shrink-0" />
                <span>أطلس</span>
              </button>
            </div>
          </section>
        )}

      {/* Clean Multilingual & Easy-First Anatomical Explanation Panel (Opened via "الشرح الجامعي") */}
      {!hideHud &&
        hasOpenDossier &&
        selected &&
        (selectedBone || selectedMuscle || selectedNerve || selectedVisceral) &&
        !quizActive &&
        (() => {
        const showAr = effectiveExplainLang === "ar" || effectiveExplainLang === "both";
        const showTr = effectiveExplainLang !== "ar";
        const trDir: "rtl" | "ltr" = isRtlLang(translateTargetLang) ? "rtl" : "ltr";

        const renderFieldText = (arValue: string, trKey: string, fallbackEn?: string) => {
          const trVal = translatedDict[trKey] || fallbackEn || "";
          if (effectiveExplainLang === "ar") {
            return (
              <p className="whitespace-pre-line" dir="rtl">
                {arValue}
              </p>
            );
          }
          if (effectiveExplainLang === "both") {
            return (
              <div className="space-y-1.5">
                <p className="whitespace-pre-line" dir="rtl">
                  {arValue}
                </p>
                {trVal && (
                  <p
                    className={cn(
                      "whitespace-pre-line border-t pt-1.5 text-[12.5px]",
                      hairline,
                      mutedText,
                    )}
                    dir={trDir}
                  >
                    {trVal}
                  </p>
                )}
              </div>
            );
          }
          return (
            <p className="whitespace-pre-line" dir={trVal ? trDir : "rtl"}>
              {trVal || arValue}
            </p>
          );
        };

        const renderFieldLines = (arLines: string[], trKey: string, fallbackEnLines?: string[]) => {
          const trJoined = translatedDict[trKey] || (fallbackEnLines?.join("\n") ?? "");
          const trLines = trJoined
            ? trJoined
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean)
            : [];

          if (effectiveExplainLang === "ar" || (effectiveExplainLang !== "both" && trLines.length === 0)) {
            return (
              <ul className="list-disc space-y-1.5 pr-4" dir="rtl">
                {arLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            );
          }

          if (effectiveExplainLang === "both") {
            return (
              <div className="space-y-2.5">
                <ul className="list-disc space-y-1.5 pr-4" dir="rtl">
                  {arLines.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                {trLines.length > 0 && (
                  <ul
                    className={cn(
                      "list-disc space-y-1.5 border-t pt-2 text-[12.5px]",
                      trDir === "rtl" ? "pr-4" : "pl-4",
                      hairline,
                      mutedText,
                    )}
                    dir={trDir}
                  >
                    {trLines.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                )}
              </div>
            );
          }

          return (
            <ul
              className={cn("list-disc space-y-1.5", trDir === "rtl" ? "pr-4" : "pl-4")}
              dir={trDir}
            >
              {trLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          );
        };

        const primaryTitle =
          effectiveExplainLang === "ar" || effectiveExplainLang === "both"
            ? selected.meshNameAr ??
              selectedBone?.nameAr ??
              selectedMuscle?.nameAr ??
              selectedNerve?.nameAr ??
              selectedVisceral?.nameAr
            : selected.meshNameEn ??
              selectedBone?.nameEn ??
              selectedMuscle?.nameEn ??
              selectedNerve?.nameEn ??
              selectedVisceral?.nameEn;

        const secondaryTitle =
          effectiveExplainLang === "ar" || effectiveExplainLang === "both"
            ? selected.meshNameEn ??
              selectedBone?.nameEn ??
              selectedMuscle?.nameEn ??
              selectedNerve?.nameEn ??
              selectedVisceral?.nameEn
            : selected.meshNameAr ??
              selectedBone?.nameAr ??
              selectedMuscle?.nameAr ??
              selectedNerve?.nameAr ??
              selectedVisceral?.nameAr;

        const speakPayload = () => {
          if (effectiveExplainLang === "ar") {
            const arTitle =
              selected.meshNameAr ??
              selectedBone?.nameAr ??
              selectedMuscle?.nameAr ??
              selectedNerve?.nameAr ??
              selectedVisceral?.nameAr ??
              activeRecordTitleEn;
            speak(arTitle, "ar", 0.9);
            return;
          }
          const sum = translatedDict.sum;
          const targetSpoken = sum ? `${activeRecordTitleEn}. ${sum}` : activeRecordTitleEn;
          speak(targetSpoken, translateTargetLang, 0.9);
        };

        const toggleAccordion = (secId: string) => {
          setOpenUniSection((cur) => (cur === secId ? "" : secId));
        };

        const renderAccordion = (
          secId: string,
          title: string,
          body: React.ReactNode,
        ) => {
          const isOpen = openUniSection === secId;
          return (
            <div key={secId} className="py-1">
              <button
                type="button"
                onClick={() => toggleAccordion(secId)}
                aria-expanded={isOpen}
                className={cn(
                  "flex w-full items-center justify-between gap-2 rounded-lg py-2.5 text-start text-xs font-bold transition-colors",
                  isOpen
                    ? accentText
                    : atlasLightTheme
                      ? "hover:text-[#0f172a]"
                      : "hover:text-white",
                )}
              >
                <span>{title}</span>
                {isOpen ? (
                  <ChevronUp className="size-4 shrink-0" />
                ) : (
                  <ChevronDown className="size-4 shrink-0" />
                )}
              </button>
              {isOpen && (
                <div className="space-y-3.5 pb-3.5 pt-1 text-[13px] leading-[1.75]">
                  {body}
                </div>
              )}
            </div>
          );
        };

        return (
          <aside
            aria-label="الشرح التشريحي"
            dir={explanationRtl ? "rtl" : "ltr"}
            className={cn(
              "absolute z-30 flex flex-col overflow-hidden rounded-xl border transition-[width] duration-200",
              "lg:left-4 lg:top-16 lg:bottom-4 lg:right-auto lg:w-[416px]",
              "inset-x-2.5 bottom-2.5",
              sheetExpanded ? "h-[58dvh] lg:h-auto" : "h-auto lg:h-auto",
              panelSurface,
            )}
          >
            {/* Header */}
            <div className={cn("flex shrink-0 items-start justify-between gap-2.5 border-b px-4 py-3", hairline)}>
              <div className="min-w-0 flex-1">
                <div className={cn("flex flex-wrap items-center gap-1.5 text-[11px] font-medium", mutedText)}>
                  <span className={accentText}>
                    {selected.side === "right"
                      ? uiLabels.sideRight
                      : selected.side === "left"
                        ? uiLabels.sideLeft
                        : uiLabels.sideMidline}
                  </span>
                  <span aria-hidden="true">·</span>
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
                          : showAr
                            ? selectedVisceral?.divisionLabelAr
                            : selectedVisceral?.divisionLabelEn}
                  </span>
                  {selectedBone && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">×{selectedBone.countInBody}</span>
                    </>
                  )}
                </div>

                <h2 className="mt-1 truncate text-base font-bold tracking-tight sm:text-lg">
                  {primaryTitle}
                </h2>

                <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                  <span className={cn("text-xs font-semibold", accentText)}>
                    {secondaryTitle}
                  </span>
                  <span className={cn("text-[11px] italic", mutedText)} dir="ltr">
                    {selectedBone?.nameLatin ??
                      selectedMuscle?.nameLatin ??
                      selectedNerve?.nameLatin ??
                      selectedVisceral?.nameLatin}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={speakPayload}
                  title="نطق / Pronounce"
                  aria-label="نطق / Pronounce"
                  className={cn(
                    "grid size-8 place-items-center rounded-lg transition-colors",
                    mutedText,
                    atlasLightTheme ? "hover:bg-[#f1f5f9] hover:text-[#0f172a]" : "hover:bg-white/10 hover:text-white",
                  )}
                >
                  <Volume2 className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleReview}
                  title={isSavedToReview ? "محفوظ في المراجعة" : "حفظ في المراجعة"}
                  aria-label="حفظ في المراجعة"
                  className={cn(
                    "grid size-8 place-items-center rounded-lg transition-colors",
                    isSavedToReview
                      ? accentText
                      : cn(
                          mutedText,
                          atlasLightTheme ? "hover:bg-[#f1f5f9] hover:text-[#0f172a]" : "hover:bg-white/10 hover:text-white",
                        ),
                  )}
                >
                  {isSavedToReview ? (
                    <BookmarkCheck className="size-4" />
                  ) : (
                    <Bookmark className="size-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSheetExpanded((v) => !v)}
                  aria-label={sheetExpanded ? "طي اللوحة" : "توسيع اللوحة"}
                  className={cn(
                    "grid size-8 place-items-center rounded-lg transition-colors lg:hidden",
                    mutedText,
                    atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/10",
                  )}
                >
                  {sheetExpanded ? (
                    <ChevronDown className="size-4" />
                  ) : (
                    <ChevronUp className="size-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDossierDrawerOpen(false);
                    if (!infoWindowOpen) {
                      setSelected(null);
                      setSearchParams(
                        systemMode === "skeleton" ? {} : { system: systemMode },
                        { replace: true },
                      );
                    }
                  }}
                  aria-label="إغلاق"
                  className={cn(
                    "grid size-8 place-items-center rounded-lg transition-colors",
                    mutedText,
                    atlasLightTheme ? "hover:bg-rose-50 hover:text-rose-700" : "hover:bg-rose-500/15 hover:text-rose-300",
                  )}
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Language Selector + 2 Simple View Tabs */}
            {sheetExpanded && (
              <div className={cn("shrink-0 border-b", hairline)}>
                <div className="no-scrollbar flex items-center gap-1 overflow-x-auto px-4 pt-2 pb-1.5">
                  {(
                    [
                      {
                        id: "app" as const,
                        label: `${uiLabels.langFollow} (${activeLangBadge})`,
                      },
                      { id: "ar" as const, label: uiLabels.langAr },
                      { id: "en" as const, label: uiLabels.langEn },
                      { id: "both" as const, label: uiLabels.langBoth },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleChangeExplainLang(item.id)}
                      className={cn(
                        "h-7 shrink-0 rounded-md px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors",
                        explainLangMode === item.id
                          ? accentBg
                          : cn(
                              subtleSurface,
                              "border",
                              mutedText,
                              atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white",
                            ),
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-5 px-4 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setDossierView("easy")}
                    className={cn(
                      "-mb-px shrink-0 whitespace-nowrap border-b-2 py-2 transition-colors",
                      dossierView === "easy"
                        ? activeTabBorder
                        : cn(
                            "border-transparent",
                            mutedText,
                            atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white",
                          ),
                    )}
                  >
                    {uiLabels.easyTab}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDossierView("university")}
                    className={cn(
                      "-mb-px shrink-0 whitespace-nowrap border-b-2 py-2 transition-colors",
                      dossierView === "university"
                        ? activeTabBorder
                        : cn(
                            "border-transparent",
                            mutedText,
                            atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white",
                          ),
                    )}
                  >
                    {uiLabels.uniTab}
                  </button>
                </div>
              </div>
            )}

            {/* Body */}
            {sheetExpanded && (
              <div className={cn("flex-1 overflow-y-auto px-4 py-3", divideHairline)}>
                {showTr && translatingExplain && (
                  <div
                    className={cn(
                      "mb-3 flex items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-[11px] font-medium",
                      subtleSurface,
                      mutedText,
                    )}
                  >
                    <span>{uiLabels.translatingNote}</span>
                    <button
                      type="button"
                      onClick={() => setTranslateRetryTick((t) => t + 1)}
                      className={cn("font-bold underline", accentText)}
                    >
                      {uiLabels.translationRetry}
                    </button>
                  </div>
                )}

                {/* ==================== VIEW 1: EASY SUMMARY (DEFAULT) ==================== */}
                {dossierView === "easy" && (
                  <div className={cn("divide-y text-[13.5px] leading-[1.8]", divideHairline)}>
                    {/* Plain Quick Summary */}
                    <section className="pb-3.5">
                      <h3 className={cn("text-xs font-bold", accentText)}>
                        {uiLabels.quickSummary}
                      </h3>
                      <div className="mt-1.5">
                        {selectedBone &&
                          renderFieldText(
                            selectedBone.summaryAr,
                            "sum",
                            `${selectedBone.nameEn} (${selectedBone.nameLatin}) — ${selectedBone.classification} bone in the ${selectedBone.division} skeleton.`,
                          )}
                        {selectedMuscle &&
                          renderFieldText(
                            selectedMuscle.summaryAr,
                            "sum",
                            `${selectedMuscle.nameEn} (${selectedMuscle.nameLatin}) — ${selectedMuscle.innervationEnAr}`,
                          )}
                        {selectedNerve &&
                          renderFieldText(
                            selectedNerve.summaryAr,
                            "sum",
                            `${selectedNerve.nameEn} (${selectedNerve.nameLatin}) — ${selectedNerve.rootsOrOriginEn}`,
                          )}
                        {selectedVisceral &&
                          renderFieldText(
                            selectedVisceral.summaryAr,
                            "sum",
                            `${selectedVisceral.nameEn} (${selectedVisceral.nameLatin}) — ${selectedVisceral.divisionLabelEn}`,
                          )}
                      </div>
                    </section>

                    {/* Essential Key Facts */}
                    <section className="space-y-3 py-3.5">
                      <h3 className="text-xs font-bold">{uiLabels.keyFacts}</h3>

                      {selectedBone && (
                        <div className="space-y-2.5">
                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.typeAndCount}
                            </p>
                            <div className="mt-0.5">
                              {renderFieldText(
                                `${selectedBone.classificationAr} · العدد في الجسم: ${selectedBone.countInBody}`,
                                "cls",
                                `${selectedBone.classification.toUpperCase()} bone · Count in body: ${selectedBone.countInBody}`,
                              )}
                            </div>
                          </div>

                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.landmarks}
                            </p>
                            <ul className="mt-1 space-y-1 text-[12.5px]">
                              {selectedBone.landmarks.map((lm) => (
                                <li key={lm.en} className="flex flex-wrap items-baseline gap-x-1.5">
                                  <span className={cn("font-semibold", accentText)} dir="ltr">
                                    {lm.en}
                                  </span>
                                  {showAr && (
                                    <span className={mutedText} dir="rtl">
                                      — {lm.ar}
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </div>

                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.articulations}
                            </p>
                            <div className="mt-0.5 text-[12.5px]">
                              {renderFieldText(
                                selectedBone.articulationsAr.join(" · "),
                                "art",
                              )}
                            </div>
                          </div>
                        </div>
                      )}

                      {selectedMuscle && (
                        <div className="space-y-2.5">
                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.origin}
                            </p>
                            <div className="mt-0.5 text-[13px]">
                              {renderFieldText(selectedMuscle.originAr, "orig")}
                            </div>
                          </div>
                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.insertion}
                            </p>
                            <div className="mt-0.5 text-[13px]">
                              {renderFieldText(selectedMuscle.insertionAr, "ins")}
                            </div>
                          </div>
                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.innervation}
                            </p>
                            <div className="mt-0.5 text-[13px]">
                              {renderFieldText(
                                selectedMuscle.innervationEnAr,
                                "inn",
                                selectedMuscle.innervationEnAr,
                              )}
                            </div>
                          </div>
                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.action}
                            </p>
                            <div className="mt-0.5 text-[13px]">
                              {renderFieldText(selectedMuscle.actionAr, "act")}
                            </div>
                          </div>
                        </div>
                      )}

                      {selectedNerve && selectedNerveUni && (
                        <div className="space-y-2.5">
                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.rootsOrigin}
                            </p>
                            <p className={cn("mt-0.5 text-[12px] font-semibold", accentText)} dir="ltr">
                              {selectedNerve.rootsOrOriginEn}
                            </p>
                            <div className="mt-0.5 text-[13px]">
                              {renderFieldText(selectedNerveUni.originAndRootsAr, "orig")}
                            </div>
                          </div>
                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.courseForamina}
                            </p>
                            <div className="mt-0.5 text-[13px]">
                              {renderFieldText(selectedNerveUni.courseAndForaminaAr, "course")}
                            </div>
                          </div>
                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.branchesTargets}
                            </p>
                            <div className="mt-0.5 text-[13px]">
                              {renderFieldText(selectedNerveUni.branchesAndTargetsAr, "branches")}
                            </div>
                          </div>
                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.bloodSupply}
                            </p>
                            <div className="mt-0.5 text-[13px]">
                              {renderFieldText(selectedNerveUni.arterialSupplyAr, "blood")}
                            </div>
                          </div>
                        </div>
                      )}

                      {selectedVisceral && (
                        <div className="space-y-2.5">
                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.anatLevel}
                            </p>
                            <div className="mt-0.5 text-[13px]">
                              {renderFieldText(selectedVisceral.anatomicalLevelAr, "vLvl")}
                            </div>
                          </div>
                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.primaryFunction}
                            </p>
                            <div className="mt-0.5 text-[13px]">
                              {renderFieldText(selectedVisceral.primaryFunctionAr, "vFunc")}
                            </div>
                          </div>
                          <div>
                            <p className={cn("text-[11px] font-semibold", mutedText)}>
                              {uiLabels.keyRelations}
                            </p>
                            <div className="mt-0.5 text-[13px]">
                              {renderFieldText(selectedVisceral.keyRelationsOrSupplyAr, "vSup")}
                            </div>
                          </div>
                        </div>
                      )}
                    </section>

                    {/* Concise Clinical Note */}
                    <section className="py-3.5">
                      <div className={cn("rounded-lg border p-3", subtleSurface)}>
                        <h3 className={cn("text-xs font-bold", accentText)}>
                          {uiLabels.clinicalNote}
                        </h3>
                        <div className="mt-1 text-[13px]">
                          {selectedBone &&
                            renderFieldText(selectedBone.clinicalNotesAr, "clin")}
                          {selectedMuscle &&
                            renderFieldText(selectedMuscle.clinicalNotesAr, "clin")}
                          {selectedNerve &&
                            selectedNerveUni &&
                            renderFieldText(selectedNerveUni.clinicalCoreAr, "clin")}
                          {selectedVisceral &&
                            renderFieldText(selectedVisceral.clinicalNotesAr, "clin")}
                        </div>
                      </div>

                      {dossierAtlasImages.length > 0 && (
                        <div className="mt-3">
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className={cn("text-[11px] font-bold", accentText)}>
                              {showAr
                                ? "صور الأطلس الجامعي والمجهر الحقيقية"
                                : "University Atlas & Real Lab Specimens"}
                            </span>
                            <span className={cn("text-[10px] font-semibold", mutedText)}>
                              {dossierAtlasImages.length}{" "}
                              {showAr ? "لوحات حقيقية" : "plates"}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {dossierAtlasImages.slice(0, 2).map((img) => (
                              <button
                                key={img.id}
                                type="button"
                                onClick={() => setFullPageOpen(true)}
                                className={cn(
                                  "group overflow-hidden rounded-xl border text-start transition hover:opacity-95",
                                  subtleSurface,
                                )}
                              >
                                <div
                                  className={cn(
                                    "h-24 w-full overflow-hidden",
                                    img.darkBackdrop ? "bg-[#0b0e14]" : "bg-white",
                                  )}
                                >
                                  <img
                                    src={img.src}
                                    alt={img.titleEn}
                                    referrerPolicy="no-referrer"
                                    loading="lazy"
                                    className="h-full w-full object-cover object-center transition-transform duration-200 group-hover:scale-105"
                                  />
                                </div>
                                <p className="truncate px-2 py-1.5 text-[10.5px] font-bold">
                                  {showAr && !showTr ? img.badgeAr : img.badgeEn}
                                </p>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <button
                          type="button"
                          onClick={() => setFullPageOpen(true)}
                          className={cn(
                            "flex h-9 w-full items-center justify-center gap-2 rounded-lg text-xs font-bold transition-opacity hover:opacity-90",
                            accentBg,
                          )}
                        >
                          <FileText className="size-4" />
                          <span>{uiLabels.fullPageBtn}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDossierView("university")}
                          className={cn(
                            "flex h-9 w-full items-center justify-center gap-2 rounded-lg border text-xs font-bold transition-colors",
                            subtleSurface,
                            accentText,
                            atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/10",
                          )}
                        >
                          <GraduationCap className="size-4" />
                          <span>{uiLabels.showUniBtn}</span>
                        </button>
                      </div>
                    </section>
                  </div>
                )}

                {/* ==================== VIEW 2: COLLAPSIBLE UNIVERSITY LECTURE ==================== */}
                {dossierView === "university" && (
                  <div className={cn("divide-y", divideHairline)}>
                    {selectedBone && (
                      <>
                        {selectedBoneOxford &&
                          renderAccordion(
                            "arch",
                            uiLabels.uniSecArch,
                            <>
                              <div>
                                <h4 className={cn("text-xs font-bold", accentText)}>
                                  Microarchitecture
                                </h4>
                                <div className="mt-1">
                                  {renderFieldText(
                                    selectedBoneOxford.structuralArchitectureAr,
                                    "oxArch",
                                  )}
                                </div>
                              </div>
                              <div>
                                <h4 className="text-xs font-bold">{uiLabels.biomechanics}</h4>
                                <div className="mt-1">
                                  {renderFieldText(
                                    selectedBoneOxford.biomechanicsAr,
                                    "oxBio",
                                  )}
                                </div>
                              </div>
                              <div>
                                <h4 className="text-xs font-bold">{uiLabels.embryology}</h4>
                                <div className="mt-1">
                                  {renderFieldText(
                                    selectedBoneOxford.embryologyOriginAr,
                                    "oxEmb",
                                  )}
                                </div>
                              </div>
                            </>,
                          )}

                        {renderAccordion(
                          "detail",
                          uiLabels.uniSecDetail,
                          <>
                            {selectedBoneUni && (
                              <>
                                <div>
                                  <h4 className={cn("text-xs font-bold", accentText)}>
                                    Osteology & Surfaces
                                  </h4>
                                  <div className="mt-1.5">
                                    {renderFieldLines(
                                      selectedBoneUni.osteologyPartsAr,
                                      "uParts",
                                    )}
                                  </div>
                                </div>
                                <div>
                                  <h4 className="text-xs font-bold">{uiLabels.rightLeftGuide}</h4>
                                  <div className="mt-1">
                                    {renderFieldText(
                                      selectedBoneUni.anatomicalPositionAndSideAr,
                                      "uPos",
                                    )}
                                  </div>
                                </div>
                              </>
                            )}
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.articulations}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedBone.articulationsAr.join(" · "), "art")}
                              </div>
                            </div>
                          </>,
                        )}

                        {selectedBoneUni &&
                          renderAccordion(
                            "attach",
                            uiLabels.uniSecAttach,
                            <>
                              <div>
                                <h4 className={cn("text-xs font-bold", accentText)}>
                                  {uiLabels.originsList}
                                </h4>
                                <div className="mt-1.5">
                                  {renderFieldLines(
                                    selectedBoneUni.musclesAndLigamentsAr.origins,
                                    "uOrig",
                                  )}
                                </div>
                              </div>
                              <div>
                                <h4 className="text-xs font-bold">{uiLabels.insertionsList}</h4>
                                <div className="mt-1.5">
                                  {renderFieldLines(
                                    selectedBoneUni.musclesAndLigamentsAr.insertions,
                                    "uIns",
                                  )}
                                </div>
                              </div>
                              <div>
                                <h4 className="text-xs font-bold">{uiLabels.ligamentsList}</h4>
                                <div className="mt-1.5">
                                  {renderFieldLines(
                                    selectedBoneUni.musclesAndLigamentsAr.ligaments,
                                    "uLig",
                                  )}
                                </div>
                              </div>
                            </>,
                          )}

                        {selectedBoneUni &&
                          renderAccordion(
                            "vascular",
                            uiLabels.uniSecVascular,
                            <>
                              <div>
                                <h4 className={cn("text-xs font-bold", accentText)}>
                                  {uiLabels.arteriesList}
                                </h4>
                                <div className="mt-1.5">
                                  {renderFieldLines(
                                    selectedBoneUni.neurovascularAr.arteries,
                                    "uArt",
                                  )}
                                </div>
                              </div>
                              <div>
                                <h4 className="text-xs font-bold">{uiLabels.nervesList}</h4>
                                <div className="mt-1.5">
                                  {renderFieldLines(
                                    selectedBoneUni.neurovascularAr.nerves,
                                    "uNerv",
                                  )}
                                </div>
                              </div>
                              <div>
                                <h4 className="text-xs font-bold">{uiLabels.ossification}</h4>
                                <div className="mt-1">
                                  {renderFieldText(selectedBoneUni.ossificationAr, "uOss")}
                                </div>
                              </div>
                            </>,
                          )}

                        {renderAccordion(
                          "clinical",
                          uiLabels.uniSecClinical,
                          <>
                            <div className={cn("rounded-lg border p-3", subtleSurface)}>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.clinicalNote}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedBone.clinicalNotesAr, "clin")}
                              </div>
                            </div>
                            {selectedBoneUni && (
                              <div>
                                <h4 className="text-xs font-bold">
                                  Orthopedics & Radiology
                                </h4>
                                <div className="mt-1.5">
                                  {renderFieldLines(
                                    selectedBoneUni.advancedClinicalAr,
                                    "uClin",
                                  )}
                                </div>
                              </div>
                            )}
                            {selectedBoneOxford && (
                              <div className={cn("rounded-lg border p-3", subtleSurface)}>
                                <h4 className={cn("text-xs font-bold", accentText)}>
                                  {uiLabels.examPearls}
                                </h4>
                                <div className="mt-1.5">
                                  {renderFieldLines(selectedBoneOxford.examPearlsAr, "oxPearls")}
                                </div>
                              </div>
                            )}
                            {selectedBoneUni && (
                              <div>
                                <h4 className={cn("flex items-center gap-1.5 text-xs font-bold", mutedText)}>
                                  <BookOpen className="size-3.5" />
                                  <span>{uiLabels.references}</span>
                                </h4>
                                <ul className={cn("mt-1.5 space-y-1 font-mono text-[11px]", mutedText)} dir="ltr">
                                  {selectedBoneUni.references.map((ref) => (
                                    <li key={ref}>{ref}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </>,
                        )}
                      </>
                    )}

                    {selectedMuscle && selectedMuscleUni && (
                      <>
                        {renderAccordion(
                          "arch",
                          uiLabels.uniSecArch,
                          <>
                            <div>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                Architecture & Fibers
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(
                                  selectedMuscleUni.architectureAndFiberTypeAr,
                                  "mArch",
                                )}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.biomechanics}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedMuscleUni.biomechanicsAndLeverAr, "mBio")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.embryology}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedMuscleUni.embryologyMyotomeAr, "mEmb")}
                              </div>
                            </div>
                          </>,
                        )}

                        {renderAccordion(
                          "detail",
                          uiLabels.uniSecDetail,
                          <>
                            <div>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.origin}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedMuscleUni.originExactAr, "mOrig")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.insertion}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedMuscleUni.insertionExactAr, "mIns")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">Relations</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedMuscleUni.relationsAr, "mRel")}
                              </div>
                            </div>
                          </>,
                        )}

                        {renderAccordion(
                          "attach",
                          uiLabels.uniSecAttach,
                          <>
                            <div>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.action}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedMuscleUni.primaryActionsAr, "mAct")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.synergists}</h4>
                              <div className="mt-1">
                                {renderFieldText(
                                  selectedMuscleUni.synergistsAndAntagonistsAr,
                                  "mSyn",
                                )}
                              </div>
                            </div>
                            <div className={cn("rounded-lg border p-3", subtleSurface)}>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.bedsideTest}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedMuscleUni.functionalTestAr, "mTest")}
                              </div>
                            </div>
                          </>,
                        )}

                        {renderAccordion(
                          "vascular",
                          uiLabels.uniSecVascular,
                          <>
                            <div>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.innervation}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedMuscleUni.motorInnervationAr, "mInn")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.myotomeReflex}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedMuscleUni.myotomeAndReflexAr, "mMyo")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.arteriesList}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedMuscleUni.arterialSupplyAr, "mArt")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.venousDrainage}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedMuscleUni.venousLymphaticAr, "mVen")}
                              </div>
                            </div>
                          </>,
                        )}

                        {renderAccordion(
                          "clinical",
                          uiLabels.uniSecClinical,
                          <>
                            <div className={cn("rounded-lg border p-3", subtleSurface)}>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.clinicalNote}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedMuscleUni.clinicalCoreAr, "mCore")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">Syndromes & Palsies</h4>
                              <div className="mt-1.5">
                                {renderFieldLines(selectedMuscleUni.clinicalSyndromesAr, "mClin")}
                              </div>
                            </div>
                            <div className={cn("rounded-lg border p-3", subtleSurface)}>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.examPearls}
                              </h4>
                              <div className="mt-1.5">
                                {renderFieldLines(selectedMuscleUni.examPearlsAr, "mPearls")}
                              </div>
                            </div>
                            <div>
                              <h4 className={cn("flex items-center gap-1.5 text-xs font-bold", mutedText)}>
                                <BookOpen className="size-3.5" />
                                <span>{uiLabels.references}</span>
                              </h4>
                              <ul className={cn("mt-1.5 space-y-1 font-mono text-[11px]", mutedText)} dir="ltr">
                                {selectedMuscleUni.references.map((ref) => (
                                  <li key={ref}>{ref}</li>
                                ))}
                              </ul>
                            </div>
                          </>,
                        )}
                      </>
                    )}

                    {selectedNerve && selectedNerveUni && (
                      <>
                        {renderAccordion(
                          "arch",
                          uiLabels.uniSecArch,
                          <>
                            <div>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                Cytoarchitecture & Neurobiology
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(
                                  selectedNerveUni.overviewAndArchitectureAr,
                                  "nArch",
                                )}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">Tracts & Pathways</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedNerveUni.pathwaysAndTractsAr, "nPath")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.embryology}</h4>
                              <div className="mt-1">
                                {renderFieldText(
                                  selectedNerveUni.embryologyNeuralTubeAr,
                                  "nEmb",
                                )}
                              </div>
                            </div>
                          </>,
                        )}

                        {renderAccordion(
                          "detail",
                          uiLabels.uniSecDetail,
                          <>
                            <div>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.rootsOrigin}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedNerveUni.originAndRootsAr, "orig")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.courseForamina}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedNerveUni.courseAndForaminaAr, "course")}
                              </div>
                            </div>
                          </>,
                        )}

                        {renderAccordion(
                          "attach",
                          uiLabels.uniSecAttach,
                          <>
                            <div>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.branchesTargets}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedNerveUni.branchesAndTargetsAr, "branches")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.modalitiesReflexes}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedNerveUni.modalitiesAndReflexesAr, "nMod")}
                              </div>
                            </div>
                            <div className={cn("rounded-lg border p-3", subtleSurface)}>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.bedsideTest}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedNerveUni.bedsideNeuroExamAr, "nExam")}
                              </div>
                            </div>
                          </>,
                        )}

                        {renderAccordion(
                          "vascular",
                          uiLabels.uniSecVascular,
                          <>
                            <div>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.arteriesList}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedNerveUni.arterialSupplyAr, "blood")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.venousDrainage}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedNerveUni.venousCsfDrainageAr, "nVen")}
                              </div>
                            </div>
                          </>,
                        )}

                        {renderAccordion(
                          "clinical",
                          uiLabels.uniSecClinical,
                          <>
                            <div className={cn("rounded-lg border p-3", subtleSurface)}>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.clinicalNote}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedNerveUni.clinicalCoreAr, "clin")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">Syndromes, Strokes & Palsies</h4>
                              <div className="mt-1.5">
                                {renderFieldLines(selectedNerveUni.clinicalSyndromesAr, "nClin")}
                              </div>
                            </div>
                            <div className={cn("rounded-lg border p-3", subtleSurface)}>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.examPearls}
                              </h4>
                              <div className="mt-1.5">
                                {renderFieldLines(selectedNerveUni.examPearlsAr, "nPearls")}
                              </div>
                            </div>
                            <div>
                              <h4 className={cn("flex items-center gap-1.5 text-xs font-bold", mutedText)}>
                                <BookOpen className="size-3.5" />
                                <span>{uiLabels.references}</span>
                              </h4>
                              <ul className={cn("mt-1.5 space-y-1 font-mono text-[11px]", mutedText)} dir="ltr">
                                {selectedNerveUni.references.map((ref) => (
                                  <li key={ref}>{ref}</li>
                                ))}
                              </ul>
                            </div>
                          </>,
                        )}
                      </>
                    )}

                    {selectedVisceral && selectedVisceralUni && (
                      <>
                        {renderAccordion(
                          "arch",
                          uiLabels.uniSecArch,
                          <>
                            <div>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                Histology & Architecture
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(
                                  selectedVisceralUni.overviewAndHistologyAr,
                                  "vArch",
                                )}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.physiology}</h4>
                              <div className="mt-1">
                                {renderFieldText(
                                  selectedVisceralUni.physiologyAndRegulationAr,
                                  "vPhys",
                                )}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.embryology}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedVisceralUni.embryologyAr, "vEmb")}
                              </div>
                            </div>
                          </>,
                        )}

                        {renderAccordion(
                          "detail",
                          uiLabels.uniSecDetail,
                          <>
                            <div>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.anatLevel}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedVisceral.anatomicalLevelAr, "vLvl")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.keyRelations}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedVisceralUni.anatomicalRelationsAr, "vRel")}
                              </div>
                            </div>
                          </>,
                        )}

                        {renderAccordion(
                          "attach",
                          uiLabels.uniSecAttach,
                          <>
                            <div>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.primaryFunction}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedVisceral.primaryFunctionAr, "vFunc")}
                              </div>
                            </div>
                            <div className={cn("rounded-lg border p-3", subtleSurface)}>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.bedsideTest}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedVisceralUni.bedsideExamAr, "vExam")}
                              </div>
                            </div>
                          </>,
                        )}

                        {renderAccordion(
                          "vascular",
                          uiLabels.uniSecVascular,
                          <>
                            <div>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.arteriesList}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedVisceralUni.arterialSupplyAr, "vArt")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.venousDrainage}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedVisceralUni.venousLymphaticAr, "vVen")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.innervation}</h4>
                              <div className="mt-1">
                                {renderFieldText(selectedVisceralUni.innervationAr, "vInn")}
                              </div>
                            </div>
                          </>,
                        )}

                        {renderAccordion(
                          "clinical",
                          uiLabels.uniSecClinical,
                          <>
                            <div className={cn("rounded-lg border p-3", subtleSurface)}>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.clinicalNote}
                              </h4>
                              <div className="mt-1">
                                {renderFieldText(selectedVisceralUni.clinicalCoreAr, "vCore")}
                              </div>
                            </div>
                            <div>
                              <h4 className="text-xs font-bold">{uiLabels.clinicalSyndromes}</h4>
                              <div className="mt-1.5">
                                {renderFieldLines(
                                  selectedVisceralUni.clinicalSyndromesAr,
                                  "vClin",
                                )}
                              </div>
                            </div>
                            <div className={cn("rounded-lg border p-3", subtleSurface)}>
                              <h4 className={cn("text-xs font-bold", accentText)}>
                                {uiLabels.examPearls}
                              </h4>
                              <div className="mt-1.5">
                                {renderFieldLines(selectedVisceralUni.examPearlsAr, "vPearls")}
                              </div>
                            </div>
                            <div>
                              <h4 className={cn("flex items-center gap-1.5 text-xs font-bold", mutedText)}>
                                <BookOpen className="size-3.5" />
                                <span>{uiLabels.references}</span>
                              </h4>
                              <ul className={cn("mt-1.5 space-y-1 font-mono text-[11px]", mutedText)} dir="ltr">
                                {selectedVisceralUni.references.map((ref) => (
                                  <li key={ref}>{ref}</li>
                                ))}
                              </ul>
                            </div>
                          </>,
                        )}
                      </>
                    )}

                    <div className="pt-3">
                      <button
                        type="button"
                        onClick={() => setDossierView("easy")}
                        className={cn(
                          "flex h-9 w-full items-center justify-center rounded-lg border text-xs font-bold transition-colors",
                          subtleSurface,
                          mutedText,
                          atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white",
                        )}
                      >
                        {uiLabels.backToEasyBtn}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Footer CTA */}
            {sheetExpanded && (
              <div className={cn("grid shrink-0 grid-cols-2 gap-2 border-t px-4 py-2.5", hairline)}>
                <button
                  type="button"
                  onClick={() => setFullPageOpen(true)}
                  className={cn(
                    "flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border text-xs font-bold transition-colors",
                    subtleSurface,
                    accentText,
                    atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/10",
                  )}
                >
                  <FileText className="size-3.5" />
                  <span className="truncate">{uiLabels.fullPageBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => focusTarget(selected)}
                  className={cn(
                    "flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-opacity hover:opacity-90",
                    accentBg,
                  )}
                >
                  <Maximize2 className="size-3.5" />
                  <span className="truncate">
                    {selectedBone
                      ? uiLabels.focusCameraBone
                      : selectedMuscle
                        ? uiLabels.focusCameraMuscle
                        : selectedNerve
                          ? uiLabels.focusCameraNerve
                          : uiLabels.focusCameraVisceral}
                  </span>
                </button>
              </div>
            )}
          </aside>
        );
      })()}

      {/* Compact On-Demand Bottom Dock (Yields on mobile when Info Window or Dossier is open; shifts cleanly away from desktop panels) */}
      {!hideHud && (
        <div
          className={cn(
            "pointer-events-none absolute bottom-3 z-20 flex-col items-center gap-2 px-3 transition-all",
            hasOpenDossier || hasInfoWindow
              ? cn(
                  "hidden md:flex",
                  hasOpenDossier ? "lg:left-[444px]" : "md:left-4",
                  hasInfoWindow ? "md:right-[368px]" : "md:right-4",
                )
              : "inset-x-0 flex",
          )}
        >
          {/* Regions & Camera Popover */}
          {activeToolPanel === "regions" && (
            <div
              className={cn(
                "pointer-events-auto w-full max-w-md rounded-xl border p-3.5",
                panelSurface,
              )}
            >
              <div className={cn("mb-3 flex items-center justify-between border-b pb-2", hairline)}>
                <span className="flex items-center gap-1.5 text-xs font-bold">
                  <Compass className={cn("size-3.5", accentText)} />
                  <span>المناطق التشريحية والمنظور</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveToolPanel("none")}
                  aria-label="إغلاق لوحة المناطق"
                  className={cn(
                    "grid size-7 place-items-center rounded-md transition-colors",
                    mutedText,
                    atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/10",
                  )}
                >
                  <X className="size-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {systemMode === "skeleton"
                  ? BONE_REGIONS.map((reg) => (
                      <button
                        key={reg.id}
                        type="button"
                        onClick={() => handleBoneRegionSelect(reg.id)}
                        className={cn(
                          "h-8 rounded-lg border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors",
                          boneRegion === reg.id
                            ? cn("border-transparent", accentBg)
                            : cn(
                                subtleSurface,
                                atlasLightTheme ? "hover:bg-[#e2e8f0]/60" : "hover:bg-white/10",
                              ),
                        )}
                      >
                        {reg.labelAr}
                      </button>
                    ))
                  : systemMode === "muscles"
                    ? MUSCLE_REGIONS.map((reg) => (
                        <button
                          key={reg.id}
                          type="button"
                          onClick={() => handleMuscleRegionSelect(reg.id)}
                          className={cn(
                            "h-8 rounded-lg border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors",
                            muscleRegion === reg.id
                              ? cn("border-transparent", accentBg)
                              : cn(
                                  subtleSurface,
                                  atlasLightTheme ? "hover:bg-[#e2e8f0]/60" : "hover:bg-white/10",
                                ),
                          )}
                        >
                          {reg.labelAr}
                        </button>
                      ))
                    : systemMode === "nervous"
                      ? NERVE_REGIONS.map((reg) => (
                          <button
                            key={reg.id}
                            type="button"
                            onClick={() => handleNerveRegionSelect(reg.id)}
                            className={cn(
                              "h-8 rounded-lg border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors",
                              nerveRegion === reg.id
                                ? cn("border-transparent", accentBg)
                                : cn(
                                    subtleSurface,
                                    atlasLightTheme ? "hover:bg-[#e2e8f0]/60" : "hover:bg-white/10",
                                  ),
                            )}
                          >
                            {reg.labelAr}
                          </button>
                        ))
                      : visceralMeta?.regions.map((reg) => (
                          <button
                            key={reg.id}
                            type="button"
                            onClick={() => handleVisceralRegionSelect(reg.id)}
                            className={cn(
                              "h-8 rounded-lg border px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors",
                              visceralRegion === reg.id
                                ? cn("border-transparent", accentBg)
                                : cn(
                                    subtleSurface,
                                    atlasLightTheme ? "hover:bg-[#e2e8f0]/60" : "hover:bg-white/10",
                                  ),
                            )}
                          >
                            {reg.labelAr}
                          </button>
                        ))}
              </div>

              <div className={cn("mt-3 flex flex-wrap items-center gap-1.5 border-t pt-3", hairline)}>
                {(
                  [
                    { id: "front", label: "أمامي" },
                    { id: "back", label: "خلفي" },
                    { id: "side", label: "جانبي" },
                    { id: "head", label: "الرأس" },
                  ] as const
                ).map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleCameraPreset(v.id)}
                    className={cn(
                      "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                      subtleSurface,
                      atlasLightTheme ? "hover:bg-[#e2e8f0]/60" : "hover:bg-white/10",
                    )}
                  >
                    {v.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleCameraPreset("reset")}
                  className={cn(
                    "mr-auto flex h-8 items-center gap-1 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                    subtleSurface,
                    atlasLightTheme ? "hover:bg-[#e2e8f0]/60" : "hover:bg-white/10",
                  )}
                >
                  <RotateCcw className="size-3" />
                  <span>إعادة ضبط</span>
                </button>
              </div>
            </div>
          )}

          {/* Layers, Quiz & Dissection Tools Popover */}
          {activeToolPanel === "tools" && (
            <div
              className={cn(
                "pointer-events-auto w-full max-w-md rounded-xl border p-3.5",
                panelSurface,
              )}
            >
              <div className={cn("mb-3 flex items-center justify-between border-b pb-2", hairline)}>
                <span className="flex items-center gap-1.5 text-xs font-bold">
                  <Layers className={cn("size-3.5", accentText)} />
                  <span>الطبقات وأدوات التشريح</span>
                </span>
                <button
                  type="button"
                  onClick={() => setActiveToolPanel("none")}
                  aria-label="إغلاق لوحة الأدوات"
                  className={cn(
                    "grid size-7 place-items-center rounded-md transition-colors",
                    mutedText,
                    atlasLightTheme ? "hover:bg-[#f1f5f9]" : "hover:bg-white/10",
                  )}
                >
                  <X className="size-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {systemMode === "skeleton" ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowBonesLayer((v) => !v)}
                      aria-pressed={showBonesLayer}
                      className={cn(
                        "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                        showBonesLayer
                          ? cn("border-transparent", accentBg)
                          : cn(subtleSurface, mutedText),
                      )}
                    >
                      طبقة العظام
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCartilageLayer((v) => !v)}
                      aria-pressed={showCartilageLayer}
                      className={cn(
                        "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                        showCartilageLayer
                          ? cn("border-transparent", accentBg)
                          : cn(subtleSurface, mutedText),
                      )}
                    >
                      الغضاريف والأقراص
                    </button>
                  </>
                ) : systemMode === "muscles" ? (
                  <button
                    type="button"
                    onClick={() => setShowBonesUnderMuscles((v) => !v)}
                    aria-pressed={showBonesUnderMuscles}
                    className={cn(
                      "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                      showBonesUnderMuscles
                        ? cn("border-transparent", accentBg)
                        : cn(subtleSurface, mutedText),
                    )}
                  >
                    تشريح الصدر لإظهار العظام
                  </button>
                ) : (
                  <>
                    {supportsInBodyContext(systemMode) && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSetBodyDissectionMode("in_body")}
                          aria-pressed={bodyDissectionMode === "in_body"}
                          className={cn(
                            "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                            bodyDissectionMode === "in_body"
                              ? cn("border-transparent", accentBg)
                              : cn(subtleSurface, mutedText),
                          )}
                        >
                          داخل جسم الإنسان
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetBodyDissectionMode("extracted")}
                          aria-pressed={bodyDissectionMode === "extracted"}
                          className={cn(
                            "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                            bodyDissectionMode === "extracted"
                              ? cn("border-transparent", accentBg)
                              : cn(subtleSurface, mutedText),
                          )}
                        >
                          فصل بجانب الجسم
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetBodyDissectionMode("isolated")}
                          aria-pressed={bodyDissectionMode === "isolated"}
                          className={cn(
                            "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                            bodyDissectionMode === "isolated"
                              ? cn("border-transparent", accentBg)
                              : cn(subtleSurface, mutedText),
                          )}
                        >
                          عزل الجهاز فقط
                        </button>
                        {bodyDissectionMode !== "isolated" && (
                          <>
                            <button
                              type="button"
                              onClick={() => setShowContextMuscles((v) => !v)}
                              aria-pressed={showContextMuscles}
                              className={cn(
                                "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                                showContextMuscles
                                  ? cn("border-transparent", accentBg)
                                  : cn(subtleSurface, mutedText),
                              )}
                            >
                              طبقة العضلات
                            </button>
                            <button
                              type="button"
                              onClick={() => setShowContextSkeleton((v) => !v)}
                              aria-pressed={showContextSkeleton}
                              className={cn(
                                "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                                showContextSkeleton
                                  ? cn("border-transparent", accentBg)
                                  : cn(subtleSurface, mutedText),
                              )}
                            >
                              طبقة الهيكل العظمي
                            </button>
                            <button
                              type="button"
                              onClick={() => setOpenBodyWindow((v) => !v)}
                              aria-pressed={openBodyWindow}
                              className={cn(
                                "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                                openBodyWindow
                                  ? cn("border-transparent", accentBg)
                                  : cn(subtleSurface, mutedText),
                              )}
                            >
                              فتح نافذة التجويف
                            </button>
                          </>
                        )}
                      </>
                    )}

                    {systemMode === "nervous" && (
                      <>
                        <button
                          type="button"
                          onClick={() => setShowNervousCnsLayer((v) => !v)}
                          aria-pressed={showNervousCnsLayer}
                          className={cn(
                            "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                            showNervousCnsLayer
                              ? cn("border-transparent", accentBg)
                              : cn(subtleSurface, mutedText),
                          )}
                        >
                          المركزي (CNS)
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowNervousCranialLayer((v) => !v)}
                          aria-pressed={showNervousCranialLayer}
                          className={cn(
                            "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                            showNervousCranialLayer
                              ? cn("border-transparent", accentBg)
                              : cn(subtleSurface, mutedText),
                          )}
                        >
                          الأعصاب القحفية
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowNervousPeripheralLayer((v) => !v)}
                          aria-pressed={showNervousPeripheralLayer}
                          className={cn(
                            "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                            showNervousPeripheralLayer
                              ? cn("border-transparent", accentBg)
                              : cn(subtleSurface, mutedText),
                          )}
                        >
                          الأعصاب المحيطية
                        </button>
                        <button
                          type="button"
                          onClick={() => setTranslucentCortex((v) => !v)}
                          aria-pressed={translucentCortex}
                          className={cn(
                            "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                            translucentCortex
                              ? cn("border-transparent", accentBg)
                              : cn(subtleSurface, mutedText),
                          )}
                        >
                          تشريح القشرة الداخلية
                        </button>
                      </>
                    )}
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setXRayOthers((v) => !v)}
                  aria-pressed={xRayOthers}
                  className={cn(
                    "h-8 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                    xRayOthers
                      ? cn("border-transparent", accentBg)
                      : cn(subtleSurface, mutedText),
                  )}
                >
                  عزل العضو المحدد
                </button>

                <button
                  type="button"
                  onClick={handleToggleQuiz}
                  className={cn(
                    "flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors",
                    quizActive
                      ? cn("border-transparent", accentBg)
                      : cn(subtleSurface, mutedText),
                  )}
                >
                  <HelpCircle className="size-3.5" />
                  <span>{quizActive ? "إنهاء الاختبار" : "اختبر تشريحك"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveToolPanel("none");
                    setHideHud(true);
                  }}
                  className={cn(
                    "flex h-8 items-center gap-1.5 rounded-lg border px-3 text-[11px] font-semibold whitespace-nowrap transition-colors sm:hidden",
                    subtleSurface,
                    mutedText,
                  )}
                >
                  <EyeOff className="size-3.5" />
                  <span>إخفاء الواجهة</span>
                </button>
              </div>

              <label
                className={cn(
                  "mt-3 flex items-center justify-between gap-3 border-t pt-3 text-xs font-semibold",
                  hairline,
                )}
              >
                <span className="shrink-0">تفكيك أجزاء الجهاز</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(explodeAmount * 100)}
                  onChange={(e) => setExplodeAmount(Number(e.target.value) / 100)}
                  className={cn("h-1.5 flex-1", sliderAccentClass)}
                />
                <span className={cn("w-9 text-left font-mono text-[11px] tabular-nums", mutedText)}>
                  {Math.round(explodeAmount * 100)}%
                </span>
              </label>
            </div>
          )}

          {/* Direct University Body-vs-Separation Switcher for Systemic Views */}
          {supportsInBodyContext(systemMode) && activeToolPanel === "none" && !quizActive && (
            <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5">
              <div
                className={cn(
                  "flex items-center overflow-hidden rounded-lg border p-0.5",
                  panelSurface,
                )}
              >
                <button
                  type="button"
                  onClick={() => handleSetBodyDissectionMode("in_body")}
                  aria-pressed={bodyDissectionMode === "in_body"}
                  className={cn(
                    "flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors",
                    bodyDissectionMode === "in_body"
                      ? accentBg
                      : cn(mutedText, atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white"),
                  )}
                >
                  <User className="size-3.5 shrink-0" />
                  <span>داخل الجسم</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSetBodyDissectionMode("extracted")}
                  aria-pressed={bodyDissectionMode === "extracted"}
                  className={cn(
                    "flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors",
                    bodyDissectionMode === "extracted"
                      ? accentBg
                      : cn(mutedText, atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white"),
                  )}
                >
                  <Columns2 className="size-3.5 shrink-0" />
                  <span>فصل بجانبه</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSetBodyDissectionMode("isolated")}
                  aria-pressed={bodyDissectionMode === "isolated"}
                  className={cn(
                    "flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors",
                    bodyDissectionMode === "isolated"
                      ? accentBg
                      : cn(mutedText, atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white"),
                  )}
                >
                  <Unplug className="size-3.5 shrink-0" />
                  <span>عزل الجهاز</span>
                </button>
              </div>

              {bodyDissectionMode !== "isolated" && (
                <div
                  className={cn(
                    "flex items-center gap-0.5 overflow-hidden rounded-lg border p-0.5",
                    panelSurface,
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setShowContextMuscles((v) => !v)}
                    aria-pressed={showContextMuscles}
                    className={cn(
                      "flex h-8 shrink-0 items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors",
                      showContextMuscles
                        ? accentBg
                        : cn(mutedText, atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white"),
                    )}
                  >
                    <span>العضلات</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowContextSkeleton((v) => !v)}
                    aria-pressed={showContextSkeleton}
                    className={cn(
                      "flex h-8 shrink-0 items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors",
                      showContextSkeleton
                        ? accentBg
                        : cn(mutedText, atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white"),
                    )}
                  >
                    <span>الهيكل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenBodyWindow((v) => !v)}
                    aria-pressed={openBodyWindow}
                    className={cn(
                      "flex h-8 shrink-0 items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold whitespace-nowrap transition-colors",
                      openBodyWindow
                        ? accentBg
                        : cn(mutedText, atlasLightTheme ? "hover:text-[#0f172a]" : "hover:text-white"),
                    )}
                  >
                    <span>نافذة التشريح</span>
                  </button>
                </div>
              )}

              {bodyDissectionMode !== "isolated" &&
                ((showContextSkeleton && !skeletonLoaded) ||
                  (showContextMuscles && !musclesLoaded)) && (
                  <span
                    className={cn(
                      "rounded-md border px-2.5 py-1 text-[10.5px] font-semibold whitespace-nowrap",
                      panelSurface,
                      mutedText,
                    )}
                  >
                    جاري تحضير جسم الإنسان الكامل...
                  </span>
                )}
            </div>
          )}

          {!hasOpenDossier && !quizActive && activeToolPanel === "none" && (
            <p className={cn("text-center text-[11px] font-medium", mutedText)}>
              انقر على أي بنية تشريحية لعرض الشرح الجامعي · اسحب للتدوير
            </p>
          )}

          {/* Sleek Hairline Dock Trigger Strip */}
          <div
            className={cn(
              "pointer-events-auto flex h-10 items-center overflow-hidden rounded-lg border",
              panelSurface,
            )}
          >
            <button
              type="button"
              onClick={() =>
                setActiveToolPanel((cur) => (cur === "regions" ? "none" : "regions"))
              }
              aria-expanded={activeToolPanel === "regions"}
              className={cn(
                "flex h-full items-center gap-1.5 px-3.5 text-xs font-semibold whitespace-nowrap transition-colors",
                activeToolPanel === "regions"
                  ? accentBg
                  : atlasLightTheme
                    ? "hover:bg-[#f1f5f9]"
                    : "hover:bg-white/8",
              )}
            >
              <Compass
                className={cn(
                  "size-3.5 shrink-0",
                  activeToolPanel === "regions" ? "" : accentText,
                )}
              />
              <span>المناطق والمنظور</span>
            </button>

            <div className={cn("h-5 w-px shrink-0", atlasLightTheme ? "bg-[#e2e8f0]" : "bg-white/10")} />

            <button
              type="button"
              onClick={() =>
                setActiveToolPanel((cur) => (cur === "tools" ? "none" : "tools"))
              }
              aria-expanded={activeToolPanel === "tools"}
              className={cn(
                "flex h-full items-center gap-1.5 px-3.5 text-xs font-semibold whitespace-nowrap transition-colors",
                activeToolPanel === "tools"
                  ? accentBg
                  : atlasLightTheme
                    ? "hover:bg-[#f1f5f9]"
                    : "hover:bg-white/8",
              )}
            >
              <Layers
                className={cn(
                  "size-3.5 shrink-0",
                  activeToolPanel === "tools" ? "" : accentText,
                )}
              />
              <span>الطبقات والأدوات</span>
            </button>
          </div>
        </div>
      )}

      {selected && (
        <AnatomyFullPageModal
          open={fullPageOpen}
          onClose={() => setFullPageOpen(false)}
          onFocus3D={() => {
            setFullPageOpen(false);
            focusTarget(selected);
          }}
          onSpeak={handleSpeakSelected}
          onToggleReview={handleToggleReview}
          isSavedToReview={isSavedToReview}
          mode={selected.mode}
          side={selected.side}
          meshName={selected.meshName}
          meshNameAr={selected.meshNameAr}
          meshNameEn={selected.meshNameEn}
          fmaId={selected.fmaId}
          selectedBone={selectedBone}
          selectedBoneOxford={selectedBoneOxford}
          selectedBoneUni={selectedBoneUni}
          selectedMuscle={selectedMuscle}
          selectedMuscleUni={selectedMuscleUni}
          selectedNerve={selectedNerve}
          selectedNerveUni={selectedNerveUni}
          selectedVisceral={selectedVisceral}
          selectedVisceralUni={selectedVisceralUni}
          explainLangMode={explainLangMode}
          onChangeExplainLang={handleChangeExplainLang}
          activeLangBadge={activeLangBadge}
          effectiveExplainLang={effectiveExplainLang}
          translateTargetLang={translateTargetLang}
          uiLabels={uiLabels}
          initialAtlasLightTheme={atlasLightTheme}
        />
      )}
    </div>
  );
}
