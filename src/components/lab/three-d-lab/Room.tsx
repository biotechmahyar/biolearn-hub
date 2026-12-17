import { useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { LAB_EXPERIMENTS } from "./experiments";
import type { StationId, StationProgress } from "@/lib/virtual-lab-3d/lab-store";

// ─────────────────────────────────────────────────────────────────────────────
//  ROOM SHELL
// ─────────────────────────────────────────────────────────────────────────────

function Bottle({
  position,
  color,
  height = 0.22,
}: {
  position: [number, number, number];
  color: string;
  height?: number;
}) {
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.05, height, 12]} />
        <meshStandardMaterial color={color} roughness={0.4} />
      </mesh>
      <mesh position={[0, height + 0.025, 0]}>
        <cylinderGeometry args={[0.022, 0.026, 0.05, 10]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.6} />
      </mesh>
    </group>
  );
}

function Glassware({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.09, 0]} castShadow>
        <cylinderGeometry args={[0.085, 0.075, 0.18, 16, 1, true]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.35} roughness={0.05} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.07, 0.068, 0.09, 16]} />
        <meshStandardMaterial color="#38bdf8" transparent opacity={0.65} />
      </mesh>
      <mesh position={[0.16, 0.13, 0.02]} castShadow>
        <cylinderGeometry args={[0.02, 0.06, 0.26, 16]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.35} roughness={0.05} />
      </mesh>
      <mesh position={[0.16, 0.04, 0.02]}>
        <cylinderGeometry args={[0.055, 0.05, 0.08, 16]} />
        <meshStandardMaterial color="#fbbf24" transparent opacity={0.6} />
      </mesh>
    </group>
  );
}

