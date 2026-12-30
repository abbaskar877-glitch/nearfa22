import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { MeshBVH, acceleratedRaycast } from "three-mesh-bvh";
import type { AnatomicalSide, AtlasCalloutAnchor } from "./skeleton3d";
import {
  VISCERAL_RECORDS,
  type VisceralRecord,
  type VisceralSystemId,
} from "./visceralSystemsData";
import {
  resolveVisceralMeshAnatomy,
  type VisceralSourceModel,
} from "./visceralMeshMap";
import {
  sculptOrganicSkinSpecimen,
  subdivideAndSmoothGeometry,
} from "./anatomyMeshUpgrade";
import {
  createAnatomicalTissueMaterial,
  setTissueMaterialHighlightMode,
  type TissueShaderPreset,
} from "./anatomyTissueShaders";

export interface SelectedVisceralTarget {
  visceralId: string;
  systemId: VisceralSystemId;
  side: AnatomicalSide;
  meshName?: string;
  nameEn?: string;
  nameAr?: string;
  fmaId?: string;
}

export interface VisceralController {
  systemId: VisceralSystemId;
  root: THREE.Group;
  setSelectionState: (opts: {
    selected: SelectedVisceralTarget | null;
    hovered: SelectedVisceralTarget | null;
    activeRegion: string;
    xRayOthers: boolean;
  }) => void;
  setExplode: (amount: number) => void;
  setOffsetX: (x: number) => void;
  getFocusTarget: (target: SelectedVisceralTarget) => {
    center: THREE.Vector3;
    radius: number;
  } | null;
  getAtlasAnchors: () => AtlasCalloutAnchor[];
  getRaycastMeshes: () => THREE.Mesh[];
  getAvailableRecordIds: () => string[];
  getLoadedMeshCount: () => number;
  dispose: () => void;
}

interface BVHBufferGeometry extends THREE.BufferGeometry {
  boundsTree?: MeshBVH;
}

interface VisceralMeshEntry {
  visceralId: string;
  region: string;
  side: AnatomicalSide;
  bilateral: boolean;
  fixedSide?: AnatomicalSide;
  dimContext: boolean;
  sourceModel: VisceralSourceModel;
  meshName: string;
  nameEn: string;
  nameAr: string;
  fmaId: string;
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  baseColor: THREE.Color;
  baseRoughness: number;
  baseMetalness: number;
  basePos: THREE.Vector3;
  explodeVec: THREE.Vector3;
}

const REC_BY_ID = new Map<string, VisceralRecord>(
  VISCERAL_RECORDS.map((r) => [r.id, r]),
);

// Exact millimeter-to-world co-registration constants verified against /models/skeleton.glb (1.74m)
const SKELETON_RAW_HEIGHT = 4.105752468109131;
const SKELETON_RAW_MIN_Y = -2.0529887676239014;
const TARGET_HEIGHT_METERS = 1.74;
const SK_SCALE = TARGET_HEIGHT_METERS / SKELETON_RAW_HEIGHT;
const SK_OFFSET_Y = -SKELETON_RAW_MIN_Y * SK_SCALE;

const MU_SCALE = 0.625 * SK_SCALE;
const BR_SCALE = 0.0505;
const BR_OFFSET = new THREE.Vector3(0.0005, 1.652, -0.02);

function composeXform(
  scale: number,
  pos: [number, number, number],
  rot?: [number, number, number],
): THREE.Matrix4 {
  const q = rot
    ? new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]))
    : new THREE.Quaternion();
  return new THREE.Matrix4().compose(
    new THREE.Vector3(pos[0], pos[1], pos[2]),
    q,
    new THREE.Vector3(scale, scale, scale),
  );
}

const MODEL_BASE = `${(import.meta.env.BASE_URL || "/").replace(/\/$/, "")}/models`;

