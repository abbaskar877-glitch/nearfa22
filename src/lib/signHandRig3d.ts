import * as THREE from "three";
import type {
  BodyZone,
  FingerSpec,
  HandPose,
  SecondaryHandSpec,
  SignMotionType,
} from "./signLanguages/types";

// ============================================================================
// TYPES & KINEMATIC STATE
// ============================================================================

export interface FingerJointAngles {
  mcp: number; // Knuckle flexion (0 = straight, ~1.55 = 90deg closed)
  pip: number; // Middle joint flexion (0 = straight, ~1.85 = folded)
  dip: number; // Tip joint flexion (0 = straight, ~1.25 = curled)
  splay: number; // Lateral spread in radians (+ = toward pinky side for right hand)
  crossShift: number; // Extra X shift for R-cross
  crossLift: number; // Extra Z lift so crossing finger passes cleanly in front
}

export interface ThumbJointAngles {
  abduct: number; // Z-axis spread away from palm (0 = tucked, ~0.85 = L-shape out)
  oppose: number; // Y-axis rotation bringing thumb across palm (~0.1 = flat, ~1.25 = opposed)
  cmcFlex: number; // X-axis forward pitch
  mcp: number; // Middle joint curl
  ip: number; // Tip curl
}

export interface CameraPreset {
  azimuth: number; // radians around Y (0 = front looking at palm, -PI/2 = thumb side, +PI/2 = pinky side)
  polar: number; // radians from +Y (PI/2 = level)
  distance: number;
}

export interface HandKinematics {
  wristPitch: number; // X rotation
  wristYaw: number; // Y rotation (0 = palm facing camera, PI = back, +-PI/2 = side)
  wristRoll: number; // Z rotation (tilt clockwise/counterclockwise)
  thumb: ThumbJointAngles;
  index: FingerJointAngles;
  middle: FingerJointAngles;
  ring: FingerJointAngles;
  pinky: FingerJointAngles;
  defaultCamera: CameraPreset;
}

export type CameraAngleKey = "auto" | "front" | "threeQuarter" | "side";

// Module-scope reusable math objects (zero allocations in frame loop)
const _tempVecA = new THREE.Vector3();
const _tempVecB = new THREE.Vector3();

// ============================================================================
// SOFTWARE WEBGL DETECTION
// ============================================================================

let _cachedIsSoftwareGl: boolean | null = null;

export function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  if (_cachedIsSoftwareGl !== null) return _cachedIsSoftwareGl;
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "")
      : String(gl.getParameter(gl.RENDERER) || "");
    _cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(renderer);
  } catch {
    _cachedIsSoftwareGl = false;
  }
  return _cachedIsSoftwareGl;
}

// ============================================================================
// ACCURATE ANATOMICAL KINEMATICS SOLVER
// ============================================================================

function fingerFromSpec(
  spec: FingerSpec,
  fingerIndex: 0 | 1 | 2 | 3,
  handedness: "right" | "left" = "right",
): FingerJointAngles {
  const spreadDeg = spec.spread ?? 0;
  const handSign = handedness === "left" ? -1 : 1;
  const splay = handSign * (-(spreadDeg * Math.PI) / 180);

  // Flexion bends fingers FORWARD toward +Z (toward palm / camera).
  // In standard right-hand coords, rotating +Y vector around +X by +theta moves +Y toward +Z!
  // Let's verify: Y-axis rotated by +90° around X -> +Z! Yes!
  if (spec.bentBase) {
    if (spec.ext <= 0.4) {
      // M / N draped over tucked thumb
      return {
        mcp: 1.48,
        pip: 1.38,
        dip: 0.72,
        splay: splay * 0.35,
        crossShift: 0,
        crossLift: 0,
      };
    }
    // K / P / H bent straight forward at knuckle
    return {
      mcp: 0.85,
      pip: 0.06,
      dip: 0.04,
      splay,
      crossShift: 0,
      crossLift: 0,
    };
  }

  if (spec.touchThumb) {
    // Smooth graceful O / pinch curve meeting thumb pad
    const curveBoost = fingerIndex === 0 ? 0.0 : fingerIndex === 1 ? 0.06 : 0.1;
    return {
      mcp: 0.92 + curveBoost,
      pip: 1.02 + curveBoost * 0.5,
      dip: 0.76,
      splay: splay * 0.4,
      crossShift: 0,
      crossLift: 0,
    };
  }

  if (spec.ext === 1) {
    return {
      mcp: 0.05,
      pip: 0.05,
      dip: 0.04,
      splay,
      crossShift: spec.cross ? -0.14 * handSign : 0,
      crossLift: spec.cross ? 0.14 : 0,
    };
  }

  if (spec.ext >= 0.6) {
    // 0.65 curved C / claw / dal / ain
    return {
      mcp: 0.62,
      pip: 0.86,
      dip: 0.64,
      splay: splay * 0.5,
      crossShift: 0,
      crossLift: 0,
    };
  }

  if (spec.ext >= 0.3) {
    // 0.35 hooked X / E / T
    return {
      mcp: 0.34,
      pip: 1.45,
      dip: 1.08,
      splay: splay * 0.3,
      crossShift: 0,
      crossLift: 0,
    };
  }

  // ext === 0 -> clean tight fist fold into palm
  return {
    mcp: 1.56,
    pip: 1.78,
    dip: 1.15,
    splay: 0,
    crossShift: 0,
    crossLift: 0,
  };
}

function thumbFromState(state: HandPose["thumb"]): ThumbJointAngles {
  switch (state) {
    case "out":
      return {
        abduct: 0.78,
        oppose: 0.25,
        cmcFlex: 0.12,
        mcp: 0.08,
        ip: 0.06,
      };
    case "up":
      return {
        abduct: 0.36,
        oppose: 0.32,
        cmcFlex: 0.06,
        mcp: 0.05,
        ip: 0.04,
      };
    case "across":
      return {
        abduct: 0.06,
        oppose: 1.12,
        cmcFlex: 0.58,
        mcp: 0.52,
        ip: 0.45,
      };
    case "tuck":
      return {
        abduct: 0.12,
        oppose: 1.18,
        cmcFlex: 0.74,
        mcp: 0.42,
        ip: 0.25,
      };
    case "pinch":
      return {
        abduct: 0.42,
        oppose: 1.18,
        cmcFlex: 0.52,
        mcp: 0.48,
        ip: 0.44,
      };
    case "curled":
      return {
        abduct: 0.56,
        oppose: 0.92,
        cmcFlex: 0.45,
        mcp: 0.58,
        ip: 0.52,
      };
  }
}

