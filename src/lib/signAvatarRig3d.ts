import * as THREE from "three";
import {
  buildHandRig,
  createHandMaterials,
  dampKinematics,
  resolveHandKinematics,
  resolveSecondaryKinematics,
  type HandKinematics,
  type HandModelRig,
} from "./signHandRig3d";
import type { HandPose } from "./signLanguages/types";

// ============================================================================
// TYPES
// ============================================================================

export type FacialExpression =
  | "neutral"
  | "smile"
  | "question-yesno"
  | "question-wh"
  | "nod"
  | "shake"
  | "sorry"
  | "urgent";

export type BodyAnchorKey =
  | "rest-right"
  | "rest-left"
  | "neutral-right"
  | "neutral-left"
  | "neutral-center"
  | "forehead"
  | "temple"
  | "cheek"
  | "chin"
  | "mouth"
  | "chest"
  | "heart"
  | "shoulder-right"
  | "shoulder-left"
  | "high-wave"
  | "out-forward"
  | "out-low"
  | "two-hands-center"
  | "two-hands-roof"
  | "two-hands-stack";

export interface FullBodySignKeyframe {
  rAnchor: BodyAnchorKey;
  rOffset?: [number, number, number];
  rWristRot?: [number, number, number]; // additive [pitch, yaw, roll] radians
  lAnchor?: BodyAnchorKey;
  lOffset?: [number, number, number];
  lWristRot?: [number, number, number];
  headTilt?: [number, number, number]; // [pitch (+down), yaw (+left), roll (+tilt)] radians
  torsoLean?: number; // forward lean radians
}

export interface FullBodyChoreography {
  frames: [FullBodySignKeyframe, FullBodySignKeyframe, FullBodySignKeyframe];
  durationSec?: number;
  expression: FacialExpression;
  expressionLabelAr: string;
  twoHanded?: boolean;
}

export interface ArmLimbRig {
  side: "right" | "left";
  shoulderPos: THREE.Vector3;
  poleDir: THREE.Vector3;
  upperLen: number;
  foreLen: number;
  upperArm: THREE.Mesh;
  elbowJoint: THREE.Mesh;
  forearm: THREE.Mesh;
  cuffRing: THREE.Mesh;
  cuffRecess: THREE.Mesh;
  skinForearm: THREE.Mesh;
  wristBridge: THREE.Mesh;
  handRig: HandModelRig;
}

export interface FullBodyAvatarRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  mouthSmile: THREE.Mesh;
  mouthLower: THREE.Mesh;
  mouthOpen: THREE.Mesh;
  teethHint: THREE.Mesh;
  rightArm: ArmLimbRig;
  leftArm: ArmLimbRig;
  currentRightWrist: THREE.Vector3;
  currentLeftWrist: THREE.Vector3;
  disposables: { dispose: () => void }[];
}

export interface FullBodyUpdateInput {
  pose: HandPose;
  choreography: FullBodyChoreography;
  /** Elapsed clock seconds for continuous breathing, blinking & looping */
  clockSec: number;
  /** Phase time in seconds when auto-playing */
  motionTimeSec: number;
  /** Frame delta seconds */
  dt: number;
  /** When non-null (0, 0.5, or 1), freezes choreography cleanly at that step */
  lockedPhase: number | null;
  /** Target kinematics for dominant right hand */
  rightKinematics: HandKinematics;
  /** Target kinematics for non-dominant left hand */
  leftKinematics: HandKinematics;
}

// ============================================================================
// BODY ANCHOR LOOKUP (Signer faces +Z: signer's RIGHT = -X, LEFT = +X)
// ============================================================================

const BODY_ANCHORS: Record<BodyAnchorKey, readonly [number, number, number]> = {
  "rest-right": [-0.56, -0.66, 0.16],
  "rest-left": [0.56, -0.66, 0.16],
  "neutral-right": [-0.42, 0.12, 0.44],
  "neutral-left": [0.42, 0.12, 0.44],
  "neutral-center": [-0.1, 0.16, 0.48],
  forehead: [-0.12, 1.12, 0.35],
  temple: [-0.32, 1.06, 0.25],
  cheek: [-0.25, 0.89, 0.34],
  chin: [-0.04, 0.74, 0.38],
  mouth: [-0.04, 0.83, 0.4],
  chest: [-0.06, 0.14, 0.31],
  heart: [0.12, 0.18, 0.31],
  "shoulder-right": [-0.54, 0.32, 0.26],
  "shoulder-left": [0.5, 0.32, 0.26],
  "high-wave": [-0.66, 0.94, 0.36],
  "out-forward": [-0.18, 0.24, 0.7],
  "out-low": [-0.2, -0.14, 0.56],
  "two-hands-center": [-0.14, 0.16, 0.5],
  "two-hands-roof": [-0.15, 0.42, 0.46],
  "two-hands-stack": [-0.04, 0.24, 0.5],
};

// Default relaxed left-hand kinematics when signing one-handed
const REST_LEFT_POSE: HandPose = {
  facing: "side",
  rotation: 12,
  pitch: 18,
  yaw: -14,
  thumb: "out",
  index: { ext: 0.65, spread: 4 },
  middle: { ext: 0.65, spread: 0 },
  ring: { ext: 0.65, spread: -3 },
  pinky: { ext: 0.65, spread: -6 },
};

export const REST_LEFT_KINEMATICS: HandKinematics = resolveHandKinematics(REST_LEFT_POSE, "left");

// ============================================================================
// ZERO-ALLOCATION MODULE-SCOPE SCRATCH VECTORS
// ============================================================================

const _vUp = new THREE.Vector3(0, 1, 0);
const _vDir = new THREE.Vector3();
const _vMid = new THREE.Vector3();
const _vTargetR = new THREE.Vector3();
const _vTargetL = new THREE.Vector3();
const _vElbow = new THREE.Vector3();
const _vPlaneX = new THREE.Vector3();
const _vPlaneY = new THREE.Vector3();
const _vToTarget = new THREE.Vector3();
const _vClampedWrist = new THREE.Vector3();
const _vP0 = new THREE.Vector3();
const _vP1 = new THREE.Vector3();
const _vP2 = new THREE.Vector3();
const _qAlign = new THREE.Quaternion();

// ============================================================================
// ANALYTICAL 2-BONE ARM IK SOLVER (ZERO ALLOCATIONS)
// ============================================================================

function solveTwoBoneArmIK(
  shoulder: THREE.Vector3,
  wristTarget: THREE.Vector3,
  upperLen: number,
  foreLen: number,
  poleDir: THREE.Vector3,
  outElbow: THREE.Vector3,
  outClampedWrist: THREE.Vector3,
): void {
  _vToTarget.subVectors(wristTarget, shoulder);
  const rawDist = _vToTarget.length();
  const minDist = Math.abs(upperLen - foreLen) + 0.08;
  const maxDist = upperLen + foreLen - 0.025;
  const dist = THREE.MathUtils.clamp(rawDist, minDist, maxDist);

  if (rawDist < 1e-4) {
    _vPlaneX.set(0, -1, 0);
  } else {
    _vPlaneX.copy(_vToTarget).divideScalar(rawDist);
  }

  outClampedWrist.copy(shoulder).addScaledVector(_vPlaneX, dist);

  // Law of cosines for elbow triangle
  const cosAngle = THREE.MathUtils.clamp(
    (upperLen * upperLen + dist * dist - foreLen * foreLen) / (2 * upperLen * dist),
    -1,
    1,
  );
  const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

  // Gram-Schmidt projection of poleDir orthogonal to shoulder->wrist axis
  const proj = poleDir.dot(_vPlaneX);
  _vPlaneY.copy(poleDir).addScaledVector(_vPlaneX, -proj);
  if (_vPlaneY.lengthSq() < 1e-5) {
    _vPlaneY.set(0, -1, -0.3);
  } else {
    _vPlaneY.normalize();
  }

  outElbow
    .copy(shoulder)
    .addScaledVector(_vPlaneX, upperLen * cosAngle)
    .addScaledVector(_vPlaneY, upperLen * sinAngle);
}

