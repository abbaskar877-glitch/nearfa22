import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { MeshBVH, acceleratedRaycast } from "three-mesh-bvh";
import type { NerveRegionId } from "./nerveData";
import {
  resolveNerveMeshAnatomy,
  type NerveLayerKey,
  type NerveMaterialKind,
  type NerveRegionGroupKey,
  type NerveSourceModel,
} from "./nerveMeshMap";
import type { AnatomicalSide, AtlasCalloutAnchor } from "./skeleton3d";

export interface SelectedNerveTarget {
  nerveId: string;
  side: AnatomicalSide;
  meshName?: string;
  nameEn?: string;
  nameAr?: string;
  fmaId?: string;
}

export interface NervousController {
  root: THREE.Group;
  setSelectionState: (opts: {
    selected: SelectedNerveTarget | null;
    hovered: SelectedNerveTarget | null;
    activeRegion: NerveRegionId | "all";
    xRayOthers: boolean;
    translucentCortex: boolean;
  }) => void;
  setLayerVisibility: (opts: {
    cns: boolean;
    cranial: boolean;
    peripheral: boolean;
  }) => void;
  setExplode: (amount: number) => void;
  setOffsetX: (x: number) => void;
  getFocusTarget: (target: SelectedNerveTarget) => {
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

interface NerveMeshEntry {
  raycastMesh: THREE.Mesh;
  batchId: number;
  xrayBatchId: number;
  baseMatrix: THREE.Matrix4;
  baseColor: THREE.Color;
  regionGroupKey: NerveRegionGroupKey;
  sourceModel: NerveSourceModel;
  layer: NerveLayerKey;
  layerVisible: boolean;
  meshName: string;
  fmaId: string;
  nerveId: string;
  region: NerveRegionId;
  kind: NerveMaterialKind;
  bilateral: boolean;
  fixedSide?: AnatomicalSide;
  nameEn: string;
  nameAr: string;
}

const MODEL_BASE = `${(import.meta.env.BASE_URL || "/").replace(/\/$/, "")}/models`;
const BRAIN_GLB_URL = `${MODEL_BASE}/brain.glb`;
const SPINAL_CORD_GLB_URL = `${MODEL_BASE}/spinal-cord.glb`;
const NERVES_GLB_URL = `${MODEL_BASE}/nerves.glb`;

// Exact millimeter-to-world co-registration constants verified against /models/skeleton.glb (1.74m)
const SKELETON_RAW_HEIGHT = 4.105752468109131;
const SKELETON_RAW_MIN_Y = -2.0529887676239014;
const TARGET_HEIGHT_METERS = 1.74;
const SK_SCALE = TARGET_HEIGHT_METERS / SKELETON_RAW_HEIGHT;

const MU_SCALE = 0.625 * SK_SCALE;
const MU_OFFSET_Y = -SKELETON_RAW_MIN_Y * SK_SCALE;

const BR_SCALE = 0.0505;
const BR_OFFSET = new THREE.Vector3(0.0005, 1.652, -0.02);

const SC_SCALE = 0.13257775098039853;
const SC_OFFSET = new THREE.Vector3(0.0175, 1.2261, -0.032);

const HIGHLIGHT_COLORS = {
  selectedNeuro: new THREE.Color("#4f46e5"), // Crisp clinical neuro-indigo
  selectedVentricle: new THREE.Color("#06b6d4"), // Bright CSF cyan
  hoveredNeuro: new THREE.Color("#818cf8"), // Luminous periwinkle hover
  hoveredVentricle: new THREE.Color("#38bdf8"),
};

/**
 * Normalizes inverted triangle winding on mirrored BodyParts3D meshes
 * so fast single-sided FrontSide rendering stays watertight.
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

function computeSideAnchoredCenter(
  entry: NerveMeshEntry,
  anchorSide: "left" | "right",
): THREE.Vector3 {
  const geo = entry.raycastMesh.geometry;
  const pos = geo.getAttribute("position");
  const fullBox = new THREE.Box3().setFromObject(entry.raycastMesh);
  const fullCenter = new THREE.Vector3();
  fullBox.getCenter(fullCenter);

  if (!pos || !entry.bilateral || entry.fixedSide) {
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

function loadGltfWithProgress(
  loader: GLTFLoader,
  url: string,
  onRatio: (ratio: number) => void,
): Promise<GLTF> {
  return new Promise<GLTF>((resolve, reject) => {
    loader.load(
      url,
      (loaded) => {
        onRatio(1);
        resolve(loaded);
      },
      (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          onRatio(Math.min(1, ev.loaded / ev.total));
        }
      },
      (err) => reject(err),
    );
  });
}

export async function loadHumanNervousSystem(
  onProgress?: (ratio: number) => void,
): Promise<NervousController> {
  THREE.Cache.enabled = true;
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const progressMap = { brain: 0, cord: 0, nerves: 0 };
  const reportAggregated = () => {
    if (!onProgress) return;
    // Weighted roughly by byte sizes: brain 5.6MB, spinal-cord 4.9MB, nerves 3.4MB
    const total =
      progressMap.brain * 0.4 +
      progressMap.cord * 0.35 +
      progressMap.nerves * 0.25;
    onProgress(Math.min(1, total));
  };

  const [brainGltf, cordGltf, nervesGltf] = await Promise.all([
    loadGltfWithProgress(loader, BRAIN_GLB_URL, (r) => {
      progressMap.brain = r;
      reportAggregated();
    }),
    loadGltfWithProgress(loader, SPINAL_CORD_GLB_URL, (r) => {
      progressMap.cord = r;
      reportAggregated();
    }),
    loadGltfWithProgress(loader, NERVES_GLB_URL, (r) => {
      progressMap.nerves = r;
      reportAggregated();
    }),
  ]);

  const root = new THREE.Group();
  root.name = "BodyParts3DNervousRoot";

  const raycastRoot = new THREE.Group();
  raycastRoot.name = "BodyParts3DNervousRaycastRoot";

  const normMatrices: Record<NerveSourceModel, THREE.Matrix4> = {
    brain: new THREE.Matrix4().compose(
      BR_OFFSET,
      new THREE.Quaternion(),
      new THREE.Vector3(BR_SCALE, BR_SCALE, BR_SCALE),
    ),
    spinal_cord: new THREE.Matrix4().compose(
      SC_OFFSET,
      new THREE.Quaternion(),
      new THREE.Vector3(SC_SCALE, SC_SCALE, SC_SCALE),
    ),
    nerves: new THREE.Matrix4().compose(
      new THREE.Vector3(0, MU_OFFSET_Y, 0),
      new THREE.Quaternion(),
      new THREE.Vector3(MU_SCALE, MU_SCALE, MU_SCALE),
    ),
  };

  const regionGroupMap: Record<NerveRegionGroupKey, THREE.Group> = {
    head_brain: new THREE.Group(),
    brainstem_cord: new THREE.Group(),
    thorax_autonomic: new THREE.Group(),
    upper_limb: new THREE.Group(),
    pelvis_lower_limb: new THREE.Group(),
  };
  const raycastRegionGroups: Record<NerveRegionGroupKey, THREE.Group> = {
    head_brain: new THREE.Group(),
    brainstem_cord: new THREE.Group(),
    thorax_autonomic: new THREE.Group(),
    upper_limb: new THREE.Group(),
    pelvis_lower_limb: new THREE.Group(),
  };

  for (const k of Object.keys(regionGroupMap) as NerveRegionGroupKey[]) {
    regionGroupMap[k].name = `nerve_region_${k}`;
    root.add(regionGroupMap[k]);
    raycastRoot.add(raycastRegionGroups[k]);
  }

  interface CollectedSourceMesh {
    srcMesh: THREE.Mesh;
    sourceModel: NerveSourceModel;
    info: NonNullable<ReturnType<typeof resolveNerveMeshAnatomy>>;
    baseColor: THREE.Color;
  }

  const collected: CollectedSourceMesh[] = [];
  const originalMaterialsToDispose = new Set<THREE.Material>();
  const unusedGeometriesToDispose = new Set<THREE.BufferGeometry>();
  let maxVerts = 0;
  let maxIndices = 0;

  const collectFromScene = (
    sceneObj: THREE.Object3D,
    sourceModel: NerveSourceModel,
  ) => {
    sceneObj.updateMatrixWorld(true);
    sceneObj.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const mesh = obj as THREE.Mesh;

      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => originalMaterialsToDispose.add(m));
      } else if (mesh.material) {
        originalMaterialsToDispose.add(mesh.material);
      }

      const meshName = mesh.name || mesh.parent?.name || "";
      const info = resolveNerveMeshAnatomy(meshName, sourceModel);
      if (!info) {
        // Non-neural helper mesh (e.g., vertebrae/discs/arteries bundled in spinal-cord.glb)
        if (mesh.geometry) unusedGeometriesToDispose.add(mesh.geometry);
        return;
      }

      const baseColor = new THREE.Color(info.colorHex);
      const geo = mesh.geometry;
      const pos = geo.getAttribute("position");
      maxVerts += pos ? pos.count : 0;
      maxIndices += geo.index ? geo.index.count : pos ? pos.count : 0;

      collected.push({ srcMesh: mesh, sourceModel, info, baseColor });
    });
  };

  collectFromScene(brainGltf.scene, "brain");
  collectFromScene(cordGltf.scene, "spinal_cord");
  collectFromScene(nervesGltf.scene, "nerves");

  for (const oldMat of originalMaterialsToDispose) {
    oldMat.dispose();
  }
  for (const unusedGeo of unusedGeometriesToDispose) {
    unusedGeo.dispose();
  }

  const opaqueMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#ffffff"),
    roughness: 0.36,
    metalness: 0.04,
    envMapIntensity: 0.8,
    side: THREE.FrontSide,
  });

  const xrayMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#cbd5e1"),
    roughness: 0.64,
    metalness: 0.01,
    opacity: 0.14,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });

  const dummyRaycastMaterial = new THREE.MeshBasicMaterial({ visible: false });

  const instanceBudget = Math.max(1, collected.length);
  const opaqueBatch = new THREE.BatchedMesh(
    instanceBudget,
    Math.max(3, maxVerts),
    Math.max(3, maxIndices),
    opaqueMaterial,
  );
  opaqueBatch.name = "BodyParts3DNervousOpaqueBatch";
  opaqueBatch.frustumCulled = false;

  const xrayBatch = new THREE.BatchedMesh(
    instanceBudget,
    Math.max(3, maxVerts),
    Math.max(3, maxIndices),
    xrayMaterial,
  );
  xrayBatch.name = "BodyParts3DNervousXRayBatch";
  xrayBatch.frustumCulled = false;
  xrayBatch.visible = false;

  root.add(opaqueBatch);
  root.add(xrayBatch);

  const meshEntries: NerveMeshEntry[] = [];
  const allRaycastMeshes: THREE.Mesh[] = [];
  let cachedActiveRaycastMeshes: THREE.Mesh[] = [];
  let raycastCacheDirty = true;

  const meshByName = new Map<string, NerveMeshEntry>();
  const entriesByNerveId = new Map<string, NerveMeshEntry[]>();
  const geometriesToDispose: BVHBufferGeometry[] = [];
  const normalizedGeos = new Set<THREE.BufferGeometry>();

  for (const item of collected) {
    const { srcMesh, sourceModel, info, baseColor } = item;
    const geo = srcMesh.geometry as BVHBufferGeometry;
    if (!normalizedGeos.has(geo)) {
      normalizedGeos.add(geo);
      ensureOutwardWinding(geo);
      geo.computeBoundingBox();
      geo.computeBoundingSphere();
      geo.boundsTree = new MeshBVH(geo);
      geometriesToDispose.push(geo);
    }

    srcMesh.updateMatrixWorld(true);
    const baseMatrix = new THREE.Matrix4().multiplyMatrices(
      normMatrices[sourceModel],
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

    const fmaId = String(srcMesh.userData?.fma ?? "");

    const rayMesh = new THREE.Mesh(geo, dummyRaycastMaterial);
    rayMesh.raycast = acceleratedRaycast;
    rayMesh.matrixAutoUpdate = true;
    baseMatrix.decompose(rayMesh.position, rayMesh.quaternion, rayMesh.scale);
    rayMesh.layers.set(1);
    rayMesh.userData = {
      meshName: info.meshName,
      fmaId,
      nerveId: info.nerveId,
      layer: info.layer,
      region: info.region,
      kind: info.kind,
      bilateral: info.bilateral,
      fixedSide: info.fixedSide,
      nameEn: info.nameEn,
      nameAr: info.nameAr,
      regionGroupKey: info.regionGroupKey,
    };
    raycastRegionGroups[info.regionGroupKey].add(rayMesh);
    allRaycastMeshes.push(rayMesh);

    const entry: NerveMeshEntry = {
      raycastMesh: rayMesh,
      batchId,
      xrayBatchId,
      baseMatrix,
      baseColor,
      regionGroupKey: info.regionGroupKey,
      sourceModel,
      layer: info.layer,
      layerVisible: true,
      meshName: info.meshName,
      fmaId,
      nerveId: info.nerveId,
      region: info.region,
      kind: info.kind,
      bilateral: info.bilateral,
      fixedSide: info.fixedSide,
      nameEn: info.nameEn,
      nameAr: info.nameAr,
    };

    meshEntries.push(entry);
    if (info.meshName) {
      meshByName.set(info.meshName, entry);
    }
    const list = entriesByNerveId.get(info.nerveId) ?? [];
    list.push(entry);
    entriesByNerveId.set(info.nerveId, list);
  }

  raycastRoot.updateMatrixWorld(true);

  let visibleCns = true;
  let visibleCranial = true;
  let visiblePeripheral = true;
  let lastSig = "";

  const matchesTarget = (
    entry: NerveMeshEntry,
    target: SelectedNerveTarget | null,
  ): boolean => {
    if (!target) return false;
    if (target.meshName) {
      return entry.meshName === target.meshName;
    }
    if (entry.nerveId !== target.nerveId) return false;
    if (entry.fixedSide && target.side !== "midline") {
      return entry.fixedSide === target.side;
    }
    return true;
  };

  let lastOpts: {
    selected: SelectedNerveTarget | null;
    hovered: SelectedNerveTarget | null;
    activeRegion: NerveRegionId | "all";
    xRayOthers: boolean;
    translucentCortex: boolean;
  } = {
    selected: null,
    hovered: null,
    activeRegion: "all",
    xRayOthers: false,
    translucentCortex: false,
  };

  const applyVisibilityAndSelection = (
    selected: SelectedNerveTarget | null,
    hovered: SelectedNerveTarget | null,
    activeRegion: NerveRegionId | "all",
    xRayOthers: boolean,
    translucentCortex: boolean,
  ) => {
    let anyXray = false;
    const inspectingDeepBrain =
      selected?.nerveId === "hippocampus" ||
      selected?.nerveId === "ventricles_csf" ||
      hovered?.nerveId === "hippocampus" ||
      hovered?.nerveId === "ventricles_csf";

    for (const entry of meshEntries) {
      if (!entry.layerVisible) {
        opaqueBatch.setVisibleAt(entry.batchId, false);
        xrayBatch.setVisibleAt(entry.xrayBatchId, false);
        continue;
      }

      const isSelected = matchesTarget(entry, selected);
      const isHovered = !isSelected && matchesTarget(entry, hovered);
      const outsideRegion =
        activeRegion !== "all" && entry.region !== activeRegion;
      const cortexSeeThrough =
        entry.kind === "cortex" && (translucentCortex || inspectingDeepBrain);
      const shouldXray =
        cortexSeeThrough || (xRayOthers && selected !== null && !isSelected);

      if (isSelected) {
        opaqueBatch.setVisibleAt(entry.batchId, true);
        xrayBatch.setVisibleAt(entry.xrayBatchId, false);
        opaqueBatch.setColorAt(
          entry.batchId,
          entry.kind === "ventricle"
            ? HIGHLIGHT_COLORS.selectedVentricle
            : HIGHLIGHT_COLORS.selectedNeuro,
        );
      } else if (isHovered) {
        opaqueBatch.setVisibleAt(entry.batchId, true);
        xrayBatch.setVisibleAt(entry.xrayBatchId, false);
        opaqueBatch.setColorAt(
          entry.batchId,
          entry.kind === "ventricle"
            ? HIGHLIGHT_COLORS.hoveredVentricle
            : HIGHLIGHT_COLORS.hoveredNeuro,
        );
      } else if (outsideRegion || shouldXray) {
        opaqueBatch.setVisibleAt(entry.batchId, false);
        xrayBatch.setVisibleAt(entry.xrayBatchId, true);
        anyXray = true;
      } else {
        opaqueBatch.setVisibleAt(entry.batchId, true);
        xrayBatch.setVisibleAt(entry.xrayBatchId, false);
        opaqueBatch.setColorAt(entry.batchId, entry.baseColor);
      }
    }

    xrayBatch.visible = anyXray;
  };

  const setLayerVisibility: NervousController["setLayerVisibility"] = ({
    cns,
    cranial,
    peripheral,
  }) => {
    if (
      cns === visibleCns &&
      cranial === visibleCranial &&
      peripheral === visiblePeripheral
    ) {
      return;
    }
    visibleCns = cns;
    visibleCranial = cranial;
    visiblePeripheral = peripheral;

    for (const entry of meshEntries) {
      entry.layerVisible =
        entry.layer === "cns"
          ? visibleCns
          : entry.layer === "cranial"
            ? visibleCranial
            : visiblePeripheral;
    }
    raycastCacheDirty = true;
    lastSig = "";
    applyVisibilityAndSelection(
      lastOpts.selected,
      lastOpts.hovered,
      lastOpts.activeRegion,
      lastOpts.xRayOthers,
      lastOpts.translucentCortex,
    );
  };

  const setSelectionState: NervousController["setSelectionState"] = (opts) => {
    const sig = `${opts.selected?.nerveId ?? ""}|${opts.selected?.side ?? ""}|${opts.selected?.meshName ?? ""}|${opts.hovered?.nerveId ?? ""}|${opts.hovered?.side ?? ""}|${opts.hovered?.meshName ?? ""}|${opts.activeRegion}|${opts.xRayOthers}|${opts.translucentCortex}|${visibleCns}|${visibleCranial}|${visiblePeripheral}`;
    if (sig === lastSig) return;
    lastSig = sig;
    lastOpts = opts;
    applyVisibilityAndSelection(
      opts.selected,
      opts.hovered,
      opts.activeRegion,
      opts.xRayOthers,
      opts.translucentCortex,
    );
  };

  const explodeOffsets: Record<NerveRegionGroupKey, THREE.Vector3> = {
    head_brain: new THREE.Vector3(),
    brainstem_cord: new THREE.Vector3(),
    thorax_autonomic: new THREE.Vector3(),
    upper_limb: new THREE.Vector3(),
    pelvis_lower_limb: new THREE.Vector3(),
  };
  const _offsetMat = new THREE.Matrix4();
  const _finalMat = new THREE.Matrix4();

  const setExplode: NervousController["setExplode"] = (amount) => {
    const k = THREE.MathUtils.clamp(amount, 0, 1);
    explodeOffsets.head_brain.set(0, k * 0.22, k * 0.04);
    explodeOffsets.brainstem_cord.set(0, k * 0.05, -k * 0.14);
    explodeOffsets.thorax_autonomic.set(0, k * 0.02, k * 0.11);
    explodeOffsets.upper_limb.set(0, k * 0.08, k * 0.06);
    explodeOffsets.pelvis_lower_limb.set(0, -k * 0.12, 0);

    for (const rKey of Object.keys(regionGroupMap) as NerveRegionGroupKey[]) {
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

  const getFocusTarget: NervousController["getFocusTarget"] = (target) => {
    let entries: NerveMeshEntry[] = [];
    if (target.meshName) {
      const e = meshByName.get(target.meshName);
      if (e) entries = [e];
    }
    if (entries.length === 0) {
      const all = entriesByNerveId.get(target.nerveId) ?? [];
      if (target.side !== "midline") {
        const sideFiltered = all.filter(
          (e) => !e.fixedSide || e.fixedSide === target.side,
        );
        entries = sideFiltered.length > 0 ? sideFiltered : all;
      } else {
        entries = all;
      }
    }
    if (entries.length === 0) return null;

    raycastRoot.updateMatrixWorld(true);
    const e0 = entries[0];

    // If focusing one side of a bilateral single mesh (e.g. sciatic-nerves, median-nerves)
    if (entries.length === 1 && e0.bilateral && !e0.fixedSide && target.side !== "midline") {
      const anchorSide: "left" | "right" = target.side === "right" ? "left" : "right";
      const sideCenter = computeSideAnchoredCenter(e0, anchorSide);
      _meshBox.setFromObject(e0.raycastMesh);
      _meshBox.getSize(_size);
      const radius = Math.max(0.05, Math.min(_size.length() * 0.34, 0.24));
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
    const radius = Math.max(0.045, _size.length() * 0.45);
    return { center: _center.clone(), radius };
  };

  raycastRoot.updateMatrixWorld(true);
  const atlasSpecs: Array<{
    id: string;
    meshName: string;
    labelEn: string;
    labelAr: string;
    anchorSide: "left" | "right";
  }> = [
    { id: "nv_frontal", meshName: "right-frontal", labelEn: "Frontal Lobe", labelAr: "الفص الجبهي", anchorSide: "left" },
    { id: "nv_parietal", meshName: "left-parietal", labelEn: "Parietal Lobe", labelAr: "الفص الجداري", anchorSide: "right" },
    { id: "nv_temporal", meshName: "right-temporal", labelEn: "Temporal Lobe", labelAr: "الفص الصدغي", anchorSide: "left" },
    { id: "nv_occipital", meshName: "left-occipital", labelEn: "Occipital Lobe", labelAr: "الفص القذالي", anchorSide: "right" },
    { id: "nv_cerebellum", meshName: "cerebellum", labelEn: "Cerebellum", labelAr: "المخيخ", anchorSide: "left" },
    { id: "nv_pons", meshName: "pons", labelEn: "Pons", labelAr: "الجسر", anchorSide: "right" },
    { id: "nv_optic", meshName: "optic-nerves", labelEn: "Optic Nerve (CN II)", labelAr: "العصب البصري", anchorSide: "left" },
    { id: "nv_trigem", meshName: "trigeminal-nerves", labelEn: "Trigeminal (CN V)", labelAr: "ثلاثي التوائم", anchorSide: "right" },
    { id: "nv_vagus", meshName: "vagus-nerves", labelEn: "Vagus Nerve (CN X)", labelAr: "العصب المبهم", anchorSide: "left" },
    { id: "nv_cord", meshName: "spinal-cord", labelEn: "Spinal Cord", labelAr: "الحبل الشوكي", anchorSide: "right" },
    { id: "nv_brachial", meshName: "brachial-plexus", labelEn: "Brachial Plexus", labelAr: "الضفيرة العضدية", anchorSide: "left" },
    { id: "nv_symp", meshName: "sympathetic-trunks", labelEn: "Sympathetic Trunk", labelAr: "الجذع الودي", anchorSide: "right" },
    { id: "nv_radial", meshName: "radial-nerves", labelEn: "Radial Nerve", labelAr: "العصب الكعبري", anchorSide: "left" },
    { id: "nv_median", meshName: "median-nerves", labelEn: "Median Nerve", labelAr: "العصب الناصف", anchorSide: "right" },
    { id: "nv_ulnar", meshName: "ulnar-nerves", labelEn: "Ulnar Nerve", labelAr: "العصب الزندي", anchorSide: "left" },
    { id: "nv_cauda", meshName: "cauda-equina", labelEn: "Cauda Equina", labelAr: "ذيل الفرس", anchorSide: "right" },
    { id: "nv_femoral", meshName: "femoral-nerves", labelEn: "Femoral Nerve", labelAr: "العصب الفخذي", anchorSide: "left" },
    { id: "nv_sciatic", meshName: "sciatic-nerves", labelEn: "Sciatic Nerve", labelAr: "العصب الوركي", anchorSide: "right" },
    { id: "nv_tibial", meshName: "tibial-nerves", labelEn: "Tibial Nerve", labelAr: "العصب الظنبوبي", anchorSide: "left" },
    { id: "nv_fibular", meshName: "common-fibular-nerves", labelEn: "Common Fibular", labelAr: "الشظوي العام", anchorSide: "right" },
  ];

  const atlasAnchors: AtlasCalloutAnchor[] = [];
  for (const spec of atlasSpecs) {
    const entry = meshByName.get(spec.meshName);
    if (!entry) continue;
    const localPos = computeSideAnchoredCenter(entry, spec.anchorSide);
    const side: AnatomicalSide = entry.fixedSide
      ? entry.fixedSide
      : !entry.bilateral
        ? "midline"
        : spec.anchorSide === "left"
          ? "right"
          : "left";
    atlasAnchors.push({
      id: spec.id,
      targetId: entry.nerveId,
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
      cachedActiveRaycastMeshes = [];
      for (const e of meshEntries) {
        if (e.layerVisible) cachedActiveRaycastMeshes.push(e.raycastMesh);
      }
      raycastCacheDirty = false;
    }
    return cachedActiveRaycastMeshes;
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

  const setOffsetX: NervousController["setOffsetX"] = (x) => {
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