export function resolveCameraForPose(pose: HandPose, preset: CameraAngleKey, signId?: string): CameraPreset {
  if (preset === "front") {
    return { azimuth: 0, polar: Math.PI / 2 - 0.08, distance: 4.3 };
  }
  if (preset === "threeQuarter") {
    return { azimuth: -0.52, polar: Math.PI / 2 - 0.14, distance: 4.35 };
  }
  if (preset === "side") {
    return { azimuth: -1.32, polar: Math.PI / 2 - 0.1, distance: 4.4 };
  }

  // Smart "auto" best viewing angle so every pose is immediately readable without dizziness
  if (signId) {
    if (["asl-c", "asl-o", "asl-x", "arsl-jeem", "arsl-dal", "arsl-thal", "arsl-ain", "arsl-ghain", "arsl-sad", "arsl-dad", "arsl-waw"].includes(signId)) {
      return { azimuth: -0.62, polar: Math.PI / 2 - 0.12, distance: 4.35 };
    }
    if (["asl-d", "asl-e", "asl-k", "asl-p", "asl-m", "asl-n", "asl-t", "asl-r", "num-6", "num-7", "num-8", "num-9"].includes(signId)) {
      return { azimuth: -0.34, polar: Math.PI / 2 - 0.14, distance: 4.3 };
    }
    if (["asl-g", "asl-h", "asl-q", "arsl-kaf", "arsl-meem"].includes(signId)) {
      return { azimuth: -0.45, polar: Math.PI / 2 - 0.16, distance: 4.4 };
    }
  }

  if (pose.facing === "side") {
    return { azimuth: -0.58, polar: Math.PI / 2 - 0.12, distance: 4.35 };
  }
  if (pose.facing === "back") {
    return { azimuth: 0.28, polar: Math.PI / 2 - 0.14, distance: 4.3 };
  }
  // Default slight natural 3D parallax (16°) so depth & curl are instantly visible
  return { azimuth: -0.26, polar: Math.PI / 2 - 0.12, distance: 4.3 };
}