export function LabRoom() {
  const panels: [number, number, number][] = [
    [-3.6, 3.32, -2.4],
    [0, 3.32, -2.4],
    [3.6, 3.32, -2.4],
    [-3.6, 3.32, 1.8],
    [0, 3.32, 1.8],
    [3.6, 3.32, 1.8],
  ];

  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial color="#e7eeee" roughness={0.85} />
      </mesh>
      <gridHelper args={[14, 28, "#cfdadd", "#d8e2e5"]} position={[0, 0.004, 0]} />

      {/* ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.4, 0]}>
        <planeGeometry args={[14.4, 10.4]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.9} />
      </mesh>
      {panels.map((p, i) => (
        <mesh key={i} position={p} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.9, 0.55]} />
          <meshStandardMaterial color="#ffffff" emissive="#f0fdf4" emissiveIntensity={1.1} />
        </mesh>
      ))}

      {/* walls */}
      <mesh position={[0, 1.7, -5.1]} receiveShadow>
        <boxGeometry args={[14.4, 3.4, 0.2]} />
        <meshStandardMaterial color="#f0f5f4" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.7, 5.1]}>
        <boxGeometry args={[14.4, 3.4, 0.2]} />
        <meshStandardMaterial color="#eef3f2" roughness={0.9} />
      </mesh>
      <mesh position={[-7.1, 1.7, 0]} receiveShadow>
        <boxGeometry args={[0.2, 3.4, 10.4]} />
        <meshStandardMaterial color="#edf3f2" roughness={0.9} />
      </mesh>
      <mesh position={[7.1, 1.7, 0]} receiveShadow>
        <boxGeometry args={[0.2, 3.4, 10.4]} />
        <meshStandardMaterial color="#edf3f2" roughness={0.9} />
      </mesh>
      {/* emerald accent stripe on back wall */}
      <mesh position={[0, 2.62, -4.985]}>
        <boxGeometry args={[13.6, 0.05, 0.02]} />
        <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.25} />
      </mesh>

      {/* door on the front wall */}
      <group position={[0, 0, 4.98]}>
        <mesh position={[0, 1.12, 0]}>
          <boxGeometry args={[1.35, 2.24, 0.08]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.5, 0.05]}>
          <boxGeometry args={[0.7, 0.75, 0.02]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.3} />
        </mesh>
        <mesh position={[0.48, 1.05, 0.07]}>
          <boxGeometry args={[0.04, 0.16, 0.05]} />
          <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>

      {/* wall shelves with reagent bottles */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 3.6, 2.32, -4.9]} castShadow>
            <boxGeometry args={[4.6, 0.05, 0.34]} />
            <meshStandardMaterial color="#d7e3e0" roughness={0.7} />
          </mesh>
          <mesh position={[side * 3.6, 1.98, -4.9]}>
            <boxGeometry args={[4.6, 0.05, 0.34]} />
            <meshStandardMaterial color="#d7e3e0" roughness={0.7} />
          </mesh>
          {[-2.0, -1.5, -1.0, -0.45, 0.1, 0.7, 1.25, 1.85].map((dx, i) => (
            <Bottle
              key={`${side}-b-${i}`}
              position={[side * 3.6 + dx, 1.99, -4.87]}
              color={["#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#6366f1", "#14b8a6", "#f97316", "#0ea5e9"][i % 8]}
              height={i % 3 === 0 ? 0.26 : 0.2}
            />
          ))}
          {[-1.6, -0.5, 0.6, 1.6].map((dx, i) => (
            <Bottle
              key={`${side}-t-${i}`}
              position={[side * 3.6 + dx, 2.35, -4.86]}
              color={["#22c55e", "#3b82f6", "#a855f7", "#eab308"][i % 4]}
              height={0.18}
            />
          ))}
        </group>
      ))}

      {/* ── BACK BENCH ── */}
      <group>
        <mesh position={[0, 0.96, -4.48]} castShadow receiveShadow>
          <boxGeometry args={[12.2, 0.08, 0.98]} />
          <meshStandardMaterial color="#f7fafa" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.45, -4.5]} castShadow>
          <boxGeometry args={[11.9, 0.9, 0.86]} />
          <meshStandardMaterial color="#dbe8e5" roughness={0.75} />
        </mesh>
        {/* cabinet door seams */}
        {[-4.9, -3.5, -2.1, -0.7, 0.7, 2.1, 3.5, 4.9].map((x) => (
          <mesh key={x} position={[x, 0.45, -4.06]}>
            <boxGeometry args={[1.34, 0.72, 0.015]} />
            <meshStandardMaterial color="#e8f1ef" roughness={0.7} />
          </mesh>
        ))}
        {/* green front trim */}
        <mesh position={[0, 0.915, -3.995]}>
          <boxGeometry args={[12.2, 0.03, 0.03]} />
          <meshStandardMaterial color="#0d9488" roughness={0.5} />
        </mesh>
      </group>

      {/* ── LEFT BENCH (Bradford) ── */}
      <group position={[-6.52, 0, 0]}>
        <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.95, 0.08, 4.6]} />
          <meshStandardMaterial color="#f7fafa" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.84, 0.9, 4.4]} />
          <meshStandardMaterial color="#dbe8e5" roughness={0.75} />
        </mesh>
        <mesh position={[0.48, 0.915, 0]}>
          <boxGeometry args={[0.03, 0.03, 4.6]} />
          <meshStandardMaterial color="#0d9488" roughness={0.5} />
        </mesh>
        <Glassware position={[0, 1.0, -1.6]} />
        <Glassware position={[0, 1.0, 1.55]} />
      </group>

      {/* ── RIGHT BENCH (Microscope) ── */}
      <group position={[6.52, 0, 0]}>
        <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.95, 0.08, 4.6]} />
          <meshStandardMaterial color="#f7fafa" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.84, 0.9, 4.4]} />
          <meshStandardMaterial color="#dbe8e5" roughness={0.75} />
        </mesh>
        <mesh position={[-0.48, 0.915, 0]}>
          <boxGeometry args={[0.03, 0.03, 4.6]} />
          <meshStandardMaterial color="#0d9488" roughness={0.5} />
        </mesh>
        <Glassware position={[0, 1.0, -1.6]} />
        <Glassware position={[0, 1.0, 1.55]} />
      </group>

      {/* ── CENTER ISLAND ── */}
      <group position={[0, 0, 0.6]}>
        <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.2, 0.08, 1.2]} />
          <meshStandardMaterial color="#f7fafa" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[3.0, 0.9, 1.06]} />
          <meshStandardMaterial color="#dbe8e5" roughness={0.75} />
        </mesh>
        {/* sink */}
        <mesh position={[-0.8, 1.005, 0.05]}>
          <boxGeometry args={[0.7, 0.02, 0.45]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[-0.8, 1.02, -0.2]}>
          <cylinderGeometry args={[0.02, 0.02, 0.3, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[-0.8, 1.17, -0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.22, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
        </mesh>
        <Glassware position={[0.75, 1.0, 0.05]} />
        <Bottle position={[1.2, 1.0, -0.2]} color="#0ea5e9" height={0.24} />
        <Bottle position={[1.34, 1.0, 0.1]} color="#f59e0b" height={0.2} />
      </group>

      {/* wall clock */}
      <group position={[0, 2.9, -4.98]}>
        <mesh>
          <cylinderGeometry args={[0.24, 0.24, 0.03, 28]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.05, 0.02]} rotation={[0, 0, -0.6]}>
          <boxGeometry args={[0.015, 0.13, 0.01]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.04, -0.03, 0.02]} rotation={[0, 0, -2.1]}>
          <boxGeometry args={[0.012, 0.1, 0.01]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  EQUIPMENT MODELS
// ─────────────────────────────────────────────────────────────────────────────

function PhMeterModel() {
  return (
    <group>
      <mesh position={[0, 0.11, 0]} castShadow>
        <boxGeometry args={[0.34, 0.22, 0.26]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.14, 0.135]}>
        <boxGeometry args={[0.22, 0.1, 0.02]} />
        <meshStandardMaterial color="#0f172a" emissive="#34d399" emissiveIntensity={0.7} />
      </mesh>
      <mesh position={[0.2, 0.24, -0.05]}>
        <cylinderGeometry args={[0.014, 0.014, 0.42, 10]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[0.1, 0.45, -0.03]}>
        <boxGeometry args={[0.22, 0.018, 0.018]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.35} />
      </mesh>
      <mesh position={[-0.01, 0.3, -0.03]}>
        <cylinderGeometry args={[0.012, 0.012, 0.28, 10]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.3} />
      </mesh>
      <mesh position={[-0.36, 0.09, 0.03]}>
        <cylinderGeometry args={[0.075, 0.07, 0.16, 18, 1, true]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.4} roughness={0.05} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.36, 0.055, 0.03]}>
        <cylinderGeometry args={[0.065, 0.06, 0.09, 18]} />
        <meshStandardMaterial color="#f59e0b" transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

function BalanceModel() {
  return (
    <group>
      <mesh position={[0, 0.035, 0]} castShadow>
        <boxGeometry args={[0.38, 0.07, 0.32]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.02, 24]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.4} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.075, 0.075, 0.22, 18, 1, true]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.35} roughness={0.05} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[0.065, 0.065, 0.1, 18]} />
        <meshStandardMaterial color="#7dd3fc" transparent opacity={0.7} />
      </mesh>
      <mesh position={[0, 0.33, 0]}>
        <cylinderGeometry args={[0.03, 0.035, 0.06, 14]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.45} />
      </mesh>
      <mesh position={[0, 0.08, 0.17]}>
        <boxGeometry args={[0.14, 0.05, 0.02]} />
        <meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function CentrifugeModel({ active }: { active: boolean }) {
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rotor.current && active) rotor.current.rotation.y += dt * 6;
  });
  return (
    <group>
      <mesh position={[0, 0.085, 0]} castShadow>
        <cylinderGeometry args={[0.21, 0.22, 0.17, 26]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.185, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.035, 26]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.2} />
      </mesh>
      <group ref={rotor} position={[0, 0.205, 0]}>
        <mesh>
          <cylinderGeometry args={[0.145, 0.145, 0.025, 22]} />
          <meshStandardMaterial color="#64748b" metalness={0.3} roughness={0.4} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            position={[Math.cos((i * Math.PI) / 2) * 0.1, 0.02, Math.sin((i * Math.PI) / 2) * 0.1]}
          >
            <boxGeometry args={[0.05, 0.05, 0.05]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.25} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 0.06, 0.215]}>
        <boxGeometry args={[0.16, 0.06, 0.02]} />
        <meshStandardMaterial color="#0f172a" emissive="#34d399" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function MicroscopeModel({ scale = 1 }: { scale?: number }) {
  return (
    <group scale={scale}>
      <mesh position={[0, 0.03, 0]} castShadow>
        <boxGeometry args={[0.24, 0.06, 0.3]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.22, -0.1]} castShadow>
        <boxGeometry args={[0.06, 0.34, 0.1]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.19, 0.03]}>
        <boxGeometry args={[0.2, 0.02, 0.2]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.375, -0.01]} rotation={[-0.4, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.04, 0.26, 16]} />
        <meshStandardMaterial color="#475569" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.505, -0.05]} rotation={[-0.4, 0, 0]}>
        <cylinderGeometry args={[0.024, 0.026, 0.07, 14]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.27, 0.04]}>
        <cylinderGeometry args={[0.04, 0.04, 0.055, 16]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.4} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.225, 0.045]}>
        <cylinderGeometry args={[0.016, 0.012, 0.07, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.07, 0.06]}>
        <cylinderGeometry args={[0.05, 0.05, 0.012, 18]} />
        <meshStandardMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[0, 0.205, 0.05]}>
        <boxGeometry args={[0.13, 0.005, 0.05]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.75} />
      </mesh>
      <mesh position={[0.12, 0.12, -0.02]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.03, 0.03, 0.025, 16]} />
        <meshStandardMaterial color="#64748b" roughness={0.4} />
      </mesh>
    </group>
  );
}

