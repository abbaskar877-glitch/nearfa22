import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Pause, Play, RotateCcw, Gauge, Eye } from "lucide-react";
import type { HandPose } from "../lib/signLanguages/types";
import {
  detectSoftwareWebGL,
  resolveHandKinematics,
  type HandKinematics,
} from "../lib/signHandRig3d";
import {
  buildChoreographyPathMesh,
  buildFullBodySignerRig,
  deriveChoreographyFromHandPose,
  resolveLeftHandKinematicsForSign,
  updateFullBodyAvatar,
  type FullBodyAvatarRig,
  type FullBodyChoreography,
} from "../lib/signAvatarRig3d";

type AvatarCameraPreset = "front" | "threeQuarter" | "side";

const AVATAR_CAMERA_PRESETS: Record<
  AvatarCameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  front: { pos: [0, 0.34, 2.95], target: [0, 0.24, 0] },
  threeQuarter: { pos: [1.45, 0.42, 2.65], target: [0, 0.24, 0] },
  side: { pos: [2.45, 0.36, 1.45], target: [0, 0.24, 0] },
};

export interface SignAvatar3DProps {
  pose: HandPose;
  choreography?: FullBodyChoreography;
  /** Optional controlled step phase: null = animated loop, 0 = Start, 0.5 = Motion, 1 = Finish */
  stepPhase?: number | null;
  onSelectStep?: (phase: number | null) => void;
  /** Optional controlled playing flag */
  playing?: boolean;
  onTogglePlay?: () => void;
  /** Optional controlled slow-motion flag */
  slowMode?: boolean;
  onToggleSlow?: () => void;
  /** Increment to restart current sign from phase 0 */
  replayNonce?: number;
  /** Compact height variant for lessons/speller */
  compact?: boolean;
  /** Hide playback bar (e.g. inside live quiz or minimal view) */
  minimal?: boolean;
  /** Optional live gloss/caption badge shown above controls (e.g. active word in a conversation) */
  liveCaption?: { gloss: string; ar: string } | null;
  className?: string;
}