export function resolveHandKinematics(
  pose: HandPose | SecondaryHandSpec,
  signId?: string,
  handedness: "right" | "left" = "right",
): HandKinematics {
  const handSign = handedness === "left" ? -1 : 1;

  let wristYaw = 0;
  if (pose.facing === "back") wristYaw = Math.PI;
  else if (pose.facing === "side") wristYaw = 0.92 * handSign;

  if (pose.yaw !== undefined) {
    wristYaw = (pose.yaw * Math.PI) / 180;
  }

  const wristPitch = ((pose.pitch ?? 0) * Math.PI) / 180;
  const rotDeg = pose.rotation ?? 0;
  const wristRoll = handSign * (-(rotDeg * Math.PI) / 180);

  const rawThumb = thumbFromState(pose.thumb);
  const thumb: ThumbJointAngles = {
    abduct: rawThumb.abduct * handSign,
    oppose: rawThumb.oppose * handSign,
    cmcFlex: rawThumb.cmcFlex,
    mcp: rawThumb.mcp,
    ip: rawThumb.ip,
  };

  const k: HandKinematics = {
    wristPitch,
    wristYaw,
    wristRoll,
    thumb,
    index: fingerFromSpec(pose.index, 0, handedness),
    middle: fingerFromSpec(pose.middle, 1, handedness),
    ring: fingerFromSpec(pose.ring, 2, handedness),
    pinky: fingerFromSpec(pose.pinky, 3, handedness),
    defaultCamera: resolveCameraForPose(pose as HandPose, "auto", signId),
  };

  // -------------------------------------------------------------------------
  // PER-SIGN ANATOMICAL REFINEMENTS FOR CRYSTAL-CLEAR ACCURACY
  // -------------------------------------------------------------------------
  switch (signId) {
    case "asl-a":
    case "arsl-alif":
      k.thumb = { abduct: 0.34, oppose: 0.28, cmcFlex: 0.1, mcp: 0.06, ip: 0.04 };
      k.wristYaw = signId === "arsl-alif" ? 0.52 : 0.14;
      break;

    case "asl-b":
      k.thumb = { abduct: 0.08, oppose: 1.08, cmcFlex: 0.42, mcp: 0.56, ip: 0.42 };
      break;

    case "asl-c":
    case "arsl-jeem":
      k.wristYaw = 0.88;
      k.thumb = { abduct: 0.62, oppose: 0.95, cmcFlex: 0.4, mcp: 0.42, ip: 0.38 };
      k.index = { mcp: 0.56, pip: 0.78, dip: 0.58, splay: 0.04, crossShift: 0, crossLift: 0 };
      k.middle = { mcp: 0.58, pip: 0.8, dip: 0.6, splay: 0, crossShift: 0, crossLift: 0 };
      k.ring = { mcp: 0.6, pip: 0.82, dip: 0.62, splay: -0.02, crossShift: 0, crossLift: 0 };
      k.pinky = { mcp: 0.62, pip: 0.82, dip: 0.62, splay: -0.04, crossShift: 0, crossLift: 0 };
      break;

    case "asl-d":
      k.wristYaw = 0.38;
      k.thumb = { abduct: 0.46, oppose: 1.18, cmcFlex: 0.52, mcp: 0.42, ip: 0.38 };
      k.middle = { mcp: 0.96, pip: 0.98, dip: 0.72, splay: 0.05, crossShift: 0, crossLift: 0 };
      k.ring = { mcp: 1.0, pip: 1.0, dip: 0.74, splay: 0.08, crossShift: 0, crossLift: 0 };
      k.pinky = { mcp: 1.05, pip: 1.02, dip: 0.74, splay: 0.12, crossShift: 0, crossLift: 0 };
      break;

    case "asl-e":
      k.thumb = { abduct: 0.14, oppose: 1.12, cmcFlex: 0.46, mcp: 0.62, ip: 0.6 };
      k.index = { mcp: 0.68, pip: 1.62, dip: 1.24, splay: 0.02, crossShift: 0, crossLift: 0 };
      k.middle = { mcp: 0.7, pip: 1.65, dip: 1.26, splay: 0, crossShift: 0, crossLift: 0 };
      k.ring = { mcp: 0.72, pip: 1.65, dip: 1.24, splay: -0.02, crossShift: 0, crossLift: 0 };
      k.pinky = { mcp: 0.74, pip: 1.6, dip: 1.2, splay: -0.04, crossShift: 0, crossLift: 0 };
      break;

    case "asl-f":
    case "num-9":
    case "arsl-fa":
      k.thumb = { abduct: 0.48, oppose: 1.12, cmcFlex: 0.44, mcp: 0.48, ip: 0.46 };
      k.index = { mcp: 0.92, pip: 1.05, dip: 0.78, splay: 0.14, crossShift: 0, crossLift: 0 };
      break;

    case "asl-g":
      k.wristYaw = 1.05;
      k.wristPitch = 0.08;
      k.wristRoll = 1.38;
      k.thumb = { abduct: 0.55, oppose: 0.36, cmcFlex: 0.16, mcp: 0.12, ip: 0.08 };
      k.index = { mcp: 0.1, pip: 0.08, dip: 0.06, splay: 0.06, crossShift: 0, crossLift: 0 };
      break;

    case "asl-h":
      k.wristYaw = 0.35;
      k.wristRoll = 1.48;
      k.thumb = { abduct: 0.1, oppose: 1.05, cmcFlex: 0.55, mcp: 0.5, ip: 0.4 };
      break;

    case "asl-k":
    case "asl-p":
      k.thumb = { abduct: 0.44, oppose: 0.75, cmcFlex: 0.38, mcp: 0.14, ip: 0.08 };
      k.index = { mcp: 0.06, pip: 0.05, dip: 0.04, splay: 0.16, crossShift: 0, crossLift: 0 };
      k.middle = { mcp: 0.82, pip: 0.06, dip: 0.04, splay: -0.14, crossShift: 0, crossLift: 0 };
      if (signId === "asl-p") {
        k.wristPitch = 0.52;
        k.wristRoll = -2.25;
      }
      break;

    case "asl-m":
      // 3 fingers draped over tucked thumb (thumb peeks between ring & pinky)
      k.thumb = { abduct: 0.18, oppose: 1.24, cmcFlex: 0.82, mcp: 0.35, ip: 0.2 };
      k.index = { mcp: 1.46, pip: 1.34, dip: 0.65, splay: 0.03, crossShift: 0, crossLift: 0 };
      k.middle = { mcp: 1.46, pip: 1.34, dip: 0.65, splay: 0.0, crossShift: 0, crossLift: 0 };
      k.ring = { mcp: 1.44, pip: 1.32, dip: 0.65, splay: -0.05, crossShift: 0, crossLift: 0 };
      break;

    case "asl-n":
      // 2 fingers draped over tucked thumb (thumb peeks between middle & ring)
      k.thumb = { abduct: 0.22, oppose: 1.18, cmcFlex: 0.68, mcp: 0.32, ip: 0.2 };
      k.index = { mcp: 1.46, pip: 1.34, dip: 0.65, splay: 0.03, crossShift: 0, crossLift: 0 };
      k.middle = { mcp: 1.44, pip: 1.32, dip: 0.65, splay: -0.04, crossShift: 0, crossLift: 0 };
      break;

    case "asl-o":
    case "arsl-meem":
    case "arsl-ha2":
    case "arsl-ta-marbuta":
    case "num-0":
      k.wristYaw = signId === "arsl-meem" ? 0.85 : 0.72;
      k.thumb = { abduct: 0.45, oppose: 1.16, cmcFlex: 0.54, mcp: 0.48, ip: 0.44 };
      k.index = { mcp: 0.94, pip: 1.04, dip: 0.78, splay: 0.04, crossShift: 0, crossLift: 0 };
      k.middle = { mcp: 0.96, pip: 1.06, dip: 0.78, splay: 0.02, crossShift: 0, crossLift: 0 };
      k.ring = { mcp: 0.98, pip: 1.06, dip: 0.78, splay: 0.04, crossShift: 0, crossLift: 0 };
      k.pinky = { mcp: 1.0, pip: 1.06, dip: 0.78, splay: 0.08, crossShift: 0, crossLift: 0 };
      break;

    case "asl-q":
      k.wristYaw = 0.85;
      k.wristPitch = 0.25;
      k.wristRoll = 2.85;
      k.thumb = { abduct: 0.56, oppose: 0.32, cmcFlex: 0.16, mcp: 0.1, ip: 0.06 };
      break;

    case "asl-r":
    case "em-right":
      k.index = { mcp: 0.06, pip: 0.06, dip: 0.04, splay: -0.08, crossShift: 0, crossLift: 0 };
      k.middle = { mcp: 0.14, pip: 0.14, dip: 0.08, splay: 0.22, crossShift: -0.17, crossLift: 0.15 };
      if (signId === "em-right") {
        k.wristRoll = -0.95;
      }
      break;

    case "asl-s":
      k.thumb = { abduct: 0.04, oppose: 1.16, cmcFlex: 0.55, mcp: 0.68, ip: 0.56 };
      break;

    case "asl-t":
      k.thumb = { abduct: 0.28, oppose: 1.04, cmcFlex: 0.48, mcp: 0.24, ip: 0.16 };
      k.index = { mcp: 1.44, pip: 1.38, dip: 0.75, splay: -0.04, crossShift: 0, crossLift: 0 };
      break;

    case "asl-x":
    case "q-who":
    case "fam-friend":
      k.wristYaw = 0.75;
      k.index = { mcp: 0.24, pip: 1.48, dip: 1.12, splay: 0, crossShift: 0, crossLift: 0 };
      break;

    case "num-6":
      k.thumb = { abduct: 0.24, oppose: 1.24, cmcFlex: 0.66, mcp: 0.44, ip: 0.36 };
      k.pinky = { mcp: 1.05, pip: 1.08, dip: 0.82, splay: 0.22, crossShift: 0, crossLift: 0 };
      break;

    case "num-7":
      k.thumb = { abduct: 0.28, oppose: 1.22, cmcFlex: 0.62, mcp: 0.44, ip: 0.36 };
      k.ring = { mcp: 1.02, pip: 1.06, dip: 0.78, splay: 0.14, crossShift: 0, crossLift: 0 };
      break;

    case "num-8":
    case "arsl-taa":
    case "arsl-thaa":
      k.thumb = { abduct: 0.36, oppose: 1.18, cmcFlex: 0.56, mcp: 0.44, ip: 0.38 };
      k.middle = { mcp: 0.98, pip: 1.02, dip: 0.76, splay: 0.04, crossShift: 0, crossLift: 0 };
      break;

    case "arsl-kaf":
      // Kaf: Flat bent palm forward at knuckles + thumb out
      k.wristYaw = 0.75;
      k.thumb = { abduct: 0.7, oppose: 0.3, cmcFlex: 0.12, mcp: 0.1, ip: 0.06 };
      k.index = { mcp: 1.12, pip: 0.08, dip: 0.06, splay: 0.02, crossShift: 0, crossLift: 0 };
      k.middle = { mcp: 1.12, pip: 0.08, dip: 0.06, splay: 0, crossShift: 0, crossLift: 0 };
      k.ring = { mcp: 1.12, pip: 0.08, dip: 0.06, splay: -0.02, crossShift: 0, crossLift: 0 };
      k.pinky = { mcp: 1.12, pip: 0.08, dip: 0.06, splay: -0.04, crossShift: 0, crossLift: 0 };
      break;

    case "arsl-ain":
    case "arsl-ghain":
      k.wristYaw = 0.85;
      k.thumb = { abduct: 0.55, oppose: 0.92, cmcFlex: 0.42, mcp: 0.48, ip: 0.44 };
      k.index = { mcp: 0.58, pip: 0.85, dip: 0.65, splay: 0.04, crossShift: 0, crossLift: 0 };
      k.middle = { mcp: 0.6, pip: 0.88, dip: 0.65, splay: -0.02, crossShift: 0, crossLift: 0 };
      break;

    case "arsl-sad":
    case "arsl-dad":
    case "arsl-waw":
    case "arsl-qaf":
      k.thumb = { abduct: 0.45, oppose: 1.12, cmcFlex: 0.46, mcp: 0.46, ip: 0.44 };
      k.index = { mcp: 0.92, pip: 1.05, dip: 0.78, splay: 0.08, crossShift: 0, crossLift: 0 };
      break;
  }

  // If this kinematics solve is for a mirrored left hand, mirror sign-specific wrist & splay tweaks too
  if (handedness === "left") {
    k.thumb.abduct = Math.abs(k.thumb.abduct) * -1;
    k.thumb.oppose = Math.abs(k.thumb.oppose) * -1;
    k.index.splay *= -1;
    k.middle.splay *= -1;
    k.ring.splay *= -1;
    k.pinky.splay *= -1;
    k.index.crossShift *= -1;
    k.middle.crossShift *= -1;
    k.ring.crossShift *= -1;
    k.pinky.crossShift *= -1;
  }

  return k;
}