function orientLimbSegment(
  mesh: THREE.Mesh,
  start: THREE.Vector3,
  end: THREE.Vector3,
  baseHeight: number,
): void {
  _vDir.subVectors(end, start);
  const len = _vDir.length();
  if (len < 1e-4) return;
  _vMid.addVectors(start, end).multiplyScalar(0.5);
  mesh.position.copy(_vMid);
  _vDir.divideScalar(len);
  _qAlign.setFromUnitVectors(_vUp, _vDir);
  mesh.quaternion.copy(_qAlign);
  mesh.scale.set(1, len / baseHeight, 1);
}

// ============================================================================
// PROCEDURAL SOFT STUDIO TEXTURES & SCULPTED ANATOMICAL GEOMETRY
// ============================================================================

function createKnitSweaterTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, "#2d435b");
    grad.addColorStop(0.5, "#24374b");
    grad.addColorStop(1, "#1b2b3b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle soft knit rib pattern
    ctx.strokeStyle = "rgba(186, 214, 240, 0.055)";
    ctx.lineWidth = 1.2;
    for (let y = 0; y < size; y += 6) {
      for (let x = 0; x < size; x += 8) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 4, y + 4);
        ctx.lineTo(x + 8, y);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function createIrisTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const c = size / 2;
    ctx.fillStyle = "#1f1510";
    ctx.fillRect(0, 0, size, size);

    // Outer limbal ring -> warm hazel-espresso iris -> crisp dark pupil
    const radGrad = ctx.createRadialGradient(c, c, size * 0.14, c, c, size * 0.48);
    radGrad.addColorStop(0.0, "#120c09");
    radGrad.addColorStop(0.28, "#3e271a");
    radGrad.addColorStop(0.62, "#5b3b24");
    radGrad.addColorStop(0.86, "#2c1c14");
    radGrad.addColorStop(1.0, "#16100d");
    ctx.fillStyle = radGrad;
    ctx.beginPath();
    ctx.arc(c, c, size * 0.48, 0, Math.PI * 2);
    ctx.fill();

    // Subtle iris radial fibers
    for (let i = 0; i < 64; i++) {
      const ang = (i / 64) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? "rgba(182, 134, 88, 0.22)" : "rgba(42, 24, 14, 0.28)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(ang) * size * 0.19, c + Math.sin(ang) * size * 0.19);
      ctx.lineTo(c + Math.cos(ang) * size * 0.42, c + Math.sin(ang) * size * 0.42);
      ctx.stroke();
    }

    // Crisp pupil
    ctx.fillStyle = "#080605";
    ctx.beginPath();
    ctx.arc(c, c, size * 0.19, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHairTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#201916";
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 180; i++) {
      const x = (i / 180) * size;
      ctx.strokeStyle = i % 3 === 0 ? "rgba(82, 62, 52, 0.26)" : "rgba(16, 11, 9, 0.3)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 8, size * 0.35, x - 8, size * 0.65, x + 2, size);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Vertex-sculpted soft oval human head with brow ridge, gentle orbital recesses,
 * warm cheekbones, tapered jawline/chin, and integrated soft nose (ZERO sticks/spheres!).
 */
function buildSculptedHeadGeometry(disposables: { dispose: () => void }[]): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.32, 56, 42);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Subtle organic facial elongation + slightly flatter back/temples
    x *= 0.89;
    y *= 1.13;
    z *= 0.94;

    // Gentle jaw & chin taper on the lower half
    if (y < 0.02) {
      const lowerRatio = Math.min(1, (-y + 0.02) / 0.36);
      const jawTaper = 1.0 - 0.28 * lowerRatio * lowerRatio;
      x *= jawTaper;
      if (z > 0) {
        // Gentle rounded chin prominence
        const chinWeight = Math.exp(-Math.pow((y + 0.25) / 0.085, 2) - Math.pow(x / 0.11, 2));
        z += chinWeight * 0.036;
      }
    }

    // Soft cranium crown fullness
    if (y > 0.12 && z < 0.06) {
      const crown = Math.sin(Math.min(1, (y - 0.12) / 0.24) * Math.PI * 0.5);
      z -= crown * 0.014;
    }

    // Facial region (+Z) anatomical sculpting
    if (z > 0.05) {
      const frontMask = Math.min(1, (z - 0.05) / 0.2);

      // Soft brow arch prominence
      const browBump =
        Math.exp(-Math.pow((y - 0.1) / 0.05, 2) - Math.pow(x / 0.19, 2)) * 0.022;
      z += browBump * frontMask;

      // Soft orbital hollows around both eyes (|x| ≈ 0.105, y ≈ 0.04)
      const eyeDistL = Math.hypot((x - 0.105) / 0.065, (y - 0.04) / 0.045);
      const eyeDistR = Math.hypot((x + 0.105) / 0.065, (y - 0.04) / 0.045);
      const eyeSocket =
        (Math.exp(-eyeDistL * eyeDistL * 1.6) + Math.exp(-eyeDistR * eyeDistR * 1.6)) * 0.024;
      z -= eyeSocket * frontMask;

      // Soft sculpted cheekbones (|x| ≈ 0.155, y ≈ -0.02)
      const cheekL = Math.hypot((x - 0.15) / 0.085, (y + 0.015) / 0.065);
      const cheekR = Math.hypot((x + 0.15) / 0.085, (y + 0.015) / 0.065);
      const cheekLift =
        (Math.exp(-cheekL * cheekL * 1.4) + Math.exp(-cheekR * cheekR * 1.4)) * 0.02;
      z += cheekLift * frontMask;

      // Integrated sculpted organic nose bridge + soft rounded tip (ZERO attached cylinder!)
      const noseX = x / 0.036;
      const noseBridgeY = (y - 0.005) / 0.068;
      if (Math.abs(noseX) < 2.2 && y > -0.065 && y < 0.085) {
        const bridge = Math.exp(-noseX * noseX * 1.15 - noseBridgeY * noseBridgeY * 1.0);
        const tipBias = Math.exp(-Math.pow((y + 0.03) / 0.032, 2) - Math.pow(x / 0.032, 2));
        z += (bridge * 0.038 + tipBias * 0.024) * frontMask;
      }

      // Soft upper-lip / philtrum contour around y ≈ -0.115
      const mouthMound = Math.exp(-Math.pow((y + 0.12) / 0.055, 2) - Math.pow(x / 0.09, 2));
      z += mouthMound * 0.016 * frontMask;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  disposables.push(geo);
  return geo;
}

function buildSculptedTorsoGeometry(disposables: { dispose: () => void }[]): THREE.BufferGeometry {
  // Lathe profile y from -1.46 (soft hem) -> +0.44 (neckline shoulder shelf)
  const profile = [
    new THREE.Vector2(0.49, -1.46),
    new THREE.Vector2(0.47, -1.1),
    new THREE.Vector2(0.49, -0.68),
    new THREE.Vector2(0.55, -0.24),
    new THREE.Vector2(0.62, 0.06),
    new THREE.Vector2(0.60, 0.24),
    new THREE.Vector2(0.42, 0.37),
    new THREE.Vector2(0.24, 0.43),
  ];
  const geo = new THREE.LatheGeometry(profile, 36);
  // Natural anatomical front-to-back chest depth & slight shoulder fullness
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);
    x *= 1.14;
    z *= 0.62;
    // Soft pectoral chest curve anteriorly above waist
    if (z > 0 && y > -0.35 && y < 0.34) {
      const chestH = Math.exp(-Math.pow((y - 0.08) / 0.24, 2));
      z += chestH * 0.045;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  disposables.push(geo);
  return geo;
}

function buildContouredLimbLathe(
  rBottom: number,
  rMid: number,
  rTop: number,
  disposables: { dispose: () => void }[],
): THREE.BufferGeometry {
  // Centered vertically at y=0 (from -0.5 to +0.5) so orientLimbSegment stretches smoothly
  const pts: THREE.Vector2[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = t - 0.5;
    // Smooth organic muscle belly interpolation
    const linear = THREE.MathUtils.lerp(rBottom, rTop, t);
    const belly = Math.sin(t * Math.PI) * (rMid - (rBottom + rTop) * 0.5);
    pts.push(new THREE.Vector2(Math.max(0.01, linear + belly), y));
  }
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  disposables.push(geo);
  return geo;
}

function buildEarGeometry(disposables: { dispose: () => void }[]): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.055);
  s.bezierCurveTo(0.032, -0.055, 0.044, -0.01, 0.042, 0.038);
  s.bezierCurveTo(0.04, 0.078, 0.008, 0.09, -0.015, 0.068);
  s.bezierCurveTo(-0.025, 0.055, -0.022, -0.035, 0, -0.055);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.016,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    curveSegments: 16,
  });
  geo.translate(0, 0, -0.008);
  geo.computeVertexNormals();
  disposables.push(geo);
  return geo;
}