const MODEL_URLS: Record<VisceralSourceModel, string> = {
  heart: `${MODEL_BASE}/heart.glb`,
  vessels: `${MODEL_BASE}/vessels.glb`,
  nose: `${MODEL_BASE}/nose.glb`,
  larynx: `${MODEL_BASE}/larynx.glb`,
  lungs: `${MODEL_BASE}/lungs.glb`,
  muscles_diaphragm: `${MODEL_BASE}/muscles.glb`,
  kidneys: `${MODEL_BASE}/kidneys.glb`,
  bladder: `${MODEL_BASE}/bladder.glb`,
  brain_endo: `${MODEL_BASE}/brain.glb`,
  thyroid: `${MODEL_BASE}/thyroid.glb`,
  adrenals: `${MODEL_BASE}/adrenals.glb`,
  pancreas: `${MODEL_BASE}/pancreas.glb`,
  thymus: `${MODEL_BASE}/thymus.glb`,
  spleen: `${MODEL_BASE}/spleen.glb`,
  lymph_node: `${MODEL_BASE}/lymph-node.glb`,
  skeleton_marrow: `${MODEL_BASE}/skeleton.glb`,
  reproductive_female: `${MODEL_BASE}/reproductive.glb`,
  prostate_male: `${MODEL_BASE}/prostate.glb`,
  skin: `${MODEL_BASE}/skin.glb`,
};

const MODEL_TRANSFORMS: Record<VisceralSourceModel, THREE.Matrix4> = {
  vessels: composeXform(0.264872, [0.0007, 0.7881, -0.0152]),
  heart: composeXform(0.052974, [0.0235, 1.3242, 0.0037]),
  nose: composeXform(0.042, [0.0, 1.6308, 0.0473]),
  larynx: composeXform(0.066218, [0.0, 1.4485, -0.007]),
  lungs: composeXform(0.058861, [0.0006, 1.3351, -0.0038]),
  muscles_diaphragm: composeXform(MU_SCALE, [0, SK_OFFSET_Y, 0]),
  kidneys: composeXform(0.04238, [0.0022, 1.0118, -0.021]),
  bladder: composeXform(0.052974, [0.0, 0.8763, -0.0297]),
  brain_endo: composeXform(BR_SCALE, [BR_OFFSET.x, BR_OFFSET.y, BR_OFFSET.z]),
  thyroid: composeXform(0.04238, [-0.0021, 1.4485, -0.007]),
  adrenals: composeXform(0.066218, [0.0022, 1.1019, -0.0146]),
  pancreas: composeXform(0.066218, [0.0263, 1.0805, -0.0087]),
  thymus: composeXform(0.066218, [0.0274, 1.3824, 0.006]),
  spleen: composeXform(0.052974, [0.0346, 1.168, 0.0128]),
  // NIH HuBMAP 3D Lymph Node specimen framed proportionally beside left thorax clear of arm
  lymph_node: composeXform(0.088, [0.34, 1.24, 0.04], [0.24, -0.36, 0.0]),
  skeleton_marrow: composeXform(SK_SCALE, [0, SK_OFFSET_Y, 0]),
  // Comparative dual reproductive specimens
  reproductive_female: composeXform(0.138, [0.23, 0.96, 0.0]),
  prostate_male: composeXform(0.118, [-0.23, 0.95, 0.0]),
  // OrganUI 3D Skin Cross-Section specimen centered around [0, 1.0, 0] with 3/4 sculptural angle
  skin: composeXform(
    0.14,
    [0.0, 1.0 - -0.9818 * 0.14, -0.0932 * 0.14],
    [0.06, -0.28, 0.0],
  ),
};