export function resolveSecondaryKinematics(pose: HandPose, signId?: string): HandKinematics | null {
  if (!pose.secondaryPose) return null;
  const handedness = pose.secondaryPose.handedness ?? "left";
  return resolveHandKinematics(pose.secondaryPose, undefined, handedness);
}

// ============================================================================
// PROCEDURAL ANATOMICAL HAND RIG (3D MESH TREE)
// ============================================================================

export interface FingerRig {
  baseGroup: THREE.Group; // splay (Z) + mcp (X) + crossShift/lift
  pipGroup: THREE.Group; // pip (X)
  dipGroup: THREE.Group; // dip (X)
}

export interface ThumbRig {
  cmcGroup: THREE.Group; // abduct (Z) + oppose (Y) + cmcFlex (X)
  mcpGroup: THREE.Group; // mcp (X)
  ipGroup: THREE.Group; // ip (X)
}

export interface HandModelRig {
  handedness: "right" | "left";
  baseXs: [number, number, number, number];
  root: THREE.Group;
  wristPivot: THREE.Group;
  palmGroup: THREE.Group;
  thumb: ThumbRig;
  fingers: [FingerRig, FingerRig, FingerRig, FingerRig]; // index, middle, ring, pinky
}

export interface HandRigMaterials {
  skin: THREE.MeshPhysicalMaterial;
  palmAccent: THREE.MeshStandardMaterial;
  nail: THREE.MeshPhysicalMaterial;
  cuff: THREE.MeshStandardMaterial;
  disposables: { dispose: () => void }[];
}

function createSoftSkinTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    // Base warm healthy skin gradient
    const grad = ctx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, "#f5cfb4");
    grad.addColorStop(0.55, "#f0c2a3");
    grad.addColorStop(1, "#e8b391");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle organic warm undertone mottling (no plastic flat color)
    for (let i = 0; i < 420; i++) {
      const rx = ((i * 73) % 251) + 2;
      const ry = ((i * 139) % 251) + 2;
      const rad = 4 + (i % 9);
      ctx.fillStyle = i % 2 === 0 ? "rgba(255, 224, 204, 0.075)" : "rgba(218, 146, 114, 0.06)";
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createHandMaterials(variant: "primary" | "secondary"): HandRigMaterials {
  const isPrimary = variant === "primary";
  const skinTex = isPrimary ? createSoftSkinTexture() : null;

  const skin = new THREE.MeshPhysicalMaterial({
    color: isPrimary ? 0xffffff : 0xa3b3c6,
    map: skinTex,
    roughness: isPrimary ? 0.50 : 0.66,
    metalness: 0.0,
    clearcoat: isPrimary ? 0.05 : 0.02,
    clearcoatRoughness: 0.72,
    sheen: isPrimary ? 0.46 : 0.0,
    sheenColor: new THREE.Color(0xffc9b0),
    sheenRoughness: 0.64,
    transparent: !isPrimary,
    opacity: isPrimary ? 1.0 : 0.86,
  });

  const palmAccent = new THREE.MeshStandardMaterial({
    color: isPrimary ? 0xdf9e82 : 0x8697ac,
    roughness: 0.62,
    metalness: 0.0,
    transparent: !isPrimary,
    opacity: isPrimary ? 0.88 : 0.75,
  });

  const nail = new THREE.MeshPhysicalMaterial({
    color: isPrimary ? 0xfcebe3 : 0xd5dee8,
    roughness: 0.2,
    metalness: 0.01,
    clearcoat: 0.64,
    clearcoatRoughness: 0.16,
    sheen: isPrimary ? 0.25 : 0,
    sheenColor: new THREE.Color(0xffd7cc),
    transparent: !isPrimary,
    opacity: isPrimary ? 1.0 : 0.85,
  });

  const cuff = new THREE.MeshStandardMaterial({
    color: isPrimary ? 0x26394d : 0x566478,
    roughness: 0.78,
    metalness: 0.04,
    transparent: !isPrimary,
    opacity: isPrimary ? 1.0 : 0.8,
  });

  const disposables: { dispose: () => void }[] = [skin, palmAccent, nail, cuff];
  if (skinTex) disposables.push(skinTex);

  return {
    skin,
    palmAccent,
    nail,
    cuff,
    disposables,
  };
}

function buildRoundedPalmGeometry(
  disposables: { dispose: () => void }[],
  handedness: "right" | "left" = "right",
): THREE.ExtrudeGeometry {
  const sx = handedness === "left" ? -1 : 1;
  // Soft organic palm silhouette in XY (right: thumb on -X, pinky on +X; left: mirrored)
  const s = new THREE.Shape();
  s.moveTo(-0.33 * sx, 0.02);
  s.bezierCurveTo(-0.46 * sx, 0.16, -0.52 * sx, 0.46, -0.49 * sx, 0.83);
  s.bezierCurveTo(-0.47 * sx, 1.01, -0.41 * sx, 1.08, -0.21 * sx, 1.11);
  s.bezierCurveTo(-0.02 * sx, 1.14, 0.15 * sx, 1.11, 0.27 * sx, 1.07);
  s.bezierCurveTo(0.42 * sx, 1.01, 0.47 * sx, 0.92, 0.47 * sx, 0.72);
  s.bezierCurveTo(0.47 * sx, 0.41, 0.42 * sx, 0.14, 0.30 * sx, 0.02);
  s.bezierCurveTo(0.14 * sx, -0.05, -0.16 * sx, -0.05, -0.33 * sx, 0.02);

  const geom = new THREE.ExtrudeGeometry(s, {
    depth: 0.17,
    bevelEnabled: true,
    bevelSegments: 8,
    steps: 1,
    bevelSize: 0.105,
    bevelThickness: 0.115,
    curveSegments: 28,
  });
  // Center extrusion depth around Z=0
  geom.translate(0, 0, -0.085);
  geom.computeVertexNormals();
  disposables.push(geom);
  return geom;
}

/**
 * Curved oval anatomical fingernail dome (ZERO boxes/sharp corners).
 */
function buildAnatomicalNailGeometry(
  widthRadius: number,
  nailLength: number,
  disposables: { dispose: () => void }[],
): THREE.BufferGeometry {
  // Spherical shell cap sculpted into an arched oval plate
  const geo = new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.46);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i); // dome height (0..1) -> maps along dorsal thickness (-Z)
    const z = pos.getZ(i); // oval length axis -> maps along finger length (Y)
    // Gentle cuticle curve at proximal bottom and soft rounded free tip
    const lenRatio = z * 0.5 + 0.5;
    const widthTaper = 0.86 + 0.14 * Math.sin(lenRatio * Math.PI);
    const nx = x * widthRadius * 0.74 * widthTaper;
    const ny = z * nailLength * 0.32;
    const nz = -y * widthRadius * 0.24;
    pos.setXYZ(i, nx, ny, nz);
  }
  geo.computeVertexNormals();
  disposables.push(geo);
  return geo;
}

