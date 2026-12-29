import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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
  HelpCircle,
  Keyboard,
  ListChecks,
  Play,
  RotateCcw,
  Target,
  Trophy,
  Wrench,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { LAB_EXPERIMENTS, STATION_BY_ID } from "./experiments";
import { LAB_ROOMS, ROOM_BY_ID } from "./rooms";
import { LabRoom, LabStations } from "./Room";
import { StationSimulator } from "./simulators";
import { InteractiveSteps } from "./StepVisuals";
import { preloadLab } from "./preload";
import { LabErrorBoundary } from "./LabErrorBoundary";
import { useLabStore, type RoomId, type StationId } from "@/lib/virtual-lab-3d/lab-store";

const PLAYER_BOUNDS = { minX: -5.65, maxX: 5.65, minZ: -3.55, maxZ: 4.45 };
const PLAYER_RADIUS = 0.3;
const OBSTACLES = [
  { minX: -6.4, maxX: 6.4, minZ: -5.2, maxZ: -3.95 }, // back bench
  { minX: -7.2, maxX: -5.98, minZ: -2.5, maxZ: 2.5 }, // left bench
  { minX: 5.98, maxX: 7.2, minZ: -2.5, maxZ: 2.5 }, // right bench
  { minX: -1.75, maxX: 1.75, minZ: -0.15, maxZ: 1.35 }, // center island
];