// ============================================================================
// BUILD FULL-BODY STUDIO HUMAN SIGNER RIG
// ============================================================================

export function buildFullBodySignerRig(): FullBodyAvatarRig {
  const disposables: { dispose: () => void }[] = [];

  const root = new THREE.Group();
  const torsoGroup = new THREE.Group();
  root.add(torsoGroup);

  const handMats = createHandMaterials("primary");
  disposables.push(...handMats.disposables);
  const skinMat = handMats.skin;

  const sweaterTex = createKnitSweaterTexture();
  const irisTex = createIrisTexture();
  const hairTex = createHairTexture();

  const sweaterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sweaterTex,
    roughness: 0.86,
    metalness: 0.03,
  });
  const collarTrimMat = new THREE.MeshStandardMaterial({
    color: 0x354b63,
    roughness: 0.78,
    metalness: 0.04,
  });
  const cuffRecessMat = new THREE.MeshStandardMaterial({
    color: 0x111a24,
    roughness: 0.92,
    metalness: 0.02,
  });
  const undershirtMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.85,
    metalness: 0.0,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: hairTex,
    roughness: 0.62,
    metalness: 0.06,
  });
  const browMat = new THREE.MeshStandardMaterial({
    color: 0x241a15,
    roughness: 0.7,
    metalness: 0.04,
  });
  const lashMat = new THREE.MeshStandardMaterial({
    color: 0x18120e,
    roughness: 0.65,
    metalness: 0.05,
  });
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xfafbfd,
    roughness: 0.2,
    metalness: 0.01,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: irisTex,
    roughness: 0.16,
    metalness: 0.05,
  });
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: 0xc27769,
    roughness: 0.44,
    metalness: 0.01,
    clearcoat: 0.22,
    clearcoatRoughness: 0.35,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xf2a799),
  });
  const mouthInnerMat = new THREE.MeshStandardMaterial({
    color: 0x5c2320,
    roughness: 0.8,
    metalness: 0.0,
  });
  const teethMat = new THREE.MeshStandardMaterial({
    color: 0xf6f3ee,
    roughness: 0.28,
    metalness: 0.02,
  });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: 0xdf957d,
    roughness: 0.72,
    metalness: 0.0,
    transparent: true,
    opacity: 0.22,
  });

  disposables.push(
    sweaterTex,
    irisTex,
    hairTex,
    sweaterMat,
    collarTrimMat,
    cuffRecessMat,
    undershirtMat,
    hairMat,
    browMat,
    lashMat,
    scleraMat,
    irisMat,
    corneaMat,
    catchlightMat,
    lipMat,
    mouthInnerMat,
    teethMat,
    cheekMat,
  );

  // -------------------------------------------------------------------------
  // 1. SCULPTED TAILORED TORSO & NECK (Waist-up studio silhouette)
  // -------------------------------------------------------------------------
  const torsoGeo = buildSculptedTorsoGeometry(disposables);
  const torsoMesh = new THREE.Mesh(torsoGeo, sweaterMat);
  torsoMesh.position.set(0, 0.0, -0.1);
  torsoGroup.add(torsoMesh);

  // Soft crew-neck collar + crisp inner white neckline
  const collarGeo = new THREE.TorusGeometry(0.225, 0.042, 16, 36);
  disposables.push(collarGeo);
  const collar = new THREE.Mesh(collarGeo, collarTrimMat);
  collar.position.set(0, 0.415, -0.075);
  collar.rotation.x = Math.PI * 0.56;
  collar.scale.set(1.12, 0.94, 1);
  torsoGroup.add(collar);

  const innerCollarGeo = new THREE.TorusGeometry(0.198, 0.018, 12, 32);
  disposables.push(innerCollarGeo);
  const innerCollar = new THREE.Mesh(innerCollarGeo, undershirtMat);
  innerCollar.position.set(0, 0.445, -0.07);
  innerCollar.rotation.x = Math.PI * 0.56;
  innerCollar.scale.set(1.08, 0.92, 1);
  torsoGroup.add(innerCollar);

  // Sculpted gently tapered anatomical neck (flares into trapezius base)
  const neckPts = [
    new THREE.Vector2(0.21, 0.34),
    new THREE.Vector2(0.165, 0.46),
    new THREE.Vector2(0.15, 0.6),
    new THREE.Vector2(0.158, 0.72),
  ];
  const neckGeo = new THREE.LatheGeometry(neckPts, 28);
  disposables.push(neckGeo);
  const neck = new THREE.Mesh(neckGeo, skinMat);
  neck.position.set(0, 0.0, -0.09);
  neck.scale.set(1.02, 1, 0.94);
  torsoGroup.add(neck);

  // -------------------------------------------------------------------------
  // 2. VERTEX-SCULPTED HUMAN HEAD & EXPRESSIVE SOFT FEATURES (Pivots at y = 0.66)
  // -------------------------------------------------------------------------
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.66, -0.08);
  torsoGroup.add(headGroup);

  const headGeo = buildSculptedHeadGeometry(disposables);
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.position.set(0, 0.34, 0.02);
  headGroup.add(headMesh);

  // Sculpted Anatomical Ears
  const earGeo = buildEarGeometry(disposables);
  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(0.285 * sx, 0.33, -0.005);
    ear.rotation.y = sx > 0 ? Math.PI * 0.42 : -Math.PI * 0.42;
    ear.rotation.z = -0.1 * sx;
    if (sx < 0) ear.scale.x = -1;
    headGroup.add(ear);
  }

  // Soft layered hair crown + sculpted tapered hair locks (ZERO blocky spheres/capsules)
  const hairCrownGeo = new THREE.SphereGeometry(0.328, 42, 28, 0, Math.PI * 2, 0, Math.PI * 0.57);
  const hPos = hairCrownGeo.attributes.position;
  for (let i = 0; i < hPos.count; i++) {
    const hx = hPos.getX(i);
    const hy = hPos.getY(i);
    const hz = hPos.getZ(i);
    // Natural fuller top & soft temple sides
    const wave = Math.sin(hx * 16 + hz * 10) * 0.005;
    hPos.setXYZ(i, hx * 0.92, hy * 1.12 + wave, hz * 0.97);
  }
  hairCrownGeo.computeVertexNormals();
  disposables.push(hairCrownGeo);
  const hairCrown = new THREE.Mesh(hairCrownGeo, hairMat);
  hairCrown.position.set(0, 0.365, -0.005);
  hairCrown.rotation.x = -0.19;
  headGroup.add(hairCrown);

  const hairBackGeo = new THREE.SphereGeometry(0.305, 30, 22);
  disposables.push(hairBackGeo);
  const hairBack = new THREE.Mesh(hairBackGeo, hairMat);
  hairBack.position.set(0, 0.335, -0.068);
  hairBack.scale.set(0.92, 1.0, 0.9);
  headGroup.add(hairBack);

  // Soft swept hairline locks framing the forehead naturally
  const waveCurve1 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.24, 0.51, 0.14),
    new THREE.Vector3(-0.08, 0.625, 0.21),
    new THREE.Vector3(0.11, 0.615, 0.2),
    new THREE.Vector3(0.24, 0.505, 0.13),
  ]);
  const waveGeo1 = new THREE.TubeGeometry(waveCurve1, 24, 0.048, 14, false);
  disposables.push(waveGeo1);
  const waveLock1 = new THREE.Mesh(waveGeo1, hairMat);
  waveLock1.scale.set(1.0, 0.82, 0.85);
  headGroup.add(waveLock1);

  const waveCurve2 = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.21, 0.55, 0.11),
    new THREE.Vector3(-0.03, 0.665, 0.16),
    new THREE.Vector3(0.17, 0.605, 0.15),
  ]);
  const waveGeo2 = new THREE.TubeGeometry(waveCurve2, 20, 0.052, 14, false);
  disposables.push(waveGeo2);
  const waveLock2 = new THREE.Mesh(waveGeo2, hairMat);
  headGroup.add(waveLock2);

  // Subtle sideburn contour
  const sideburnCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.12, 0),
    new THREE.Vector3(0, 0.03, 0.015),
    new THREE.Vector3(0, -0.06, 0.01),
  ]);
  const sideburnGeo = new THREE.TubeGeometry(sideburnCurve, 10, 0.022, 10, false);
  disposables.push(sideburnGeo);
  for (const sx of [-1, 1]) {
    const sb = new THREE.Mesh(sideburnGeo, hairMat);
    sb.position.set(0.268 * sx, 0.41, 0.04);
    sb.scale.set(0.65, 1, 1.3);
    headGroup.add(sb);
  }

  // Very subtle warm cheek tint
  const blushGeo = new THREE.SphereGeometry(0.064, 16, 12);
  disposables.push(blushGeo);
  for (const sx of [-1, 1]) {
    const blush = new THREE.Mesh(blushGeo, cheekMat);
    blush.position.set(0.145 * sx, 0.295, 0.25);
    blush.scale.set(1.15, 0.72, 0.42);
    headGroup.add(blush);
  }

  // Lifelike Eyes (sclera + textured iris + glossy cornea + dual catchlights + lash line + blinking lids)
  const eyeGeo = new THREE.SphereGeometry(0.043, 24, 18);
  const irisGeo = new THREE.CircleGeometry(0.0225, 28);
  const corneaGeo = new THREE.SphereGeometry(0.0445, 20, 16);
  const catchGeo = new THREE.SphereGeometry(0.0055, 10, 10);
  const lidGeo = new THREE.SphereGeometry(0.046, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const lashCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.044, 0.01, 0.018),
    new THREE.Vector3(0, 0.028, 0.036),
    new THREE.Vector3(0.044, 0.012, 0.018),
  ]);
  const lashGeo = new THREE.TubeGeometry(lashCurve, 16, 0.0042, 8, false);
  disposables.push(eyeGeo, irisGeo, corneaGeo, catchGeo, lidGeo, lashGeo);

  let leftEyelid!: THREE.Mesh;
  let rightEyelid!: THREE.Mesh;

  for (const sx of [-1, 1]) {
    const ex = 0.104 * sx;
    const ey = 0.382;
    const ez = 0.258;

    const sclera = new THREE.Mesh(eyeGeo, scleraMat);
    sclera.position.set(ex, ey, ez);
    sclera.scale.set(1.1, 0.86, 0.68);
    headGroup.add(sclera);

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.set(ex, ey, ez + 0.0305);
    headGroup.add(iris);

    const cornea = new THREE.Mesh(corneaGeo, corneaMat);
    cornea.position.set(ex, ey, ez);
    cornea.scale.set(1.1, 0.86, 0.72);
    headGroup.add(cornea);

    const catchlight = new THREE.Mesh(catchGeo, catchlightMat);
    catchlight.position.set(ex - 0.0085, ey + 0.009, ez + 0.034);
    headGroup.add(catchlight);

    const lash = new THREE.Mesh(lashGeo, lashMat);
    lash.position.set(ex, ey + 0.002, ez + 0.002);
    headGroup.add(lash);

    const lid = new THREE.Mesh(lidGeo, skinMat);
    lid.position.set(ex, ey + 0.004, ez + 0.003);
    lid.scale.set(1.14, 0.9, 0.72);
    lid.rotation.x = -0.78;
    headGroup.add(lid);

    if (sx < 0) rightEyelid = lid;
    else leftEyelid = lid;
  }

  // Sculpted Arched Curved Eyebrows (tapered natural arch — zero sticks!)
  const buildBrowGeo = (sideSign: -1 | 1): THREE.BufferGeometry => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.048 * sideSign, -0.004, 0.006),
      new THREE.Vector3(0.0 * sideSign, 0.011, 0.011),
      new THREE.Vector3(0.052 * sideSign, -0.005, -0.008),
    ]);
    const g = new THREE.TubeGeometry(curve, 18, 0.0105, 10, false);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i);
      const tTail = Math.max(0, (px * sideSign) / 0.052);
      const yScale = 0.75 * (1 - 0.35 * tTail);
      p.setY(i, p.getY(i) * yScale + (1 - yScale) * 0.004);
    }
    g.computeVertexNormals();
    disposables.push(g);
    return g;
  };

  const rightBrow = new THREE.Mesh(buildBrowGeo(-1), browMat);
  rightBrow.position.set(-0.104, 0.448, 0.278);
  headGroup.add(rightBrow);

  const leftBrow = new THREE.Mesh(buildBrowGeo(1), browMat);
  leftBrow.position.set(0.104, 0.448, 0.278);
  headGroup.add(leftBrow);

  // Soft Sculpted Upper & Lower Lips + subtle inner mouth/teeth hint
  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.068, -0.006, -0.016),
    new THREE.Vector3(-0.032, 0.008, 0.006),
    new THREE.Vector3(0, 0.003, 0.011),
    new THREE.Vector3(0.032, 0.008, 0.006),
    new THREE.Vector3(0.068, -0.006, -0.016),
  ]);
  const upperLipGeo = new THREE.TubeGeometry(upperLipCurve, 26, 0.0105, 12, false);
  disposables.push(upperLipGeo);
  const mouthSmile = new THREE.Mesh(upperLipGeo, lipMat);
  mouthSmile.position.set(0, 0.222, 0.282);
  headGroup.add(mouthSmile);

  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.064, -0.004, -0.014),
    new THREE.Vector3(-0.028, -0.015, 0.006),
    new THREE.Vector3(0, -0.018, 0.01),
    new THREE.Vector3(0.028, -0.015, 0.006),
    new THREE.Vector3(0.064, -0.004, -0.014),
  ]);
  const lowerLipGeo = new THREE.TubeGeometry(lowerLipCurve, 24, 0.0125, 12, false);
  disposables.push(lowerLipGeo);
  const mouthLower = new THREE.Mesh(lowerLipGeo, lipMat);
  mouthLower.position.set(0, 0.214, 0.281);
  headGroup.add(mouthLower);

  const mouthOpenGeo = new THREE.SphereGeometry(0.044, 16, 12);
  disposables.push(mouthOpenGeo);
  const mouthOpen = new THREE.Mesh(mouthOpenGeo, mouthInnerMat);
  mouthOpen.position.set(0, 0.208, 0.268);
  mouthOpen.scale.set(1.22, 0.01, 0.55);
  mouthOpen.visible = false;
  headGroup.add(mouthOpen);

  const teethGeo = new THREE.SphereGeometry(0.038, 16, 10);
  disposables.push(teethGeo);
  const teethHint = new THREE.Mesh(teethGeo, teethMat);
  teethHint.position.set(0, 0.214, 0.273);
  teethHint.scale.set(1.12, 0.28, 0.35);
  teethHint.visible = false;
  headGroup.add(teethHint);

  // -------------------------------------------------------------------------
  // 3. SCULPTED ARMS + SOFT 5-FINGER HANDS (2-BONE IK)
  // -------------------------------------------------------------------------
  const buildArm = (side: "right" | "left"): ArmLimbRig => {
    const sx = side === "right" ? -1 : 1;
    const shoulderPos = new THREE.Vector3(0.67 * sx, 0.2, -0.1);
    const poleDir = new THREE.Vector3(0.76 * sx, -0.86, -0.28).normalize();
    const upperLen = 0.78;
    const foreLen = 0.74;

    // Soft sculpted deltoid shoulder cap
    const deltoidGeo = new THREE.SphereGeometry(0.185, 22, 16);
    disposables.push(deltoidGeo);
    const deltoid = new THREE.Mesh(deltoidGeo, sweaterMat);
    deltoid.position.copy(shoulderPos);
    deltoid.scale.set(1.04, 1.02, 0.94);
    torsoGroup.add(deltoid);

    // Contoured upper arm sleeve (deltoid -> biceps -> tapered elbow)
    const upperGeo = buildContouredLimbLathe(0.145, 0.136, 0.118, disposables);
    const upperArm = new THREE.Mesh(upperGeo, sweaterMat);
    torsoGroup.add(upperArm);

    // Soft elbow joint
    const elbowGeo = new THREE.SphereGeometry(0.118, 20, 16);
    disposables.push(elbowGeo);
    const elbowJoint = new THREE.Mesh(elbowGeo, sweaterMat);
    torsoGroup.add(elbowJoint);

    // Contoured upper sleeve forearm (0% -> 72%)
    const foreGeo = buildContouredLimbLathe(0.116, 0.109, 0.094, disposables);
    const forearm = new THREE.Mesh(foreGeo, sweaterMat);
    torsoGroup.add(forearm);

    // Ribbed sweater cuff (Lathe contour instead of raw cylinder)
    const cuffPts = [
      new THREE.Vector2(0.094, -0.05),
      new THREE.Vector2(0.104, -0.02),
      new THREE.Vector2(0.104, 0.025),
      new THREE.Vector2(0.095, 0.048),
    ];
    const cuffGeo = new THREE.LatheGeometry(cuffPts, 24);
    disposables.push(cuffGeo);
    const cuffRing = new THREE.Mesh(cuffGeo, collarTrimMat);
    torsoGroup.add(cuffRing);

    const recessGeo = new THREE.TorusGeometry(0.088, 0.014, 10, 24);
    disposables.push(recessGeo);
    const cuffRecess = new THREE.Mesh(recessGeo, cuffRecessMat);
    torsoGroup.add(cuffRecess);

    // Sculpted muscle-tapered bare forearm emerging from inside sleeve (66% -> 100% wrist)
    const skinForeGeo = buildContouredLimbLathe(0.084, 0.076, 0.062, disposables);
    const skinForearm = new THREE.Mesh(skinForeGeo, skinMat);
    torsoGroup.add(skinForearm);

    // Soft anatomical wrist joint capsule overlapping forearm & hand root
    const bridgeGeo = new THREE.SphereGeometry(0.071, 20, 16);
    disposables.push(bridgeGeo);
    const wristBridge = new THREE.Mesh(bridgeGeo, skinMat);
    wristBridge.scale.set(1.06, 0.96, 0.78);
    torsoGroup.add(wristBridge);

    // Attach upgraded 5-finger soft HandModelRig
    const built = buildHandRig(handMats, side);
    disposables.push(...built.disposables);
    const handRig = built.rig;

    handRig.wristPivot.position.set(0, 0, 0);
    for (let i = 0; i <= 2; i += 1) {
      if (handRig.wristPivot.children[i]) {
        handRig.wristPivot.children[i].visible = false;
      }
    }

    const wristDomeGeo = new THREE.SphereGeometry(0.25, 20, 16);
    disposables.push(wristDomeGeo);
    const wristDome = new THREE.Mesh(wristDomeGeo, skinMat);
    wristDome.position.set(0, 0.03, 0);
    wristDome.scale.set(1.08, 0.84, 0.72);
    handRig.wristPivot.add(wristDome);

    handRig.root.scale.setScalar(0.31);
    torsoGroup.add(handRig.root);

    return {
      side,
      shoulderPos,
      poleDir,
      upperLen,
      foreLen,
      upperArm,
      elbowJoint,
      forearm,
      cuffRing,
      cuffRecess,
      skinForearm,
      wristBridge,
      handRig,
    };
  };

  const rightArm = buildArm("right");
  const leftArm = buildArm("left");

  const initialR = new THREE.Vector3(...BODY_ANCHORS["neutral-right"]);
  const initialL = new THREE.Vector3(...BODY_ANCHORS["rest-left"]);

  const rig: FullBodyAvatarRig = {
    root,
    torsoGroup,
    headGroup,
    leftBrow,
    rightBrow,
    leftEyelid,
    rightEyelid,
    mouthSmile,
    mouthLower,
    mouthOpen,
    teethHint,
    rightArm,
    leftArm,
    currentRightWrist: initialR,
    currentLeftWrist: initialL,
    disposables,
  };

  // Position limbs cleanly for first frame
  updateArmIK(rightArm, initialR);
  updateArmIK(leftArm, initialL);

  return rig;
}

