import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { MeshBVH, acceleratedRaycast } from "three-mesh-bvh";
import type { MuscleRegionId } from "./muscleData";
import {
  resolveMuscleMeshAnatomy,
  type MuscleMaterialKind,
  type MuscleRegionGroupKey,
} from "./muscleMeshMap";
import type { AnatomicalSide, AtlasCalloutAnchor } from "./skeleton3d";

export interface SelectedMuscleTarget {
  muscleId: string;
  side: AnatomicalSide;
  meshName?: string;
  nameEn?: string;
  nameAr?: string;
  fmaId?: string;
}

export type MuscleDissectProfile =
  | "none"
  | "abdomen"
  | "thorax_abdomen_neck"
  | "cranio_visceral"
  | "vascular_reveal"
  | "nervous_reveal";

export interface MuscleController {
  root: THREE.Group;
  setSelectionState: (opts: {
    selected: SelectedMuscleTarget | null;
    hovered: SelectedMuscleTarget | null;
    activeRegion: MuscleRegionId | "all";
    xRayOthers: boolean;
    translucentSkin: boolean;
    dissectProfile?: MuscleDissectProfile;
    contextTone?: boolean;
  }) => void;
  setExplode: (amount: number) => void;
  setOffsetX: (x: number) => void;
  getFocusTarget: (target: SelectedMuscleTarget) => {
    center: THREE.Vector3;
    radius: number;
  } | null;
  getAtlasAnchors: () => AtlasCalloutAnchor[];
  getRaycastMeshes: () => THREE.Mesh[];
  getLoadedMeshCount: () => number;
  dispose: () => void;
}

interface BVHBufferGeometry extends THREE.BufferGeometry {
  boundsTree?: MeshBVH;
}

interface MuscleMeshEntry {
  raycastMesh: THREE.Mesh;
  batchId: number;
  xrayBatchId: number;
  baseMatrix: THREE.Matrix4;
  baseColor: THREE.Color;
  contextColor: THREE.Color;
  regionGroupKey: MuscleRegionGroupKey;
  meshName: string;
  fmaId: string;
  muscleId: string;
  region: MuscleRegionId;
  kind: MuscleMaterialKind;
  bilateral: boolean;
  nameEn: string;
  nameAr: string;
  currentlyVisible: boolean;
}

const MODEL_BASE = `${(import.meta.env.BASE_URL || "/").replace(/\/$/, "")}/models`;
const MUSCLES_GLB_URL = `${MODEL_BASE}/muscles.glb`;

// Exact millimeter-to-world co-registration constants matching /models/skeleton.glb
const SKELETON_RAW_HEIGHT = 4.105752468109131;
const SKELETON_RAW_MIN_Y = -2.0529887676239014;
const TARGET_HEIGHT_METERS = 1.74;
const SK_SCALE = TARGET_HEIGHT_METERS / SKELETON_RAW_HEIGHT;
const MU_SCALE = 0.625 * SK_SCALE;
const MU_OFFSET_Y = -SKELETON_RAW_MIN_Y * SK_SCALE;

const HIGHLIGHT_COLORS = {
  selectedMuscle: new THREE.Color("#f59e0b"),
  selectedTendon: new THREE.Color("#fbbf24"),
  hoveredMuscle: new THREE.Color("#fb7185"),
  hoveredTendon: new THREE.Color("#bae6fd"),
};

/**
 * Normalizes inverted triangle winding on mirrored BodyParts3D meshes
 * so single-sided FrontSide rendering works cleanly and fast.
 */
