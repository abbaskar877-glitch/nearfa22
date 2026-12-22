import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { HandPose } from "./signLanguages/types";
import {
  applyDualHandPlacement,
  applyKinematicsInstant,
  buildBodyZoneCue,
  buildHandRig,
  buildMotionGuideMesh,
  createHandMaterials,
  detectSoftwareWebGL,
  resolveHandKinematics,
  resolveSecondaryKinematics,
  type HandModelRig,
  type HandRigMaterials,
} from "./signHandRig3d";

interface SingletonContext {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  pmremGenerator: THREE.PMREMGenerator;
  envRT: THREE.WebGLRenderTarget;
  primaryMats: HandRigMaterials;
  primaryRig: HandModelRig;
  secondaryMats: HandRigMaterials;
  secondaryRig: HandModelRig;
  rigDisposables: { dispose: () => void }[];
  tempCueGroup: THREE.Group;
}

const SNAPSHOT_SIZE = 280;
const snapshotCache = new Map<string, string>();
let singleton: SingletonContext | null = null;
let renderQueue: Promise<void> = Promise.resolve();

function buildCacheKey(pose: HandPose, signId?: string, showBodyZone?: boolean): string {
  return JSON.stringify({
    signId: signId ?? "",
    showBodyZone: Boolean(showBodyZone),
    pose: {
      f: pose.facing,
      r: pose.rotation ?? 0,
      pt: pose.pitch ?? 0,
      yw: pose.yaw ?? 0,
      t: pose.thumb,
      i: pose.index,
      m: pose.middle,
      rg: pose.ring,
      p: pose.pinky,
      bz: pose.bodyZone ?? "neutral",
      mo: pose.motion ?? "none",
      sp: pose.secondaryPose ?? null,
    },
  });
}

function getSingleton(): SingletonContext | null {
  if (typeof window === "undefined") return null;
  if (singleton) return singleton;

  try {
    const canvas = document.createElement("canvas");
    canvas.width = SNAPSHOT_SIZE;
    canvas.height = SNAPSHOT_SIZE;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });

    const isSoftGl = detectSoftwareWebGL(renderer.getContext());
    renderer.setPixelRatio(isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(SNAPSHOT_SIZE, SNAPSHOT_SIZE, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;

    // 3-Point Warm/Cool Studio Lighting
    const hemi = new THREE.HemisphereLight(0xf3f7ff, 0x8a6d5b, 0.8);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff3e6, 1.55);
    key.position.set(2.4, 3.6, 3.8);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xdbeafe, 0.9);
    rim.position.set(-2.8, 2.2, -2.6);
    scene.add(rim);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 30);

    const primaryMats = createHandMaterials("primary");
    const primaryBuilt = buildHandRig(primaryMats, "right");
    scene.add(primaryBuilt.rig.root);

    const secondaryMats = createHandMaterials("secondary");
    const secondaryBuilt = buildHandRig(secondaryMats, "left");
    secondaryBuilt.rig.root.visible = false;
    scene.add(secondaryBuilt.rig.root);

    const tempCueGroup = new THREE.Group();
    scene.add(tempCueGroup);

    singleton = {
      renderer,
      scene,
      camera,
      pmremGenerator,
      envRT,
      primaryMats,
      primaryRig: primaryBuilt.rig,
      secondaryMats,
      secondaryRig: secondaryBuilt.rig,
      rigDisposables: [...primaryBuilt.disposables, ...secondaryBuilt.disposables],
      tempCueGroup,
    };

    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      singleton = null;
    });

    return singleton;
  } catch {
    return null;
  }
}

export function getCachedSignSnapshot(
  pose: HandPose,
  signId?: string,
  showBodyZone?: boolean,
): string | null {
  return snapshotCache.get(buildCacheKey(pose, signId, showBodyZone)) ?? null;
}

export function renderSignSnapshotDataUrl(
  pose: HandPose,
  signId?: string,
  showBodyZone?: boolean,
): Promise<string | null> {
  const key = buildCacheKey(pose, signId, showBodyZone);
  const existing = snapshotCache.get(key);
  if (existing) return Promise.resolve(existing);

  const job = renderQueue.then(() => {
    const again = snapshotCache.get(key);
    if (again) return;

    const ctx = getSingleton();
    if (!ctx) return;

    const kinematics = resolveHandKinematics(pose, signId);
    applyKinematicsInstant(ctx.primaryRig, kinematics);

    const isTwoHands = applyDualHandPlacement(
      ctx.primaryRig.root,
      ctx.secondaryRig.root,
      pose,
      Boolean(showBodyZone),
    );
    if (isTwoHands) {
      const secKin = resolveSecondaryKinematics(pose, signId) ?? kinematics;
      applyKinematicsInstant(ctx.secondaryRig, secKin);
    }

    // Optional body-zone or motion cue
    const tempDisposables: { dispose: () => void }[] = [];
    while (ctx.tempCueGroup.children.length > 0) {
      ctx.tempCueGroup.remove(ctx.tempCueGroup.children[0]);
    }
    if (showBodyZone && pose.bodyZone && pose.bodyZone !== "neutral" && pose.bodyZone !== "two-hands") {
      const bz = buildBodyZoneCue(pose.bodyZone, tempDisposables);
      if (bz) ctx.tempCueGroup.add(bz);
    }
    if (pose.motion && pose.motion !== "none") {
      const mg = buildMotionGuideMesh(pose.motion, tempDisposables);
      if (mg) ctx.tempCueGroup.add(mg);
    }

    const camPreset = kinematics.defaultCamera;
    const dist = isTwoHands ? camPreset.distance * 1.18 : camPreset.distance;
    const lookX = isTwoHands ? (pose.secondaryPose ? -0.1 : -0.22) : 0;
    const targetY = 0.25;
    const sinP = Math.sin(camPreset.polar);
    ctx.camera.position.set(
      lookX + dist * sinP * Math.sin(camPreset.azimuth),
      targetY + dist * Math.cos(camPreset.polar),
      dist * sinP * Math.cos(camPreset.azimuth),
    );
    ctx.camera.lookAt(lookX, targetY, 0);

    ctx.renderer.render(ctx.scene, ctx.camera);
    const dataUrl = ctx.renderer.domElement.toDataURL("image/png");

    // Clean up temporary cue geometry
    while (ctx.tempCueGroup.children.length > 0) {
      ctx.tempCueGroup.remove(ctx.tempCueGroup.children[0]);
    }
    for (const d of tempDisposables) d.dispose();

    // Limit cache size cleanly
    if (snapshotCache.size > 160) {
      const oldestKey = snapshotCache.keys().next().value;
      if (oldestKey) snapshotCache.delete(oldestKey);
    }
    snapshotCache.set(key, dataUrl);
  });

  renderQueue = job.catch(() => undefined);
  return job.then(() => snapshotCache.get(key) ?? null);
}