const _vCuffStart = new THREE.Vector3();
const _vSleeveEnd = new THREE.Vector3();
const _vSkinStart = new THREE.Vector3();

function updateArmIK(arm: ArmLimbRig, wristWorldTarget: THREE.Vector3): void {
  solveTwoBoneArmIK(
    arm.shoulderPos,
    wristWorldTarget,
    arm.upperLen,
    arm.foreLen,
    arm.poleDir,
    _vElbow,
    _vClampedWrist,
  );

  orientLimbSegment(arm.upperArm, arm.shoulderPos, _vElbow, 1.0);
  arm.elbowJoint.position.copy(_vElbow);

  // Sleeve covers 0% -> 72% of forearm; bare skin forearm emerges smoothly from 66% -> 100%
  _vSleeveEnd.lerpVectors(_vElbow, _vClampedWrist, 0.72);
  _vSkinStart.lerpVectors(_vElbow, _vClampedWrist, 0.66);
  _vCuffStart.lerpVectors(_vElbow, _vClampedWrist, 0.71);

  orientLimbSegment(arm.forearm, _vElbow, _vSleeveEnd, 1.0);

  arm.cuffRing.position.copy(_vCuffStart);
  arm.cuffRing.quaternion.copy(arm.forearm.quaternion);

  arm.cuffRecess.position.copy(_vSleeveEnd);
  arm.cuffRecess.quaternion.copy(arm.forearm.quaternion);
  arm.cuffRecess.rotateX(Math.PI * 0.5);

  orientLimbSegment(arm.skinForearm, _vSkinStart, _vClampedWrist, 1.0);
  // Subtle natural anatomical forearm cross-section (slightly oval rather than round pipe)
  arm.skinForearm.scale.x = 1.06;
  arm.skinForearm.scale.z = 0.86;

  arm.wristBridge.position.copy(_vClampedWrist);
  arm.wristBridge.quaternion.copy(arm.skinForearm.quaternion);

  arm.handRig.root.position.copy(_vClampedWrist);
}