function ensureOutwardWinding(geometry: THREE.BufferGeometry): void {
  const pos = geometry.getAttribute("position");
  const norm = geometry.getAttribute("normal");
  const idx = geometry.getIndex();
  if (!pos || !norm || !idx) {
    if (!norm) geometry.computeVertexNormals();
    return;
  }

  let agree = 0;
  let disagree = 0;
  const stride = Math.max(1, Math.floor(idx.count / 3 / 60)) * 3;
  for (let i = 0; i + 2 < idx.count; i += stride) {
    const a = idx.getX(i);
    const b = idx.getX(i + 1);
    const c = idx.getX(i + 2);

    const ax = pos.getX(a);
    const ay = pos.getY(a);
    const az = pos.getZ(a);
    const ux = pos.getX(b) - ax;
    const uy = pos.getY(b) - ay;
    const uz = pos.getZ(b) - az;
    const vx = pos.getX(c) - ax;
    const vy = pos.getY(c) - ay;
    const vz = pos.getZ(c) - az;

    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;

    const dot = cx * norm.getX(a) + cy * norm.getY(a) + cz * norm.getZ(a);
    if (dot >= 0) agree++;
    else disagree++;
  }

  if (disagree > agree) {
    const arr = idx.array as Uint16Array | Uint32Array;
    for (let i = 0; i + 2 < arr.length; i += 3) {
      const tmp = arr[i + 1];
      arr[i + 1] = arr[i + 2];
      arr[i + 2] = tmp;
    }
    idx.needsUpdate = true;
  }
}

/**
 * Computes an accurate world-space center for one side of a bilateral muscle mesh
 * (patient's right -X corresponds to viewer-left anchorSide === "left";
 *  patient's left +X corresponds to viewer-right anchorSide === "right").
 */
function computeSideAnchoredCenter(
  entry: MuscleMeshEntry,
  anchorSide: "left" | "right",
): THREE.Vector3 {
  const geo = entry.raycastMesh.geometry;
  const pos = geo.getAttribute("position");
  const fullBox = new THREE.Box3().setFromObject(entry.raycastMesh);
  const fullCenter = new THREE.Vector3();
  fullBox.getCenter(fullCenter);

  if (!pos || !entry.bilateral) {
    return fullCenter;
  }

  entry.raycastMesh.updateMatrixWorld(true);
  const mat = entry.raycastMesh.matrixWorld;
  const sideBox = new THREE.Box3();
  const v = new THREE.Vector3();
  let matched = 0;

  // Viewer-left ("left") targets patient right (-X); viewer-right ("right") targets patient left (+X)
  const wantNegX = anchorSide === "left";
  const step = Math.max(1, Math.floor(pos.count / 400));

  for (let i = 0; i < pos.count; i += step) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mat);
    if ((wantNegX && v.x < -0.008) || (!wantNegX && v.x > 0.008)) {
      sideBox.expandByPoint(v);
      matched++;
    }
  }

  if (matched > 4 && !sideBox.isEmpty()) {
    const c = new THREE.Vector3();
    sideBox.getCenter(c);
    return c;
  }
  return fullCenter;
}

