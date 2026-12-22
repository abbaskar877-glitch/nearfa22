import { useEffect, useMemo, useRef, useState } from "react";
import { Rotate3d } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { BodyZone, HandPose } from "../lib/signLanguages/types";
import {
  applyDualHandPlacement,
  applyKinematicsInstant,
  applyMotionOffset,
  buildBodyZoneCue,
  buildHandRig,
  buildMotionGuideMesh,
  createHandMaterials,
  dampKinematics,
  detectSoftwareWebGL,
  resolveCameraForPose,
  resolveHandKinematics,
  resolveSecondaryKinematics,
  type CameraAngleKey,
  type HandKinematics,
  type HandModelRig,
  type HandRigMaterials,
} from "../lib/signHandRig3d";
import {
  getCachedSignSnapshot,
  renderSignSnapshotDataUrl,
} from "../lib/signHandSnapshot3d";
import { cn } from "../lib/utils";

interface SignHandFigureProps {
  pose: HandPose;
  signId?: string;
  size?: "xs" | "sm" | "md" | "lg";
  animate?: boolean;
  replayNonce?: number;
  showBodyZone?: boolean;
  interactive?: boolean;
  className?: string;
}

const THUMB_SIZE_CLASSES: Record<"xs" | "sm" | "md", string> = {
  xs: "size-14",
  sm: "size-20",
  md: "size-32",
};

const ZONE_LABELS_AR: Record<BodyZone, string> = {
  neutral: "أمام الجسم",
  forehead: "عند الجبهة",
  cheek: "عند الخد",
  chin: "عند الذقن",
  chest: "عند الصدر",
  "two-hands": "بكلتا اليدين",
};

const ANGLE_OPTIONS: Array<{ id: CameraAngleKey; label: string }> = [
  { id: "auto", label: "الزاوية المثلى" },
  { id: "front", label: "أمام" },
  { id: "threeQuarter", label: "مائل" },
  { id: "side", label: "جانب" },
];

// ============================================================================
// NON-INTERACTIVE SNAPSHOT THUMBNAIL (ZERO EXTRA WEBGL CONTEXTS)
// ============================================================================

function SignHandThumbnail({
  pose,
  signId,
  size,
  showBodyZone,
  className,
}: {
  pose: HandPose;
  signId?: string;
  size: "xs" | "sm" | "md";
  showBodyZone: boolean;
  className?: string;
}) {
  const [src, setSrc] = useState<string | null>(() =>
    getCachedSignSnapshot(pose, signId, showBodyZone),
  );

  useEffect(() => {
    let cancelled = false;
    const cached = getCachedSignSnapshot(pose, signId, showBodyZone);
    if (cached) {
      setSrc(cached);
      return;
    }

    renderSignSnapshotDataUrl(pose, signId, showBodyZone).then((url) => {
      if (!cancelled && url) {
        setSrc(url);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pose, signId, showBodyZone]);

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center select-none",
        THUMB_SIZE_CLASSES[size],
        className,
      )}
      role="img"
      aria-label="شكل اليد بلغة الإشارة"
    >
      {src ? (
        <img
          src={src}
          alt="شكل اليد بلغة الإشارة"
          className="h-full w-full object-contain drop-shadow-xs"
          draggable={false}
        />
      ) : (
        <svg
          viewBox="0 0 64 64"
          className="h-3/4 w-3/4 text-muted-foreground/35"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M22 34V18a3 3 0 0 1 6 0v12m0-15a3 3 0 0 1 6 0v15m0-12a3 3 0 0 1 6 0v13m0-8a3 3 0 0 1 6 0v16c0 9-6.5 15-14 15-7 0-12-4-14.5-10.5L15 35a3 3 0 0 1 5.2-3L22 34Z" />
        </svg>
      )}
    </div>
  );
}

// ============================================================================
// INTERACTIVE 3D STAGE (ORBIT CONTROLS + SMOOTH MORPHING + ANGLE PRESETS)
// ============================================================================

interface SceneBundle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  pmrem: THREE.PMREMGenerator;
  envRT: THREE.WebGLRenderTarget;
  primaryMats: HandRigMaterials;
  primaryRig: HandModelRig;
  secondaryMats: HandRigMaterials;
  secondaryRig: HandModelRig;
  rigDisposables: { dispose: () => void }[];
  cueGroup: THREE.Group;
  cueDisposables: { dispose: () => void }[];
  isSoftGl: boolean;
  needsRender: boolean;
  targetKinematics: HandKinematics;
  targetSecondaryKinematics: HandKinematics;
  activePose: HandPose;
  activeAnimate: boolean;
  activeShowBodyZone: boolean;
  motionStartMs: number;
  targetCameraPos: THREE.Vector3 | null;
  targetLookAt: THREE.Vector3;
}

