import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  AlertTriangle,
  ArrowRight,
  Beaker,
  CheckCircle2,
  Circle,
  Clock,
  Download,
  Eye,
  FlaskConical,
  Glasses,
  HelpCircle,
  Info,
  Keyboard,
  ListChecks,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Target,
  Thermometer,
  Trophy,
  Wrench,
  X,
  Box,
} from "lucide-react";
import { toast } from "sonner";
import { LAB_EXPERIMENTS, STATION_BY_ID } from "./experiments";
import { LAB_ROOMS, ROOM_BY_ID } from "./rooms";
import { LabRoom, LabStations, LabSamples } from "./Room";
import { SAMPLES_BY_ROOM, SAMPLE_BY_ID, type LabSample } from "./samples";
import { StationSimulator } from "./simulators";
import { InteractiveSteps } from "./StepVisuals";
import { VRStereoRenderer } from "./VRStereo";
import { playerRig, resetVrLook } from "./playerRig";
import { preloadLab } from "./preload";
import { LabErrorBoundary } from "./LabErrorBoundary";
import { LabEnvironment } from "./LabEnvironment";
import { useLabStore, type RoomId, type StationId } from "@/lib/virtual-lab-3d/lab-store";

const PLAYER_BOUNDS = { minX: -5.65, maxX: 5.65, minZ: -3.55, maxZ: 4.45 };
const PLAYER_RADIUS = 0.3;
const OBSTACLES = [
  { minX: -6.4, maxX: 6.4, minZ: -5.2, maxZ: -3.95 }, // back bench
  { minX: -7.2, maxX: -5.98, minZ: -2.5, maxZ: 2.5 }, // left bench
  { minX: 5.98, maxX: 7.2, minZ: -2.5, maxZ: 2.5 }, // right bench
  { minX: -1.75, maxX: 1.75, minZ: -0.15, maxZ: 1.35 }, // center island
];

// Floor-standing equipment placed against the front wall in each room.
const ROOM_OBSTACLES: Record<RoomId, { minX: number; maxX: number; minZ: number; maxZ: number }[]> = {
  chemistry: [
    { minX: -3.35, maxX: -1.45, minZ: 3.9, maxZ: 5.2 }, // fume hood
    { minX: 2.75, maxX: 3.9, minZ: 4.2, maxZ: 5.2 }, // waste station
  ],
  molecular: [
    { minX: -3.1, maxX: -1.3, minZ: 3.9, maxZ: 5.2 }, // biosafety cabinet
    { minX: 2.5, maxX: 3.5, minZ: 3.9, maxZ: 5.2 }, // shaker incubator
    { minX: 2.75, maxX: 3.9, minZ: 4.2, maxZ: 5.2 }, // waste station
  ],
  microbiology: [
    { minX: -5.55, maxX: -3.8, minZ: 3.9, maxZ: 5.2 }, // biosafety cabinet
    { minX: -3.05, maxX: -2.05, minZ: 3.9, maxZ: 5.2 }, // shaker incubator
    { minX: 2.8, maxX: 3.95, minZ: 3.85, maxZ: 5.2 }, // autoclave
    { minX: 2.75, maxX: 3.9, minZ: 4.2, maxZ: 5.2 }, // waste station
  ],
};

