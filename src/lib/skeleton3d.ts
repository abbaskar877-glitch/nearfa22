import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { MeshBVH, acceleratedRaycast } from "three-mesh-bvh";
import type { BoneRegionId } from "./anatomyData";
import {
  resolveMeshAnatomy,
  type AnatomicalSide,
  type SkeletonMaterialKind,
  type SkeletonRegionGroupKey,
} from "./skeletonMeshMap";

export type { AnatomicalSide } from "./skeletonMeshMap";

export interface SelectedBoneTarget {
  boneId: string;
  side: AnatomicalSide;
  meshName?: string;
  nameEn?: string;
  nameAr?: string;
  fmaId?: string;
}

export interface AtlasCalloutAnchor {
  id: string;
  targetId: string;
  meshName?: string;
  side: AnatomicalSide;
  labelEn: string;
  labelAr: string;
  anchorSide: "left" | "right";
  localPos: THREE.Vector3;
  group: THREE.Group;
}

export type SkeletonDissectWindow =
  | "none"
  | "anterior_thorax"
  | "anterior_cranium"
  | "thorax_and_skull";

export interface SkeletonController {
  root: THREE.Group;
  setSelectionState: (opts: {
    selected: SelectedBoneTarget | null;
    hovered: SelectedBoneTarget | null;
    activeRegion: BoneRegionId | "all";
    xRayOthers: boolean;
    translucentAll?: boolean;
    dissectWindow?: SkeletonDissectWindow;
    contextTone?: boolean;
  }) => void;
  setLayerVisibility: (opts: { bones: boolean; cartilage: boolean }) => void;
  setExplode: (amount: number) => void;
  setOffsetX: (x: number) => void;
  getFocusTarget: (target: SelectedBoneTarget) => {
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

interface BoneMeshEntry {
  raycastMesh: THREE.Mesh;
  batchId: number;
  xrayBatchId: number;
  baseMatrix: THREE.Matrix4;
  regionGroupKey: SkeletonRegionGroupKey;
  meshName: string;
  fmaId: string;
  boneId: string;
  side: AnatomicalSide;
  region: BoneRegionId;
  kind: SkeletonMaterialKind;
  nameEn: string;
  nameAr: string;
  layerVisible: boolean;
}

const MODEL_BASE = `${(import.meta.env.BASE_URL || "/").replace(/\/$/, "")}/models`;
const SKELETON_GLB_URL = `${MODEL_BASE}/skeleton.glb`;
const TARGET_HEIGHT_METERS = 1.74;

const BATCH_COLORS = {
  bone: new THREE.Color("#ebe0c8"),
  cartilage: new THREE.Color("#8ab4c9"),
  disc: new THREE.Color("#8fa8b7"),
  contextBone: new THREE.Color("#dcd4c2"),
  contextCartilage: new THREE.Color("#8ea7b5"),
  contextDisc: new THREE.Color("#93a5b0"),
  selectedBone: new THREE.Color("#f59e0b"),
  selectedCartilage: new THREE.Color("#fbbf24"),
  hoveredBone: new THREE.Color("#7dd3fc"),
  hoveredCartilage: new THREE.Color("#bae6fd"),
};

function makeKey(boneId: string, side: AnatomicalSide): string {
  return `${boneId}::${side}`;
}

/**
 * Normalizes inverted triangle winding on mirrored BodyParts3D meshes
 * by verifying face cross-products against outward vertex normals.
 * Enables single-sided FrontSide rendering (2x faster GPU shading).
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

export async function loadHumanSkeleton(
  onProgress?: (ratio: number) => void,
): Promise<SkeletonController> {
  THREE.Cache.enabled = true;
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const gltf = await new Promise<import("three/addons/loaders/GLTFLoader.js").GLTF>(
    (resolve, reject) => {
      loader.load(
        SKELETON_GLB_URL,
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
  root.name = "BodyParts3DSkeletonRoot";

  // Dedicated off-scene hierarchy for BVH raycasting & atlas callouts
  const raycastRoot = new THREE.Group();
  raycastRoot.name = "BodyParts3DRaycastRoot";

  const sourceScene = gltf.scene;
  sourceScene.updateMatrixWorld(true);

  const rawBounds = new THREE.Box3().setFromObject(sourceScene);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBounds.getSize(rawSize);
  rawBounds.getCenter(rawCenter);

  const scale = rawSize.y > 0.001 ? TARGET_HEIGHT_METERS / rawSize.y : 1;

  // Root transform that grounds feet at Y=0 and centers X/Z in world meters
  const normalizeMatrix = new THREE.Matrix4().compose(
    new THREE.Vector3(
      -rawCenter.x * scale,
      -rawBounds.min.y * scale,
      -rawCenter.z * scale,
    ),
    new THREE.Quaternion(),
    new THREE.Vector3(scale, scale, scale),
  );

  const regionGroupMap: Record<SkeletonRegionGroupKey, THREE.Group> = {
    skull: new THREE.Group(),
    spine: new THREE.Group(),
    thorax: new THREE.Group(),
    upper_left: new THREE.Group(),
    upper_right: new THREE.Group(),
    pelvis: new THREE.Group(),
    lower_left: new THREE.Group(),
    lower_right: new THREE.Group(),
  };
  const raycastRegionGroups: Record<SkeletonRegionGroupKey, THREE.Group> = {
    skull: new THREE.Group(),
    spine: new THREE.Group(),
    thorax: new THREE.Group(),
    upper_left: new THREE.Group(),
    upper_right: new THREE.Group(),
    pelvis: new THREE.Group(),
    lower_left: new THREE.Group(),
    lower_right: new THREE.Group(),
  };

  for (const k of Object.keys(regionGroupMap) as SkeletonRegionGroupKey[]) {
    regionGroupMap[k].name = `region_${k}`;
    root.add(regionGroupMap[k]);
    raycastRoot.add(raycastRegionGroups[k]);
  }

  const sourceMeshes: THREE.Mesh[] = [];
  sourceScene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      sourceMeshes.push(obj as THREE.Mesh);
    }
  });

  // Dispose source GLB materials immediately (we render via 2 pooled BatchedMesh materials)
  const originalMaterialsToDispose = new Set<THREE.Material>();
  let maxVerts = 0;
  let maxIndices = 0;

  for (const mesh of sourceMeshes) {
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
    roughness: 0.52,
    metalness: 0.02,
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
  opaqueBatch.name = "BodyParts3DOpaqueBatch";
  opaqueBatch.frustumCulled = false;

  const xrayBatch = new THREE.BatchedMesh(
    instanceBudget,
    Math.max(3, maxVerts),
    Math.max(3, maxIndices),
    xrayMaterial,
  );
  xrayBatch.name = "BodyParts3DXRayBatch";
  xrayBatch.frustumCulled = false;
  xrayBatch.visible = false;

  root.add(opaqueBatch);
  root.add(xrayBatch);

  const meshEntries: BoneMeshEntry[] = [];
  let visibleRaycastCache: THREE.Mesh[] = [];
  let raycastCacheDirty = true;

  const meshByName = new Map<string, BoneMeshEntry>();
  const boneEntries = new Map<string, BoneMeshEntry[]>();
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
    const info = resolveMeshAnatomy(meshName);

    srcMesh.updateMatrixWorld(true);
    const baseMatrix = new THREE.Matrix4().multiplyMatrices(
      normalizeMatrix,
      srcMesh.matrixWorld,
    );

    const opaqueGeoId = opaqueBatch.addGeometry(geo);
    const batchId = opaqueBatch.addInstance(opaqueGeoId);
    opaqueBatch.setMatrixAt(batchId, baseMatrix);
    opaqueBatch.setColorAt(batchId, BATCH_COLORS[info.kind]);
    opaqueBatch.setVisibleAt(batchId, true);

    const xrayGeoId = xrayBatch.addGeometry(geo);
    const xrayBatchId = xrayBatch.addInstance(xrayGeoId);
    xrayBatch.setMatrixAt(xrayBatchId, baseMatrix);
    xrayBatch.setVisibleAt(xrayBatchId, false);

    // Off-scene lightweight BVH raycast proxy carrying the exact transformed geometry
    const rayMesh = new THREE.Mesh(geo, dummyRaycastMaterial);
    rayMesh.raycast = acceleratedRaycast;
    rayMesh.matrixAutoUpdate = true;
    baseMatrix.decompose(rayMesh.position, rayMesh.quaternion, rayMesh.scale);
    rayMesh.layers.set(1);
    rayMesh.userData = {
      meshName: info.meshName,
      fmaId,
      boneId: info.boneId,
      side: info.side,
      region: info.region,
      kind: info.kind,
      nameEn: info.nameEn,
      nameAr: info.nameAr,
      regionGroupKey: info.regionGroupKey,
    };
    raycastRegionGroups[info.regionGroupKey].add(rayMesh);

    const entry: BoneMeshEntry = {
      raycastMesh: rayMesh,
      batchId,
      xrayBatchId,
      baseMatrix,
      regionGroupKey: info.regionGroupKey,
      meshName: info.meshName,
      fmaId,
      boneId: info.boneId,
      side: info.side,
      region: info.region,
      kind: info.kind,
      nameEn: info.nameEn,
      nameAr: info.nameAr,
      layerVisible: true,
    };

    meshEntries.push(entry);
    if (info.meshName) {
      meshByName.set(info.meshName, entry);
    }

    const key = makeKey(info.boneId, info.side);
    const list = boneEntries.get(key) ?? [];
    list.push(entry);
    boneEntries.set(key, list);

    if (info.side !== "midline") {
      const anyKey = makeKey(info.boneId, "midline");
      const anyList = boneEntries.get(anyKey) ?? [];
      anyList.push(entry);
      boneEntries.set(anyKey, anyList);
    }
  }

  raycastRoot.updateMatrixWorld(true);

  let visibleBones = true;
  let visibleCartilage = true;

  const rebuildRaycastCache = () => {
    visibleRaycastCache = [];
    for (const entry of meshEntries) {
      if (entry.layerVisible) {
        visibleRaycastCache.push(entry.raycastMesh);
      }
    }
    raycastCacheDirty = false;
  };

  const getRaycastMeshes = () => {
    if (raycastCacheDirty) rebuildRaycastCache();
    return visibleRaycastCache;
  };

  let lastSelStateSig = "";

  const matchesTarget = (
    entry: BoneMeshEntry,
    target: SelectedBoneTarget | null,
  ): boolean => {
    if (!target) return false;
    if (target.meshName) {
      return entry.meshName === target.meshName;
    }
    return (
      entry.boneId === target.boneId &&
      (target.side === "midline" ||
        entry.side === "midline" ||
        entry.side === target.side)
    );
  };

  const isHiddenByDissectWindow = (
    entry: BoneMeshEntry,
    dissectWindow: SkeletonDissectWindow,
  ): boolean => {
    if (dissectWindow === "none") return false;
    const hideThorax =
      dissectWindow === "anterior_thorax" || dissectWindow === "thorax_and_skull";
    const hideSkull =
      dissectWindow === "anterior_cranium" || dissectWindow === "thorax_and_skull";
    if (
      hideThorax &&
      (entry.boneId === "sternum" || entry.boneId === "costal_cartilage")
    ) {
      return true;
    }
    if (
      hideSkull &&
      (entry.meshName === "frontal-bone" ||
        entry.meshName === "right-parietal-bone" ||
        entry.meshName === "left-parietal-bone")
    ) {
      return true;
    }
    return false;
  };

  const applyVisibilityAndSelection = (
    selected: SelectedBoneTarget | null,
    hovered: SelectedBoneTarget | null,
    activeRegion: BoneRegionId | "all",
    xRayOthers: boolean,
    translucentAll = false,
    dissectWindow: SkeletonDissectWindow = "none",
    contextTone = false,
  ) => {
    let anyXray = false;
    for (const entry of meshEntries) {
      if (!entry.layerVisible || isHiddenByDissectWindow(entry, dissectWindow)) {
        opaqueBatch.setVisibleAt(entry.batchId, false);
        xrayBatch.setVisibleAt(entry.xrayBatchId, false);
        continue;
      }

      const isSelected = matchesTarget(entry, selected);
      const isHovered = !isSelected && matchesTarget(entry, hovered);
      const outsideRegion =
        activeRegion !== "all" && entry.region !== activeRegion;
      const shouldXray =
        translucentAll || (xRayOthers && selected !== null && !isSelected);

      if (isSelected) {
        opaqueBatch.setVisibleAt(entry.batchId, true);
        xrayBatch.setVisibleAt(entry.xrayBatchId, false);
        opaqueBatch.setColorAt(
          entry.batchId,
          entry.kind === "bone"
            ? BATCH_COLORS.selectedBone
            : BATCH_COLORS.selectedCartilage,
        );
      } else if (isHovered) {
        opaqueBatch.setVisibleAt(entry.batchId, true);
        xrayBatch.setVisibleAt(entry.xrayBatchId, false);
        opaqueBatch.setColorAt(
          entry.batchId,
          entry.kind === "bone"
            ? BATCH_COLORS.hoveredBone
            : BATCH_COLORS.hoveredCartilage,
        );
      } else if (outsideRegion || shouldXray) {
        opaqueBatch.setVisibleAt(entry.batchId, false);
        xrayBatch.setVisibleAt(entry.xrayBatchId, true);
        anyXray = true;
      } else {
        opaqueBatch.setVisibleAt(entry.batchId, true);
        xrayBatch.setVisibleAt(entry.xrayBatchId, false);
        if (contextTone) {
          opaqueBatch.setColorAt(
            entry.batchId,
            entry.kind === "bone"
              ? BATCH_COLORS.contextBone
              : entry.kind === "cartilage"
                ? BATCH_COLORS.contextCartilage
                : BATCH_COLORS.contextDisc,
          );
        } else {
          opaqueBatch.setColorAt(entry.batchId, BATCH_COLORS[entry.kind]);
        }
      }
    }
    xrayBatch.visible = anyXray;
  };

  let lastOpts: {
    selected: SelectedBoneTarget | null;
    hovered: SelectedBoneTarget | null;
    activeRegion: BoneRegionId | "all";
    xRayOthers: boolean;
    translucentAll?: boolean;
    dissectWindow?: SkeletonDissectWindow;
    contextTone?: boolean;
  } = {
    selected: null,
    hovered: null,
    activeRegion: "all",
    xRayOthers: false,
    translucentAll: false,
    dissectWindow: "none",
    contextTone: false,
  };

  const setLayerVisibility: SkeletonController["setLayerVisibility"] = ({
    bones,
    cartilage,
  }) => {
    if (bones === visibleBones && cartilage === visibleCartilage) return;
    visibleBones = bones;
    visibleCartilage = cartilage;
    for (const entry of meshEntries) {
      entry.layerVisible = entry.kind === "bone" ? visibleBones : visibleCartilage;
    }
    raycastCacheDirty = true;
    lastSelStateSig = "";
    applyVisibilityAndSelection(
      lastOpts.selected,
      lastOpts.hovered,
      lastOpts.activeRegion,
      lastOpts.xRayOthers,
      Boolean(lastOpts.translucentAll),
      lastOpts.dissectWindow ?? "none",
      Boolean(lastOpts.contextTone),
    );
  };

  const setSelectionState: SkeletonController["setSelectionState"] = (opts) => {
    const dissectWindow = opts.dissectWindow ?? "none";
    const contextTone = Boolean(opts.contextTone);
    const sig = `${opts.selected?.boneId ?? ""}|${opts.selected?.side ?? ""}|${opts.selected?.meshName ?? ""}|${opts.hovered?.boneId ?? ""}|${opts.hovered?.side ?? ""}|${opts.hovered?.meshName ?? ""}|${opts.activeRegion}|${opts.xRayOthers}|${Boolean(opts.translucentAll)}|${dissectWindow}|${contextTone}|${visibleBones}|${visibleCartilage}`;
    if (sig === lastSelStateSig) return;
    lastSelStateSig = sig;
    lastOpts = opts;
    applyVisibilityAndSelection(
      opts.selected,
      opts.hovered,
      opts.activeRegion,
      opts.xRayOthers,
      Boolean(opts.translucentAll),
      dissectWindow,
      contextTone,
    );
  };

  const explodeOffsets: Record<SkeletonRegionGroupKey, THREE.Vector3> = {
    skull: new THREE.Vector3(),
    spine: new THREE.Vector3(),
    thorax: new THREE.Vector3(),
    upper_left: new THREE.Vector3(),
    upper_right: new THREE.Vector3(),
    pelvis: new THREE.Vector3(),
    lower_left: new THREE.Vector3(),
    lower_right: new THREE.Vector3(),
  };
  const _offsetMat = new THREE.Matrix4();
  const _finalMat = new THREE.Matrix4();

  const setExplode: SkeletonController["setExplode"] = (amount) => {
    const k = THREE.MathUtils.clamp(amount, 0, 1);
    explodeOffsets.skull.set(0, k * 0.18, 0);
    explodeOffsets.spine.set(0, 0, k * -0.05);
    explodeOffsets.thorax.set(0, k * 0.02, k * 0.11);
    explodeOffsets.upper_left.set(k * 0.19, k * 0.03, 0);
    explodeOffsets.upper_right.set(-k * 0.19, k * 0.03, 0);
    explodeOffsets.pelvis.set(0, -k * 0.03, k * 0.04);
    explodeOffsets.lower_left.set(k * 0.09, -k * 0.11, 0);
    explodeOffsets.lower_right.set(-k * 0.09, -k * 0.11, 0);

    for (const rKey of Object.keys(regionGroupMap) as SkeletonRegionGroupKey[]) {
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

  const getFocusTarget: SkeletonController["getFocusTarget"] = (target) => {
    let entries: BoneMeshEntry[] = [];
    if (target.meshName) {
      const entry = meshByName.get(target.meshName);
      if (entry) entries = [entry];
    }
    if (entries.length === 0) {
      entries =
        boneEntries.get(makeKey(target.boneId, target.side)) ??
        boneEntries.get(makeKey(target.boneId, "midline")) ??
        [];
    }
    if (entries.length === 0) return null;

    raycastRoot.updateMatrixWorld(true);
    _box.makeEmpty();
    for (const e of entries) {
      _meshBox.setFromObject(e.raycastMesh);
      _box.union(_meshBox);
    }
    if (_box.isEmpty()) return null;

    _box.getCenter(_center);
    _box.getSize(_size);
    const radius = Math.max(0.06, _size.length() * 0.5);
    return { center: _center.clone(), radius };
  };

  // Build Atlas Callout Anchors dynamically from real GLB bounding box centers
  raycastRoot.updateMatrixWorld(true);
  const atlasSpecs: Array<{
    id: string;
    meshName: string;
    labelEn: string;
    labelAr: string;
    anchorSide: "left" | "right";
  }> = [
    { id: "sk_frontal", meshName: "frontal-bone", labelEn: "Frontal Bone", labelAr: "الجبهي", anchorSide: "left" },
    { id: "sk_zygo", meshName: "right-zygomatic-bone", labelEn: "Zygomatic Bone", labelAr: "الوجني", anchorSide: "left" },
    { id: "sk_mandible", meshName: "mandible", labelEn: "Mandible", labelAr: "الفك السفلي", anchorSide: "right" },
    { id: "sk_cerv", meshName: "fourth-cervical-vertebra-c4", labelEn: "Cervical Spine (C1–C7)", labelAr: "الفقرات العنقية", anchorSide: "right" },
    { id: "sk_clav", meshName: "right-clavicle", labelEn: "Clavicle", labelAr: "الترقوة", anchorSide: "left" },
    { id: "sk_scap", meshName: "left-scapula", labelEn: "Scapula", labelAr: "لوح الكتف", anchorSide: "right" },
    { id: "sk_stern", meshName: "body-of-sternum", labelEn: "Sternum", labelAr: "عظم القص", anchorSide: "right" },
    { id: "sk_ribs", meshName: "right-fifth-rib", labelEn: "Ribs (24)", labelAr: "الأضلاع", anchorSide: "left" },
    { id: "sk_hum", meshName: "right-humerus", labelEn: "Humerus", labelAr: "العضد", anchorSide: "left" },
    { id: "sk_lumb", meshName: "third-lumbar-vertebra-l3", labelEn: "Lumbar Spine (L1–L5)", labelAr: "الفقرات القطنية", anchorSide: "right" },
    { id: "sk_rad", meshName: "right-radius", labelEn: "Radius", labelAr: "الكعبرة", anchorSide: "left" },
    { id: "sk_ulna", meshName: "left-ulna", labelEn: "Ulna", labelAr: "الزند", anchorSide: "right" },
    { id: "sk_pelvis", meshName: "right-hip-bone", labelEn: "Hip Bone (Pelvis)", labelAr: "الحوض", anchorSide: "left" },
    { id: "sk_sacrum", meshName: "sacrum", labelEn: "Sacrum", labelAr: "العجز", anchorSide: "right" },
    { id: "sk_carp", meshName: "left-capitate", labelEn: "Carpals & Hand", labelAr: "الرسغ واليد", anchorSide: "right" },
    { id: "sk_femur", meshName: "right-femur", labelEn: "Femur", labelAr: "عظم الفخذ", anchorSide: "left" },
    { id: "sk_patella", meshName: "left-patella", labelEn: "Patella", labelAr: "الرضفة", anchorSide: "right" },
    { id: "sk_tibia", meshName: "left-tibia", labelEn: "Tibia", labelAr: "الظنبوب", anchorSide: "right" },
    { id: "sk_fibula", meshName: "right-fibula", labelEn: "Fibula", labelAr: "الشظية", anchorSide: "left" },
    { id: "sk_tarsals", meshName: "right-talus", labelEn: "Tarsals & Foot", labelAr: "رصغ القدم", anchorSide: "left" },
  ];

  const atlasAnchors: AtlasCalloutAnchor[] = [];
  const tempBox = new THREE.Box3();
  const tempCenter = new THREE.Vector3();

  for (const spec of atlasSpecs) {
    const entry = meshByName.get(spec.meshName);
    if (!entry) continue;
    tempBox.setFromObject(entry.raycastMesh);
    tempBox.getCenter(tempCenter);
    atlasAnchors.push({
      id: spec.id,
      targetId: entry.boneId,
      meshName: entry.meshName,
      side: entry.side,
      labelEn: spec.labelEn,
      labelAr: spec.labelAr,
      anchorSide: spec.anchorSide,
      localPos: tempCenter.clone(),
      group: regionGroupMap[entry.regionGroupKey],
    });
  }

  const getAtlasAnchors = () => atlasAnchors;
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

  const setOffsetX: SkeletonController["setOffsetX"] = (x) => {
    root.position.x = x;
    raycastRoot.position.x = x;
    root.updateMatrixWorld(true);
    raycastRoot.updateMatrixWorld(true);
  };

  return {
    root,
    setSelectionState,
    setLayerVisibility,
    setExplode,
    setOffsetX,
    getFocusTarget,
    getAtlasAnchors,
    getRaycastMeshes,
    getLoadedMeshCount,
    dispose,
  };
}