// ============================================================================
// DERIVE FULL-BODY CHOREOGRAPHY FOR ANY EXISTING HandPose (ALL 500+ SIGNS!)
// ============================================================================

export function deriveChoreographyFromHandPose(pose: HandPose): FullBodyChoreography {
  const twoHanded = Boolean(pose.secondaryPose || pose.bodyZone === "two-hands");
  const zone = pose.bodyZone ?? "neutral";
  const motion = pose.motion ?? "none";

  let baseR: BodyAnchorKey = "neutral-right";
  if (zone === "forehead") baseR = "forehead";
  else if (zone === "cheek") baseR = "cheek";
  else if (zone === "chin") baseR = "chin";
  else if (zone === "chest") baseR = "chest";
  else if (zone === "two-hands") baseR = "two-hands-center";

  const baseL: BodyAnchorKey = twoHanded ? "neutral-left" : "rest-left";
  const lCenterOffset: [number, number, number] = twoHanded ? [-0.26, 0.02, 0.04] : [0, 0, 0];

  switch (motion) {
    case "wave":
      return {
        durationSec: 2.0,
        expression: "smile",
        expressionLabelAr: "ابتسامة ترحيبية وتواصل بصري",
        twoHanded,
        frames: [
          { rAnchor: "high-wave", rOffset: [-0.08, 0, 0], rWristRot: [0, 0, -0.22], lAnchor: baseL },
          { rAnchor: "high-wave", rOffset: [0.1, 0.03, 0], rWristRot: [0, 0, 0.24], lAnchor: baseL },
          { rAnchor: "high-wave", rOffset: [-0.06, 0, 0], rWristRot: [0, 0, -0.18], lAnchor: baseL },
        ],
      };
    case "forward-chin":
      return {
        durationSec: 2.2,
        expression: "nod",
        expressionLabelAr: "ابتسامة لطيفة مع إيماءة رأس خفيفة",
        twoHanded,
        frames: [
          { rAnchor: "chin", rOffset: [0, 0.02, -0.02], lAnchor: baseL },
          { rAnchor: "out-forward", rOffset: [0.06, 0.24, -0.04], rWristRot: [0.22, 0, 0], lAnchor: baseL },
          { rAnchor: "out-forward", rOffset: [0.08, 0.08, 0.02], rWristRot: [0.3, 0, 0], lAnchor: baseL },
        ],
      };
    case "tap-chin":
      return {
        durationSec: 2.0,
        expression: "neutral",
        expressionLabelAr: "تعبير هادئ مع تركيز على الذقن",
        twoHanded,
        frames: [
          { rAnchor: "chin", rOffset: [0, 0, 0.06], lAnchor: baseL },
          { rAnchor: "chin", rOffset: [0, 0, -0.02], lAnchor: baseL },
          { rAnchor: "chin", rOffset: [0, -0.02, 0.08], lAnchor: baseL },
        ],
      };
    case "tap-forehead":
      return {
        durationSec: 2.0,
        expression: "neutral",
        expressionLabelAr: "تعبير واضح مع لمس الجبهة",
        twoHanded,
        frames: [
          { rAnchor: "forehead", rOffset: [-0.04, 0, 0.08], lAnchor: baseL },
          { rAnchor: "forehead", rOffset: [0, 0, -0.02], lAnchor: baseL },
          { rAnchor: "forehead", rOffset: [-0.06, 0.02, 0.1], lAnchor: baseL },
        ],
      };
    case "circle-chest":
      return {
        durationSec: 2.4,
        expression: "smile",
        expressionLabelAr: "تعبير دافئ وحركة دائرية على الصدر",
        twoHanded,
        frames: [
          { rAnchor: "chest", rOffset: [0, 0.08, 0.02], lAnchor: baseL },
          { rAnchor: "chest", rOffset: [-0.12, -0.04, 0.04], lAnchor: baseL },
          { rAnchor: "chest", rOffset: [0.1, -0.02, 0.03], lAnchor: baseL },
        ],
      };
    case "tap-chest":
      return {
        durationSec: 2.0,
        expression: "neutral",
        expressionLabelAr: "ملامسة واضحة لمنتصف الصدر",
        twoHanded,
        frames: [
          { rAnchor: "chest", rOffset: [0, 0, 0.1], lAnchor: baseL },
          { rAnchor: "chest", rOffset: [0, 0, -0.01], lAnchor: baseL },
          { rAnchor: "chest", rOffset: [0, 0, 0.09], lAnchor: baseL },
        ],
      };
    case "push-out":
      return {
        durationSec: 2.1,
        expression: "neutral",
        expressionLabelAr: "حركة دفع أمامية واضحة",
        twoHanded,
        frames: [
          { rAnchor: baseR, rOffset: [0, 0, -0.08], lAnchor: baseL, lOffset: lCenterOffset },
          { rAnchor: "out-forward", rOffset: [0, 0.02, 0.04], lAnchor: baseL, lOffset: twoHanded ? [-0.2, 0.02, 0.16] : [0, 0, 0] },
          { rAnchor: "out-forward", rOffset: [0, -0.02, 0.08], lAnchor: baseL, lOffset: twoHanded ? [-0.2, -0.02, 0.2] : [0, 0, 0] },
        ],
      };
    case "pull-in":
      return {
        durationSec: 2.1,
        expression: "neutral",
        expressionLabelAr: "سحب تدريجي باتجاه الصدر",
        twoHanded,
        frames: [
          { rAnchor: "out-forward", rOffset: [0, 0, 0.02], lAnchor: baseL, lOffset: twoHanded ? [-0.2, 0, 0.18] : [0, 0, 0] },
          { rAnchor: "neutral-center", rOffset: [0, 0, -0.04], lAnchor: baseL, lOffset: lCenterOffset },
          { rAnchor: "chest", rOffset: [0, 0, 0.06], lAnchor: baseL, lOffset: twoHanded ? [-0.24, 0, -0.04] : [0, 0, 0] },
        ],
      };
    case "two-hands-meet":
      return {
        durationSec: 2.2,
        expression: "smile",
        expressionLabelAr: "التقاء اليدين في مساحة الإشارة الأمامية",
        twoHanded: true,
        frames: [
          { rAnchor: "neutral-right", rOffset: [-0.04, 0, 0], lAnchor: "neutral-left", lOffset: [0.04, 0, 0] },
          { rAnchor: "two-hands-center", rOffset: [0.04, 0, 0.02], lAnchor: "neutral-left", lOffset: [-0.32, 0, 0.06] },
          { rAnchor: "two-hands-center", rOffset: [0.01, 0.04, 0.02], lAnchor: "neutral-left", lOffset: [-0.28, 0.04, 0.06] },
        ],
      };
    case "nod":
      return {
        durationSec: 1.9,
        expression: "nod",
        expressionLabelAr: "إيماءة رأس تأكيدية متزامنة مع اليد",
        twoHanded,
        frames: [
          { rAnchor: baseR, rOffset: [0, 0.04, 0], rWristRot: [-0.14, 0, 0], lAnchor: baseL },
          { rAnchor: baseR, rOffset: [0, -0.05, 0.05], rWristRot: [0.34, 0, 0], lAnchor: baseL },
          { rAnchor: baseR, rOffset: [0, 0.02, 0], rWristRot: [-0.08, 0, 0], lAnchor: baseL },
        ],
      };
    case "shake":
      return {
        durationSec: 2.0,
        expression: "question-wh",
        expressionLabelAr: "حركة جانبية واضحة مع تعبير الوجه",
        twoHanded,
        frames: [
          { rAnchor: baseR, rOffset: [-0.1, 0, 0], rWristRot: [0, 0, -0.2], lAnchor: baseL, lOffset: lCenterOffset },
          { rAnchor: baseR, rOffset: [0.1, 0, 0], rWristRot: [0, 0, 0.2], lAnchor: baseL, lOffset: lCenterOffset },
          { rAnchor: baseR, rOffset: [-0.08, 0, 0], rWristRot: [0, 0, -0.16], lAnchor: baseL, lOffset: lCenterOffset },
        ],
      };
    case "twist":
      return {
        durationSec: 2.0,
        expression: "neutral",
        expressionLabelAr: "تدوير واضح للمعصم في مساحة الإشارة",
        twoHanded,
        frames: [
          { rAnchor: baseR, rWristRot: [0, -0.35, -0.25], lAnchor: baseL, lOffset: lCenterOffset },
          { rAnchor: baseR, rWristRot: [0, 0.35, 0.28], lAnchor: baseL, lOffset: lCenterOffset },
          { rAnchor: baseR, rWristRot: [0, -0.2, -0.16], lAnchor: baseL, lOffset: lCenterOffset },
        ],
      };
    case "arc-j":
      return {
        durationSec: 2.2,
        expression: "neutral",
        expressionLabelAr: "رسم قوس J بالخنصر في الهواء",
        twoHanded,
        frames: [
          { rAnchor: "neutral-right", rOffset: [-0.06, 0.16, 0], lAnchor: baseL },
          { rAnchor: "neutral-right", rOffset: [-0.02, -0.12, 0.04], rWristRot: [0.18, 0, 0.22], lAnchor: baseL },
          { rAnchor: "neutral-center", rOffset: [0.06, 0.06, 0.08], rWristRot: [0.05, 0.2, 0.35], lAnchor: baseL },
        ],
      };
    case "zig-z":
      return {
        durationSec: 2.2,
        expression: "neutral",
        expressionLabelAr: "رسم مسار حرف Z بالسبابة",
        twoHanded,
        frames: [
          { rAnchor: "neutral-right", rOffset: [-0.14, 0.14, 0.04], lAnchor: baseL },
          { rAnchor: "neutral-center", rOffset: [0.08, 0.14, 0.06], lAnchor: baseL },
          { rAnchor: "neutral-right", rOffset: [-0.12, -0.1, 0.06], lAnchor: baseL },
        ],
      };
    case "flick-up":
      return {
        durationSec: 1.9,
        expression: "smile",
        expressionLabelAr: "رفع سريع للأعلى في مساحة الإشارة",
        twoHanded,
        frames: [
          { rAnchor: baseR, rOffset: [0, -0.06, 0], lAnchor: baseL, lOffset: lCenterOffset },
          { rAnchor: baseR, rOffset: [0, 0.16, 0.04], rWristRot: [-0.18, 0, 0], lAnchor: baseL, lOffset: lCenterOffset },
          { rAnchor: baseR, rOffset: [0, 0.04, 0.02], lAnchor: baseL, lOffset: lCenterOffset },
        ],
      };
    case "circle-flat":
      return {
        durationSec: 2.2,
        expression: "neutral",
        expressionLabelAr: "حركة دائرية أفقية أمام الصدر",
        twoHanded,
        frames: [
          { rAnchor: baseR, rOffset: [-0.1, 0, 0], lAnchor: baseL, lOffset: lCenterOffset },
          { rAnchor: baseR, rOffset: [0.08, 0.06, 0.08], lAnchor: baseL, lOffset: lCenterOffset },
          { rAnchor: baseR, rOffset: [0.04, -0.05, -0.02], lAnchor: baseL, lOffset: lCenterOffset },
        ],
      };
    default: {
      // Static alphabet letter or hold pose — gentle alive holding posture!
      const isTwo = twoHanded;
      return {
        durationSec: 2.4,
        expression: "neutral",
        expressionLabelAr: isTwo ? "تشكيل واضح باليدين أمام الصدر" : "ثبات واضح لشكل اليد أمام الصدر",
        twoHanded: isTwo,
        frames: [
          {
            rAnchor: baseR,
            rOffset: [0, 0, 0],
            lAnchor: isTwo ? "neutral-left" : "rest-left",
            lOffset: isTwo ? [-0.28, -0.02, 0.05] : [0, 0, 0],
          },
          {
            rAnchor: baseR,
            rOffset: [0, 0.025, 0.02],
            lAnchor: isTwo ? "neutral-left" : "rest-left",
            lOffset: isTwo ? [-0.26, 0.0, 0.06] : [0, 0, 0],
          },
          {
            rAnchor: baseR,
            rOffset: [0, 0, 0],
            lAnchor: isTwo ? "neutral-left" : "rest-left",
            lOffset: isTwo ? [-0.28, -0.02, 0.05] : [0, 0, 0],
          },
        ],
      };
    }
  }
}