export const SignAvatar3D: React.FC<SignAvatar3DProps> = ({
  pose,
  choreography,
  stepPhase,
  onSelectStep,
  playing,
  onTogglePlay,
  slowMode,
  onToggleSlow,
  replayNonce = 0,
  compact = false,
  minimal = false,
  liveCaption = null,
  className = "",
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const [internalPlaying, setInternalPlaying] = useState(true);
  const [internalSlow, setInternalSlow] = useState(false);
  const [internalStep, setInternalStep] = useState<number | null>(null);
  const [cameraPreset, setCameraPreset] = useState<AvatarCameraPreset>("front");
  const [showPath, setShowPath] = useState(true);
  const [webglFailed, setWebglFailed] = useState(false);

  const isPlaying = playing ?? internalPlaying;
  const isSlow = slowMode ?? internalSlow;
  const activeStep = stepPhase !== undefined ? stepPhase : internalStep;

  const resolvedChoreography = useMemo(
    () => choreography ?? deriveChoreographyFromHandPose(pose),
    [choreography, pose],
  );

  const rightKinematics = useMemo(() => resolveHandKinematics(pose, "right"), [pose]);
  const leftKinematics = useMemo(
    () => resolveLeftHandKinematicsForSign(pose, resolvedChoreography),
    [pose, resolvedChoreography],
  );

  // Refs synced to animation loop without tearing down WebGL context
  const stateRef = useRef<{
    pose: HandPose;
    choreography: FullBodyChoreography;
    rightKinematics: HandKinematics;
    leftKinematics: HandKinematics;
    isPlaying: boolean;
    isSlow: boolean;
    activeStep: number | null;
    showPath: boolean;
    motionTimeSec: number;
    cameraGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null;
  }>({
    pose,
    choreography: resolvedChoreography,
    rightKinematics,
    leftKinematics,
    isPlaying,
    isSlow,
    activeStep,
    showPath,
    motionTimeSec: 0,
    cameraGoal: null,
  });

  const pathGroupRef = useRef<THREE.Group | null>(null);
  const pathDisposablesRef = useRef<{ dispose: () => void }[]>([]);
  const sceneRef = useRef<THREE.Scene | null>(null);

  useEffect(() => {
    stateRef.current.pose = pose;
    stateRef.current.choreography = resolvedChoreography;
    stateRef.current.rightKinematics = rightKinematics;
    stateRef.current.leftKinematics = leftKinematics;
    stateRef.current.motionTimeSec = 0;
  }, [pose, resolvedChoreography, rightKinematics, leftKinematics, replayNonce]);

  useEffect(() => {
    stateRef.current.isPlaying = isPlaying;
    stateRef.current.isSlow = isSlow;
    stateRef.current.activeStep = activeStep;
    stateRef.current.showPath = showPath;
  }, [isPlaying, isSlow, activeStep, showPath]);

  // Rebuild 3D motion path arc whenever choreography or showPath changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (pathGroupRef.current) {
      scene.remove(pathGroupRef.current);
      pathGroupRef.current = null;
    }
    for (const d of pathDisposablesRef.current) d.dispose();
    pathDisposablesRef.current = [];

    if (showPath) {
      const nextDisposables: { dispose: () => void }[] = [];
      const arc = buildChoreographyPathMesh(resolvedChoreography, nextDisposables);
      if (arc) {
        scene.add(arc);
        pathGroupRef.current = arc;
        pathDisposablesRef.current = nextDisposables;
      }
    }
  }, [resolvedChoreography, showPath]);

  // Trigger camera transition on preset button click
  const handleCameraPreset = (preset: AvatarCameraPreset) => {
    setCameraPreset(preset);
    const p = AVATAR_CAMERA_PRESETS[preset];
    stateRef.current.cameraGoal = {
      pos: new THREE.Vector3(...p.pos),
      target: new THREE.Vector3(...p.target),
    };
  };

  // Mount Three.js Studio Scene once
  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const isSoftGl = detectSoftwareWebGL(renderer.getContext());
    renderer.setPixelRatio(isSoftGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.touchAction = "none";

    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Soft studio lighting via PMREM RoomEnvironment + balanced 3-point rig
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x334155, 0.84);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.45);
    keyLight.position.set(2.2, 3.1, 3.6);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.72);
    fillLight.position.set(-2.6, 1.6, 2.4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.62);
    rimLight.position.set(0.0, 2.5, -2.8);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 40);
    camera.position.set(...AVATAR_CAMERA_PRESETS.front.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 2.25;
    controls.maxDistance = 4.9;
    controls.minPolarAngle = 0.82;
    controls.maxPolarAngle = 1.95;
    controls.target.set(...AVATAR_CAMERA_PRESETS.front.target);
    controls.update();

    const onControlStart = () => {
      stateRef.current.cameraGoal = null;
    };
    controls.addEventListener("start", onControlStart);

    // Build Full-Body Human Signer Rig
    const avatar: FullBodyAvatarRig = buildFullBodySignerRig();
    scene.add(avatar.root);

    // Initial motion path arc
    if (stateRef.current.showPath) {
      const initPathDisposables: { dispose: () => void }[] = [];
      const arc = buildChoreographyPathMesh(stateRef.current.choreography, initPathDisposables);
      if (arc) {
        scene.add(arc);
        pathGroupRef.current = arc;
        pathDisposablesRef.current = initPathDisposables;
      }
    }

    const syncSize = () => {
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    syncSize();

    const ro = new ResizeObserver(syncSize);
    ro.observe(host);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastTime = performance.now();
    let clockSec = 0;

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      clockSec += rawDt;

      const st = stateRef.current;
      if (st.isPlaying && st.activeStep === null) {
        st.motionTimeSec += rawDt * (st.isSlow ? 0.45 : 1.0);
      }

      if (st.cameraGoal) {
        const lerpAlpha = 1 - Math.exp(-8 * rawDt);
        camera.position.lerp(st.cameraGoal.pos, lerpAlpha);
        controls.target.lerp(st.cameraGoal.target, lerpAlpha);
        if (camera.position.distanceTo(st.cameraGoal.pos) < 0.02) {
          st.cameraGoal = null;
        }
      }

      updateFullBodyAvatar(avatar, {
        pose: st.pose,
        choreography: st.choreography,
        clockSec,
        motionTimeSec: st.motionTimeSec,
        dt: rawDt,
        lockedPhase: st.activeStep,
        rightKinematics: st.rightKinematics,
        leftKinematics: st.leftKinematics,
      });

      controls.update();
      renderer.render(scene, camera);

      if (isSoftGl) {
        timerId = window.setTimeout(tick, 45);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      ro.disconnect();
      controls.removeEventListener("start", onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);

      if (pathGroupRef.current) {
        scene.remove(pathGroupRef.current);
        pathGroupRef.current = null;
      }
      for (const d of pathDisposablesRef.current) d.dispose();
      pathDisposablesRef.current = [];

      for (const d of avatar.disposables) d.dispose();
      envRT.dispose();
      renderer.dispose();
      sceneRef.current = null;
    };
  }, []);

  const handleTogglePlay = () => {
    if (activeStep !== null) {
      if (onSelectStep) onSelectStep(null);
      else setInternalStep(null);
      if (!isPlaying) {
        if (onTogglePlay) onTogglePlay();
        else setInternalPlaying(true);
      }
      return;
    }
    if (onTogglePlay) onTogglePlay();
    else setInternalPlaying((p) => !p);
  };

  const handleReplay = () => {
    stateRef.current.motionTimeSec = 0;
    if (onSelectStep) onSelectStep(null);
    else setInternalStep(null);
    if (!isPlaying) {
      if (onTogglePlay) onTogglePlay();
      else setInternalPlaying(true);
    }
  };

  const handleToggleSlow = () => {
    if (onToggleSlow) onToggleSlow();
    else setInternalSlow((s) => !s);
  };

  const handleStep = (phase: number | null) => {
    if (onSelectStep) onSelectStep(phase);
    else setInternalStep(phase);
  };

  const stageHeightClass = compact
    ? "h-[285px] sm:h-[325px]"
    : "h-[350px] sm:h-[405px]";

  return (
    <div className={`w-full overflow-hidden rounded-2xl border border-border bg-card ${className}`}>
      {/* Studio Viewport */}
      <div
        className={`relative w-full ${stageHeightClass} bg-[radial-gradient(ellipse_at_50%_38%,#1e2e44_0%,#111b2a_65%,#0b121e_100%)]`}
      >
        {webglFailed ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-slate-300">
            <p className="text-sm font-semibold">تعذر تشغيل العرض ثلاثي الأبعاد على هذا المتصفح</p>
            <p className="text-xs text-slate-400">
              يمكنك قراءة خطوات الحركة الثلاث بالأسفل أو التبديل إلى عرض اليد.
            </p>
          </div>
        ) : (
          <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
        )}

        {/* Top-left camera angle switcher */}
        <div className="pointer-events-auto absolute top-2.5 left-2.5 flex items-center gap-1 rounded-xl bg-slate-950/80 p-1 text-[11px] font-medium text-slate-200 border border-slate-700/70">
          {(
            [
              ["front", "أمام"],
              ["threeQuarter", "مائل"],
              ["side", "جانب"],
            ] as [AvatarCameraPreset, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => handleCameraPreset(id)}
              className={`rounded-lg px-2 py-1 transition whitespace-nowrap ${
                cameraPreset === id
                  ? "bg-primary text-primary-foreground"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Top-right motion path toggle */}
        <button
          type="button"
          onClick={() => setShowPath((v) => !v)}
          title="إظهار أو إخفاء مسار حركة اليد"
          className={`pointer-events-auto absolute top-2.5 right-2.5 flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition whitespace-nowrap ${
            showPath
              ? "border-sky-500/50 bg-slate-950/85 text-sky-300"
              : "border-slate-700/70 bg-slate-950/80 text-slate-400 hover:text-slate-200"
          }`}
        >
          <Eye className="h-3.5 w-3.5" />
          <span>مسار الحركة</span>
        </button>

        {/* Live conversation gloss overlay (only during active multi-sign conversation playback) */}
        {liveCaption && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-center">
            <div className="rounded-xl border border-slate-700/80 bg-slate-950/90 px-4 py-2 text-center shadow-lg">
              <div className="text-sm font-bold text-white">{liveCaption.ar}</div>
              <div className="text-[11px] font-medium tracking-wide text-sky-300" dir="ltr">
                {liveCaption.gloss}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Expression & Playback Controls Bar */}
      {!minimal && (
        <div className="border-t border-border bg-card px-3.5 py-3 space-y-2.5">
          {/* Non-manual facial cue metadata line (clean unboxed text) */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              <strong className="font-semibold text-foreground">تعبير الوجه والرأس:</strong>{" "}
              {resolvedChoreography.expressionLabelAr}
            </span>
            <span className="text-[11px]">اسحب للتدوير 360°</span>
          </div>

          {/* Interactive playback & 3-phase frame lock controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition hover:opacity-90 whitespace-nowrap"
              >
                {isPlaying && activeStep === null ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>إيقاف</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>تشغيل</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReplay}
                className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/50 px-2.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-muted whitespace-nowrap"
                title="إعادة الحركة من البداية"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إعادة</span>
              </button>

              <button
                type="button"
                onClick={handleToggleSlow}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium transition whitespace-nowrap ${
                  isSlow
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-muted/50 text-foreground hover:bg-muted"
                }`}
              >
                <Gauge className="h-3.5 w-3.5" />
                <span>{isSlow ? "بطيء 0.5x" : "سرعة عادية"}</span>
              </button>
            </div>

            {/* 3-Step Frame Scrubber */}
            <div className="flex items-center gap-1 rounded-xl border border-border bg-muted/40 p-0.5 text-[11px]">
              {(
                [
                  [null, "تلقائي"],
                  [0, "1. بداية"],
                  [0.5, "2. حركة"],
                  [1, "3. نهاية"],
                ] as [number | null, string][]
              ).map(([phase, label]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => handleStep(phase)}
                  className={`rounded-lg px-2 py-1 font-medium transition whitespace-nowrap ${
                    activeStep === phase
                      ? "bg-card text-foreground shadow-sm border border-border/60"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