function hitsObstacle(x: number, z: number) {
  for (const r of OBSTACLES) {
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

function Player({
  room,
  onInteract,
  onToggleHelp,
}: {
  room: RoomId;
  onInteract: (id: StationId) => void;
  onToggleHelp: () => void;
}) {
  const { camera, gl } = useThree();
  const pos = useRef(new THREE.Vector3(0, 1.62, 4.1));
  const yaw = useRef(0);
  const pitch = useRef(0);

  // Each room has its own benches; start every room visit from the door.
  useEffect(() => {
    pos.current.set(0, 1.62, 4.1);
    yaw.current = 0;
    pitch.current = 0;
  }, [room]);
  const keys = useRef<Record<string, boolean>>({});
  const interactRef = useRef(onInteract);
  const helpRef = useRef(onToggleHelp);
  interactRef.current = onInteract;
  helpRef.current = onToggleHelp;

  // keyboard
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const st = useLabStore.getState();
      if (st.panelId) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      keys.current[e.code] = true;
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      if (e.code === "KeyE" && st.hoveredId && st.manager.locked) {
        interactRef.current(st.hoveredId);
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
      if (e.touches.length !== 1 || useLabStore.getState().panelId) {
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
    const canMove = st.manager.locked && !st.panelId;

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
        if (!hitsObstacle(nx, pos.current.z)) pos.current.x = nx;
        if (!hitsObstacle(pos.current.x, nz)) pos.current.z = nz;
      }
    }

    camera.position.set(pos.current.x, 1.62, pos.current.z);
    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw.current;
    camera.rotation.x = pitch.current;

    // nearest station in front of the player
    let best: StationId | null = null;
    let bestScore = -Infinity;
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
        }
      }
    }
    if (st.hoveredId !== best) st.setHoveredId(best);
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
  const panelId = useLabStore((s) => s.panelId);
  const locked = useLabStore((s) => s.manager.locked);
  const progress = useLabStore((s) => s.progress);
  const room = useLabStore((s) => s.room);
  const setRoom = useLabStore((s) => s.setRoom);
  const setPanelId = useLabStore((s) => s.setPanelId);
  const setLocked = useLabStore((s) => s.setLocked);
  const completeStation = useLabStore((s) => s.completeStation);
  const resetProgress = useLabStore((s) => s.resetProgress);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const helpRef = useRef(false);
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
      setPanelId(id);
      setIntroOpen(false);
      if (document.pointerLockElement) document.exitPointerLock();
    },
    [setPanelId],
  );

  const closeStation = useCallback(() => {
    setPanelId(null);
    setIntroOpen(true);
  }, [setPanelId]);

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
      } else if (!useLabStore.getState().panelId && !helpRef.current) {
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
      dir="rtl"
      translate="no"
      className="relative h-[78vh] min-h-[580px] w-full touch-none select-none overflow-hidden rounded-3xl border border-emerald-900/10 bg-slate-950 shadow-[0_24px_60px_-30px_rgba(6,78,59,0.55)]"
    >
      <LabErrorBoundary compact>
        <Canvas
          shadows
          dpr={[1, 1.75]}
          camera={{ fov: 70, near: 0.05, far: 60, position: [0, 1.62, 4.1] }}
          gl={{ antialias: true }}
          onCreated={({ gl }) => {
            canvasRef.current = gl.domElement;
          }}
        >
          <color attach="background" args={[roomMeta.fog]} />
          <fog attach="fog" args={[roomMeta.fog, 16, 34]} />
          <hemisphereLight args={["#ffffff", "#cbd5e1", 1]} />
          <ambientLight intensity={0.35} />
          <directionalLight
            position={[3, 7, 4]}
            intensity={1.2}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-9}
            shadow-camera-right={9}
            shadow-camera-top={9}
            shadow-camera-bottom={-9}
            shadow-camera-near={0.5}
            shadow-camera-far={25}
          />
          <LabRoom room={room} />
          <LabStations hoveredId={hoveredId} progress={progress} room={room} onOpen={openStation} />
          <Player room={room} onInteract={openStation} onToggleHelp={toggleHelp} />
        </Canvas>

        {/* ── TOP BAR ── */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 bg-gradient-to-b from-slate-950/80 via-slate-950/40 to-transparent p-3 sm:p-4">
          <div className="flex items-center gap-2.5 text-white">
            <span className="flex size-10 items-center justify-center rounded-2xl bg-emerald-500/20 ring-1 ring-emerald-400/40 backdrop-blur-md">
              <FlaskConical className="size-5 text-emerald-300" />
            </span>
            <div>
              <h3 className="text-[14px] font-extrabold leading-tight sm:text-[16px]">
                {roomMeta.emoji} {roomMeta.label}
              </h3>
              <p className="mt-0.5 hidden text-[11px] text-white/70 sm:block">
                با <span dir="ltr" className="font-mono">WASD</span> راه برو، ماوس را بچرخان و با{" "}
                <span dir="ltr" className="font-mono">E</span> وارد تجهیزات شو.
              </p>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <span className="hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11.5px] font-bold text-white ring-1 ring-white/15 backdrop-blur-md sm:inline-flex">
              <Trophy className="size-3.5 text-amber-300" />
              <Fa n={doneCount} /> از <Fa n={roomExperiments.length} /> آزمایش
            </span>
            <button
              type="button"
              onClick={() => setTasksOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[11.5px] font-bold text-white ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-white/20"
            >
              <ListChecks className="size-3.5" />
              آزمایش‌ها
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

        {/* ── TASK LIST ── */}
        {tasksOpen && !panelId && (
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
        {locked && !panelId && !helpOpen && (
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 size-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_2px_rgba(15,23,42,0.55)]" />
        )}

        {/* ── INTERACTION HINT ── */}
        {locked && hoveredId && !panelId && !helpOpen && (
          <div className="pointer-events-none absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-slate-950/85 px-4 py-2 text-[12px] font-bold text-white shadow-xl backdrop-blur-md">
            <span className="flex size-6 items-center justify-center rounded-lg bg-emerald-500 font-mono text-[12px] text-white">
              E
            </span>
            باز کردن {STATION_BY_ID[hoveredId].title}
          </div>
        )}

        {/* ── INTRO OVERLAY ── */}
        {introOpen && !panelId && !helpOpen && (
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
              <p className="mt-3 text-center text-[10.5px] leading-5 text-white/50">
                برای تجربهٔ کامل، رایانه با صفحه‌کلید و ماوس پیشنهاد می‌شود. روی موبایل می‌توانی با کشیدن انگشت دید را بچرخانی و
                روی تجهیزات بزنی.
              </p>
            </div>
          </div>
        )}

        {/* ── HELP MODAL ── */}
        {helpOpen && (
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
                  <KeyCap>E</KeyCap>: باز کردن تجهیزاتی که روبه‌روی آن‌ها ایستاده‌ای.
                </p>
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

        {/* ── STATION PANEL ── */}
        {panelExp && panelId && (
          <div className="absolute inset-0 z-40 flex justify-start bg-slate-950/50 backdrop-blur-[2px]">
            <button
              type="button"
              aria-label="بستن آزمایش"
              onClick={closeStation}
              className="hidden flex-1 cursor-default sm:block"
            />
            <aside className="flex h-full w-full flex-col bg-white shadow-2xl sm:w-[500px]">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-l from-emerald-50 to-white px-4 py-3.5">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-semibold text-emerald-600">{panelExp.category}</p>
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

              <div className="flex-1 space-y-4 overflow-y-auto p-4">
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

              <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-[10.5px] text-slate-500">
                پیشرفت و امتیاز شما روی همین دستگاه ذخیره می‌شود.
              </div>
            </aside>
          </div>
        )}

        {/* score footer chip */}
        {!panelId && !introOpen && !helpOpen && totalScore > 0 && (
          <div className="pointer-events-none absolute bottom-4 right-4 z-10 hidden items-center gap-1.5 rounded-full bg-slate-950/70 px-3 py-1.5 text-[11px] font-bold text-white ring-1 ring-white/10 backdrop-blur-md sm:inline-flex">
            <Trophy className="size-3.5 text-amber-300" />
            مجموع امتیاز: <Fa n={totalScore} />
          </div>
        )}
      </LabErrorBoundary>
    </div>
  );
}