const SYSTEM_MODELS: Record<VisceralSystemId, Array<{ model: VisceralSourceModel; weight: number }>> = {
  cardiovascular: [
    { model: "heart", weight: 0.5 },
    { model: "vessels", weight: 0.5 },
  ],
  respiratory: [
    { model: "nose", weight: 0.25 },
    { model: "larynx", weight: 0.25 },
    { model: "lungs", weight: 0.25 },
    { model: "muscles_diaphragm", weight: 0.25 },
  ],
  urinary: [
    { model: "kidneys", weight: 0.4 },
    { model: "bladder", weight: 0.6 },
  ],
  endocrine: [
    { model: "nose", weight: 0.2 },
    { model: "brain_endo", weight: 0.2 },
    { model: "thyroid", weight: 0.2 },
    { model: "adrenals", weight: 0.2 },
    { model: "pancreas", weight: 0.2 },
  ],
  lymphatic: [
    { model: "thymus", weight: 0.22 },
    { model: "spleen", weight: 0.18 },
    { model: "lymph_node", weight: 0.25 },
    { model: "skeleton_marrow", weight: 0.2 },
    { model: "vessels", weight: 0.15 },
  ],
  reproductive: [
    { model: "reproductive_female", weight: 0.6 },
    { model: "prostate_male", weight: 0.4 },
  ],
  integumentary: [{ model: "skin", weight: 1.0 }],
};

// Conceptual / microscopic entries fall back smoothly when selected from Search/Directory
const FALLBACK_VISCERAL_FOCUS: Record<string, string> = {
  "resp-alveoli": "resp-right-lung",
  "urin-nephron": "urin-left-kidney",
  "urin-renal-pelvis": "urin-right-kidney",
  "endo-pineal": "endo-hypothalamus",
  "lymph-waldeyer-tonsils": "lymph-nodes",
  "lymph-malt-peyer": "lymph-spleen",
  "integ-melanocytes-uv": "integ-epidermis",
  "integ-nails": "integ-epidermis",
};

const SYSTEM_HIGHLIGHT_HEX: Record<VisceralSystemId, { selected: string; hovered: string }> = {
  cardiovascular: { selected: "#f43f5e", hovered: "#fb7185" },
  respiratory: { selected: "#0284c7", hovered: "#38bdf8" },
  urinary: { selected: "#f59e0b", hovered: "#fbbf24" },
  endocrine: { selected: "#8b5cf6", hovered: "#c084fc" },
  lymphatic: { selected: "#10b981", hovered: "#34d399" },
  reproductive: { selected: "#ec4899", hovered: "#f472b6" },
  integumentary: { selected: "#f97316", hovered: "#fb923c" },
};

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