function buildPhalanxMesh(
  length: number,
  radiusBottom: number,
  radiusTop: number,
  mats: HandRigMaterials,
  disposables: { dispose: () => void }[],
  withNail: boolean,
): THREE.Group {
  const g = new THREE.Group();

  // Soft oval joint cushion at base for seamless bending without gaps
  const jointGeo = new THREE.SphereGeometry(radiusBottom * 0.98, 20, 16);
  disposables.push(jointGeo);
  const jointMesh = new THREE.Mesh(jointGeo, mats.skin);
  jointMesh.scale.set(1.04, 0.94, 0.88);
  g.add(jointMesh);

  // Organic LatheGeometry shaft (smooth joint flare -> soft fleshy mid-belly -> gentle taper)
  const pts: THREE.Vector2[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const baseLinear = THREE.MathUtils.lerp(radiusBottom, radiusTop, t);
    // Subtle soft fleshy pad curve in middle & slight knuckle warmth at base
    const softPad = Math.sin(t * Math.PI) * radiusBottom * 0.045;
    const knuckleSwell = Math.exp(-Math.pow((t - 0.14) * 5.2, 2)) * radiusBottom * 0.03;
    const r = Math.max(0.004, baseLinear + softPad + knuckleSwell);
    pts.push(new THREE.Vector2(r, t * length));
  }
  const shaftGeo = new THREE.LatheGeometry(pts, 24);
  disposables.push(shaftGeo);
  const shaftMesh = new THREE.Mesh(shaftGeo, mats.skin);
  shaftMesh.scale.set(1.05, 1.0, 0.88);
  g.add(shaftMesh);

  if (withNail) {
    // Soft organic dome fingertip
    const tipGeo = new THREE.SphereGeometry(radiusTop * 0.99, 22, 16);
    disposables.push(tipGeo);
    const tipMesh = new THREE.Mesh(tipGeo, mats.skin);
    tipMesh.position.y = length;
    tipMesh.scale.set(1.04, 1.18, 0.86);
    g.add(tipMesh);

    // Soft fleshy palmar fingertip pad (+Z)
    const padGeo = new THREE.SphereGeometry(radiusTop * 0.72, 16, 12);
    disposables.push(padGeo);
    const padMesh = new THREE.Mesh(padGeo, mats.palmAccent);
    padMesh.position.set(0, length * 0.85, radiusTop * 0.36);
    padMesh.scale.set(0.96, 1.24, 0.52);
    g.add(padMesh);

    // Curved anatomical fingernail dome (-Z dorsal side) — zero sharp boxes!
    const nailGeo = buildAnatomicalNailGeometry(radiusTop, length, disposables);
    const nailMesh = new THREE.Mesh(nailGeo, mats.nail);
    nailMesh.position.set(0, length * 0.82, -radiusTop * 0.72);
    nailMesh.rotation.x = 0.06;
    g.add(nailMesh);
  } else {
    // Subtle soft palmar joint cushion (+Z)
    const padGeo = new THREE.SphereGeometry(radiusTop * 0.78, 14, 10);
    disposables.push(padGeo);
    const padMesh = new THREE.Mesh(padGeo, mats.palmAccent);
    padMesh.position.set(0, length * 0.52, radiusBottom * 0.42);
    padMesh.scale.set(0.95, 1.32, 0.44);
    g.add(padMesh);
  }

  return g;
}