function CellStationModel() {
  return (
    <group>
      <group position={[-0.12, 0, 0]}>
        <MicroscopeModel scale={0.78} />
      </group>
      <group position={[0.22, 0, 0.05]}>
        <mesh position={[0, 0.03, 0]} castShadow>
          <boxGeometry args={[0.2, 0.06, 0.22]} />
          <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.075, -0.02]}>
          <boxGeometry args={[0.12, 0.03, 0.08]} />
          <meshStandardMaterial color="#0f172a" emissive="#34d399" emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[0.14, 0.02, 0.12]}>
          <boxGeometry args={[0.14, 0.03, 0.07]} />
          <meshStandardMaterial color="#bae6fd" transparent opacity={0.7} />
        </mesh>
        <mesh position={[-0.14, 0.03, 0.12]}>
          <cylinderGeometry args={[0.03, 0.03, 0.06, 12]} />
          <meshStandardMaterial color="#38bdf8" transparent opacity={0.75} />
        </mesh>
      </group>
    </group>
  );
}

function BradfordModel() {
  const shades = [0.15, 0.3, 0.45, 0.62, 0.78, 0.95, 0.7];
  return (
    <group>
      <mesh position={[0.05, 0.12, 0]} castShadow>
        <boxGeometry args={[0.36, 0.24, 0.28]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
      </mesh>
      <mesh position={[0.05, 0.14, 0.145]}>
        <boxGeometry args={[0.26, 0.12, 0.02]} />
        <meshStandardMaterial color="#1e293b" emissive="#a78bfa" emissiveIntensity={0.45} />
      </mesh>
      {shades.map((o, i) => (
        <mesh key={i} position={[-0.3 + i * 0.07, 0.06, 0.14]} castShadow>
          <boxGeometry args={[0.035, 0.12, 0.035]} />
          <meshStandardMaterial color="#7c3aed" transparent opacity={o} />
        </mesh>
      ))}
      <mesh position={[0.05, 0.245, 0]}>
        <boxGeometry args={[0.2, 0.012, 0.16]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.4} />
      </mesh>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  STATION WITH LABEL + RING
// ─────────────────────────────────────────────────────────────────────────────

function StationModel({
  id,
  labelY,
  position,
  hovered,
  done,
  onOpen,
}: {
  id: StationId;
  labelY: number;
  position: [number, number, number];
  hovered: boolean;
  done: boolean;
  onOpen: (id: StationId) => void;
}) {
  const ring = useRef<THREE.Mesh>(null);
  const exp = useMemo(() => LAB_EXPERIMENTS.find((e) => e.id === id)!, [id]);

  useFrame((state) => {
    if (!ring.current) return;
    const s = 1 + Math.sin(state.clock.elapsedTime * 3) * (hovered ? 0.12 : 0.04);
    ring.current.scale.set(s, s, 1);
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onOpen(id);
  };

  return (
    <group position={[position[0], 1.0, position[2]]}>
      <group
        onClick={handleClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        {id === "ph" && <PhMeterModel />}
        {id === "saline" && <BalanceModel />}
        {id === "centrifuge" && <CentrifugeModel active={hovered || done} />}
        {id === "cellcount" && <CellStationModel />}
        {id === "bradford" && <BradfordModel />}
        {id === "microscope" && <MicroscopeModel />}
      </group>

      {/* interaction ring on the bench surface */}
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[0.42, 0.5, 40]} />
        <meshBasicMaterial
          color={done ? "#34d399" : hovered ? "#10b981" : "#94a3b8"}
          transparent
          opacity={hovered ? 0.95 : 0.35}
        />
      </mesh>

      <Html
        position={[0, labelY - 1.0, 0]}
        center
        distanceFactor={8}
        style={{ pointerEvents: "none", userSelect: "none" }}
      >
        <div
          dir="rtl"
          className={
            "flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[12px] font-bold shadow-lg backdrop-blur-sm transition-all " +
            (hovered
              ? "border-emerald-300 bg-emerald-600 text-white shadow-emerald-900/30"
              : done
                ? "border-emerald-200 bg-white/95 text-emerald-700"
                : "border-white/60 bg-slate-900/80 text-white")
          }
        >
          {done && <span>✓</span>}
          <span>{exp.title}</span>
        </div>
      </Html>
    </group>
  );
}

export function LabStations({
  hoveredId,
  progress,
  onOpen,
}: {
  hoveredId: StationId | null;
  progress: Record<string, StationProgress>;
  onOpen: (id: StationId) => void;
}) {
  return (
    <group>
      {LAB_EXPERIMENTS.map((exp) => (
        <StationModel
          key={exp.id}
          id={exp.id}
          labelY={exp.labelY}
          position={exp.position}
          hovered={hoveredId === exp.id}
          done={Boolean(progress[exp.id]?.done)}
          onOpen={onOpen}
        />
      ))}
    </group>
  );
}