function hitsObstacle(x: number, z: number, room: RoomId) {
  for (const r of [...OBSTACLES, ...(ROOM_OBSTACLES[room] ?? [])]) {
    if (
      x > r.minX - PLAYER_RADIUS &&
      x < r.maxX + PLAYER_RADIUS &&
      z > r.minZ - PLAYER_RADIUS &&
      z < r.maxZ + PLAYER_RADIUS
    ) {
      return true;
    }
  }
  return false;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

interface FocusView {
  cam: [number, number, number];
  look: [number, number, number];
  fov: number;
}

/** Close-up camera pose for a station so interacting zooms the camera onto the
 *  real 3D equipment instead of covering it with a flat page. */
function stationFocusView(exp: { position: [number, number, number]; goal?: string }): FocusView {
  const [sx, , sz] = exp.position;
  const look: [number, number, number] = [sx, 1.3, sz];
  if (sz < -3.5) return { cam: [sx, 1.42, sz + 1.72], look, fov: 42 };
  if (sx < -5.5) return { cam: [sx + 1.85, 1.42, sz], look, fov: 42 };
  if (sx > 5.5) return { cam: [sx - 1.85, 1.42, sz], look, fov: 42 };
  return { cam: [sx, 1.5, sz + 1.95], look, fov: 44 };
}

function sampleFocusView(sample: LabSample): FocusView {
  const [sx, , sz] = sample.position;
  const look: [number, number, number] = [sx, 1.16, sz];
  if (sz < -3.5) return { cam: [sx, 1.36, sz + 1.4], look, fov: 36 };
  if (sx < -5.5) return { cam: [sx + 1.5, 1.36, sz], look, fov: 36 };
  if (sx > 5.5) return { cam: [sx - 1.5, 1.36, sz], look, fov: 36 };
  return { cam: [sx, 1.42, sz + 1.5], look, fov: 38 };
}

const _lookMat = new THREE.Matrix4();
const _up = new THREE.Vector3(0, 1, 0);
function setLookQuat(camPos: THREE.Vector3, lookAt: THREE.Vector3, out: THREE.Quaternion) {
  _lookMat.lookAt(camPos, lookAt, _up);
  out.setFromRotationMatrix(_lookMat);
}

function Player({
  room,
  onInteract,
  onSampleInteract,
  onToggleHelp,
}: {
  room: RoomId;
  onInteract: (id: StationId) => void;
  onSampleInteract: (id: string) => void;
  onToggleHelp: () => void;
}) {
  const { camera, gl } = useThree();
  const pos = useRef(new THREE.Vector3(0, 1.62, 4.1));
  const yaw = useRef(0);
  const pitch = useRef(0);
  const smooth = useRef({
    pos: new THREE.Vector3(0, 1.62, 4.1),
    quat: new THREE.Quaternion(),
    fov: 70,
    ready: false,
  });
  const tmpPos = useRef(new THREE.Vector3());
  const tmpQuat = useRef(new THREE.Quaternion());
  const tmpEuler = useRef(new THREE.Euler(0, 0, 0, "YXZ"));
  const tmpLook = useRef(new THREE.Vector3());
  const tmpCam = useRef(new THREE.Vector3());
  const tmpQuat2 = useRef(new THREE.Quaternion());

  // Each room has its own benches; start every room visit from the door.
  useEffect(() => {
    pos.current.set(0, 1.62, 4.1);
    yaw.current = 0;
    pitch.current = 0;
    smooth.current.ready = false;
    playerRig.x = 0;
    playerRig.y = 1.62;
    playerRig.z = 4.1;
    playerRig.yaw = 0;
    playerRig.pitch = 0;
    resetVrLook();
  }, [room]);
  const keys = useRef<Record<string, boolean>>({});
  const interactRef = useRef(onInteract);
  const sampleInteractRef = useRef(onSampleInteract);
  const helpRef = useRef(onToggleHelp);
  interactRef.current = onInteract;
  sampleInteractRef.current = onSampleInteract;
  helpRef.current = onToggleHelp;

  // keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const st = useLabStore.getState();
      if (st.panelId || st.sampleId || st.vrMode) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      keys.current[e.code] = true;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (e.code === "KeyE" && st.manager.locked) {
        if (st.hoveredId) interactRef.current(st.hoveredId);
        else if (st.hoveredSampleId) sampleInteractRef.current(st.hoveredSampleId);
      }
      if (e.code === "KeyK") {
        helpRef.current();
      }
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false;
    };
    const blur = () => {
      keys.current = {};
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  // mouse look while pointer is locked
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== gl.domElement) return;
      yaw.current -= e.movementX * 0.0022;
      pitch.current = clamp(pitch.current - e.movementY * 0.002, -1.2, 1.2);
    };
    document.addEventListener("mousemove", onMove);
    return () => document.removeEventListener("mousemove", onMove);
  }, [gl]);

  // touch look (no pointer lock needed)
  useEffect(() => {
    const el = gl.domElement;
    let last: { x: number; y: number } | null = null;
    const onStart = (e: TouchEvent) => {
      const state = useLabStore.getState();
      if (e.touches.length !== 1 || state.panelId || state.sampleId || state.samplesOpen || state.vrMode) {
        last = null;
        return;
      }
      last = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onMove = (e: TouchEvent) => {
      if (!last || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - last.x;
      const dy = t.clientY - last.y;
      last = { x: t.clientX, y: t.clientY };
      if (Math.abs(dx) + Math.abs(dy) < 1.5) return;
      yaw.current -= dx * 0.006;
      pitch.current = clamp(pitch.current - dy * 0.005, -1.1, 1.1);
      if (e.cancelable) e.preventDefault();
    };
    const onEnd = () => {
      last = null;
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchmove", onMove, { passive: false });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    return () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchmove", onMove);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const st = useLabStore.getState();
    const vr = st.vrMode;
    const canMove = st.manager.locked && !st.panelId && !st.sampleId && !st.samplesOpen && !vr;

    if (canMove) {
      const k = keys.current;
      let f = 0;
      let s = 0;
      if (k.KeyW || k.ArrowUp) f += 1;
      if (k.KeyS || k.ArrowDown) f -= 1;
      if (k.KeyA || k.ArrowLeft) s -= 1;
      if (k.KeyD || k.ArrowRight) s += 1;
      if (f !== 0 || s !== 0) {
        const len = Math.hypot(f, s) || 1;
        f /= len;
        s /= len;
        const speed = (k.ShiftLeft || k.ShiftRight ? 4.4 : 2.8) * dt;
        const sin = Math.sin(yaw.current);
        const cos = Math.cos(yaw.current);
        const fx = -sin;
        const fz = -cos;
        const rx = cos;
        const rz = -sin;
        let nx = pos.current.x + (fx * f + rx * s) * speed;
        let nz = pos.current.z + (fz * f + rz * s) * speed;
        nx = clamp(nx, PLAYER_BOUNDS.minX, PLAYER_BOUNDS.maxX);
        nz = clamp(nz, PLAYER_BOUNDS.minZ, PLAYER_BOUNDS.maxZ);
        if (!hitsObstacle(nx, pos.current.z, room)) pos.current.x = nx;
        if (!hitsObstacle(pos.current.x, nz, room)) pos.current.z = nz;
      }
    }

    // Nearest station in front of the player (uses the player's own view even
    // while the camera is zoomed onto something else).
    let best: StationId | null = null;
    let bestExp: (typeof LAB_EXPERIMENTS)[number] | null = null;
    let bestScore = -Infinity;
    let bestDist = Infinity;
    let bestDot = 0;
    const fx = -Math.sin(yaw.current);
    const fz = -Math.cos(yaw.current);
    for (const exp of LAB_EXPERIMENTS) {
      if (exp.room !== st.room) continue;
      const dx = exp.anchor[0] - pos.current.x;
      const dz = exp.anchor[1] - pos.current.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 3.6) continue;
      const dot = (dx * fx + dz * fz) / (dist || 1);
      if (dot > 0.4) {
        const sc = dot - dist * 0.06;
        if (sc > bestScore) {
          bestScore = sc;
          best = exp.id;
          bestExp = exp;
          bestDist = dist;
          bestDot = dot;
        }
      }
    }

    // Nearest registered sample in front of the player.
    let bestSample: LabSample | null = null;
    let bestSampleScore = -Infinity;
    let bestSampleDist = Infinity;
    let bestSampleDot = 0;
    for (const sample of SAMPLES_BY_ROOM[st.room] ?? []) {
      const dx = sample.anchor[0] - pos.current.x;
      const dz = sample.anchor[1] - pos.current.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 3.0) continue;
      const dot = (dx * fx + dz * fz) / (dist || 1);
      if (dot > 0.32) {
        const sc = dot - dist * 0.08;
        if (sc > bestSampleScore) {
          bestSampleScore = sc;
          bestSample = sample;
          bestSampleDist = dist;
          bestSampleDot = dot;
        }
      }
    }
    const shownSample = best ? null : bestSample?.id ?? null;
    if (st.hoveredId !== best) st.setHoveredId(best);
    if (st.hoveredSampleId !== shownSample) st.setHoveredSampleId(shownSample);

    // Publish the base walking pose for the VR renderer.
    playerRig.x = pos.current.x;
    playerRig.y = 1.62;
    playerRig.z = pos.current.z;
    playerRig.yaw = yaw.current;
    playerRig.pitch = pitch.current;
    if (vr) return;

    // Default (walking) camera target.
    let targetFov = 70;
    tmpPos.current.set(pos.current.x, 1.62, pos.current.z);
    tmpEuler.current.set(pitch.current, yaw.current, 0, "YXZ");
    tmpQuat.current.setFromEuler(tmpEuler.current);

    const openedStation = st.panelId ? STATION_BY_ID[st.panelId] : null;
    const openedSample = st.sampleId ? SAMPLE_BY_ID[st.sampleId] : null;
    const focusing = Boolean(
      (openedStation && openedStation.room === room) || (openedSample && openedSample.room === room),
    );

    if (openedStation && openedStation.room === room) {
      // Zoom the real 3D camera onto the equipment while its panel is open.
      const fv = stationFocusView(openedStation);
      tmpPos.current.set(fv.cam[0], fv.cam[1], fv.cam[2]);
      tmpLook.current.set(fv.look[0], fv.look[1], fv.look[2]);
      setLookQuat(tmpPos.current, tmpLook.current, tmpQuat.current);
      targetFov = fv.fov;
    } else if (openedSample && openedSample.room === room) {
      const fv = sampleFocusView(openedSample);
      tmpPos.current.set(fv.cam[0], fv.cam[1], fv.cam[2]);
      tmpLook.current.set(fv.look[0], fv.look[1], fv.look[2]);
      setLookQuat(tmpPos.current, tmpLook.current, tmpQuat.current);
      targetFov = fv.fov;
    } else if (!st.samplesOpen) {
      // Auto-zoom as the player walks toward a station (or sample) and faces it.
      if (bestExp && bestExp.room === room) {
        const facing = clamp((bestDot - 0.4) / 0.45, 0, 1);
        const near = clamp((3.2 - bestDist) / 1.3, 0, 1) * facing;
        if (near > 0.02) {
          const fv = stationFocusView(bestExp);
          tmpPos.current.lerp(tmpCam.current.set(fv.cam[0], fv.cam[1], fv.cam[2]), near * 0.62);
          tmpLook.current.set(bestExp.position[0], 1.28, bestExp.position[2]);
          setLookQuat(tmpPos.current, tmpLook.current, tmpQuat2.current);
          tmpQuat.current.slerp(tmpQuat2.current, near * 0.85);
          targetFov = 70 - near * 20;
        }
      } else if (bestSample) {
        const facing = clamp((bestSampleDot - 0.32) / 0.45, 0, 1);
        const near = clamp((2.9 - bestSampleDist) / 1.2, 0, 1) * facing;
        if (near > 0.02) {
          const fv = sampleFocusView(bestSample);
          tmpPos.current.lerp(tmpCam.current.set(fv.cam[0], fv.cam[1], fv.cam[2]), near * 0.55);
          tmpLook.current.set(bestSample.position[0], 1.16, bestSample.position[2]);
          setLookQuat(tmpPos.current, tmpLook.current, tmpQuat2.current);
          tmpQuat.current.slerp(tmpQuat2.current, near * 0.8);
          targetFov = 70 - near * 16;
        }
      }
    }

    const sm = smooth.current;
    if (!sm.ready) {
      sm.pos.copy(camera.position);
      sm.quat.copy(camera.quaternion);
      sm.fov = (camera as THREE.PerspectiveCamera).fov || 70;
      sm.ready = true;
    }
    const ease = 1 - Math.exp(-dt * (focusing ? 5.2 : 16));
    sm.pos.lerp(tmpPos.current, ease);
    sm.quat.slerp(tmpQuat.current, ease);
    sm.fov += (targetFov - sm.fov) * ease;
    camera.position.copy(sm.pos);
    camera.quaternion.copy(sm.quat);
    const pc = camera as THREE.PerspectiveCamera;
    if (Math.abs(pc.fov - sm.fov) > 0.02) {
      pc.fov = sm.fov;
      pc.updateProjectionMatrix();
    }
  });

  return null;
}