export function buildHandRig(
  mats: HandRigMaterials,
  handedness: "right" | "left" = "right",
): {
  rig: HandModelRig;
  disposables: { dispose: () => void }[];
} {
  const disposables: { dispose: () => void }[] = [];
  const sx = handedness === "left" ? -1 : 1;

  const root = new THREE.Group();
  const wristPivot = new THREE.Group();
  wristPivot.position.set(0, -0.62, 0);
  root.add(wristPivot);

  // Sculpted organic wrist & cuff (children[0..2] kept at exact indices so full-body arm attachment toggles them cleanly)
  const wristPts = [
    new THREE.Vector2(0.24, -0.36),
    new THREE.Vector2(0.255, -0.22),
    new THREE.Vector2(0.275, -0.06),
    new THREE.Vector2(0.295, 0.04),
  ];
  const wristGeo = new THREE.LatheGeometry(wristPts, 24);
  disposables.push(wristGeo);
  const wristMesh = new THREE.Mesh(wristGeo, mats.skin);
  wristMesh.scale.set(1.12, 1, 0.72);
  wristPivot.add(wristMesh);

  const cuffPts = [
    new THREE.Vector2(0.29, -0.61),
    new THREE.Vector2(0.315, -0.45),
    new THREE.Vector2(0.31, -0.3),
    new THREE.Vector2(0.285, -0.27),
  ];
  const cuffGeo = new THREE.LatheGeometry(cuffPts, 24);
  disposables.push(cuffGeo);
  const cuffMesh = new THREE.Mesh(cuffGeo, mats.cuff);
  cuffMesh.scale.set(1.14, 1, 0.76);
  wristPivot.add(cuffMesh);

  // Soft cuff trim ring
  const trimGeo = new THREE.TorusGeometry(0.29, 0.02, 12, 26);
  disposables.push(trimGeo);
  const trimMesh = new THREE.Mesh(trimGeo, mats.cuff);
  trimMesh.position.set(0, -0.28, 0);
  trimMesh.rotation.x = Math.PI / 2;
  trimMesh.scale.set(1.13, 0.75, 1);
  wristPivot.add(trimMesh);

  const palmGroup = new THREE.Group();
  wristPivot.add(palmGroup);

  // Main sculpted soft palm
  const palmGeo = buildRoundedPalmGeometry(disposables, handedness);
  const palmMesh = new THREE.Mesh(palmGeo, mats.skin);
  palmGroup.add(palmMesh);

  // Soft palmar thenar thumb cushion, hypothenar pad, and thumb-index web cushion
  const thenarGeo = new THREE.SphereGeometry(0.26, 20, 16);
  disposables.push(thenarGeo);
  const thenarMesh = new THREE.Mesh(thenarGeo, mats.skin);
  thenarMesh.position.set(-0.22 * sx, 0.39, 0.115);
  thenarMesh.scale.set(0.98, 1.46, 0.64);
  thenarMesh.rotation.z = 0.24 * sx;
  palmGroup.add(thenarMesh);

  const hypoGeo = new THREE.SphereGeometry(0.2, 18, 14);
  disposables.push(hypoGeo);
  const hypoMesh = new THREE.Mesh(hypoGeo, mats.skin);
  hypoMesh.position.set(0.27 * sx, 0.37, 0.085);
  hypoMesh.scale.set(0.8, 1.56, 0.56);
  palmGroup.add(hypoMesh);

  const webPadGeo = new THREE.SphereGeometry(0.16, 16, 12);
  disposables.push(webPadGeo);
  const webPad = new THREE.Mesh(webPadGeo, mats.skin);
  webPad.position.set(-0.34 * sx, 0.66, 0.02);
  webPad.scale.set(0.95, 1.35, 0.66);
  webPad.rotation.z = 0.2 * sx;
  palmGroup.add(webPad);

  // Soft dorsal hand dome (-Z) + rounded metacarpal knuckles
  const dorsalArchGeo = new THREE.SphereGeometry(0.42, 22, 16);
  disposables.push(dorsalArchGeo);
  const dorsalArch = new THREE.Mesh(dorsalArchGeo, mats.skin);
  dorsalArch.position.set(0.0, 0.54, -0.06);
  dorsalArch.scale.set(1.02, 1.24, 0.34);
  palmGroup.add(dorsalArch);

  const knuckleXs = [-0.33 * sx, -0.11 * sx, 0.12 * sx, 0.34 * sx];
  const knuckleYs = [1.03, 1.07, 1.03, 0.92];
  const knuckleGeo = new THREE.SphereGeometry(0.09, 16, 12);
  disposables.push(knuckleGeo);
  for (let i = 0; i < 4; i++) {
    const kMesh = new THREE.Mesh(knuckleGeo, mats.skin);
    kMesh.position.set(knuckleXs[i], knuckleYs[i], -0.1);
    kMesh.scale.set(1.04, 0.92, 0.72);
    palmGroup.add(kMesh);
  }

  // -------------------------------------------------------------------------
  // 4 FINGERS (Index, Middle, Ring, Pinky)
  // -------------------------------------------------------------------------
  const baseXs: [number, number, number, number] = [
    -0.34 * sx,
    -0.11 * sx,
    0.12 * sx,
    0.34 * sx,
  ];
  const specs = [
    { x: baseXs[0], y: 1.04, r: 0.112, l1: 0.42, l2: 0.28, l3: 0.22 }, // Index
    { x: baseXs[1], y: 1.09, r: 0.115, l1: 0.47, l2: 0.32, l3: 0.24 }, // Middle
    { x: baseXs[2], y: 1.05, r: 0.108, l1: 0.43, l2: 0.29, l3: 0.22 }, // Ring
    { x: baseXs[3], y: 0.95, r: 0.095, l1: 0.34, l2: 0.22, l3: 0.18 }, // Pinky
  ];

  const fingers: FingerRig[] = [];

  for (const sp of specs) {
    const baseGroup = new THREE.Group();
    baseGroup.position.set(sp.x, sp.y, 0.0);
    palmGroup.add(baseGroup);

    const proxGroup = buildPhalanxMesh(sp.l1, sp.r, sp.r * 0.9, mats, disposables, false);
    baseGroup.add(proxGroup);

    const pipGroup = new THREE.Group();
    pipGroup.position.set(0, sp.l1, 0);
    baseGroup.add(pipGroup);

    const midGroup = buildPhalanxMesh(sp.l2, sp.r * 0.9, sp.r * 0.82, mats, disposables, false);
    pipGroup.add(midGroup);

    const dipGroup = new THREE.Group();
    dipGroup.position.set(0, sp.l2, 0);
    pipGroup.add(dipGroup);

    const distGroup = buildPhalanxMesh(sp.l3, sp.r * 0.82, sp.r * 0.74, mats, disposables, true);
    dipGroup.add(distGroup);

    fingers.push({ baseGroup, pipGroup, dipGroup });
  }

  // -------------------------------------------------------------------------
  // THUMB (on radial -X side for right, +X side for left)
  // -------------------------------------------------------------------------
  const cmcGroup = new THREE.Group();
  cmcGroup.position.set(-0.41 * sx, 0.34, 0.06);
  palmGroup.add(cmcGroup);

  const thumbMetaLen = 0.33;
  const thumbProxLen = 0.27;
  const thumbDistLen = 0.22;

  const tMeta = buildPhalanxMesh(thumbMetaLen, 0.145, 0.125, mats, disposables, false);
  cmcGroup.add(tMeta);

  const mcpGroup = new THREE.Group();
  mcpGroup.position.set(0, thumbMetaLen, 0);
  cmcGroup.add(mcpGroup);

  const tProx = buildPhalanxMesh(thumbProxLen, 0.122, 0.11, mats, disposables, false);
  mcpGroup.add(tProx);

  const ipGroup = new THREE.Group();
  ipGroup.position.set(0, thumbProxLen, 0);
  mcpGroup.add(ipGroup);

  const tDist = buildPhalanxMesh(thumbDistLen, 0.108, 0.095, mats, disposables, true);
  tDist.rotation.y = Math.PI * 0.38 * sx;
  ipGroup.add(tDist);

  const rig: HandModelRig = {
    handedness,
    baseXs,
    root,
    wristPivot,
    palmGroup,
    thumb: { cmcGroup, mcpGroup, ipGroup },
    fingers: fingers as [FingerRig, FingerRig, FingerRig, FingerRig],
  };

  return { rig, disposables };
}

// ============================================================================
// BODY ZONE REFERENCE CUES (MINIMAL TRANSLUCENT HEAD/CHEST + TARGET RING)
// ============================================================================