function SignHandInteractive3D({
  pose,
  signId,
  animate,
  replayNonce,
  showBodyZone,
  className,
}: {
  pose: HandPose;
  signId?: string;
  animate: boolean;
  replayNonce?: number;
  showBodyZone: boolean;
  className?: string;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const bundleRef = useRef<SceneBundle | null>(null);
  const [anglePreset, setAnglePreset] = useState<CameraAngleKey>("auto");
  const [contextLost, setContextLost] = useState(false);

  const kinematics = useMemo(() => resolveHandKinematics(pose, signId), [pose, signId]);
  const secondaryKinematics = useMemo(
    () => resolveSecondaryKinematics(pose, signId) ?? kinematics,
    [pose, signId, kinematics],
  );

  // Mount Three.js scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(200, container.clientWidth || 280);
    const height = Math.max(180, container.clientHeight || 224);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setContextLost(true);
      return;
    }

    const isSoftGl = detectSoftwareWebGL(renderer.getContext());
    renderer.setPixelRatio(isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);

    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    roomEnv.dispose();
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;

    // 3-Point Warm/Cool Studio Lighting
    const hemi = new THREE.HemisphereLight(0xf3f7ff, 0x8a6d5b, 0.82);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff3e6, 1.55);
    key.position.set(2.4, 3.6, 3.8);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xdbeafe, 0.92);
    rim.position.set(-2.8, 2.2, -2.6);
    scene.add(rim);

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 30);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = !isSoftGl;
    controls.dampingFactor = 0.09;
    controls.rotateSpeed = 0.85;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI - 0.35;

    const primaryMats = createHandMaterials("primary");
    const primaryBuilt = buildHandRig(primaryMats, "right");
    scene.add(primaryBuilt.rig.root);

    const secondaryMats = createHandMaterials("secondary");
    const secondaryBuilt = buildHandRig(secondaryMats, "left");
    const initTwoHands = Boolean(pose.secondaryPose) || Boolean(showBodyZone && pose.bodyZone === "two-hands");
    secondaryBuilt.rig.root.visible = initTwoHands;
    scene.add(secondaryBuilt.rig.root);

    const cueGroup = new THREE.Group();
    scene.add(cueGroup);

    const initLookAt = new THREE.Vector3(initTwoHands ? -0.14 : 0, 0.25, 0);
    const initCam = kinematics.defaultCamera;
    const initDist = initTwoHands ? initCam.distance * 1.18 : initCam.distance;
    const sinP = Math.sin(initCam.polar);
    camera.position.set(
      initLookAt.x + initDist * sinP * Math.sin(initCam.azimuth),
      initLookAt.y + initDist * Math.cos(initCam.polar),
      initDist * sinP * Math.cos(initCam.azimuth),
    );
    controls.target.copy(initLookAt);
    controls.update();

    applyKinematicsInstant(primaryBuilt.rig, kinematics);
    applyKinematicsInstant(secondaryBuilt.rig, secondaryKinematics);
    applyDualHandPlacement(primaryBuilt.rig.root, secondaryBuilt.rig.root, pose, showBodyZone);

    const bundle: SceneBundle = {
      renderer,
      scene,
      camera,
      controls,
      pmrem,
      envRT,
      primaryMats,
      primaryRig: primaryBuilt.rig,
      secondaryMats,
      secondaryRig: secondaryBuilt.rig,
      rigDisposables: [...primaryBuilt.disposables, ...secondaryBuilt.disposables],
      cueGroup,
      cueDisposables: [],
      isSoftGl,
      needsRender: true,
      targetKinematics: kinematics,
      targetSecondaryKinematics: secondaryKinematics,
      activePose: pose,
      activeAnimate: animate,
      activeShowBodyZone: showBodyZone,
      motionStartMs: performance.now(),
      targetCameraPos: null,
      targetLookAt: initLookAt.clone(),
    };
    bundleRef.current = bundle;

    const onControlStart = () => {
      // Cancel preset camera tween when user manually grabs the hand
      bundle.targetCameraPos = null;
      bundle.needsRender = true;
    };
    const onControlChange = () => {
      bundle.needsRender = true;
    };
    controls.addEventListener("start", onControlStart);
    controls.addEventListener("change", onControlChange);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      bundle.needsRender = true;
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(200, Math.round(entry.contentRect.width));
        const h = Math.max(180, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        bundle.needsRender = true;
      }
    });
    resizeObserver.observe(container);

    let rafId: number | null = null;
    let timerId: number | null = null;
    let disposed = false;
    let lastTime = performance.now();

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      let keepAnimating = false;

      // 1. Smoothly morph finger joints toward target kinematics
      if (dampKinematics(bundle.primaryRig, bundle.targetKinematics, 12, dt)) {
        keepAnimating = true;
      }

      const isTwoHands =
        Boolean(bundle.activePose.secondaryPose) ||
        Boolean(bundle.activeShowBodyZone && bundle.activePose.bodyZone === "two-hands");
      if (isTwoHands) {
        if (dampKinematics(bundle.secondaryRig, bundle.targetSecondaryKinematics, 12, dt)) {
          keepAnimating = true;
        }
      }

      // 2. Smoothly tween camera preset if active
      if (bundle.targetCameraPos) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          bundle.targetCameraPos.x,
          8,
          dt,
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          bundle.targetCameraPos.y,
          8,
          dt,
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          bundle.targetCameraPos.z,
          8,
          dt,
        );
        controls.target.x = THREE.MathUtils.damp(controls.target.x, bundle.targetLookAt.x, 8, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, bundle.targetLookAt.y, 8, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, bundle.targetLookAt.z, 8, dt);

        if (camera.position.distanceTo(bundle.targetCameraPos) < 0.015) {
          camera.position.copy(bundle.targetCameraPos);
          controls.target.copy(bundle.targetLookAt);
          bundle.targetCameraPos = null;
        } else {
          keepAnimating = true;
        }
      }

      // 3. Apply motion loop if motion sign & animate is enabled
      const hasMotion = Boolean(bundle.activePose.motion && bundle.activePose.motion !== "none");
      if (bundle.activeAnimate && hasMotion) {
        const elapsed = (now - bundle.motionStartMs) / 1000;
        applyMotionOffset(
          bundle.primaryRig.root,
          bundle.activePose.motion,
          elapsed,
          isTwoHands ? bundle.secondaryRig.root : null,
          bundle.activePose,
          bundle.activeShowBodyZone,
        );
        keepAnimating = true;
      } else {
        applyDualHandPlacement(
          bundle.primaryRig.root,
          bundle.secondaryRig.root,
          bundle.activePose,
          bundle.activeShowBodyZone,
        );
      }

      if (controls.update()) {
        keepAnimating = true;
      }

      if (bundle.needsRender || keepAnimating) {
        renderer.render(scene, camera);
        bundle.needsRender = false;
      }

      if (isSoftGl) {
        timerId = window.setTimeout(tick, keepAnimating ? 34 : 90);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (isSoftGl) {
      timerId = window.setTimeout(tick, 16);
    } else {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      bundleRef.current = null;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
      resizeObserver.disconnect();
      controls.removeEventListener("start", onControlStart);
      controls.removeEventListener("change", onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);

      for (const d of bundle.cueDisposables) d.dispose();
      for (const d of bundle.rigDisposables) d.dispose();
      for (const d of primaryMats.disposables) d.dispose();
      for (const d of secondaryMats.disposables) d.dispose();
      envRT.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
    // Intentionally mount WebGL context once per component instance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update pose, body cues, motion guide, and auto camera preset smoothly
  useEffect(() => {
    const bundle = bundleRef.current;
    if (!bundle) return;

    bundle.targetKinematics = kinematics;
    bundle.targetSecondaryKinematics = secondaryKinematics;
    bundle.activePose = pose;
    bundle.activeAnimate = animate;
    bundle.activeShowBodyZone = showBodyZone;
    bundle.motionStartMs = performance.now();

    const isTwoHands =
      Boolean(pose.secondaryPose) || Boolean(showBodyZone && pose.bodyZone === "two-hands");
    bundle.secondaryRig.root.visible = isTwoHands;

    // Rebuild cue meshes cleanly
    while (bundle.cueGroup.children.length > 0) {
      bundle.cueGroup.remove(bundle.cueGroup.children[0]);
    }
    for (const d of bundle.cueDisposables) d.dispose();
    bundle.cueDisposables = [];

    if (showBodyZone && pose.bodyZone && pose.bodyZone !== "neutral" && pose.bodyZone !== "two-hands") {
      const bz = buildBodyZoneCue(pose.bodyZone, bundle.cueDisposables);
      if (bz) bundle.cueGroup.add(bz);
    }
    if (pose.motion && pose.motion !== "none") {
      const mg = buildMotionGuideMesh(pose.motion, bundle.cueDisposables);
      if (mg) bundle.cueGroup.add(mg);
    }

    // Reset preset to "auto" on pose change so user always gets best clear initial angle
    setAnglePreset("auto");
    const camPreset = resolveCameraForPose(pose, "auto", signId);
    const dist = isTwoHands ? camPreset.distance * 1.18 : camPreset.distance;
    const lookX = isTwoHands ? (pose.secondaryPose ? -0.1 : -0.22) : 0;
    const lookY = 0.25;
    const sinP = Math.sin(camPreset.polar);
    bundle.targetLookAt.set(lookX, lookY, 0);
    bundle.targetCameraPos = new THREE.Vector3(
      lookX + dist * sinP * Math.sin(camPreset.azimuth),
      lookY + dist * Math.cos(camPreset.polar),
      dist * sinP * Math.cos(camPreset.azimuth),
    );
    bundle.needsRender = true;
  }, [kinematics, secondaryKinematics, pose, signId, animate, replayNonce, showBodyZone]);

  const handleSelectAngle = (preset: CameraAngleKey) => {
    setAnglePreset(preset);
    const bundle = bundleRef.current;
    if (!bundle) return;

    const isTwoHands =
      Boolean(pose.secondaryPose) || Boolean(showBodyZone && pose.bodyZone === "two-hands");
    const camPreset = resolveCameraForPose(pose, preset, signId);
    const dist = isTwoHands ? camPreset.distance * 1.18 : camPreset.distance;
    const lookX = isTwoHands ? (pose.secondaryPose ? -0.1 : -0.22) : 0;
    const lookY = 0.25;
    const sinP = Math.sin(camPreset.polar);

    bundle.targetLookAt.set(lookX, lookY, 0);
    bundle.targetCameraPos = new THREE.Vector3(
      lookX + dist * sinP * Math.sin(camPreset.azimuth),
      lookY + dist * Math.cos(camPreset.polar),
      dist * sinP * Math.cos(camPreset.azimuth),
    );
    bundle.needsRender = true;
  };

  const zone = pose.bodyZone ?? "neutral";
  const showZoneCaption = (showBodyZone && zone !== "neutral") || Boolean(pose.secondaryPose);

  return (
    <div className={cn("flex w-full flex-col items-center select-none", className)}>
      {/* 3D Canvas Stage (no backdrop-filter overlays over WebGL!) */}
      <div className="relative h-56 w-full max-w-[300px]">
        {contextLost ? (
          <div className="flex h-full w-full items-center justify-center">
            <SignHandThumbnail
              pose={pose}
              signId={signId}
              size="md"
              showBodyZone={showBodyZone}
            />
          </div>
        ) : (
          <div
            ref={mountRef}
            className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
            aria-label="نموذج ثلاثي الأبعاد تفاعلي لليد بلغة الإشارة"
          />
        )}
      </div>

      {/* Clean Camera Angle Controls + Spatial Context Below Canvas */}
      <div className="mt-1 flex flex-wrap items-center justify-center gap-1.5 px-2">
        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
          <Rotate3d className="size-3" aria-hidden="true" />
          <span>اسحب للتدوير:</span>
        </span>
        <div className="inline-flex items-center gap-1 rounded-lg bg-muted/80 p-0.5">
          {ANGLE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => handleSelectAngle(opt.id)}
              className={cn(
                "h-6 rounded-md px-2 text-[10px] font-semibold transition",
                anglePreset === opt.id
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {showZoneCaption && (
        <p className="mt-1.5 text-[11px] font-semibold text-primary">
          الموضع: {ZONE_LABELS_AR[zone]}
        </p>
      )}
    </div>
  );
}

// ============================================================================
// PUBLIC COMPONENT
// ============================================================================

export function SignHandFigure({
  pose,
  signId,
  size = "lg",
  animate = false,
  replayNonce,
  showBodyZone = true,
  interactive,
  className,
}: SignHandFigureProps) {
  const isInteractive = interactive ?? size === "lg";

  if (!isInteractive && size !== "lg") {
    return (
      <SignHandThumbnail
        pose={pose}
        signId={signId}
        size={size}
        showBodyZone={showBodyZone}
        className={className}
      />
    );
  }

  return (
    <SignHandInteractive3D
      pose={pose}
      signId={signId}
      animate={animate}
      replayNonce={replayNonce}
      showBodyZone={showBodyZone}
      className={className}
    />
  );
}