// ═══════════════════════════════════════════════════════════════════════════
//  HUD HELPERS
// ═══════════════════════════════════════════════════════════════════════════

function Fa({ n }: { n: number }) {
  return <>{String(n).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)])}</>;
}

function KeyCap({ children }: { children: ReactNode }) {
  return (
    <span
      dir="ltr"
      className="inline-flex min-w-7 items-center justify-center rounded-lg border border-white/20 bg-white/10 px-2 py-1 font-mono text-[11px] font-bold text-white"
    >
      {children}
    </span>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  MAIN
// ═══════════════════════════════════════════════════════════════════════════

export default function Lab3D() {
  const hoveredId = useLabStore((s) => s.hoveredId);
  const hoveredSampleId = useLabStore((s) => s.hoveredSampleId);
  const panelId = useLabStore((s) => s.panelId);
  const sampleId = useLabStore((s) => s.sampleId);
  const samplesOpen = useLabStore((s) => s.samplesOpen);
  const vrMode = useLabStore((s) => s.vrMode);
  const locked = useLabStore((s) => s.manager.locked);
  const progress = useLabStore((s) => s.progress);
  const room = useLabStore((s) => s.room);
  const setRoom = useLabStore((s) => s.setRoom);
  const setPanelId = useLabStore((s) => s.setPanelId);
  const setSampleId = useLabStore((s) => s.setSampleId);
  const setSamplesOpen = useLabStore((s) => s.setSamplesOpen);
  const setVrMode = useLabStore((s) => s.setVrMode);
  const setLocked = useLabStore((s) => s.setLocked);
  const completeStation = useLabStore((s) => s.completeStation);
  const resetProgress = useLabStore((s) => s.resetProgress);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const vrRef = useRef<HTMLDivElement | null>(null);
  const helpRef = useRef(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [gyroReady, setGyroReady] = useState(false);
  const [introOpen, setIntroOpen] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [tasksOpen, setTasksOpen] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true,
  );

  // ── preload gate: files are downloaded before the 3D environment starts ──
  const [phase, setPhase] = useState<"loading" | "ready" | "error">("loading");
  const [loadPercent, setLoadPercent] = useState(0);
  const [loadLabel, setLoadLabel] = useState("در حال آماده‌سازی…");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setPhase("loading");
    setLoadPercent(0);
    setLoadLabel("شروع دانلود فایل‌ها…");
    setLoadError(null);
    preloadLab((p) => {
      if (!alive) return;
      setLoadPercent(p.percent);
      setLoadLabel(p.label);
    })
      .then(() => {
        if (alive) setPhase("ready");
      })
      .catch((err: unknown) => {
        if (!alive) return;
        setLoadError(err instanceof Error ? err.message : "خطا در آماده‌سازی محیط سه‌بعدی.");
        setPhase("error");
      });
    return () => {
      alive = false;
    };
  }, [loadAttempt]);

  const roomMeta = ROOM_BY_ID[room];
  const roomExperiments = LAB_EXPERIMENTS.filter((e) => e.room === room);
  const doneCount = roomExperiments.filter((e) => progress[e.id]?.done).length;
  const totalScore = LAB_EXPERIMENTS.reduce((sum, e) => sum + (progress[e.id]?.score ?? 0), 0);

  const switchRoom = useCallback(
    (next: RoomId) => {
      if (next === room) return;
      setRoom(next);
      setIntroOpen(false);
      toast.success(`وارد ${ROOM_BY_ID[next].label} شدی.`);
    },
    [room, setRoom],
  );

  const requestLock = useCallback(() => {
    const el = canvasRef.current;
    setIntroOpen(false);
    if (!el) return;
    try {
      const result = el.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === "function") result.catch(() => {});
    } catch {
      /* pointer lock is optional; touch / click controls still work */
    }
  }, []);

  const openStation = useCallback(
    (id: StationId) => {
      setSamplesOpen(false);
      setPanelId(id);
      setIntroOpen(false);
      if (document.pointerLockElement) document.exitPointerLock();
    },
    [setPanelId, setSamplesOpen],
  );

  const closeStation = useCallback(() => {
    setPanelId(null);
  }, [setPanelId]);

  const openSample = useCallback(
    (sample: LabSample) => {
      setSamplesOpen(false);
      setSampleId(sample.id);
      setIntroOpen(false);
      if (document.pointerLockElement) document.exitPointerLock();
    },
    [setSampleId, setSamplesOpen],
  );
  const openSampleById = useCallback(
    (id: string) => {
      const sample = SAMPLE_BY_ID[id];
      if (sample) openSample(sample);
    },
    [openSample],
  );
  const closeSample = useCallback(() => {
    setSampleId(null);
  }, [setSampleId]);

  const enterVr = useCallback(() => {
    setVrMode(true);
    setIntroOpen(false);
    setTasksOpen(false);
    setSamplesOpen(false);
    setGyroReady(false);
    resetVrLook();
    if (document.pointerLockElement) document.exitPointerLock();
  }, [setSamplesOpen, setVrMode]);
  const exitVr = useCallback(() => {
    setVrMode(false);
    resetVrLook();
  }, [setVrMode]);

  const toggleFullscreen = useCallback(() => {
    try {
      if (!document.fullscreenElement) {
        void vrRef.current?.requestFullscreen?.().catch(() => undefined);
      } else {
        void document.exitFullscreen?.().catch(() => undefined);
      }
    } catch {
      /* fullscreen is optional */
    }
  }, []);

  const enableGyro = useCallback(async () => {
    const doe = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
    try {
      if (doe?.requestPermission) {
        const result = await doe.requestPermission();
        if (result !== "granted") {
          toast.info("اجازهٔ ژیروسکوپ داده نشد؛ با کشیدن انگشت می‌توانی دید را بچرخانی.");
          return;
        }
      }
      setGyroReady(true);
      resetVrLook();
      toast.success("ژیروسکوپ فعال شد؛ گوشی را بچرخان.");
    } catch {
      toast.info("ژیروسکوپ در این مرورگر در دسترس نیست؛ با انگشت دید را بچرخان.");
    }
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!vrMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape") exitVr();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [vrMode, exitVr]);

  const openHelp = useCallback(() => {
    helpRef.current = true;
    setHelpOpen(true);
    setIntroOpen(false);
    if (document.pointerLockElement) document.exitPointerLock();
  }, []);

  const closeHelp = useCallback(() => {
    helpRef.current = false;
    setHelpOpen(false);
    setIntroOpen(true);
  }, []);

  const toggleHelp = useCallback(() => {
    if (helpRef.current) closeHelp();
    else openHelp();
  }, [openHelp, closeHelp]);

  const handleComplete = useCallback(
    (score: number) => {
      const id = useLabStore.getState().panelId;
      if (!id) return;
      completeStation(id, score);
      toast.success(`آزمایش «${STATION_BY_ID[id].title}» ثبت شد — امتیاز ${score} از ۱۰۰`);
    },
    [completeStation],
  );

  useEffect(() => {
    const onChange = () => {
      const isLocked = document.pointerLockElement === canvasRef.current;
      setLocked(isLocked);
      if (isLocked) {
        setIntroOpen(false);
      } else if (
        !useLabStore.getState().panelId &&
        !useLabStore.getState().sampleId &&
        !useLabStore.getState().samplesOpen &&
        !useLabStore.getState().vrMode &&
        !helpRef.current
      ) {
        setIntroOpen(true);
      }
    };
    document.addEventListener("pointerlockchange", onChange);
    return () => document.removeEventListener("pointerlockchange", onChange);
  }, [setLocked]);

  useEffect(() => {
    return () => {
      if (document.pointerLockElement) document.exitPointerLock();
      const st = useLabStore.getState();
      st.setHoveredId(null);
      st.setLocked(false);
      document.body.style.cursor = "auto";
    };
  }, []);

  const panelExp = panelId ? STATION_BY_ID[panelId] : null;
  const sampleExp = sampleId ? SAMPLE_BY_ID[sampleId] : null;
  const roomSamples = SAMPLES_BY_ROOM[room] ?? [];
  const vrFocus = useMemo<[number, number] | null>(() => {
    if (panelId) {
      const exp = STATION_BY_ID[panelId];
      return exp && exp.room === room ? [exp.position[0], exp.position[2]] : null;
    }
    if (sampleId) {
      const sample = SAMPLE_BY_ID[sampleId];
      return sample && sample.room === room ? [sample.position[0], sample.position[2]] : null;
    }
    if (hoveredId) {
      const exp = STATION_BY_ID[hoveredId];
      return exp && exp.room === room ? [exp.position[0], exp.position[2]] : null;
    }
    if (hoveredSampleId) {
      const sample = SAMPLE_BY_ID[hoveredSampleId];
      return sample && sample.room === room ? [sample.position[0], sample.position[2]] : null;
    }
    return null;
  }, [panelId, sampleId, hoveredId, hoveredSampleId, room]);

  // ── loading / error screens (shown instead of mounting the scene) ──
  if (phase !== "ready") {
    return (
      <div
        dir="rtl"
        translate="no"
        className="relative flex h-[78vh] min-h-[580px] w-full items-center justify-center overflow-hidden rounded-3xl border border-emerald-900/10 bg-slate-950 p-4 shadow-[0_24px_60px_-30px_rgba(6,78,59,0.55)]"
      >
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/95 p-6 text-center text-white shadow-2xl">
          {phase === "loading" ? (
            <>
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-500/20 ring-1 ring-emerald-400/40">
                <Download className="size-6 animate-bounce text-emerald-300" />
              </span>
              <h3 className="mt-4 text-[16px] font-extrabold">در حال دانلود فایل‌های آزمایشگاه سه‌بعدی</h3>
              <p className="mt-1.5 text-[11.5px] leading-6 text-white/65">
                اول فایل‌ها و بافت‌های صحنه دانلود می‌شوند، بعد محیط سه‌بعدی روی مرورگر شما اجرا می‌شود.
              </p>
              <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-emerald-400 to-teal-300 transition-[width] duration-300"
                  style={{ width: `${Math.max(4, loadPercent)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-white/70">
                <span>{loadLabel}</span>
                <span dir="ltr" className="font-mono font-bold text-emerald-300">
                  {String(loadPercent).replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)])}٪
                </span>
              </div>
            </>
          ) : (
            <>
              <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-500/20 ring-1 ring-amber-400/40">
                <AlertTriangle className="size-6 text-amber-300" />
              </span>
              <h3 className="mt-4 text-[16px] font-extrabold">آماده‌سازی محیط سه‌بعدی انجام نشد</h3>
              <p className="mt-2 text-[11.5px] leading-6 text-white/70">{loadError}</p>
              <button
                type="button"
                onClick={() => setLoadAttempt((n) => n + 1)}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-[12.5px] font-extrabold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                <RotateCcw className="size-4" />
                تلاش دوباره
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={vrRef}
      dir="rtl"
      translate="no"
      className={`relative w-full touch-none select-none overflow-hidden bg-slate-950 shadow-[0_24px_60px_-30px_rgba(6,78,59,0.55)] ${
        fullscreen
          ? "h-screen min-h-0 rounded-none border-0"
          : "h-[78vh] min-h-[580px] rounded-3xl border border-emerald-900/10"
      }`}
    >
      <LabErrorBoundary compact>
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ fov: 70, near: 0.05, far: 60, position: [0, 1.62, 4.1] }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => {
            canvasRef.current = gl.domElement;
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 0.95;
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.shadowMap.enabled = true;
            gl.shadowMap.type = THREE.PCFSoftShadowMap;
          }}
        >
          <color attach="background" args={[roomMeta.fog]} />
          <fog attach="fog" args={[roomMeta.fog, 24, 52]} />
          <LabEnvironment />
          <LabRoom room={room} />
          <LabStations hoveredId={hoveredId} activeId={panelId} progress={progress} room={room} onOpen={openStation} />
          <LabSamples room={room} hoveredSampleId={hoveredSampleId} selectedSampleId={sampleId} onOpen={openSample} />
          <Player room={room} onInteract={openStation} onSampleInteract={openSampleById} onToggleHelp={toggleHelp} />
          {vrMode && <VRStereoRenderer focus={vrFocus} />}
        </Canvas>

        {!vrMode && (
          <>
        {/* ── TOP BAR ── */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 bg-gradient-to-b from-slate-950/80 via-slate-950/40 to-transparent p-3 sm:p-4">
          <div className="flex min-w-0 flex-1 items-center gap-2.5 text-white">
            <span className="hidden size-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/20 ring-1 ring-emerald-400/40 backdrop-blur-md sm:flex">
              <FlaskConical className="size-5 text-emerald-300" />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-[12.5px] font-extrabold leading-tight sm:text-[16px]" title={roomMeta.label}>
                {roomMeta.emoji} {roomMeta.label}
              </h3>
              <p className="mt-0.5 hidden text-[11px] text-white/70 sm:block">
                با <span dir="ltr" className="font-mono">WASD</span> راه برو؛ نزدیک هر دستگاه دوربین خودش زوم می‌کند و با{" "}
                <span dir="ltr" className="font-mono">E</span> واردش شو.
              </p>
            </div>
          </div>

          <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span className="hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11.5px] font-bold text-white ring-1 ring-white/15 backdrop-blur-md sm:inline-flex">
              <Trophy className="size-3.5 text-amber-300" />
              <Fa n={doneCount} /> از <Fa n={roomExperiments.length} /> آزمایش
            </span>
            <button
              type="button"
              onClick={() => setTasksOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1.5 text-[11.5px] font-bold text-white ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-white/20 sm:px-3"
              aria-label="آزمایش‌های این اتاق"
              title="آزمایش‌های این اتاق"
            >
              <ListChecks className="size-3.5" />
              <span className="hidden sm:inline">آزمایش‌ها</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !samplesOpen;
                setSamplesOpen(next);
                setIntroOpen(false);
                setTasksOpen(false);
                if (next && document.pointerLockElement) document.exitPointerLock();
              }}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11.5px] font-bold ring-1 backdrop-blur-md transition-colors sm:px-3 ${
                samplesOpen
                  ? "bg-amber-400 text-slate-950 ring-amber-200"
                  : "bg-white/10 text-white ring-white/15 hover:bg-white/20"
              }`}
              aria-label="نمونه‌های آزمایشگاه"
              title="نمونه‌ها و اطلاعات ثبت‌شده"
            >
              <Box className="size-3.5" />
              <span className="hidden sm:inline">نمونه‌ها</span>
            </button>
            <button
              type="button"
              onClick={enterVr}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-l from-violet-500 to-fuchsia-500 px-2.5 py-1.5 text-[11.5px] font-extrabold text-white ring-1 ring-white/20 backdrop-blur-md transition-opacity hover:opacity-90 sm:px-3"
              aria-label="حالت واقعیت مجازی"
              title="حالت واقعیت مجازی (تک‌چشمی/دوچشمی)"
            >
              <Glasses className="size-3.5" />
              <span className="hidden sm:inline">واقعیت مجازی</span>
            </button>
            <button
              type="button"
              onClick={openHelp}
              className="inline-flex size-8 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-white/20"
              aria-label="راهنما"
            >
              <HelpCircle className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                resetProgress();
                toast.success("پیشرفت آزمایشگاه پاک شد.");
              }}
              className="inline-flex size-8 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-white/20"
              aria-label="شروع مجدد"
            >
              <RotateCcw className="size-4" />
            </button>
          </div>
        </div>

        {/* ── ROOM SWITCHER ── */}
        <div className="pointer-events-none absolute inset-x-0 top-[60px] z-20 flex justify-center px-3 sm:top-[68px]">
          <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/10 bg-slate-950/75 p-1 text-[11px] font-extrabold text-white shadow-xl backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {LAB_ROOMS.map((r) => {
              const active = r.id === room;
              const roomDone = LAB_EXPERIMENTS.filter((e) => e.room === r.id && progress[e.id]?.done).length;
              const roomTotal = LAB_EXPERIMENTS.filter((e) => e.room === r.id).length;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => switchRoom(r.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 transition-all ${
                    active
                      ? "bg-gradient-to-l from-emerald-400 to-teal-500 text-slate-950 shadow-lg"
                      : "text-white/65 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span>{r.emoji}</span>
                  <span>{r.short}</span>
                  <span className={`rounded-full px-1.5 py-0.5 text-[9px] ${active ? "bg-slate-950/15" : "bg-white/10"}`}>
                    <Fa n={roomDone} />/<Fa n={roomTotal} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
          </>
        )}

        {/* ── TASK LIST ── */}
        {tasksOpen && !panelId && !sampleId && !samplesOpen && !vrMode && (
          <div className="absolute right-3 top-[108px] z-20 max-h-[52%] w-[calc(100%-1.5rem)] max-w-[270px] overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/75 p-2.5 text-white shadow-2xl backdrop-blur-md sm:right-4 sm:top-[116px]">
            <div className="mb-2 flex items-center justify-between px-1">
              <p className="text-[11.5px] font-bold text-white/80">آزمایش‌های {roomMeta.label}</p>
              <button
                type="button"
                onClick={() => setTasksOpen(false)}
                className="rounded-full p-0.5 text-white/60 hover:bg-white/10 hover:text-white"
                aria-label="بستن فهرست"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <ul className="space-y-1">
              {roomExperiments.map((exp) => {
                const row = progress[exp.id];
                return (
                  <li key={exp.id}>
                    <button
                      type="button"
                      onClick={() => openStation(exp.id)}
                      className="flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-right transition-colors hover:bg-white/10"
                    >
                      {row?.done ? (
                        <CheckCircle2 className="size-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Circle className="size-4 shrink-0 text-white/35" />
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[11.5px] font-bold">{exp.title}</span>
                        <span className="block text-[10px] text-white/55">
                          {exp.category} · {exp.difficulty}
                        </span>
                      </span>
                      {row?.done && (
                        <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-300">
                          <Fa n={row.score} />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mt-2 border-t border-white/10 px-1 pt-2 text-[10px] text-white/55">
              با لمس هر مورد، مستقیم وارد آزمایش می‌شوی.
            </p>
          </div>
        )}

        {/* ── CROSSHAIR ── */}
        {locked && !panelId && !sampleId && !helpOpen && !vrMode && (
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_2px_rgba(15,23,42,0.55)]" />
        )}

        {/* ── INTERACTION HINT ── */}
        {locked && hoveredId && !panelId && !sampleId && !samplesOpen && !helpOpen && !vrMode && (
          <div className="pointer-events-none absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-slate-950/85 px-4 py-2 text-[12px] font-bold text-white shadow-xl backdrop-blur-md">
            <span className="flex size-6 items-center justify-center rounded-lg bg-emerald-500 font-mono text-[12px] text-white">
              E
            </span>
            زوم و باز کردن {STATION_BY_ID[hoveredId].title}
          </div>
        )}
        {!locked && !hoveredId && hoveredSampleId && !panelId && !sampleId && !samplesOpen && !vrMode && !introOpen && (
          <div className="pointer-events-none absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-300/30 bg-slate-950/85 px-4 py-2 text-[12px] font-bold text-white shadow-xl backdrop-blur-md">
            <Box className="size-4 text-amber-300" />
            نمونهٔ {(SAMPLE_BY_ID[hoveredSampleId]?.name ?? "").split("،")[0]} — روی آن بزن تا اطلاعاتش را ببینی
          </div>
        )}
        {locked && hoveredSampleId && !hoveredId && !panelId && !sampleId && !samplesOpen && !helpOpen && !vrMode && (
          <div className="pointer-events-none absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-300/30 bg-slate-950/85 px-4 py-2 text-[12px] font-bold text-white shadow-xl backdrop-blur-md">
            <span className="flex size-6 items-center justify-center rounded-lg bg-amber-400 font-mono text-[12px] text-slate-950">E</span>
            اطلاعات نمونهٔ {(SAMPLE_BY_ID[hoveredSampleId]?.name ?? "").split("،")[0]}
          </div>
        )}

        {/* ── INTRO OVERLAY ── */}
        {introOpen && !panelId && !sampleId && !samplesOpen && !helpOpen && !vrMode && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/65 p-3 backdrop-blur-sm sm:p-6">
            <div className="w-full max-w-lg rounded-3xl border border-white/10 bg-slate-900/95 p-5 text-white shadow-2xl sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-emerald-500/20 ring-1 ring-emerald-400/40">
                  <FlaskConical className="size-6 text-emerald-300" />
                </span>
                <div>
                  <h3 className="text-[17px] font-extrabold">به آزمایشگاه سه‌بعدی ژنوا خوش آمدید</h3>
                  <p className="mt-0.5 text-[11.5px] text-white/65">
                    وارد آزمایشگاه شو، پشت هر تجهیزات برو و آزمایش را خودت انجام بده.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-2 text-[11.5px] sm:grid-cols-3">
                <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                    <Keyboard className="size-3.5" /> حرکت
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <KeyCap>W</KeyCap>
                    <KeyCap>A</KeyCap>
                    <KeyCap>S</KeyCap>
                    <KeyCap>D</KeyCap>
                  </div>
                </div>
                <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                    <Eye className="size-3.5" /> چرخش دید
                  </div>
                  <p className="mt-2 text-white/70">حرکت ماوس (یا کشیدن با انگشت)</p>
                </div>
                <div className="rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                    <Wrench className="size-3.5" /> تعامل
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <KeyCap>E</KeyCap>
                    <span className="text-white/70">نزدیک تجهیزات</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-white/60">
                <span>
                  <KeyCap>Shift</KeyCap> دویدن
                </span>
                <span>
                  <KeyCap>K</KeyCap> راهنما
                </span>
                <span>
                  <KeyCap>Esc</KeyCap> خروج از حالت ماوس
                </span>
              </div>

              <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={requestLock}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-[13px] font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition-colors hover:bg-emerald-400"
                >
                  <Play className="size-4" />
                  ورود به آزمایشگاه
                </button>
                <button
                  type="button"
                  onClick={() => setIntroOpen(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-[12.5px] font-bold text-white transition-colors hover:bg-white/10"
                >
                  ادامه با لمس یا کلیک
                </button>
              </div>
              <button
                type="button"
                onClick={enterVr}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-violet-500 to-fuchsia-500 px-4 py-2.5 text-[12px] font-extrabold text-white transition-opacity hover:opacity-90"
              >
                <Glasses className="size-4" />
                تجربهٔ واقعیت مجازی (نمای دوچشمی + ژیروسکوپ)
              </button>
              <p className="mt-3 text-center text-[10.5px] leading-5 text-white/50">
                برای تجربهٔ کامل، رایانه با صفحه‌کلید و ماوس پیشنهاد می‌شود. روی موبایل می‌توانی با کشیدن انگشت دید را بچرخانی و
                روی تجهیزات بزنی، دوربین با نزدیک شدن روی هر دستگاه زوم می‌کند و می‌توانی نمونه‌های ثبت‌شده روی میزها را هم بررسی کنی.
              </p>
            </div>
          </div>
        )}

        {/* ── HELP MODAL ── */}
        {helpOpen && !vrMode && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6">
            <div className="max-h-full w-full max-w-xl overflow-y-auto rounded-3xl border border-white/10 bg-slate-900/95 p-5 text-white shadow-2xl sm:p-6">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-[15px] font-extrabold">
                  <HelpCircle className="size-5 text-emerald-300" />
                  راهنمای آزمایشگاه سه‌بعدی
                </h3>
                <button
                  type="button"
                  onClick={closeHelp}
                  className="rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white"
                  aria-label="بستن راهنما"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="mt-4 grid gap-2 text-[12px] leading-6 text-white/75 sm:grid-cols-2">
                <p>
                  <KeyCap>W</KeyCap> <KeyCap>A</KeyCap> <KeyCap>S</KeyCap> <KeyCap>D</KeyCap> یا کلیدهای جهت‌دار: راه رفتن در
                  آزمایشگاه.
                </p>
                <p>
                  <KeyCap>Shift</KeyCap>: دویدن سریع‌تر.
                </p>
                <p>حرکت ماوس: چرخاندن دید. روی موبایل: کشیدن انگشت.</p>
                <p>
                  <KeyCap>E</KeyCap>: زوم روی تجهیزات یا نمونه‌ای که روبه‌روی آن ایستاده‌ای.
                </p>
                <p>نزدیک شدن به دستگاه‌ها دوربین را خودکار روی آن‌ها زوم می‌کند.</p>
                <p>دکمهٔ «نمونه‌ها» فهرست نمونه‌های ثبت‌شدهٔ هر اتاق را با اطلاعات کامل نشان می‌دهد.</p>
                <p>دکمهٔ «واقعیت مجازی» نمای دوچشمی برای هدست کارت‌بردی و چرخش با ژیروسکوپ را اجرا می‌کند.</p>
                <p>
                  <KeyCap>K</KeyCap>: باز و بسته کردن همین راهنما.
                </p>
                <p>
                  <KeyCap>Esc</KeyCap>: خروج از حالت ماوس و توقف حرکت.
                </p>
              </div>

              <div className="mt-4 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                <p className="flex items-center gap-1.5 text-[12px] font-bold text-emerald-300">
                  <Target className="size-4" /> {roomMeta.emoji} {roomMeta.label} — {roomMeta.subtitle}
                </p>
                <ul className="mt-2 space-y-1.5 text-[11.5px] text-white/75">
                  {roomExperiments.map((exp) => (
                    <li key={exp.id} className="flex items-center gap-2">
                      <Beaker className="size-3.5 shrink-0 text-emerald-400/80" />
                      <span className="font-semibold text-white/90">{exp.title}</span>
                      <span className="text-white/50">— {exp.summary}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={closeHelp}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-[12.5px] font-extrabold text-slate-950 transition-colors hover:bg-emerald-400"
              >
                <ArrowRight className="size-4" />
                متوجه شدم، بازگشت به آزمایشگاه
              </button>
            </div>
          </div>
        )}

        {/* ── STATION PANEL (floating sheet over the live zoomed 3D station) ── */}
        {panelExp && panelId && !vrMode && (
          <div className="pointer-events-none absolute inset-0 z-40 flex items-end justify-center p-2 sm:items-center sm:justify-end sm:p-4">
            <aside className="pointer-events-auto flex max-h-[56%] w-full flex-col overflow-hidden rounded-3xl border border-white/20 bg-white/95 shadow-[0_26px_70px_-18px_rgba(2,6,23,0.9)] backdrop-blur-xl sm:max-h-[calc(100%-1rem)] sm:w-[400px]">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-l from-emerald-50 to-white px-4 py-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1 text-[10.5px] font-semibold text-emerald-600">
                    <Eye className="size-3" /> {panelExp.category} · دوربین روی دستگاه زوم کرده
                  </p>
                  <h3 className="mt-0.5 text-[15px] font-extrabold text-slate-900">{panelExp.title}</h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10.5px]">
                    <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-700">
                      {panelExp.difficulty}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-600">
                      <Clock className="size-3" />
                      {panelExp.minutes} دقیقه
                    </span>
                    {progress[panelId]?.done && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-700">
                        <Trophy className="size-3" />
                        امتیاز {progress[panelId].score}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeStation}
                  className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
                  aria-label="بستن"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 sm:p-4">
                <div>
                  <p className="text-[12px] leading-6 text-slate-600">{panelExp.summary}</p>
                  <div className="mt-2 flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-[11.5px] leading-6 text-emerald-900">
                    <Target className="mt-1 size-3.5 shrink-0 text-emerald-600" />
                    <span>
                      <span className="font-bold">هدف: </span>
                      {panelExp.goal}
                    </span>
                  </div>
                </div>

                <InteractiveSteps key={panelId} id={panelId} />

                <StationSimulator
                  id={panelId}
                  done={Boolean(progress[panelId]?.done)}
                  onComplete={handleComplete}
                />

                <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                  <span className="text-[10.5px] font-semibold text-slate-500">تجهیزات:</span>
                  {panelExp.equipment.map((eq) => (
                    <span key={eq} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10.5px] text-slate-600">
                      {eq}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-[10.5px] text-slate-500">
                <span>میله‌های بالا روی دستگاه سه‌بعدی زنده اثر می‌گذارند.</span>
                <button type="button" onClick={closeStation} className="shrink-0 rounded-full bg-slate-900 px-2.5 py-1 text-[10px] font-bold text-white">
                  بازگشت به صحنه
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* ── SAMPLES CATALOGUE ── */}
        {samplesOpen && !vrMode && (
          <div className="absolute inset-0 z-40 flex justify-center bg-slate-950/40 p-3 pt-24 backdrop-blur-[2px] sm:pt-28">
            <div className="h-fit max-h-[72%] w-full max-w-md overflow-y-auto rounded-3xl border border-white/15 bg-slate-950/92 p-3 text-white shadow-2xl backdrop-blur-xl">
              <div className="flex items-center justify-between gap-2 px-1">
                <div>
                  <p className="flex items-center gap-1.5 text-[13px] font-extrabold">
                    <Box className="size-4 text-amber-300" /> نمونه‌های ثبت‌شده
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-white/60">{roomMeta.emoji} {roomMeta.label} · {roomSamples.length} نمونه</p>
                </div>
                <button
                  type="button"
                  onClick={() => setSamplesOpen(false)}
                  className="rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white"
                  aria-label="بستن نمونه‌ها"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {roomSamples.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => openSample(sample)}
                    className={`flex w-full items-start gap-2.5 rounded-2xl border p-2.5 text-right transition-colors ${
                      sampleId === sample.id
                        ? "border-amber-300/60 bg-amber-400/10"
                        : "border-white/10 bg-white/[0.04] hover:bg-white/10"
                    }`}
                  >
                    <span className="mt-1 size-3.5 shrink-0 rounded-full ring-2 ring-white/30" style={{ backgroundColor: sample.color }} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[11.5px] font-bold leading-5 text-white">{sample.name}</span>
                      <span className="mt-0.5 block text-[10px] text-white/60">{sample.kind}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[9.5px] text-white/55">
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5">
                          <Thermometer className="size-3" /> {sample.storage}
                        </span>
                        <span className="rounded-full bg-white/10 px-2 py-0.5">{sample.quantity}</span>
                      </span>
                    </span>
                    <span className="mt-1 shrink-0 rounded-full bg-emerald-500/20 px-2 py-1 text-[9.5px] font-bold text-emerald-300">
                      زوم سه‌بعدی
                    </span>
                  </button>
                ))}
              </div>
              <p className="mt-3 border-t border-white/10 px-1 pt-2 text-[10px] leading-5 text-white/50">
                نمونه‌ها به‌صورت سه‌بعدی روی میزها و داخل یخچال‌ها هستند؛ در صحنه هم می‌توانی روی آن‌ها بزنی.
              </p>
            </div>
          </div>
        )}

        {/* ── SAMPLE INFO CARD ── */}
        {sampleExp && sampleId && !vrMode && (
          <div className="pointer-events-none absolute inset-0 z-40 flex items-end justify-center p-2 sm:items-center sm:justify-end sm:p-4">
            <aside className="pointer-events-auto flex max-h-[56%] w-full flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-950/90 text-white shadow-[0_26px_70px_-18px_rgba(2,6,23,0.95)] backdrop-blur-xl sm:max-h-[calc(100%-1rem)] sm:w-[390px]">
              <div className="flex items-start justify-between gap-3 border-b border-white/10 p-4">
                <div className="flex min-w-0 items-start gap-2.5">
                  <span className="mt-1 size-4 shrink-0 rounded-full ring-2 ring-white/30" style={{ backgroundColor: sampleExp.color }} />
                  <div className="min-w-0">
                    <p className="text-[10.5px] font-bold text-amber-300">شناسنامهٔ نمونه · {sampleExp.kind}</p>
                    <h3 className="mt-0.5 text-[14px] font-extrabold leading-6">{sampleExp.name}</h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeSample}
                  className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white"
                  aria-label="بستن اطلاعات نمونه"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto p-4 text-[11.5px] leading-6">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-2xl bg-white/5 p-2.5 ring-1 ring-white/10">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold text-cyan-300"><Thermometer className="size-3.5" /> شرایط نگهداری</p>
                    <p className="mt-1 text-white/85">{sampleExp.storage}</p>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-2.5 ring-1 ring-white/10">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-300"><Box className="size-3.5" /> مقدار موجود</p>
                    <p className="mt-1 text-white/85">{sampleExp.quantity}</p>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-2.5 ring-1 ring-white/10 sm:col-span-2">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold text-violet-300"><Info className="size-3.5" /> تاریخ ثبت</p>
                    <p className="mt-1 text-white/85">{sampleExp.receivedAt}</p>
                  </div>
                </div>
                <div>
                  <p className="text-[10.5px] font-bold text-white/70">توضیحات نمونه</p>
                  <p className="mt-1 text-white/80">{sampleExp.description}</p>
                </div>
                <div className="rounded-2xl border border-amber-300/25 bg-amber-400/10 p-3 text-amber-100">
                  <p className="text-[10.5px] font-bold text-amber-300">نکتهٔ کار با نمونه</p>
                  <p className="mt-1">{sampleExp.note}</p>
                </div>
              </div>
              <div className="border-t border-white/10 bg-white/[0.03] px-4 py-2.5 text-center text-[10px] text-white/55">
                دوربین سه‌بعدی روی این نمونه زوم کرده است.
              </div>
            </aside>
          </div>
        )}

        {/* score footer chip */}
        {!panelId && !sampleId && !samplesOpen && !introOpen && !helpOpen && !vrMode && totalScore > 0 && (
          <div className="pointer-events-none absolute bottom-4 right-4 z-10 hidden items-center gap-1.5 rounded-full bg-slate-950/70 px-3 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/10 backdrop-blur-md sm:inline-flex">
            <Trophy className="size-3.5 text-amber-300" />
            مجموع امتیاز: <Fa n={totalScore} />
          </div>
        )}

        {/* ── VR MODE OVERLAY ── */}
        {vrMode && (
          <div className="pointer-events-none absolute inset-0 z-[60] flex flex-col justify-between bg-transparent p-3 text-white">
            {/* center divider + two eye reticles */}
            <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-white/25" />
            <div className="absolute left-1/4 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70" />
            <div className="absolute left-3/4 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70" />

            <div className="relative flex items-start justify-between gap-2">
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/90 px-3 py-1.5 text-[11px] font-extrabold shadow-lg backdrop-blur">
                  <Glasses className="size-3.5" /> حالت واقعیت مجازی
                </span>
                <button
                  type="button"
                  onClick={enableGyro}
                  className={`rounded-full px-3 py-1.5 text-[10.5px] font-bold backdrop-blur ${gyroReady ? "bg-emerald-500/85 text-slate-950" : "bg-slate-950/70 ring-1 ring-white/20 hover:bg-slate-900"}`}
                >
                  {gyroReady ? "ژیروسکوپ فعال" : "فعال‌کردن ژیروسکوپ"}
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-950/70 px-3 py-1.5 text-[10.5px] font-bold ring-1 ring-white/20 backdrop-blur hover:bg-slate-900"
                >
                  {fullscreen ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
                  {fullscreen ? "خروج از تمام‌صفحه" : "تمام‌صفحه"}
                </button>
              </div>
              <button
                type="button"
                onClick={exitVr}
                className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-3 py-1.5 text-[11px] font-extrabold text-white shadow-lg"
              >
                <X className="size-3.5" /> خروج از VR
              </button>
            </div>

            <div className="relative mx-auto w-full max-w-lg rounded-3xl border border-white/15 bg-slate-950/75 p-3 text-center backdrop-blur-md">
              <p className="text-[11px] font-bold text-white/90">
                {vrFocus
                  ? "دوربین VR روی هدف انتخابی زوم کرده است؛ با چرخاندن گوشی یا کشیدن انگشت دور و بر را ببین."
                  : "با کشیدن انگشت یا چرخاندن گوشی، دید را بچرخان؛ یک ایستگاه یا نمونه را از فهرست زیر انتخاب کن تا دوربین روی آن زوم کند."}
              </p>
              <div className="pointer-events-auto mt-2 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {roomExperiments.map((exp) => (
                  <button
                    key={exp.id}
                    type="button"
                    onClick={() => openStation(exp.id)}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors ${
                      panelId === exp.id ? "bg-emerald-400 text-slate-950" : "bg-white/10 text-white/80 hover:bg-white/20"
                    }`}
                  >
                    {exp.title}
                  </button>
                ))}
                {roomSamples.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => openSample(sample)}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold transition-colors ${
                      sampleId === sample.id ? "bg-amber-300 text-slate-950" : "bg-white/10 text-amber-200 hover:bg-white/20"
                    }`}
                  >
                    {sample.name.split("،")[0]}
                  </button>
                ))}
              </div>
              <p className="mt-1.5 text-[9.5px] leading-4 text-white/55">
                گوشی را در هدست کارت‌بردی بگذار یا از حالت دوچشمی روی صفحه استفاده کن. با Esc یا دکمهٔ خروج از VR بیرون بیا.
              </p>
            </div>
          </div>
        )}
      </LabErrorBoundary>
    </div>
  );
}