export async function loadHumanMuscles(
  onProgress?: (ratio: number) => void,
): Promise<MuscleController> {
  THREE.Cache.enabled = true;
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const gltf = await new Promise<import("three/addons/loaders/GLTFLoader.js").GLTF>(
    (resolve, reject) => {
      loader.load(
        MUSCLES_GLB_URL,
        (loaded) => resolve(loaded),
        (ev) => {
          if (onProgress && ev.lengthComputable && ev.total > 0) {
            onProgress(Math.min(1, ev.loaded / ev.total));
          }
        },
        (err) => reject(err),
      );
    },
  );

  const root = new THREE.Group();
  root.name = "BodyParts3DMusclesRoot";

  const raycastRoot = new THREE.Group();
  raycastRoot.name = "BodyParts3DMusclesRaycastRoot";

  const sourceScene = gltf.scene;
  sourceScene.updateMatrixWorld(true);

  const normalizeMatrix = new THREE.Matrix4().compose(
    new THREE.Vector3(0, MU_OFFSET_Y, 0),
    new THREE.Quaternion(),
    new THREE.Vector3(MU_SCALE, MU_SCALE, MU_SCALE),
  );

  const regionGroupMap: Record<MuscleRegionGroupKey, THREE.Group> = {
    head_neck: new THREE.Group(),
    thorax_abdomen: new THREE.Group(),
    back_shoulder: new THREE.Group(),
    upper_limb: new THREE.Group(),
    pelvis_hip: new THREE.Group(),
    lower_limb: new THREE.Group(),
  };
  const raycastRegionGroups: Record<MuscleRegionGroupKey, THREE.Group> = {
    head_neck: new THREE.Group(),
    thorax_abdomen: new THREE.Group(),
    back_shoulder: new THREE.Group(),
    upper_limb: new THREE.Group(),
    pelvis_hip: new THREE.Group(),
    lower_limb: new THREE.Group(),
  };

  for (const k of Object.keys(regionGroupMap) as MuscleRegionGroupKey[]) {
    regionGroupMap[k].name = `muscle_region_${k}`;
    root.add(regionGroupMap[k]);
    raycastRoot.add(raycastRegionGroups[k]);
  }

  const sourceMeshes: THREE.Mesh[] = [];
  sourceScene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      sourceMeshes.push(obj as THREE.Mesh);
    }
  });

  // Extract calibrated per-mesh anatomical color before disposing GLB materials
  const extractedColors = new Map<THREE.Mesh, THREE.Color>();
  const originalMaterialsToDispose = new Set<THREE.Material>();
  let maxVerts = 0;
  let maxIndices = 0;

  for (const mesh of sourceMeshes) {
    const primaryMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const rawCol =
      primaryMat && "color" in primaryMat && (primaryMat as THREE.MeshStandardMaterial).color
        ? (primaryMat as THREE.MeshStandardMaterial).color.clone()
        : new THREE.Color("#9e3539");

    // Gently lift linear luminance for rich crimson belly / warm ivory tendon contrast under ACES tone mapping
    const hsl = { h: 0, s: 0, l: 0 };
    rawCol.getHSL(hsl);
    if (hsl.s < 0.35 || hsl.h > 0.08) {
      // Aponeuroses & tendons (#af9564 -> crisp ivory pearl)
      rawCol.setHSL(hsl.h, Math.min(0.42, hsl.s), Math.min(0.76, hsl.l + 0.14));
    } else {
      // Striated crimson bellies
      rawCol.setHSL(hsl.h, Math.min(0.68, hsl.s + 0.08), Math.min(0.52, hsl.l + 0.06));
    }
    extractedColors.set(mesh, rawCol);

    if (Array.isArray(mesh.material)) {
      mesh.material.forEach((m) => originalMaterialsToDispose.add(m));
    } else if (mesh.material) {
      originalMaterialsToDispose.add(mesh.material);
    }

    const geo = mesh.geometry;
    const pos = geo.getAttribute("position");
    maxVerts += pos ? pos.count : 0;
    maxIndices += geo.index ? geo.index.count : pos ? pos.count : 0;
  }

  for (const oldMat of originalMaterialsToDispose) {
    oldMat.dispose();
  }

  const opaqueMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ffffff"),
    roughness: 0.44,
    metalness: 0.04,
    envMapIntensity: 0.72,
    side: THREE.FrontSide,
  });

  const xrayMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#cbd5e1"),
    roughness: 0.68,
    metalness: 0.01,
    opacity: 0.16,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const dummyRaycastMaterial = new THREE.MeshBasicMaterial({ visible: false });

  const instanceBudget = Math.max(1, sourceMeshes.length);
  const opaqueBatch = new THREE.BatchedMesh(
    instanceBudget,
    Math.max(3, maxVerts),
    Math.max(3, maxIndices),
    opaqueMaterial,
  );
  opaqueBatch.name = "BodyParts3DMusclesOpaqueBatch";
  opaqueBatch.frustumCulled = false;

  const xrayBatch = new THREE.BatchedMesh(
    instanceBudget,
    Math.max(3, maxVerts),
    Math.max(3, maxIndices),
    xrayMaterial,
  );
  xrayBatch.name = "BodyParts3DMusclesXRayBatch";
  xrayBatch.frustumCulled = false;
  xrayBatch.visible = false;

  root.add(opaqueBatch);
  root.add(xrayBatch);

  const meshEntries: MuscleMeshEntry[] = [];
  const allRaycastMeshes: THREE.Mesh[] = [];
  let visibleRaycastCache: THREE.Mesh[] = [];
  let raycastCacheDirty = true;
  const meshByName = new Map<string, MuscleMeshEntry>();
  const entriesByMuscleId = new Map<string, MuscleMeshEntry[]>();
  const geometriesToDispose: BVHBufferGeometry[] = [];
  const normalizedGeos = new Set<THREE.BufferGeometry>();

  for (const srcMesh of sourceMeshes) {
    const geo = srcMesh.geometry as BVHBufferGeometry;
    if (!normalizedGeos.has(geo)) {
      normalizedGeos.add(geo);
      ensureOutwardWinding(geo);
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      geo.boundsTree = new MeshBVH(geo);
      geometriesToDispose.push(geo);
    }

    const meshName = srcMesh.name || srcMesh.parent?.name || "";
    const fmaId = String(srcMesh.userData?.fma ?? "");
    const info = resolveMuscleMeshAnatomy(meshName);
    const baseColor = extractedColors.get(srcMesh) ?? new THREE.Color("#9e3539");

    srcMesh.updateMatrixWorld(true);
    const baseMatrix = new THREE.Matrix4().multiplyMatrices(
      normalizeMatrix,
      srcMesh.matrixWorld,
    );

    const opaqueGeoId = opaqueBatch.addGeometry(geo);
    const batchId = opaqueBatch.addInstance(opaqueGeoId);
    opaqueBatch.setMatrixAt(batchId, baseMatrix);
    opaqueBatch.setColorAt(batchId, baseColor);
    opaqueBatch.setVisibleAt(batchId, true);

    const xrayGeoId = xrayBatch.addGeometry(geo);
    const xrayBatchId = xrayBatch.addInstance(xrayGeoId);
    xrayBatch.setMatrixAt(xrayBatchId, baseMatrix);
    xrayBatch.setVisibleAt(xrayBatchId, false);

    const rayMesh = new THREE.Mesh(geo, dummyRaycastMaterial);
    rayMesh.raycast = acceleratedRaycast;
    rayMesh.matrixAutoUpdate = true;
    baseMatrix.decompose(rayMesh.position, rayMesh.quaternion, rayMesh.scale);
    rayMesh.layers.set(1);
    rayMesh.userData = {
      meshName: info.meshName,
      fmaId,
      muscleId: info.muscleId,
      region: info.region,
      kind: info.kind,
      bilateral: info.bilateral,
      nameEn: info.nameEn,
      nameAr: info.nameAr,
      regionGroupKey: info.regionGroupKey,
    };
    raycastRegionGroups[info.regionGroupKey].add(rayMesh);
    allRaycastMeshes.push(rayMesh);

    const contextColor = baseColor.clone();
    const ctxHsl = { h: 0, s: 0, l: 0 };
    contextColor.getHSL(ctxHsl);
    contextColor.setHSL(ctxHsl.h, Math.max(0.14, ctxHsl.s * 0.64), Math.min(0.68, ctxHsl.l * 0.94));

    const entry: MuscleMeshEntry = {
      raycastMesh: rayMesh,
      batchId,
      xrayBatchId,
      baseMatrix,
      baseColor,
      contextColor,
      regionGroupKey: info.regionGroupKey,
      meshName: info.meshName,
      fmaId,
      muscleId: info.muscleId,
      region: info.region,
      kind: info.kind,
      bilateral: info.bilateral,
      nameEn: info.nameEn,
      nameAr: info.nameAr,
      currentlyVisible: true,
    };

    meshEntries.push(entry);
    if (info.meshName) {
      meshByName.set(info.meshName, entry);
    }
    const list = entriesByMuscleId.get(info.muscleId) ?? [];
    list.push(entry);
    entriesByMuscleId.set(info.muscleId, list);
  }

  raycastRoot.updateMatrixWorld(true);

  const ABDOMEN_WINDOW_MESHES = new Set([
    "rectus-abdominis",
    "pyramidalis",
    "linea-alba",
    "external-oblique",
    "internal-oblique",
    "transversus-abdominis",
    "diaphragm",
  ]);
  const THORAX_NECK_WINDOW_MESHES = new Set([
    "pectoralis-major",
    "pectoralis-minor",
    "subclavius",
    "serratus-anterior",
    "external-intercostals",
    "internal-intercostals",
    "innermost-intercostals",
    "transversus-thoracis",
    "platysma",
    "sternocleidomastoid",
    "sternohyoid",
    "sternothyroid",
    "omohyoid",
    "thyrohyoid",
    "digastric",
    "stylohyoid",
    "mylohyoid",
    "geniohyoid",
  ]);
  const CRANIAL_CAP_MESHES = new Set([
    "frontalis",
    "epicranial-aponeurosis",
    "temporoparietalis",
    "temporalis",
    "occipitalis",
  ]);
  const LIMB_VASCULAR_WINDOW_MESHES = new Set([
    "biceps-brachii",
    "pronator-teres",
    "flexor-carpi-radialis",
    "palmaris-longus",
    "sartorius",
    "rectus-femoris",
    "adductor-longus",
    "tibialis-anterior",
  ]);
  const DORSAL_NERVOUS_WINDOW_MESHES = new Set([
    "trapezius",
    "latissimus-dorsi",
    "iliocostalis",
    "longissimus",
    "spinalis",
    "semispinalis",
    "splenius-capitis",
    "gluteus-maximus",
  ]);

  const isDissectedOut = (
    meshName: string,
    profile: MuscleDissectProfile,
  ): boolean => {
    if (profile === "none") return false;
    if (ABDOMEN_WINDOW_MESHES.has(meshName)) return true;
    if (profile === "abdomen") return false;
    if (THORAX_NECK_WINDOW_MESHES.has(meshName)) return true;
    if (profile === "thorax_abdomen_neck") return false;
    if (profile === "cranio_visceral") {
      return CRANIAL_CAP_MESHES.has(meshName);
    }
    if (profile === "vascular_reveal") {
      return LIMB_VASCULAR_WINDOW_MESHES.has(meshName);
    }
    if (profile === "nervous_reveal") {
      return (
        CRANIAL_CAP_MESHES.has(meshName) ||
        LIMB_VASCULAR_WINDOW_MESHES.has(meshName) ||
        DORSAL_NERVOUS_WINDOW_MESHES.has(meshName)
      );
    }
    return false;
  };

  const matchesTarget = (
    entry: MuscleMeshEntry,
    target: SelectedMuscleTarget | null,
  ): boolean => {
    if (!target) return false;
    if (target.meshName) {
      return entry.meshName === target.meshName;
    }
    return entry.muscleId === target.muscleId;
  };

  let lastSig = "";

  const setSelectionState: MuscleController["setSelectionState"] = ({
    selected,
    hovered,
    activeRegion,
    xRayOthers,
    translucentSkin,
    dissectProfile = "none",
    contextTone = false,
  }) => {
    const sig = `${selected?.muscleId ?? ""}|${selected?.side ?? ""}|${selected?.meshName ?? ""}|${hovered?.muscleId ?? ""}|${hovered?.side ?? ""}|${hovered?.meshName ?? ""}|${activeRegion}|${xRayOthers}|${translucentSkin}|${dissectProfile}|${contextTone}`;
    if (sig === lastSig) return;
    lastSig = sig;

    let anyXray = false;

    for (const entry of meshEntries) {
      if (isDissectedOut(entry.meshName, dissectProfile)) {
        opaqueBatch.setVisibleAt(entry.batchId, false);
        xrayBatch.setVisibleAt(entry.xrayBatchId, false);
        if (entry.currentlyVisible) {
          entry.currentlyVisible = false;
          raycastCacheDirty = true;
        }
        continue;
      }

      if (!entry.currentlyVisible) {
        entry.currentlyVisible = true;
        raycastCacheDirty = true;
      }

      const isSelected = matchesTarget(entry, selected);
      const isHovered = !isSelected && matchesTarget(entry, hovered);
      const outsideRegion = activeRegion !== "all" && entry.region !== activeRegion;
      const shouldXray =
        translucentSkin || (xRayOthers && selected !== null && !isSelected);

      if (isSelected) {
        opaqueBatch.setVisibleAt(entry.batchId, true);
        xrayBatch.setVisibleAt(entry.xrayBatchId, false);
        opaqueBatch.setColorAt(
          entry.batchId,
          entry.kind === "muscle"
            ? HIGHLIGHT_COLORS.selectedMuscle
            : HIGHLIGHT_COLORS.selectedTendon,
        );
      } else if (isHovered) {
        opaqueBatch.setVisibleAt(entry.batchId, true);
        xrayBatch.setVisibleAt(entry.xrayBatchId, false);
        opaqueBatch.setColorAt(
          entry.batchId,
          entry.kind === "muscle"
            ? HIGHLIGHT_COLORS.hoveredMuscle
            : HIGHLIGHT_COLORS.hoveredTendon,
        );
      } else if (outsideRegion || shouldXray) {
        opaqueBatch.setVisibleAt(entry.batchId, false);
        xrayBatch.setVisibleAt(entry.xrayBatchId, true);
        anyXray = true;
      } else {
        opaqueBatch.setVisibleAt(entry.batchId, true);
        xrayBatch.setVisibleAt(entry.xrayBatchId, false);
        opaqueBatch.setColorAt(
          entry.batchId,
          contextTone ? entry.contextColor : entry.baseColor,
        );
      }
    }

    xrayBatch.visible = anyXray;
  };

  const explodeOffsets: Record<MuscleRegionGroupKey, THREE.Vector3> = {
    head_neck: new THREE.Vector3(),
    thorax_abdomen: new THREE.Vector3(),
    back_shoulder: new THREE.Vector3(),
    upper_limb: new THREE.Vector3(),
    pelvis_hip: new THREE.Vector3(),
    lower_limb: new THREE.Vector3(),
  };
  const _offsetMat = new THREE.Matrix4();
  const _finalMat = new THREE.Matrix4();

  const setExplode: MuscleController["setExplode"] = (amount) => {
    const k = THREE.MathUtils.clamp(amount, 0, 1);
    explodeOffsets.head_neck.set(0, k * 0.18, 0);
    explodeOffsets.thorax_abdomen.set(0, k * 0.02, k * 0.14);
    explodeOffsets.back_shoulder.set(0, k * 0.04, -k * 0.14);
    explodeOffsets.upper_limb.set(0, k * 0.09, k * 0.06);
    explodeOffsets.pelvis_hip.set(0, -k * 0.04, k * 0.05);
    explodeOffsets.lower_limb.set(0, -k * 0.14, 0);

    for (const rKey of Object.keys(regionGroupMap) as MuscleRegionGroupKey[]) {
      const off = explodeOffsets[rKey];
      regionGroupMap[rKey].position.copy(off);
      raycastRegionGroups[rKey].position.copy(off);
    }

    for (const entry of meshEntries) {
      const off = explodeOffsets[entry.regionGroupKey];
      _offsetMat.makeTranslation(off.x, off.y, off.z);
      _finalMat.multiplyMatrices(_offsetMat, entry.baseMatrix);
      opaqueBatch.setMatrixAt(entry.batchId, _finalMat);
      xrayBatch.setMatrixAt(entry.xrayBatchId, _finalMat);
    }

    raycastRoot.updateMatrixWorld(true);
    root.updateMatrixWorld(true);
  };

  const _box = new THREE.Box3();
  const _meshBox = new THREE.Box3();
  const _center = new THREE.Vector3();
  const _size = new THREE.Vector3();

  const getFocusTarget: MuscleController["getFocusTarget"] = (target) => {
    let entries: MuscleMeshEntry[] = [];
    if (target.meshName) {
      const e = meshByName.get(target.meshName);
      if (e) entries = [e];
    }
    if (entries.length === 0) {
      entries = entriesByMuscleId.get(target.muscleId) ?? [];
    }
    if (entries.length === 0) return null;

    raycastRoot.updateMatrixWorld(true);
    const e0 = entries[0];

    // If focusing one side of a bilateral single mesh, frame that specific belly side!
    if (entries.length === 1 && e0.bilateral && target.side !== "midline") {
      const anchorSide: "left" | "right" = target.side === "right" ? "left" : "right";
      const sideCenter = computeSideAnchoredCenter(e0, anchorSide);
      _meshBox.setFromObject(e0.raycastMesh);
      _meshBox.getSize(_size);
      // Approximate half-width span of one belly
      const radius = Math.max(0.08, Math.min(_size.length() * 0.36, 0.24));
      return { center: sideCenter, radius };
    }

    _box.makeEmpty();
    for (const e of entries) {
      _meshBox.setFromObject(e.raycastMesh);
      _box.union(_meshBox);
    }
    if (_box.isEmpty()) return null;

    _box.getCenter(_center);
    _box.getSize(_size);
    const radius = Math.max(0.07, _size.length() * 0.45);
    return { center: _center.clone(), radius };
  };

  // Build Atlas Callout Anchors dynamically from real BodyParts3D GLB mesh vertices
  raycastRoot.updateMatrixWorld(true);
  const atlasSpecs: Array<{
    id: string;
    meshName: string;
    labelEn: string;
    labelAr: string;
    anchorSide: "left" | "right";
  }> = [
    { id: "mu_frontalis", meshName: "frontalis", labelEn: "Frontalis", labelAr: "الجبهية", anchorSide: "left" },
    { id: "mu_masseter", meshName: "masseter", labelEn: "Masseter", labelAr: "الماضغة", anchorSide: "right" },
    { id: "mu_scm", meshName: "sternocleidomastoid", labelEn: "Sternocleidomastoid", labelAr: "القصية الترقوية", anchorSide: "left" },
    { id: "mu_trap", meshName: "trapezius", labelEn: "Trapezius", labelAr: "شبه المنحرفة", anchorSide: "right" },
    { id: "mu_deltoid", meshName: "deltoid", labelEn: "Deltoid", labelAr: "الدالية", anchorSide: "left" },
    { id: "mu_pec", meshName: "pectoralis-major", labelEn: "Pectoralis Major", labelAr: "الصدرية الكبرى", anchorSide: "right" },
    { id: "mu_serratus", meshName: "serratus-anterior", labelEn: "Serratus Anterior", labelAr: "المنشارية الأمامية", anchorSide: "left" },
    { id: "mu_lat", meshName: "latissimus-dorsi", labelEn: "Latissimus Dorsi", labelAr: "العريضة الظهرية", anchorSide: "right" },
    { id: "mu_biceps", meshName: "biceps-brachii", labelEn: "Biceps Brachii", labelAr: "ذات الرأسين", anchorSide: "left" },
    { id: "mu_triceps", meshName: "triceps-brachii", labelEn: "Triceps Brachii", labelAr: "ثلاثية الرؤوس", anchorSide: "right" },
    { id: "mu_brachiorad", meshName: "brachioradialis", labelEn: "Brachioradialis", labelAr: "العضدية الكعبرية", anchorSide: "left" },
    { id: "mu_rectabd", meshName: "rectus-abdominis", labelEn: "Rectus Abdominis", labelAr: "البطنية المستقيمة", anchorSide: "right" },
    { id: "mu_extob", meshName: "external-oblique", labelEn: "External Oblique", labelAr: "المائلة الظاهرة", anchorSide: "left" },
    { id: "mu_glutmax", meshName: "gluteus-maximus", labelEn: "Gluteus Maximus", labelAr: "الألوية الكبرى", anchorSide: "right" },
    { id: "mu_glutmed", meshName: "gluteus-medius", labelEn: "Gluteus Medius", labelAr: "الألوية الوسطى", anchorSide: "left" },
    { id: "mu_sart", meshName: "sartorius", labelEn: "Sartorius", labelAr: "الخياطية", anchorSide: "right" },
    { id: "mu_rectfem", meshName: "rectus-femoris", labelEn: "Rectus Femoris", labelAr: "المستقيمة الفخذية", anchorSide: "left" },
    { id: "mu_bicfem", meshName: "biceps-femoris", labelEn: "Biceps Femoris", labelAr: "المأبضية الفخذية", anchorSide: "right" },
    { id: "mu_tibant", meshName: "tibialis-anterior", labelEn: "Tibialis Anterior", labelAr: "الظنبوبية الأمامية", anchorSide: "left" },
    { id: "mu_gastroc", meshName: "gastrocnemius", labelEn: "Gastrocnemius", labelAr: "السمانة التوأمية", anchorSide: "right" },
    { id: "mu_achilles", meshName: "calcaneal-tendon", labelEn: "Achilles Tendon", labelAr: "وتر العقب", anchorSide: "left" },
  ];

  const atlasAnchors: AtlasCalloutAnchor[] = [];
  for (const spec of atlasSpecs) {
    const entry = meshByName.get(spec.meshName);
    if (!entry) continue;
    const localPos = computeSideAnchoredCenter(entry, spec.anchorSide);
    const side: AnatomicalSide = !entry.bilateral
      ? "midline"
      : spec.anchorSide === "left"
        ? "right"
        : "left";
    atlasAnchors.push({
      id: spec.id,
      targetId: entry.muscleId,
      meshName: entry.meshName,
      side,
      labelEn: spec.labelEn,
      labelAr: spec.labelAr,
      anchorSide: spec.anchorSide,
      localPos,
      group: regionGroupMap[entry.regionGroupKey],
    });
  }

  const getAtlasAnchors = () => atlasAnchors;
  const getRaycastMeshes = () => {
    if (raycastCacheDirty) {
      visibleRaycastCache = meshEntries
        .filter((e) => e.currentlyVisible)
        .map((e) => e.raycastMesh);
      raycastCacheDirty = false;
    }
    return visibleRaycastCache.length > 0 ? visibleRaycastCache : allRaycastMeshes;
  };
  const getLoadedMeshCount = () => meshEntries.length;

  const dispose = () => {
    for (const geo of geometriesToDispose) {
      geo.boundsTree = undefined;
      geo.dispose();
    }
    opaqueBatch.dispose();
    xrayBatch.dispose();
    opaqueMaterial.dispose();
    xrayMaterial.dispose();
    dummyRaycastMaterial.dispose();
  };

  const setOffsetX: MuscleController["setOffsetX"] = (x) => {
    root.position.x = x;
    raycastRoot.position.x = x;
    root.updateMatrixWorld(true);
    raycastRoot.updateMatrixWorld(true);
  };

  return {
    root,
    setSelectionState,
    setExplode,
    setOffsetX,
    getFocusTarget,
    getAtlasAnchors,
    getRaycastMeshes,
    getLoadedMeshCount,
    dispose,
  };
}