// ============================================================================
// RESOLVE KEYFRAME ANCHOR POSITION (IN-PLACE, ZERO ALLOCATION)
// ============================================================================

function getAnchorVec(
  anchor: BodyAnchorKey,
  offset: [number, number, number] | undefined,
  out: THREE.Vector3,
): THREE.Vector3 {
  const base = BODY_ANCHORS[anchor] ?? BODY_ANCHORS["neutral-right"];
  out.set(
    base[0] + (offset ? offset[0] : 0),
    base[1] + (offset ? offset[1] : 0),
    base[2] + (offset ? offset[2] : 0),
  );
  return out;
}

// ============================================================================
// BUILD 3D MOTION PATH ARC FOR CHOREOGRAPHY
// ============================================================================

export function buildChoreographyPathMesh(
  choreography: FullBodyChoreography,
  disposables: { dispose: () => void }[],
): THREE.Group | null {
  const [f0, f1, f2] = choreography.frames;
  const p0 = getAnchorVec(f0.rAnchor, f0.rOffset, new THREE.Vector3());
  const p1 = getAnchorVec(f1.rAnchor, f1.rOffset, new THREE.Vector3());
  const p2 = getAnchorVec(f2.rAnchor, f2.rOffset, new THREE.Vector3());

  const totalDist = p0.distanceTo(p1) + p1.distanceTo(p2);
  if (totalDist < 0.14) return null;

  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([p0, p1, p2]);
  const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.014, 8, false);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.62,
  });
  disposables.push(tubeGeo, mat);

  const tubeMesh = new THREE.Mesh(tubeGeo, mat);
  group.add(tubeMesh);

  // Start & end markers so direction of motion is immediately clear
  const dotGeo = new THREE.SphereGeometry(0.028, 12, 10);
  const endMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.85,
  });
  disposables.push(dotGeo, endMat);

  const endDot = new THREE.Mesh(dotGeo, endMat);
  endDot.position.copy(p2);
  group.add(endDot);

  return group;
}