export function buildBodyZoneCue(
  zone: BodyZone,
  disposables: { dispose: () => void }[],
): THREE.Group | null {
  if (zone === "neutral" || zone === "two-hands") return null;

  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.82,
    metalness: 0.0,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  disposables.push(bodyMat, ringMat);

  if (zone === "forehead" || zone === "cheek" || zone === "chin") {
    // Minimal clean bust/head behind-left of the hand
    const headGeo = new THREE.SphereGeometry(0.68, 22, 18);
    disposables.push(headGeo);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.scale.set(0.88, 1.12, 0.95);
    const neckGeo = new THREE.CylinderGeometry(0.24, 0.28, 0.55, 16);
    disposables.push(neckGeo);
    const neck = new THREE.Mesh(neckGeo, bodyMat);
    neck.position.set(0, -0.78, 0);

    const anchorGroup = new THREE.Group();
    anchorGroup.add(head, neck);

    if (zone === "forehead") {
      anchorGroup.position.set(-0.85, -0.05, -0.68);
      const ringGeo = new THREE.RingGeometry(0.14, 0.19, 24);
      disposables.push(ringGeo);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(-0.5, 0.35, -0.1);
      ring.rotation.y = 0.35;
      group.add(ring);
    } else if (zone === "cheek") {
      anchorGroup.position.set(-0.78, 0.38, -0.66);
      const ringGeo = new THREE.RingGeometry(0.14, 0.19, 24);
      disposables.push(ringGeo);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(-0.42, 0.25, -0.06);
      ring.rotation.y = 0.45;
      group.add(ring);
    } else {
      // chin
      anchorGroup.position.set(-0.72, 0.68, -0.66);
      const ringGeo = new THREE.RingGeometry(0.14, 0.19, 24);
      disposables.push(ringGeo);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(-0.42, 0.14, -0.04);
      ring.rotation.y = 0.35;
      group.add(ring);
    }
    group.add(anchorGroup);
  } else if (zone === "chest") {
    const torsoGeo = new THREE.CapsuleGeometry(0.78, 0.72, 12, 20);
    disposables.push(torsoGeo);
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    torso.scale.set(1.25, 1.0, 0.58);
    torso.position.set(0.05, 0.1, -0.72);
    group.add(torso);

    const ringGeo = new THREE.RingGeometry(0.18, 0.24, 24);
    disposables.push(ringGeo);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(0.04, 0.25, -0.24);
    group.add(ring);
  }

  return group;
}

// ============================================================================
// 3D MOTION PATH TRAIL RIBBON (FOR MOTION SIGNS LIKE J, Z, CIRCLE, WAVE)
// ============================================================================

export function buildMotionGuideMesh(
  motion: SignMotionType | undefined,
  disposables: { dispose: () => void }[],
): THREE.Group | null {
  if (!motion || motion === "none") return null;

  const group = new THREE.Group();
  const guideMat = new THREE.MeshBasicMaterial({
    color: 0x0ea5e9,
    transparent: true,
    opacity: 0.72,
  });
  disposables.push(guideMat);

  let curve: THREE.Curve<THREE.Vector3> | null = null;

  if (motion === "arc-j") {
    curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.45, 1.25, 0.28),
      new THREE.Vector3(0.42, 0.55, 0.32),
      new THREE.Vector3(0.18, 0.12, 0.42),
      new THREE.Vector3(-0.22, 0.28, 0.38),
    ]);
  } else if (motion === "zig-z") {
    curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-0.55, 1.32, 0.45),
        new THREE.Vector3(0.48, 1.32, 0.45),
        new THREE.Vector3(-0.52, 0.58, 0.45),
        new THREE.Vector3(0.55, 0.58, 0.45),
      ],
      false,
      "catmullrom",
      0.08,
    );
  } else if (motion === "circle-chest" || motion === "circle-flat") {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI * 1.75;
      pts.push(new THREE.Vector3(Math.cos(a) * 0.48, 0.35 + Math.sin(a) * 0.42, 0.36));
    }
    curve = new THREE.CatmullRomCurve3(pts);
  } else if (motion === "wave" || motion === "shake") {
    curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.48, 1.32, 0.18),
      new THREE.Vector3(0.0, 1.44, 0.18),
      new THREE.Vector3(0.48, 1.32, 0.18),
    ]);
  } else if (motion === "forward-chin" || motion === "push-out") {
    curve = new THREE.LineCurve3(
      new THREE.Vector3(0, 0.45, 0.25),
      new THREE.Vector3(0, 0.32, 0.95),
    );
  } else if (motion === "pull-in") {
    curve = new THREE.LineCurve3(
      new THREE.Vector3(0, 0.45, 0.95),
      new THREE.Vector3(0, 0.45, 0.25),
    );
  } else if (motion === "flick-up") {
    curve = new THREE.LineCurve3(
      new THREE.Vector3(0, 0.2, 0.32),
      new THREE.Vector3(0, 1.05, 0.32),
    );
  } else if (motion === "nod" || motion === "tap-chin" || motion === "tap-forehead" || motion === "tap-chest") {
    curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.0, 0.9, 0.38),
      new THREE.Vector3(0.0, 0.62, 0.56),
      new THREE.Vector3(0.0, 0.42, 0.36),
    ]);
  } else if (motion === "twist") {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const a = -0.7 + (i / 12) * 1.4;
      pts.push(new THREE.Vector3(Math.sin(a) * 0.42, 1.18, Math.cos(a) * 0.36));
    }
    curve = new THREE.CatmullRomCurve3(pts);
  }

  if (!curve) return null;

  const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.022, 8, false);
  disposables.push(tubeGeo);
  const tubeMesh = new THREE.Mesh(tubeGeo, guideMat);
  group.add(tubeMesh);

  // Small arrowhead cone at curve end
  const endPt = curve.getPoint(1, _tempVecA);
  const tan = curve.getTangent(1, _tempVecB).normalize();
  const coneGeo = new THREE.ConeGeometry(0.062, 0.15, 10);
  disposables.push(coneGeo);
  const cone = new THREE.Mesh(coneGeo, guideMat);
  cone.position.copy(endPt);
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
  group.add(cone);

  return group;
}

// ============================================================================
// APPLY & INTERPOLATE KINEMATICS + MOTION OFFSET
// ============================================================================

export function applyKinematicsInstant(rig: HandModelRig, k: HandKinematics): void {
  rig.wristPivot.rotation.set(k.wristPitch, k.wristYaw, k.wristRoll);

  rig.thumb.cmcGroup.rotation.set(k.thumb.cmcFlex, k.thumb.oppose, k.thumb.abduct);
  rig.thumb.mcpGroup.rotation.set(k.thumb.mcp, 0, 0);
  rig.thumb.ipGroup.rotation.set(k.thumb.ip, 0, 0);

  const fingerKeys: Array<"index" | "middle" | "ring" | "pinky"> = [
    "index",
    "middle",
    "ring",
    "pinky",
  ];

  for (let i = 0; i < 4; i++) {
    const fSpec = k[fingerKeys[i]];
    const fRig = rig.fingers[i];
    fRig.baseGroup.rotation.set(fSpec.mcp, 0, fSpec.splay);
    fRig.baseGroup.position.x = rig.baseXs[i] + fSpec.crossShift;
    fRig.baseGroup.position.z = fSpec.crossLift;
    fRig.pipGroup.rotation.set(fSpec.pip, 0, 0);
    fRig.dipGroup.rotation.set(fSpec.dip, 0, 0);
  }
}