function computeSideAnchoredCenter(
  entry: VisceralMeshEntry,
  anchorSide: "left" | "right",
): THREE.Vector3 {
  const geo = entry.mesh.geometry;
  const pos = geo.getAttribute("position");
  const fullBox = new THREE.Box3().setFromObject(entry.mesh);
  const fullCenter = new THREE.Vector3();
  fullBox.getCenter(fullCenter);

  if (!pos || !entry.bilateral || entry.fixedSide) {
    return fullCenter;
  }

  entry.mesh.updateMatrixWorld(true);
  const mat = entry.mesh.matrixWorld;
  const sideBox = new THREE.Box3();
  const v = new THREE.Vector3();
  let matched = 0;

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

const SMOOTHED_ORGANIC_MODELS = new Set<VisceralSourceModel>([
  "heart",
  "vessels",
  "kidneys",
  "bladder",
  "thyroid",
  "adrenals",
  "pancreas",
  "thymus",
  "spleen",
  "lymph_node",
  "reproductive_female",
  "prostate_male",
]);

function resolveVisceralTissuePreset(
  model: VisceralSourceModel,
  rawName: string,
): TissueShaderPreset {
  const name = rawName.toLowerCase();
  if (model === "skin") {
    if (name === "epidermis" || name === "hair-shaft") return "skin_epidermis";
    if (name === "hypodermis") return "skin_adipose";
    if (name === "arteries" || name === "veins") return "vessel_wall";
    if (name === "nerve" || name === "lamellar-corpuscle") return "neural_tissue";
    if (name === "arrector-pili") return "muscle_striated";
    if (name === "sweat-gland" || name === "sebaceous-gland") return "gland_vascular";
    return "skin_dermis";
  }
  if (model === "heart") {
    if (
      name.includes("aorta") ||
      name.includes("vena") ||
      name.includes("pulmonary") ||
      name.includes("coronary")
    ) {
      return "vessel_wall";
    }
    return "myocardium";
  }
  if (model === "vessels") return "vessel_wall";
  if (model === "lungs") {
    if (name === "fma7394" || name === "fma26661" || name === "fma26662") {
      return "cartilage";
    }
    return "lung_lobular";
  }
  if (model === "larynx") {
    if (name.includes("cartilage") || name.includes("epiglottis") || name.includes("hyoid")) {
      return "cartilage";
    }
    if (name.includes("ligament") || name.includes("membrane") || name.includes("conus")) {
      return "mucosa_smooth";
    }
    return "muscle_striated";
  }
  if (model === "nose") {
    if (name.includes("cartilage")) return "cartilage";
    if (name.includes("olfactory")) return "neural_tissue";
    return "mucosa_smooth";
  }
  if (model === "muscles_diaphragm") return "muscle_striated";
  if (model === "kidneys") {
    if (name.includes("artery") || name.includes("vein")) return "vessel_wall";
    return "renal_capsule";
  }
  if (model === "bladder") {
    if (name.includes("pubo")) return "muscle_striated";
    return "mucosa_smooth";
  }
  if (model === "pancreas") {
    if (name.includes("arter") || name.includes("vein") || name.includes("trunk")) {
      return "vessel_wall";
    }
    return "pancreas_lobular";
  }
  if (model === "thyroid" || model === "adrenals" || model === "thymus" || model === "spleen") {
    if (name.includes("arter") || name.includes("vein") || name.includes("aorta") || name.includes("cava")) {
      return "vessel_wall";
    }
    if (name.includes("cartilage") || name.includes("trachea") || name.includes("hyoid")) {
      return "cartilage";
    }
    if (name.includes("nerve")) return "neural_tissue";
    return "gland_vascular";
  }
  if (model === "brain_endo") return "neural_tissue";
  if (model === "lymph_node") {
    if (name.includes("blood") || name.includes("vessel")) return "vessel_wall";
    return "gland_vascular";
  }
  if (model === "reproductive_female" || model === "prostate_male") {
    if (name.includes("arter") || name.includes("vein") || name.includes("corpora") || name.includes("corpus")) {
      return "vessel_wall";
    }
    return "mucosa_smooth";
  }
  return "gland_vascular";
}

export async function loadVisceralSystem(
  systemId: VisceralSystemId,
  onProgress?: (ratio: number) => void,
): Promise<VisceralController> {
  THREE.Cache.enabled = true;
  await MeshoptDecoder.ready;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const specs = SYSTEM_MODELS[systemId];
  const progressByModel = new Map<VisceralSourceModel, number>();
  for (const s of specs) progressByModel.set(s.model, 0);

  const report = () => {
    if (!onProgress) return;
    let total = 0;
    for (const s of specs) {
      total += (progressByModel.get(s.model) ?? 0) * s.weight;
    }
    onProgress(Math.min(1, total));
  };

  const gltfs = await Promise.all(
    specs.map(async (s) => {
      const gltf = await loadGltfWithProgress(loader, MODEL_URLS[s.model], (r) => {
        progressByModel.set(s.model, r);
        report();
      });
      return { model: s.model, gltf };
    }),
  );

  const root = new THREE.Group();
  root.name = `visceral-${systemId}-root`;

  const entries: VisceralMeshEntry[] = [];
  const raycastMeshes: THREE.Mesh[] = [];
  const entriesById = new Map<string, VisceralMeshEntry[]>();
  const entryByMeshName = new Map<string, VisceralMeshEntry>();
  const geometriesToDispose: BVHBufferGeometry[] = [];
  const rawGeosToDispose = new Set<THREE.BufferGeometry>();
  const materialsToDispose: THREE.Material[] = [];
  const normalizedGeos = new Set<THREE.BufferGeometry>();
  const upgradedGeoCache = new Map<string, THREE.BufferGeometry>();
  let nextRawGeoId = 1;
  const rawGeoIdMap = new WeakMap<THREE.BufferGeometry, number>();
  const getRawGeoId = (g: THREE.BufferGeometry) => {
    let id = rawGeoIdMap.get(g);
    if (!id) {
      id = nextRawGeoId++;
      rawGeoIdMap.set(g, id);
    }
    return id;
  };

  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3();
  const _worldMat = new THREE.Matrix4();

  for (const { model, gltf } of gltfs) {
    gltf.scene.updateMatrixWorld(true);
    const modelMat = MODEL_TRANSFORMS[model];

    gltf.scene.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const srcMesh = obj as THREE.Mesh;
      const rawName = srcMesh.name || srcMesh.parent?.name || "";

      const oldMats = Array.isArray(srcMesh.material)
        ? srcMesh.material
        : srcMesh.material
          ? [srcMesh.material]
          : [];

      const mapping = resolveVisceralMeshAnatomy(systemId, model, rawName);
      if (!mapping) {
        if (srcMesh.geometry) srcMesh.geometry.dispose();
        for (const m of oldMats) m.dispose();
        return;
      }

      const rawGeo = srcMesh.geometry as BVHBufferGeometry;
      const cacheKey =
        model === "skin"
          ? `${getRawGeoId(rawGeo)}:skin:${rawName}`
          : `${getRawGeoId(rawGeo)}:${model}:${mapping.dimContext ? "dim" : "org"}`;

      let geo = upgradedGeoCache.get(cacheKey) as BVHBufferGeometry | undefined;
      if (!geo) {
        if (model === "skin") {
          geo = sculptOrganicSkinSpecimen(rawGeo, rawName) as BVHBufferGeometry;
        } else if (!mapping.dimContext && SMOOTHED_ORGANIC_MODELS.has(model)) {
          const idxAttr = rawGeo.getIndex();
          const posAttr = rawGeo.getAttribute("position");
          const triCount = idxAttr
            ? Math.floor(idxAttr.count / 3)
            : Math.floor((posAttr?.count ?? 0) / 3);
          if (triCount > 0 && triCount <= 4500) {
            geo = subdivideAndSmoothGeometry(rawGeo, {
              maxSourceTriangles: 4500,
              smoothFactor:
                model === "vessels" || rawName === "urinary-bladder" || rawName === "prostate"
                  ? 0.58
                  : 0.65,
              iterations: triCount < 750 ? 2 : 1,
            }) as BVHBufferGeometry;
          } else {
            geo = rawGeo;
          }
        } else {
          geo = rawGeo;
        }
        upgradedGeoCache.set(cacheKey, geo);
        if (geo !== rawGeo) {
          rawGeosToDispose.add(rawGeo);
        }
      }

      if (!normalizedGeos.has(geo)) {
        normalizedGeos.add(geo);
        ensureOutwardWinding(geo);
        geo.computeBoundingBox();
        geo.computeBoundingSphere();
        if (!mapping.dimContext) {
          geo.boundsTree = new MeshBVH(geo);
        }
        geometriesToDispose.push(geo);
      }

      // Extract authentic PBR base color from GLB material (or clean anatomical override)
      const firstMat = oldMats[0] as THREE.MeshStandardMaterial | undefined;
      const baseColor = mapping.colorOverride
        ? new THREE.Color(mapping.colorOverride)
        : firstMat?.color
          ? firstMat.color.clone()
          : new THREE.Color(REC_BY_ID.get(mapping.visceralId)?.colorHex ?? "#cbd5e1");
      const baseRoughness = firstMat?.roughness ?? 0.42;
      const baseMetalness = firstMat?.metalness ?? 0.04;

      for (const m of oldMats) m.dispose();

      const rec = REC_BY_ID.get(mapping.visceralId);
      const isDim = Boolean(mapping.dimContext);
      // Skip enclosing skull/ligament dimContext meshes that duplicate skeleton.glb or occlude internal glands/organs
      const skipEnclosingDim =
        isDim &&
        ((model === "nose" &&
          (rawName === "frontal-bone" ||
            rawName === "maxillae" ||
            rawName === "sphenoid-bone" ||
            rawName === "ethmoid" ||
            rawName === "palatine-bones" ||
            rawName === "lacrimal-bones")) ||
          (model === "reproductive_female" &&
            (rawName === "broad-ligament" || rawName === "bladder")));
      if (skipEnclosingDim) {
        return;
      }

      const solidDimColor = baseColor.clone().lerp(new THREE.Color("#c9c0b2"), 0.42);
      const isMarrowOverlay = model === "skeleton_marrow";
      const preset = resolveVisceralTissuePreset(model, rawName);
      const mat = createAnatomicalTissueMaterial(preset, {
        color: isDim ? solidDimColor : baseColor.clone(),
        roughness: isDim ? 0.64 : undefined,
        metalness: isDim ? 0.02 : Math.min(0.05, baseMetalness),
        clearcoat: isDim ? 0.08 : undefined,
        sheen: isDim ? 0.0 : undefined,
        bumpScale: isDim ? 0.02 : undefined,
        intensity: isDim ? 0.25 : 1.0,
        polygonOffset: isMarrowOverlay,
        polygonOffsetFactor: isMarrowOverlay ? -2 : 0,
        polygonOffsetUnits: isMarrowOverlay ? -2 : 0,
        side: THREE.FrontSide,
      });
      materialsToDispose.push(mat);

      srcMesh.updateMatrixWorld(true);
      _worldMat.multiplyMatrices(modelMat, srcMesh.matrixWorld);
      _worldMat.decompose(_pos, _quat, _scale);

      const mesh = new THREE.Mesh(geo, mat);
      const uniqueMeshName = `${model}:${rawName}`;
      mesh.name = uniqueMeshName;
      mesh.position.copy(_pos);
      mesh.quaternion.copy(_quat);
      mesh.scale.copy(_scale);
      mesh.frustumCulled = false;

      const side: AnatomicalSide =
        mapping.side ?? (mapping.bilateral ? "right" : rec?.paired ? "right" : "midline");
      const bilateral = Boolean(mapping.bilateral ?? (!mapping.side && rec?.paired));
      const fixedSide = bilateral ? undefined : side;
      const fmaId = mapping.fmaId ?? String(srcMesh.userData?.fma ?? rec?.fmaId ?? "");

      if (!isDim) {
        mesh.raycast = acceleratedRaycast;
        mesh.layers.set(1);
        mesh.userData = {
          visceralId: mapping.visceralId,
          systemId,
          side,
          bilateral,
          fixedSide,
          meshName: uniqueMeshName,
          nameEn: mapping.nameEn,
          nameAr: mapping.nameAr,
          fmaId,
        };
        raycastMeshes.push(mesh);
      }

      root.add(mesh);

      const entry: VisceralMeshEntry = {
        visceralId: mapping.visceralId,
        region: rec?.region ?? "all",
        side,
        bilateral,
        fixedSide,
        dimContext: isDim,
        sourceModel: model,
        meshName: uniqueMeshName,
        nameEn: mapping.nameEn,
        nameAr: mapping.nameAr,
        fmaId,
        mesh,
        material: mat,
        baseColor,
        baseRoughness,
        baseMetalness,
        basePos: _pos.clone(),
        explodeVec: new THREE.Vector3(...(mapping.explodeDir ?? [0, 0, 0.05])),
      };
      entries.push(entry);

      if (!isDim) {
        entryByMeshName.set(uniqueMeshName, entry);
        const list = entriesById.get(mapping.visceralId) ?? [];
        list.push(entry);
        entriesById.set(mapping.visceralId, list);
      }
    });
  }

  root.updateMatrixWorld(true);

  const hlPalette = SYSTEM_HIGHLIGHT_HEX[systemId];
  const selColor = new THREE.Color(hlPalette.selected);
  const hovColor = new THREE.Color(hlPalette.hovered);
  const xrayColor = new THREE.Color("#cbd5e1");

  let lastSig = "";

  const matchesTarget = (
    entry: VisceralMeshEntry,
    target: SelectedVisceralTarget | null,
  ): boolean => {
    if (!target || entry.dimContext) return false;
    if (target.meshName) return entry.meshName === target.meshName;
    if (entry.visceralId !== target.visceralId) return false;
    if (entry.fixedSide && target.side !== "midline") {
      return entry.fixedSide === target.side;
    }
    return true;
  };

  const setSelectionState: VisceralController["setSelectionState"] = ({
    selected,
    hovered,
    activeRegion,
    xRayOthers,
  }) => {
    const sig = `${selected?.visceralId ?? ""}|${selected?.side ?? ""}|${selected?.meshName ?? ""}|${hovered?.visceralId ?? ""}|${hovered?.side ?? ""}|${hovered?.meshName ?? ""}|${activeRegion}|${xRayOthers}`;
    if (sig === lastSig) return;
    lastSig = sig;

    const inspectingBronchi =
      systemId === "respiratory" &&
      (activeRegion === "tracheobronchial" ||
        selected?.visceralId === "resp-bronchial-tree" ||
        hovered?.visceralId === "resp-bronchial-tree");

    for (const entry of entries) {
      if (entry.dimContext) {
        const hideWrongSex =
          systemId === "reproductive" &&
          ((activeRegion === "female_repro" && entry.sourceModel === "prostate_male") ||
            (activeRegion === "male_repro" && entry.sourceModel === "reproductive_female"));
        entry.mesh.visible = !hideWrongSex;
        continue;
      }

      const hideWrongSex =
        systemId === "reproductive" &&
        ((activeRegion === "female_repro" && entry.sourceModel === "prostate_male") ||
          (activeRegion === "male_repro" && entry.sourceModel === "reproductive_female"));
      const lungCutaway =
        inspectingBronchi &&
        (entry.visceralId === "resp-right-lung" || entry.visceralId === "resp-left-lung");

      if (hideWrongSex || lungCutaway) {
        entry.mesh.visible = false;
        continue;
      }
      entry.mesh.visible = true;

      const isSelected = matchesTarget(entry, selected);
      const isHovered = !isSelected && matchesTarget(entry, hovered);
      const outsideRegion = activeRegion !== "all" && entry.region !== activeRegion;
      const dimmed = outsideRegion || (xRayOthers && selected !== null && !isSelected);

      const mat = entry.material;
      if (isSelected) {
        mat.color.copy(selColor);
        mat.emissive.copy(selColor);
        mat.emissiveIntensity = 0.28;
        mat.opacity = 1;
        mat.transparent = false;
        mat.depthWrite = true;
      } else if (isHovered) {
        mat.color.copy(hovColor);
        mat.emissive.copy(hovColor);
        mat.emissiveIntensity = 0.22;
        mat.opacity = 1;
        mat.transparent = false;
        mat.depthWrite = true;
      } else if (dimmed) {
        mat.color.copy(xrayColor);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        mat.opacity = 0.16;
        mat.transparent = true;
        mat.depthWrite = false;
      } else {
        mat.color.copy(entry.baseColor);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        mat.opacity = 1;
        mat.transparent = false;
        mat.depthWrite = true;
      }
      setTissueMaterialHighlightMode(mat, isSelected || isHovered || dimmed);
      mat.needsUpdate = true;
    }
  };

  const setExplode: VisceralController["setExplode"] = (amount) => {
    const k = THREE.MathUtils.clamp(amount, 0, 1);
    for (const entry of entries) {
      entry.mesh.position.copy(entry.basePos).addScaledVector(entry.explodeVec, k);
    }
    root.updateMatrixWorld(true);
  };

  const _box = new THREE.Box3();
  const _meshBox = new THREE.Box3();
  const _center = new THREE.Vector3();
  const _size = new THREE.Vector3();

  const getFocusTarget: VisceralController["getFocusTarget"] = (target) => {
    let matched: VisceralMeshEntry[] = [];
    if (target.meshName) {
      const m = entryByMeshName.get(target.meshName);
      if (m) matched = [m];
    }
    if (matched.length === 0) {
      const lookupId =
        entriesById.has(target.visceralId)
          ? target.visceralId
          : FALLBACK_VISCERAL_FOCUS[target.visceralId] ?? target.visceralId;
      const all = entriesById.get(lookupId) ?? [];
      if (target.side !== "midline") {
        const sideFiltered = all.filter((e) => !e.fixedSide || e.fixedSide === target.side);
        matched = sideFiltered.length > 0 ? sideFiltered : all;
      } else {
        matched = all;
      }
    }
    if (matched.length === 0) return null;

    root.updateMatrixWorld(true);
    const e0 = matched[0];
    if (
      matched.length === 1 &&
      e0.bilateral &&
      !e0.fixedSide &&
      target.side !== "midline"
    ) {
      const anchorSide: "left" | "right" = target.side === "right" ? "left" : "right";
      const sideCenter = computeSideAnchoredCenter(e0, anchorSide);
      _meshBox.setFromObject(e0.mesh);
      _meshBox.getSize(_size);
      const radius = Math.max(0.055, Math.min(_size.length() * 0.36, 0.24));
      return { center: sideCenter, radius };
    }

    _box.makeEmpty();
    for (const e of matched) {
      _meshBox.setFromObject(e.mesh);
      _box.union(_meshBox);
    }
    if (_box.isEmpty()) return null;

    _box.getCenter(_center);
    _box.getSize(_size);
    const radius = Math.max(0.055, _size.length() * 0.48);
    return { center: _center.clone(), radius };
  };

  // Build crisp 1-anchor-per-major-structure Atlas Callout pins directly from loaded GLB bounds
  const atlasAnchors: AtlasCalloutAnchor[] = [];
  for (const [visceralId, list] of entriesById.entries()) {
    const rec = REC_BY_ID.get(visceralId);
    if (!rec || list.length === 0) continue;
    // Choose a clean representative mesh (first central/rightmost or largest)
    const rep = list[0];
    const center = computeSideAnchoredCenter(rep, rep.side === "right" ? "left" : "right");
    atlasAnchors.push({
      id: `vis_${visceralId}`,
      targetId: visceralId,
      meshName: rep.meshName,
      side: rep.side,
      labelEn: rec.nameEn.split("(")[0].trim(),
      labelAr: rec.nameAr.split("(")[0].trim(),
      anchorSide: center.x < -0.005 ? "left" : "right",
      localPos: center,
      group: root,
    });
  }

  const getAtlasAnchors = () => atlasAnchors;
  const getRaycastMeshes = () => raycastMeshes;
  const getAvailableRecordIds = () => Array.from(entriesById.keys());
  const getLoadedMeshCount = () => entries.filter((e) => !e.dimContext).length;

  for (const rawG of rawGeosToDispose) {
    if (!geometriesToDispose.includes(rawG as BVHBufferGeometry)) {
      rawG.dispose();
    }
  }
  rawGeosToDispose.clear();

  const dispose = () => {
    for (const geo of geometriesToDispose) {
      geo.boundsTree = undefined;
      geo.dispose();
    }
    for (const mat of materialsToDispose) {
      mat.dispose();
    }
  };

  const setOffsetX: VisceralController["setOffsetX"] = (x) => {
    root.position.x = x;
    root.updateMatrixWorld(true);
  };

  return {
    systemId,
    root,
    setSelectionState,
    setExplode,
    setOffsetX,
    getFocusTarget,
    getAtlasAnchors,
    getRaycastMeshes,
    getAvailableRecordIds,
    getLoadedMeshCount,
    dispose,
  };
}