// ============================================================================
// REAL-TIME FRAME UPDATE (CHOREOGRAPHY + IK + FINGERS + FACIAL EXPRESSIONS)
// ============================================================================

function smoothstep(x: number): number {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
}

export function resolveLeftHandKinematicsForSign(
  pose: HandPose,
  choreography: FullBodyChoreography,
): HandKinematics {
  if (pose.secondaryPose) {
    return resolveSecondaryKinematics(pose.secondaryPose) ?? REST_LEFT_KINEMATICS;
  }
  if (choreography.twoHanded || pose.bodyZone === "two-hands") {
    // Symmetrical mirrored left hand matching right handshape
    return resolveHandKinematics(pose, "left");
  }
  return REST_LEFT_KINEMATICS;
}

export function updateFullBodyAvatar(rig: FullBodyAvatarRig, input: FullBodyUpdateInput): void {
  const { choreography, clockSec, motionTimeSec, dt, lockedPhase, rightKinematics, leftKinematics } =
    input;
  const duration = choreography.durationSec ?? 2.2;

  // Phase u in [0, 1]:
  // 0.0 = Frame 0 (Start)
  // 0.5 = Frame 1 (Peak/Motion)
  // 1.0 = Frame 2 (Finish)
  let u: number;
  if (lockedPhase !== null) {
    u = THREE.MathUtils.clamp(lockedPhase, 0, 1);
  } else {
    // Smooth forward cycle (0 -> 1 over 72% of cycle), brief readable hold (12%), gentle return (16%)
    const cyc = (motionTimeSec % duration) / duration;
    if (cyc < 0.72) {
      u = cyc / 0.72;
    } else if (cyc < 0.84) {
      u = 1.0;
    } else {
      u = 1.0 - smoothstep((cyc - 0.84) / 0.16);
    }
  }

  const [f0, f1, f2] = choreography.frames;
  const segA = u <= 0.5;
  const localT = smoothstep(segA ? u * 2 : (u - 0.5) * 2);
  const fromF = segA ? f0 : f1;
  const toF = segA ? f1 : f2;

  // 1. Interpolate right wrist target
  getAnchorVec(fromF.rAnchor, fromF.rOffset, _vP0);
  getAnchorVec(toF.rAnchor, toF.rOffset, _vP1);
  _vTargetR.lerpVectors(_vP0, _vP1, localT);

  // 2. Interpolate left wrist target
  const fromLAnchor: BodyAnchorKey =
    fromF.lAnchor ?? (choreography.twoHanded ? "neutral-left" : "rest-left");
  const toLAnchor: BodyAnchorKey =
    toF.lAnchor ?? (choreography.twoHanded ? "neutral-left" : "rest-left");
  getAnchorVec(fromLAnchor, fromF.lOffset, _vP0);
  getAnchorVec(toLAnchor, toF.lOffset, _vP2);
  _vTargetL.lerpVectors(_vP0, _vP2, localT);

  // Subtle living breathing motion on torso
  const breath = Math.sin(clockSec * 1.9) * 0.012;
  rig.torsoGroup.position.y = breath;

  // Torso lean
  const targetLean = THREE.MathUtils.lerp(fromF.torsoLean ?? 0, toF.torsoLean ?? 0, localT);
  const damp = 1 - Math.exp(-11 * Math.min(dt, 0.05));
  rig.torsoGroup.rotation.x = THREE.MathUtils.lerp(rig.torsoGroup.rotation.x, targetLean, damp);

  // Smoothly damp wrist positions (prevents jumps when switching signs!)
  const wristDamp = 1 - Math.exp(-13 * Math.min(dt, 0.05));
  rig.currentRightWrist.lerp(_vTargetR, wristDamp);
  rig.currentLeftWrist.lerp(_vTargetL, wristDamp);

  // Solve 2-bone IK for both arms
  updateArmIK(rig.rightArm, rig.currentRightWrist);
  updateArmIK(rig.leftArm, rig.currentLeftWrist);

  // 3. Apply finger + wrist kinematics to both articulated hands
  dampKinematics(rig.rightArm.handRig, rightKinematics, 12, dt);
  dampKinematics(rig.leftArm.handRig, leftKinematics, 12, dt);

  // Add subtle choreography wrist twist offsets (additive on handRig.root.rotation)
  const rRotFrom = fromF.rWristRot ?? [0, 0, 0];
  const rRotTo = toF.rWristRot ?? [0, 0, 0];
  rig.rightArm.handRig.root.rotation.set(
    THREE.MathUtils.lerp(rRotFrom[0], rRotTo[0], localT),
    THREE.MathUtils.lerp(rRotFrom[1], rRotTo[1], localT),
    THREE.MathUtils.lerp(rRotFrom[2], rRotTo[2], localT),
  );

  const lRotFrom = fromF.lWristRot ?? [0, 0, 0];
  const lRotTo = toF.lWristRot ?? [0, 0, 0];
  rig.leftArm.handRig.root.rotation.set(
    THREE.MathUtils.lerp(lRotFrom[0], lRotTo[0], localT),
    THREE.MathUtils.lerp(lRotFrom[1], lRotTo[1], localT),
    THREE.MathUtils.lerp(lRotFrom[2], lRotTo[2], localT),
  );

  // 4. Expressive Face & Head Non-Manual Markers
  const expr = choreography.expression;
  const phaseWave = Math.sin(u * Math.PI * 2);
  let headX = THREE.MathUtils.lerp(fromF.headTilt?.[0] ?? 0, toF.headTilt?.[0] ?? 0, localT);
  let headY = THREE.MathUtils.lerp(fromF.headTilt?.[1] ?? 0, toF.headTilt?.[1] ?? 0, localT);
  let headZ = THREE.MathUtils.lerp(fromF.headTilt?.[2] ?? 0, toF.headTilt?.[2] ?? 0, localT);

  let browY = 0.448;
  let browTilt = 0.02; // positive = warm arch / empathetic lift, negative = furrowed question
  let mouthSmileLift = 0.002;
  let mouthLowerDrop = 0.0;
  let mouthOpenScale = 0.0;
  let showTeeth = false;

  switch (expr) {
    case "smile":
      browY = 0.456;
      browTilt = 0.06;
      mouthSmileLift = 0.009;
      mouthLowerDrop = -0.009;
      showTeeth = true;
      headX += -0.02 + Math.sin(clockSec * 1.5) * 0.015;
      break;
    case "question-yesno":
      // Authentic Sign Grammar: Yes/No questions MUST raise eyebrows & tilt head forward!
      browY = 0.472;
      browTilt = 0.1;
      headX += 0.095;
      headZ += 0.055;
      mouthSmileLift = 0.0;
      mouthLowerDrop = -0.004;
      break;
    case "question-wh":
      // Authentic Sign Grammar: WH-questions MUST furrow eyebrows & tilt head slightly!
      browY = 0.436;
      browTilt = -0.14;
      headX += 0.065;
      headZ += -0.075;
      mouthSmileLift = -0.004;
      mouthLowerDrop = -0.002;
      break;
    case "nod":
      browY = 0.454;
      mouthSmileLift = 0.007;
      mouthLowerDrop = -0.006;
      showTeeth = true;
      headX += 0.14 * Math.sin(u * Math.PI * 2);
      break;
    case "shake":
      browY = 0.44;
      browTilt = -0.1;
      mouthSmileLift = -0.004;
      headY += 0.22 * phaseWave;
      break;
    case "sorry":
      browY = 0.46;
      browTilt = 0.16; // empathetic inner brow lift
      mouthSmileLift = -0.005;
      mouthLowerDrop = 0.002;
      headZ += 0.075;
      headX += 0.055;
      break;
    case "urgent":
      browY = 0.468;
      browTilt = 0.1;
      mouthSmileLift = 0.003;
      mouthLowerDrop = -0.018;
      mouthOpenScale = 0.56;
      headX += 0.055;
      break;
    default:
      headY += Math.sin(clockSec * 0.7) * 0.02;
      mouthSmileLift = 0.004;
      break;
  }

  rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, headX, damp);
  rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, headY, damp);
  rig.headGroup.rotation.z = THREE.MathUtils.lerp(rig.headGroup.rotation.z, headZ, damp);

  // Curved eyebrows use natural horizontal orientation (z tilt around 0)
  rig.rightBrow.position.y = THREE.MathUtils.lerp(rig.rightBrow.position.y, browY, damp);
  rig.leftBrow.position.y = THREE.MathUtils.lerp(rig.leftBrow.position.y, browY, damp);
  rig.rightBrow.rotation.z = THREE.MathUtils.lerp(rig.rightBrow.rotation.z, browTilt, damp);
  rig.leftBrow.rotation.z = THREE.MathUtils.lerp(rig.leftBrow.rotation.z, -browTilt, damp);

  // Soft upper & lower lip articulation + natural smile/teeth hint
  rig.mouthSmile.position.y = THREE.MathUtils.lerp(
    rig.mouthSmile.position.y,
    0.222 + mouthSmileLift * 0.5,
    damp,
  );
  rig.mouthSmile.rotation.z = THREE.MathUtils.lerp(
    rig.mouthSmile.rotation.z,
    mouthSmileLift * 1.4,
    damp,
  );
  rig.mouthLower.position.y = THREE.MathUtils.lerp(
    rig.mouthLower.position.y,
    0.214 + mouthLowerDrop,
    damp,
  );

  rig.mouthOpen.visible = mouthOpenScale > 0.05 || showTeeth;
  if (rig.mouthOpen.visible) {
    rig.mouthOpen.scale.y = THREE.MathUtils.lerp(
      rig.mouthOpen.scale.y,
      showTeeth ? 0.24 : mouthOpenScale,
      damp,
    );
  }
  rig.teethHint.visible = showTeeth || mouthOpenScale > 0.25;

  // Natural eye blink every ~3.8 seconds
  const blinkCycle = clockSec % 3.8;
  const blinkFactor =
    blinkCycle > 3.62 ? Math.sin(((blinkCycle - 3.62) / 0.18) * Math.PI) : 0;
  const lidRotX = THREE.MathUtils.lerp(-0.78, 0.34, blinkFactor);
  rig.rightEyelid.rotation.x = lidRotX;
  rig.leftEyelid.rotation.x = lidRotX;
}