export function dampKinematics(
  rig: HandModelRig,
  k: HandKinematics,
  lambda: number,
  dt: number,
): boolean {
  const damp = THREE.MathUtils.damp;
  let moving = false;
  const eps = 0.0025;

  const track = (cur: number, target: number): number => {
    const next = damp(cur, target, lambda, dt);
    if (Math.abs(next - target) > eps) moving = true;
    return next;
  };

  rig.wristPivot.rotation.x = track(rig.wristPivot.rotation.x, k.wristPitch);
  rig.wristPivot.rotation.y = track(rig.wristPivot.rotation.y, k.wristYaw);
  rig.wristPivot.rotation.z = track(rig.wristPivot.rotation.z, k.wristRoll);

  rig.thumb.cmcGroup.rotation.x = track(rig.thumb.cmcGroup.rotation.x, k.thumb.cmcFlex);
  rig.thumb.cmcGroup.rotation.y = track(rig.thumb.cmcGroup.rotation.y, k.thumb.oppose);
  rig.thumb.cmcGroup.rotation.z = track(rig.thumb.cmcGroup.rotation.z, k.thumb.abduct);
  rig.thumb.mcpGroup.rotation.x = track(rig.thumb.mcpGroup.rotation.x, k.thumb.mcp);
  rig.thumb.ipGroup.rotation.x = track(rig.thumb.ipGroup.rotation.x, k.thumb.ip);

  const fingerKeys: Array<"index" | "middle" | "ring" | "pinky"> = [
    "index",
    "middle",
    "ring",
    "pinky",
  ];

  for (let i = 0; i < 4; i++) {
    const fSpec = k[fingerKeys[i]];
    const fRig = rig.fingers[i];
    fRig.baseGroup.rotation.x = track(fRig.baseGroup.rotation.x, fSpec.mcp);
    fRig.baseGroup.rotation.z = track(fRig.baseGroup.rotation.z, fSpec.splay);
    fRig.baseGroup.position.x = track(fRig.baseGroup.position.x, rig.baseXs[i] + fSpec.crossShift);
    fRig.baseGroup.position.z = track(fRig.baseGroup.position.z, fSpec.crossLift);
    fRig.pipGroup.rotation.x = track(fRig.pipGroup.rotation.x, fSpec.pip);
    fRig.dipGroup.rotation.x = track(fRig.dipGroup.rotation.x, fSpec.dip);
  }

  return moving;
}

export function applyDualHandPlacement(
  primaryRoot: THREE.Group,
  secondaryRoot: THREE.Group | null,
  pose: HandPose,
  showBodyZone: boolean,
): boolean {
  const hasExplicitSecondary = Boolean(pose.secondaryPose);
  const isTwoHands = hasExplicitSecondary || Boolean(showBodyZone && pose.bodyZone === "two-hands");

  if (!isTwoHands) {
    primaryRoot.position.set(0, 0, 0);
    primaryRoot.rotation.set(0, 0, 0);
    if (secondaryRoot) secondaryRoot.visible = false;
    return false;
  }

  const sp = pose.secondaryPose;
  const pPos = sp?.primaryOffset ?? [0.34, 0, 0];
  const pRot = sp?.primaryTilt ?? [0, 0, 0];
  primaryRoot.position.set(pPos[0], pPos[1], pPos[2]);
  primaryRoot.rotation.set(pRot[0], pRot[1], pRot[2]);

  if (secondaryRoot) {
    secondaryRoot.visible = true;
    const sPos = sp?.position ?? [-0.66, -0.06, -0.18];
    const sRot = sp?.handRotation ?? [0, 0.42, 0.1];
    secondaryRoot.position.set(sPos[0], sPos[1], sPos[2]);
    secondaryRoot.rotation.set(sRot[0], sRot[1], sRot[2]);
  }

  return true;
}

export function applyMotionOffset(
  rigRoot: THREE.Group,
  motion: SignMotionType | undefined,
  t: number,
  secondaryRoot?: THREE.Group | null,
  pose?: HandPose,
  showBodyZone = true,
): void {
  const isTwoHands = applyDualHandPlacement(
    rigRoot,
    secondaryRoot ?? null,
    pose ?? ({} as HandPose),
    showBodyZone,
  );

  if (!motion || motion === "none") {
    return;
  }

  const p = t % 1.6;
  const phase = (p / 1.6) * Math.PI * 2;
  const s = Math.sin(phase);
  const c = Math.cos(phase);

  let dx = 0;
  let dy = 0;
  let dz = 0;
  let rx = 0;
  let rz = 0;

  switch (motion) {
    case "arc-j": {
      const u = Math.min(1, p / 1.25);
      dx = -0.35 * Math.sin(u * Math.PI * 0.75);
      dy = -0.52 * Math.sin(u * Math.PI * 0.65);
      dz = 0.25 * Math.sin(u * Math.PI);
      rx = 0.28 * Math.sin(u * Math.PI);
      break;
    }
    case "zig-z": {
      const u = (p / 1.5) % 1;
      if (u < 0.33) {
        const k = u / 0.33;
        dx = -0.3 + k * 0.6;
        dy = 0.22;
      } else if (u < 0.66) {
        const k = (u - 0.33) / 0.33;
        dx = 0.3 - k * 0.6;
        dy = 0.22 - k * 0.44;
      } else {
        const k = (u - 0.66) / 0.34;
        dx = -0.3 + k * 0.6;
        dy = -0.22;
      }
      break;
    }
    case "wave":
    case "shake":
      rz = 0.24 * s;
      dx = 0.14 * s;
      break;
    case "nod":
    case "tap-chin":
    case "tap-forehead":
    case "tap-chest":
      rx = 0.22 * (0.5 - 0.5 * c);
      dz = 0.18 * (0.5 - 0.5 * c);
      dy = -0.06 * (0.5 - 0.5 * c);
      break;
    case "forward-chin":
    case "push-out":
      dz = 0.36 * (0.5 - 0.5 * c);
      dy = -0.08 * (0.5 - 0.5 * c);
      break;
    case "pull-in":
      dz = -0.32 * (0.5 - 0.5 * c);
      break;
    case "flick-up":
      dy = 0.32 * Math.max(0, s);
      break;
    case "circle-chest":
    case "circle-flat":
      dx = 0.24 * c;
      dy = 0.22 * s;
      break;
    case "twist":
      rz = 0.35 * s;
      break;
    case "two-hands-meet":
      dx = -0.22 * (0.5 - 0.5 * c);
      break;
  }

  rigRoot.position.x += dx;
  rigRoot.position.y += dy;
  rigRoot.position.z += dz;
  rigRoot.rotation.x += rx;
  rigRoot.rotation.z += rz;

  if (isTwoHands && secondaryRoot) {
    const meetBoost = motion === "two-hands-meet" ? 0.22 * (0.5 - 0.5 * c) : 0;
    secondaryRoot.position.x += meetBoost;
    secondaryRoot.rotation.z -= rz * 0.35;
  }
}
