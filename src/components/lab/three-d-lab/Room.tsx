import { useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RealisticLabRoom } from "./LabRealistic";
import * as THREE from "three";
import { LAB_EXPERIMENTS } from "./experiments";
import { ROOM_BY_ID } from "./rooms";
import { SAMPLES_BY_ROOM, type LabSample } from "./samples";
import { makeLabelTexture } from "./labels";
import { useLabStore, type RoomId, type StationId, type StationProgress } from "@/lib/virtual-lab-3d/lab-store";

// ─────────────────────────────────────────────────────────────────────────────
//  SMALL PROPS (shared decor)
// ─────────────────────────────────────────────────────────────────────────────

function Bottle({
  position,
  color,
  height = 0.22,
  scale = 1,
}: {
  position: [number, number, number];
  color: string;
  height?: number;
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.05, height, 12]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      <mesh position={[0, height * 0.55, 0.048]}>
        <boxGeometry args={[0.055, height * 0.42, 0.004]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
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

function TubeRack({
  position,
  colors = ["#f97316", "#38bdf8", "#a855f7", "#22c55e", "#ef4444", "#eab308"],
}: {
  position: [number, number, number];
  colors?: string[];
}) {
  return (
    <group position={position}>
      <mesh position={[0, 0.03, 0]} castShadow>
        <boxGeometry args={[colors.length * 0.055 + 0.05, 0.06, 0.12]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.6} />
      </mesh>
      {colors.map((c, i) => (
        <group key={i} position={[-((colors.length - 1) * 0.055) / 2 + i * 0.055, 0.06, 0]}>
          <mesh position={[0, 0.055, 0]} castShadow>
            <cylinderGeometry args={[0.017, 0.017, 0.11, 10]} />
            <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.55} roughness={0.1} />
          </mesh>
          <mesh position={[0, 0.025, 0]}>
            <cylinderGeometry args={[0.014, 0.014, 0.05, 10]} />
            <meshStandardMaterial color={c} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.115, 0]}>
            <cylinderGeometry args={[0.019, 0.019, 0.018, 10]} />
            <meshStandardMaterial color={c} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function TipBox({ position, color = "#38bdf8" }: { position: [number, number, number]; color?: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.035, 0]} castShadow>
        <boxGeometry args={[0.24, 0.07, 0.16]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.045, 0]}>
        <boxGeometry args={[0.2, 0.02, 0.12]} />
        <meshStandardMaterial color={color} transparent opacity={0.55} roughness={0.3} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[-0.07 + (i % 4) * 0.047, 0.075, i < 4 ? -0.03 : 0.03]}>
          <coneGeometry args={[0.012, 0.05, 8]} />
          <meshStandardMaterial color="#fbbf24" roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function Burner({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.085, 0.06, 18]} />
        <meshStandardMaterial color="#475569" metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.022, 0.03, 0.1, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.17, 0]}>
        <coneGeometry args={[0.02, 0.07, 10]} />
        <meshStandardMaterial color="#60a5fa" emissive="#3b82f6" emissiveIntensity={1.4} transparent opacity={0.85} />
      </mesh>
      <mesh position={[0.09, 0.04, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.04, 10]} />
        <meshStandardMaterial color="#ef4444" roughness={0.4} />
      </mesh>
    </group>
  );
}

function Poster({
  position,
  rotation,
  color,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[0.95, 1.3, 0.03]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.42, 0.02]}>
        <planeGeometry args={[0.78, 0.28]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      {[0.12, -0.02, -0.16, -0.3].map((y, i) => (
        <mesh key={i} position={[i % 2 === 0 ? -0.05 : 0.03, y, 0.02]}>
          <planeGeometry args={[i % 2 === 0 ? 0.6 : 0.48, 0.05]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, -0.48, 0.02]}>
        <planeGeometry args={[0.5, 0.14]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
      </mesh>
    </group>
  );
}

function IncubatorModel({ position }: { position: [number, number, number] }) {
  const led = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((s) => {
    if (led.current) led.current.emissiveIntensity = 0.6 + Math.sin(s.clock.elapsedTime * 2.5) * 0.4;
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.62, 0]} castShadow>
        <boxGeometry args={[0.78, 1.24, 0.62]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.72, 0.315]}>
        <boxGeometry args={[0.52, 0.62, 0.02]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.35} roughness={0.05} />
      </mesh>
      {/* shelves inside */}
      {[0.6, 0.78].map((y) => (
        <mesh key={y} position={[0, y, 0.31]}>
          <boxGeometry args={[0.48, 0.015, 0.015]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 1.18, 0.315]}>
        <boxGeometry args={[0.6, 0.08, 0.02]} />
        <meshStandardMaterial ref={led} color="#0f172a" emissive="#34d399" emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[0.38, 0.7, 0.32]}>
        <boxGeometry args={[0.03, 0.18, 0.03]} />
        <meshStandardMaterial color="#64748b" metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  );
}

function FridgeModel({
  position,
  temp = "4°C",
  accent = "#22d3ee",
  deepFreeze = false,
}: {
  position: [number, number, number];
  temp?: string;
  accent?: string;
  deepFreeze?: boolean;
}) {
  const led = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((s) => {
    if (led.current) led.current.emissiveIntensity = 0.65 + Math.sin(s.clock.elapsedTime * 2.2) * 0.2;
  });
  const body = deepFreeze ? "#e8eef5" : "#f1f5f9";
  const frost = deepFreeze ? "#dbeafe" : "#bae6fd";
  const liquidColors = deepFreeze ? ["#7dd3fc", "#a5b4fc", "#f0abfc", "#e2e8f0"] : ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444"];
  return (
    <group position={position}>
      <mesh position={[0, 0.95, 0]} castShadow>
        <boxGeometry args={[0.8, 1.9, 0.66]} />
        <meshStandardMaterial color={body} roughness={deepFreeze ? 0.55 : 0.4} metalness={deepFreeze ? 0.25 : 0.1} />
      </mesh>
      {deepFreeze && (
        <mesh position={[0, 0.78, 0.015]}>
          <boxGeometry args={[0.84, 0.5, 0.68]} />
          <meshStandardMaterial color="#e0f2fe" roughness={0.85} transparent opacity={0.35} />
        </mesh>
      )}
      <mesh position={[0, 1.15, 0.335]}>
        <boxGeometry args={[0.56, 0.95, 0.02]} />
        <meshPhysicalMaterial color={frost} transparent opacity={deepFreeze ? 0.55 : 0.35} roughness={0.05} />
      </mesh>
      {[0.78, 1.0, 1.22, 1.44].map((y, i) => (
        <group key={y} position={[0, y, 0.33]}>
          <Glassware position={[-0.16 + (i % 2) * 0.28, -0.02, 0.02]} />
          <Bottle position={[0.12 - (i % 2) * 0.24, 0, 0]} color={liquidColors[i]} height={0.18} />
        </group>
      ))}
      <mesh position={[0.34, 1.15, 0.35]}>
        <boxGeometry args={[0.03, 0.4, 0.03]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.72, 0.335]}>
        <boxGeometry args={[0.6, 0.12, 0.02]} />
        <meshStandardMaterial ref={led} color="#0f172a" emissive={accent} emissiveIntensity={0.75} />
      </mesh>
      {deepFreeze && (
        <group position={[0, 0.34, 0.35]}>
          <mesh>
            <boxGeometry args={[0.62, 0.18, 0.03]} />
            <meshStandardMaterial color="#334155" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[0.18, 0.07, 0.01]} />
            <meshStandardMaterial color="#0f172a" emissive="#38bdf8" emissiveIntensity={0.85} />
          </mesh>
        </group>
      )}
      {/* tiny tag under the readout (shows the storage temperature in 3D) */}
      <mesh position={[0, 1.58, 0.338]}>
        <boxGeometry args={[0.32, 0.05, 0.008]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
      <mesh position={[0.14, 1.58, 0.344]}>
        <boxGeometry args={[0.1, 0.02, 0.004]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.4} />
      </mesh>
      {/* hidden data attribute keeps the label available for screen readers via title below */}
      <group userData={{ temperature: temp, deepFreeze }} />
    </group>
  );
}

function UltraLowFreezerModel({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <FridgeModel position={[0, 0, 0]} temp="-80°C" accent="#38bdf8" deepFreeze />
      {/* extra thick insulated door + frost vents */}
      <mesh position={[0, 1.1, 0.355]} castShadow>
        <boxGeometry args={[0.78, 1.5, 0.08]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.5} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.55, 0.405]}>
        <boxGeometry args={[0.5, 0.16, 0.02]} />
        <meshStandardMaterial color="#0f172a" emissive="#38bdf8" emissiveIntensity={0.9} />
      </mesh>
      <mesh position={[0.33, 1.1, 0.42]}>
        <boxGeometry args={[0.04, 0.5, 0.05]} />
        <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.25} />
      </mesh>
      {[0.72, 0.96, 1.2].map((y) => (
        <mesh key={y} position={[-0.3, y, 0.41]}>
          <boxGeometry args={[0.12, 0.025, 0.012]} />
          <meshStandardMaterial color="#93c5fd" emissive="#60a5fa" emissiveIntensity={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function FumeHoodModel({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* cabinet base */}
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[1.5, 0.9, 0.72]} />
        <meshStandardMaterial color="#dfe7e2" roughness={0.6} />
      </mesh>
      {[-0.4, 0.4].map((x) => (
        <mesh key={x} position={[x, 0.45, 0.37]}>
          <boxGeometry args={[0.68, 0.72, 0.02]} />
          <meshStandardMaterial color="#eaf1ec" roughness={0.65} />
        </mesh>
      ))}
      {/* worktop */}
      <mesh position={[0, 0.93, 0]} castShadow>
        <boxGeometry args={[1.52, 0.08, 0.78]} />
        <meshStandardMaterial color="#334155" roughness={0.4} />
      </mesh>
      {/* side posts + top canopy */}
      {[-0.7, 0.7].map((x) => (
        <mesh key={x} position={[x, 1.55, -0.3]} castShadow>
          <boxGeometry args={[0.1, 1.3, 0.14]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, 2.2, -0.1]} castShadow>
        <boxGeometry args={[1.52, 0.42, 0.62]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
      </mesh>
      {/* sash glass */}
      <mesh position={[0, 1.55, 0.02]}>
        <boxGeometry args={[1.3, 0.85, 0.025]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.25} roughness={0.05} />
      </mesh>
      {/* interior light + exhaust grille */}
      <mesh position={[0, 2.0, 0.15]}>
        <boxGeometry args={[1.0, 0.04, 0.05]} />
        <meshStandardMaterial color="#f8fafc" emissive="#fef9c3" emissiveIntensity={0.8} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[-0.5 + i * 0.2, 2.02, 0.22]}>
          <boxGeometry args={[0.12, 0.015, 0.02]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
      ))}
      {/* glassware and hotplate inside */}
      <Bottle position={[-0.4, 0.97, 0.05]} color="#38bdf8" height={0.2} />
      <Bottle position={[-0.18, 0.97, 0.08]} color="#f59e0b" height={0.18} />
      <mesh position={[0.28, 1.04, 0.02]}>
        <cylinderGeometry args={[0.13, 0.14, 0.14, 20]} />
        <meshStandardMaterial color="#334155" roughness={0.4} />
      </mesh>
      <mesh position={[0.28, 1.12, 0.02]}>
        <cylinderGeometry args={[0.11, 0.11, 0.03, 20]} />
        <meshStandardMaterial color="#0f172a" emissive="#f97316" emissiveIntensity={0.55} />
      </mesh>
    </group>
  );
}

function DryingRackModel({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.03, 0]} castShadow>
        <boxGeometry args={[0.52, 0.06, 0.24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.45} metalness={0.3} />
      </mesh>
      {[-0.18, -0.06, 0.06, 0.18].map((x, i) => (
        <group key={x} position={[x, 0.08, 0]}>
          <mesh position={[0, 0.12 + (i % 2) * 0.04, 0]}>
            <cylinderGeometry args={[0.035, 0.03, 0.26, 10, 1, true]} />
            <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.45} roughness={0.05} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function ShakerIncubatorModel({ position }: { position: [number, number, number] }) {
  const platform = useRef<THREE.Group>(null);
  useFrame((s, dt) => {
    if (platform.current) {
      platform.current.rotation.y += dt * 1.6;
      platform.current.position.y = 0.56 + Math.sin(s.clock.elapsedTime * 5) * 0.008;
    }
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.43, 0]} castShadow>
        <boxGeometry args={[0.72, 0.86, 0.62]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.6, 0.32]}>
        <boxGeometry args={[0.5, 0.48, 0.02]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.35} roughness={0.05} />
      </mesh>
      <group ref={platform} position={[0, 0.56, 0.05]}>
        <mesh>
          <cylinderGeometry args={[0.18, 0.18, 0.03, 20]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.4} roughness={0.35} />
        </mesh>
        <Glassware position={[-0.07, 0.02, 0]} />
        <Bottle position={[0.09, 0.02, 0.04]} color="#34d399" height={0.16} />
      </group>
      <mesh position={[0, 0.82, 0.325]}>
        <boxGeometry args={[0.42, 0.08, 0.02]} />
        <meshStandardMaterial color="#0f172a" emissive="#34d399" emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
}

function GasCylinderModel({ position, color = "#0ea5e9" }: { position: [number, number, number]; color?: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.17, 1.1, 20]} />
        <meshStandardMaterial color={color} roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.06, 0.09, 0.12, 14]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.24, 0]}>
        <cylinderGeometry args={[0.025, 0.03, 0.08, 10]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.8, 0.17]}>
        <boxGeometry args={[0.18, 0.12, 0.02]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
    </group>
  );
}

function EyeWash({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[0.22, 0.9, 0.22]} />
        <meshStandardMaterial color="#10b981" roughness={0.6} />
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <boxGeometry args={[0.3, 0.3, 0.06]} />
        <meshStandardMaterial color="#059669" roughness={0.5} />
      </mesh>
      <mesh position={[-0.06, 0.98, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.08, 14]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      <mesh position={[0.06, 0.98, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.08, 14]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} />
      </mesh>
      {/* green safety cross */}
      <mesh position={[0, 1.0, 0.035]}>
        <planeGeometry args={[0.14, 0.045]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0, 1.0, 0.035]}>
        <planeGeometry args={[0.045, 0.14]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

function BiohazardBin({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.24, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.15, 0.48, 18]} />
        <meshStandardMaterial color="#facc15" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 0.05, 18]} />
        <meshStandardMaterial color="#f59e0b" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.28, 0.16]}>
        <planeGeometry args={[0.14, 0.14]} />
        <meshStandardMaterial color="#1f2937" />
      </mesh>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  LAB SAMPLES & ADVANCED EQUIPMENT
// ─────────────────────────────────────────────────────────────────────────────

function PetriDish({
  position,
  color = "#f59e0b",
  colonies = 14,
  scale = 1,
}: {
  position: [number, number, number];
  color?: string;
  colonies?: number;
  scale?: number;
}) {
  // Deterministic pseudo-random colony positions so the dish never flickers.
  const points = useMemo(
    () =>
      Array.from({ length: colonies }, (_, i) => {
        const angle = i * 2.399963;
        const radius = 0.012 + ((i * 37) % 100) / 100 * 0.105;
        return [Math.cos(angle) * radius, 0.012 + (i % 3) * 0.001, Math.sin(angle) * radius] as [number, number, number];
      }),
    [colonies],
  );
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.018, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.036, 26]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.32} roughness={0.05} />
      </mesh>
      <mesh position={[0, 0.022, 0]}>
        <cylinderGeometry args={[0.128, 0.128, 0.018, 26]} />
        <meshStandardMaterial color={color} roughness={0.55} transparent opacity={0.85} />
      </mesh>
      {points.map((p, i) => (
        <mesh key={i} position={[p[0], 0.036, p[2]]}>
          <sphereGeometry args={[0.011 + (i % 3) * 0.003, 8, 8]} />
          <meshStandardMaterial color={i % 4 === 0 ? "#fef08a" : "#f8fafc"} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.042, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.14, 0.006, 8, 26]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.55} roughness={0.05} />
      </mesh>
    </group>
  );
}

function CultureFlask({
  position,
  color = "#f59e0b",
  scale = 1,
}: {
  position: [number, number, number];
  color?: string;
  scale?: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.09, 0]} castShadow>
        <cylinderGeometry args={[0.105, 0.125, 0.18, 22, 1, true]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.3} roughness={0.05} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.095, 0.112, 0.085, 22]} />
        <meshStandardMaterial color={color} transparent opacity={0.72} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.225, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.05, 0.11, 18]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.35} roughness={0.05} />
      </mesh>
      <mesh position={[0, 0.29, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.025, 16]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.4} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[Math.sin(i * 1.7) * 0.05, 0.04 + i * 0.012, Math.cos(i * 2.1) * 0.05]}>
          <sphereGeometry args={[0.008, 6, 6]} />
          <meshStandardMaterial color="#fde68a" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function MicroplateModel({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const shades = [0.12, 0.2, 0.32, 0.5, 0.68, 0.86];
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.02, 0]} castShadow>
        <boxGeometry args={[0.42, 0.04, 0.28]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
      </mesh>
      {Array.from({ length: 6 }, (_, col) =>
        Array.from({ length: 4 }, (_, row) => (
          <mesh key={`${col}-${row}`} position={[-0.16 + col * 0.064, 0.043, -0.09 + row * 0.06]}>
            <cylinderGeometry args={[0.021, 0.021, 0.01, 12]} />
            <meshStandardMaterial color="#7c3aed" transparent opacity={shades[col]} roughness={0.25} />
          </mesh>
        )),
      )}
    </group>
  );
}

function DnaHelixModel({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const rungs = useMemo(() => Array.from({ length: 16 }, (_, i) => i), []);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.17, 0.06, 20]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.3} />
      </mesh>
      {rungs.map((i) => {
        const y = 0.12 + i * 0.075;
        const angle = i * 0.62;
        const x1 = Math.sin(angle) * 0.14;
        const z1 = Math.cos(angle) * 0.14;
        const x2 = -x1;
        const z2 = -z1;
        return (
          <group key={i}>
            <mesh position={[x1, y, z1]}>
              <sphereGeometry args={[0.036, 12, 12]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#38bdf8" : "#0ea5e9"} roughness={0.3} metalness={0.15} />
            </mesh>
            <mesh position={[x2, y, z2]}>
              <sphereGeometry args={[0.036, 12, 12]} />
              <meshStandardMaterial color={i % 2 === 0 ? "#a78bfa" : "#8b5cf6"} roughness={0.3} metalness={0.15} />
            </mesh>
            <mesh position={[0, y, 0]} rotation={[0, -angle, Math.PI / 2]}>
              <cylinderGeometry args={[0.012, 0.012, 0.26, 8]} />
              <meshStandardMaterial color={i % 3 === 0 ? "#fbbf24" : "#e2e8f0"} roughness={0.4} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function MoleculeModel({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const atoms: { p: [number, number, number]; c: string; r: number }[] = [
    { p: [0, 0.26, 0], c: "#0f172a", r: 0.09 },
    { p: [0.2, 0.36, 0], c: "#ef4444", r: 0.065 },
    { p: [-0.2, 0.36, 0], c: "#ef4444", r: 0.065 },
    { p: [0, 0.1, 0.18], c: "#e2e8f0", r: 0.055 },
    { p: [0.24, 0.14, 0.08], c: "#38bdf8", r: 0.05 },
    { p: [-0.24, 0.14, 0.08], c: "#38bdf8", r: 0.05 },
  ];
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.14, 0.04, 18]} />
        <meshStandardMaterial color="#475569" roughness={0.4} />
      </mesh>
      {atoms.map((a, i) => (
        <mesh key={i} position={a.p}>
          <sphereGeometry args={[a.r, 16, 16]} />
          <meshStandardMaterial color={a.c} roughness={0.25} metalness={0.15} />
        </mesh>
      ))}
    </group>
  );
}

function AutoclaveModel({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.62, 0]} castShadow>
        <boxGeometry args={[0.82, 1.24, 0.72]} />
        <meshStandardMaterial color="#dbe4e8" roughness={0.4} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.78, 0.37]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.27, 0.27, 0.05, 26]} />
        <meshStandardMaterial color="#64748b" roughness={0.3} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.78, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.04, 22]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.55} roughness={0.1} />
      </mesh>
      <mesh position={[0, 1.04, 0.36]}>
        <boxGeometry args={[0.18, 0.1, 0.02]} />
        <meshStandardMaterial color="#0f172a" emissive="#34d399" emissiveIntensity={0.7} />
      </mesh>
      <mesh position={[0.16, 1.19, 0.36]}>
        <cylinderGeometry args={[0.02, 0.02, 0.03, 10]} />
        <meshStandardMaterial color="#ef4444" roughness={0.4} />
      </mesh>
      <mesh position={[-0.16, 1.19, 0.36]}>
        <cylinderGeometry args={[0.02, 0.02, 0.03, 10]} />
        <meshStandardMaterial color="#22c55e" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.3, 0.36]}>
        <boxGeometry args={[0.5, 0.03, 0.02]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.5} />
      </mesh>
    </group>
  );
}

function BiosafetyHood({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[1.5, 1.0, 0.7]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.12, 0.05]} castShadow>
        <boxGeometry args={[1.5, 0.26, 0.72]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.16, 0.42]}>
        <boxGeometry args={[1.3, 0.16, 0.02]} />
        <meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.5} />
      </mesh>
      <mesh position={[0, 0.86, 0.36]} rotation={[0.25, 0, 0]}>
        <boxGeometry args={[1.2, 0.44, 0.02]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.28} roughness={0.05} />
      </mesh>
      {[-0.45, 0, 0.45].map((x) => (
        <mesh key={x} position={[x, 1.005, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.05, 10]} />
          <meshStandardMaterial color="#fef08a" emissive="#fde047" emissiveIntensity={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[1.4, 0.06, 0.6]} />
        <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.3} />
      </mesh>
    </group>
  );
}

function RoomDecor({ room }: { room: RoomId }) {
  if (room === "chemistry") {
    return (
      <group>
        {/* volumetric flasks & reagent tray on the back bench */}
        {[0.1, 0.45, 0.8].map((x, i) => (
          <group key={x} position={[x, 1.0, -4.62]}>
            <mesh position={[0, 0.09, 0]}>
              <sphereGeometry args={[0.075, 16, 16]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.35} roughness={0.05} />
            </mesh>
            <mesh position={[0, 0.05, 0]}>
              <sphereGeometry args={[0.062, 14, 14]} />
              <meshStandardMaterial color={["#38bdf8", "#fbbf24", "#f472b6"][i]} transparent opacity={0.7} />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.016, 0.02, 0.14, 10]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.45} />
            </mesh>
          </group>
        ))}
        <MoleculeModel position={[3.1, 1.0, -4.6]} scale={1.15} />
        <TubeRack position={[1.7, 1.0, -4.55]} colors={["#f97316", "#fbbf24", "#38bdf8", "#a855f7", "#34d399"]} />
        <Burner position={[-3.65, 1.0, -4.55]} />
        <Glassware position={[4.4, 1.0, -4.6]} />
        <Bottle position={[5.3, 1.0, -4.55]} color="#0ea5e9" height={0.26} />
        <Bottle position={[5.05, 1.0, -4.7]} color="#ef4444" height={0.2} />
        <DryingRackModel position={[-6.52, 1.0, 0.15]} />
        {/* chemistry signature equipment: fume hood, reagent fridge, gas cylinder */}
        <FumeHoodModel position={[-2.35, 0, 4.55]} />
        <FridgeModel position={[6.55, 0, -4.62]} temp="4°C" accent="#22d3ee" />
        <GasCylinderModel position={[-6.55, 0, 4.55]} color="#f97316" />
      </group>
    );
  }
  if (room === "molecular") {
    return (
      <group>
        <DnaHelixModel position={[4.2, 1.0, -4.5]} scale={1.05} />
        <TubeRack position={[0.8, 1.0, -4.55]} colors={["#38bdf8", "#38bdf8", "#a855f7", "#a855f7", "#f97316", "#22c55e"]} />
        <TipBox position={[2.1, 1.0, -4.62]} color="#38bdf8" />
        <TipBox position={[2.55, 1.0, -4.62]} color="#a855f7" />
        <Glassware position={[5.35, 1.0, -4.6]} />
        <Bottle position={[3.2, 1.0, -4.62]} color="#0ea5e9" height={0.2} />
        {/* ice bucket next to PCR area */}
        <group position={[-3.4, 1.0, -4.58]}>
          <mesh position={[0, 0.07, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.14, 0.16, 20]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.145, 0.145, 0.03, 20]} />
            <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.65} roughness={0.1} />
          </mesh>
          {[-0.06, 0, 0.06].map((x, i) => (
            <mesh key={x} position={[x, 0.19, i === 1 ? 0.03 : -0.02]}>
              <cylinderGeometry args={[0.014, 0.014, 0.06, 8]} />
              <meshPhysicalMaterial color={["#f97316", "#38bdf8", "#22c55e"][i]} transparent opacity={0.8} />
            </mesh>
          ))}
        </group>
        {/* molecular signature equipment: -80 freezer, -20 fridge, biosafety hood, shaker */}
        <UltraLowFreezerModel position={[-6.55, 0, -4.62]} />
        <FridgeModel position={[6.55, 0, -4.62]} temp="-20°C" accent="#38bdf8" deepFreeze />
        <BiosafetyHood position={[-1.9, 0, 4.55]} />
        <ShakerIncubatorModel position={[3.0, 0, 4.52]} />
      </group>
    );
  }
  return (
    <group>
      <PetriDish position={[1.0, 1.0, -4.6]} color="#f59e0b" colonies={18} />
      <PetriDish position={[1.35, 1.0, -4.55]} color="#fb7185" colonies={9} scale={0.9} />
      <PetriDish position={[1.18, 1.032, -4.58]} color="#34d399" colonies={6} scale={0.82} />
      <CultureFlask position={[2.35, 1.0, -4.58]} color="#f59e0b" scale={1.05} />
      <CultureFlask position={[2.85, 1.0, -4.62]} color="#38bdf8" scale={0.9} />
      <PetriDish position={[3.55, 1.0, -4.58]} color="#a78bfa" colonies={12} scale={1.05} />
      <Glassware position={[4.5, 1.0, -4.6]} />
      <TubeRack position={[-3.35, 1.0, -4.55]} colors={["#facc15", "#facc15", "#38bdf8", "#38bdf8", "#f97316"]} />
      {/* hanging bacterial cell model on back wall shelf */}
      <group position={[-0.4, 2.4, -4.82]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[i * 0.22 - 0.22, 0, 0]} rotation={[0, 0, i % 2 === 0 ? 0.2 : -0.3]}>
            <capsuleGeometry args={[0.045, 0.16, 8, 12]} />
            <meshStandardMaterial color={i === 1 ? "#34d399" : "#38bdf8"} roughness={0.35} />
          </mesh>
        ))}
      </group>
      {/* microbiology signature equipment: incubator, culture fridge, autoclave, shaker incubator */}
      <IncubatorModel position={[-6.55, 0, -4.62]} />
      <FridgeModel position={[6.55, 0, -4.62]} temp="4°C" accent="#34d399" />
      <AutoclaveModel position={[3.1, 0, 4.5]} />
      <ShakerIncubatorModel position={[-2.6, 0, 4.52]} />
      {/* culture plate stacks on the right bench */}
      {[0, 1, 2, 3].map((i) => (
        <PetriDish key={i} position={[6.52, 1.07 + i * 0.032, -1.45]} color={i % 2 ? "#fb7185" : "#f59e0b"} colonies={8} scale={0.8} />
      ))}
      <GasCylinderModel position={[6.55, 0, 4.5]} color="#16a34a" />
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  ROOM SHELL
// ─────────────────────────────────────────────────────────────────────────────

export function LabRoom({ room = "chemistry" }: { room?: RoomId }) {
  return <RealisticLabRoom room={room} />;
}

// Legacy flat room kept below only for historical reference; the exported
// LabRoom above renders the realistic PBR environment from LabRealistic.tsx.
export function LegacyLabRoom({ room = "chemistry" }: { room?: RoomId }) {
  const meta = ROOM_BY_ID[room];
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
        <meshStandardMaterial color={meta.floor} roughness={0.85} />
      </mesh>
      <gridHelper args={[14, 28, meta.floorLine, meta.floorLine]} position={[0, 0.004, 0]} />
      {/* safety-line walkway */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 2.7]}>
        <planeGeometry args={[8.4, 0.06]} />
        <meshStandardMaterial color="#10b981" transparent opacity={0.35} />
      </mesh>

      {/* ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.4, 0]}>
        <planeGeometry args={[14.4, 10.4]} />
        <meshStandardMaterial color={meta.ceiling} roughness={0.9} />
      </mesh>
      {panels.map((p, i) => (
        <mesh key={i} position={p} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.9, 0.55]} />
          <meshStandardMaterial color="#ffffff" emissive={meta.light} emissiveIntensity={1.15} />
        </mesh>
      ))}
      {/* coloured ceiling trim + floor edge mark the identity of each room */}
      {[-1, 1].map((side) => (
        <mesh key={`ceiling-trim-${side}`} position={[side * 3.7, 3.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6.8, 0.06]} />
          <meshStandardMaterial color={meta.accent} emissive={meta.accent} emissiveIntensity={0.25} />
        </mesh>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, -3.7]}>
        <planeGeometry args={[12.6, 0.1]} />
        <meshStandardMaterial color={meta.accent} transparent opacity={0.28} />
      </mesh>

      {/* walls */}
      <mesh position={[0, 1.7, -5.1]} receiveShadow>
        <boxGeometry args={[14.4, 3.4, 0.2]} />
        <meshStandardMaterial color={meta.wall} roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.7, 5.1]}>
        <boxGeometry args={[14.4, 3.4, 0.2]} />
        <meshStandardMaterial color={meta.wallSide} roughness={0.9} />
      </mesh>
      <mesh position={[-7.1, 1.7, 0]} receiveShadow>
        <boxGeometry args={[0.2, 3.4, 10.4]} />
        <meshStandardMaterial color={meta.wallSide} roughness={0.9} />
      </mesh>
      <mesh position={[7.1, 1.7, 0]} receiveShadow>
        <boxGeometry args={[0.2, 3.4, 10.4]} />
        <meshStandardMaterial color={meta.wallSide} roughness={0.9} />
      </mesh>
      {/* accent stripe + tinted panels on back wall */}
      <mesh position={[0, 2.62, -4.985]}>
        <boxGeometry args={[13.6, 0.05, 0.02]} />
        <meshStandardMaterial color={meta.accent} emissive={meta.accent} emissiveIntensity={0.25} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={`wall-panel-${side}`} position={[side * 4.75, 1.72, -4.985]}>
          <planeGeometry args={[3.4, 1.55]} />
          <meshStandardMaterial color={meta.accentSoft} roughness={0.92} />
        </mesh>
      ))}
      {/* colour stripe along side walls to separate labs at a glance */}
      {[-6.985, 6.985].map((x) => (
        <mesh key={`side-stripe-${x}`} position={[x, 2.62, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[9.8, 0.06]} />
          <meshStandardMaterial color={meta.accent} emissive={meta.accent} emissiveIntensity={0.2} />
        </mesh>
      ))}

      {/* posters on side walls (palette follows the room) */}
      <Poster position={[-6.98, 1.95, -1.6]} rotation={[0, Math.PI / 2, 0]} color={meta.posters[0]} />
      <Poster position={[-6.98, 1.95, 1.7]} rotation={[0, Math.PI / 2, 0]} color={meta.posters[1]} />
      <Poster position={[6.98, 1.95, -1.6]} rotation={[0, -Math.PI / 2, 0]} color={meta.posters[2]} />
      <Poster position={[6.98, 1.95, 1.7]} rotation={[0, -Math.PI / 2, 0]} color={meta.posters[3]} />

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

      {/* exit sign above the door */}
      <group position={[0, 2.5, 4.93]}>
        <mesh>
          <boxGeometry args={[0.7, 0.24, 0.04]} />
          <meshStandardMaterial color="#065f46" emissive="#10b981" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.025]}>
          <planeGeometry args={[0.5, 0.08]} />
          <meshStandardMaterial color="#ecfdf5" emissive="#ecfdf5" emissiveIntensity={0.6} />
        </mesh>
      </group>

      {/* eyewash + biohazard bin */}
      <EyeWash position={[-4.2, 0, 4.6]} />
      <BiohazardBin position={[4.4, 0, 4.55]} />

      {/* wall shelves with reagent bottles */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 3.6, 2.32, -4.9]} castShadow>
            <boxGeometry args={[4.6, 0.05, 0.34]} />
            <meshStandardMaterial color={meta.shelf} roughness={0.7} />
          </mesh>
          <mesh position={[side * 3.6, 1.98, -4.9]}>
            <boxGeometry args={[4.6, 0.05, 0.34]} />
            <meshStandardMaterial color={meta.shelf} roughness={0.7} />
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
          <meshStandardMaterial color={meta.benchTop} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.45, -4.5]} castShadow>
          <boxGeometry args={[11.9, 0.9, 0.86]} />
          <meshStandardMaterial color={meta.cabinet} roughness={0.75} />
        </mesh>
        {/* cabinet door seams */}
        {[-4.9, -3.5, -2.1, -0.7, 0.7, 2.1, 3.5, 4.9].map((x) => (
          <mesh key={x} position={[x, 0.45, -4.06]}>
            <boxGeometry args={[1.34, 0.72, 0.015]} />
            <meshStandardMaterial color={meta.cabinet} roughness={0.7} />
          </mesh>
        ))}
        {/* green front trim */}
        <mesh position={[0, 0.915, -3.995]}>
          <boxGeometry args={[12.2, 0.03, 0.03]} />
          <meshStandardMaterial color={meta.trim} roughness={0.5} />
        </mesh>
        {/* extra bench props between stations */}
        <TubeRack position={[-3.65, 1.0, -4.72]} />
        <TipBox position={[1.25, 1.0, -4.72]} />
        <Burner position={[3.65, 1.0, -4.75]} />
        <TubeRack position={[-5.65, 1.0, -4.72]} colors={["#38bdf8", "#38bdf8", "#a855f7", "#a855f7"]} />
        <TipBox position={[5.75, 1.0, -4.72]} color="#a855f7" />
      </group>

      {/* ── LEFT BENCH (Bradford) ── */}
      <group position={[-6.52, 0, 0]}>
        <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.95, 0.08, 4.6]} />
          <meshStandardMaterial color={meta.benchTop} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.84, 0.9, 4.4]} />
          <meshStandardMaterial color={meta.cabinet} roughness={0.75} />
        </mesh>
        <mesh position={[0.48, 0.915, 0]}>
          <boxGeometry args={[0.03, 0.03, 4.6]} />
          <meshStandardMaterial color={meta.trim} roughness={0.5} />
        </mesh>
        <Glassware position={[0, 1.0, -1.6]} />
        <Glassware position={[0, 1.0, 1.55]} />
        <TubeRack position={[0, 1.0, 1.05]} colors={["#7c3aed", "#7c3aed", "#a855f7", "#c084fc"]} />
        <TipBox position={[0, 1.0, -0.95]} color="#8b5cf6" />
      </group>

      {/* ── RIGHT BENCH (Microscope) ── */}
      <group position={[6.52, 0, 0]}>
        <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.95, 0.08, 4.6]} />
          <meshStandardMaterial color={meta.benchTop} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[0.84, 0.9, 4.4]} />
          <meshStandardMaterial color={meta.cabinet} roughness={0.75} />
        </mesh>
        <mesh position={[-0.48, 0.915, 0]}>
          <boxGeometry args={[0.03, 0.03, 4.6]} />
          <meshStandardMaterial color={meta.trim} roughness={0.5} />
        </mesh>
        <Glassware position={[0, 1.0, -1.6]} />
        <Glassware position={[0, 1.0, 1.55]} />
        <TubeRack position={[0, 1.0, 1.05]} colors={["#22c55e", "#f97316", "#38bdf8", "#ef4444"]} />
        <Burner position={[0, 1.0, -1.05]} />
      </group>

      {/* ── CENTER ISLAND ── */}
      <group position={[0, 0, 0.6]}>
        <mesh position={[0, 0.96, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.2, 0.08, 1.2]} />
          <meshStandardMaterial color={meta.benchTop} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[3.0, 0.9, 1.06]} />
          <meshStandardMaterial color={meta.cabinet} roughness={0.75} />
        </mesh>
        {/* sink */}
        <mesh position={[-1.15, 1.005, 0.05]}>
          <boxGeometry args={[0.62, 0.02, 0.45]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh position={[-1.15, 1.02, -0.22]}>
          <cylinderGeometry args={[0.02, 0.02, 0.3, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[-1.15, 1.17, -0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.22, 10]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.25} />
        </mesh>
        <Bottle position={[1.45, 1.0, -0.32]} color="#0ea5e9" height={0.22} scale={0.8} />
        <Bottle position={[1.42, 1.0, -0.1]} color="#f59e0b" height={0.2} scale={0.8} />
      </group>

      {/* room-specific samples and advanced equipment */}
      <RoomDecor room={room} />

      {/* wall clock */}
      <group position={[0, 2.95, -4.98]}>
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

function PhMeterModel({ live }: { live?: Record<string, number> }) {
  const ph = live?.PH;
  const liquidColor = ph === undefined ? "#f59e0b" : ph < 4 ? "#ef4444" : ph < 6.5 ? "#f59e0b" : ph <= 8.5 ? "#22c55e" : "#8b5cf6";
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
        <meshStandardMaterial color={liquidColor} emissive={liquidColor} emissiveIntensity={0.25} transparent opacity={0.8} />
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

function PcrModel({ active, live }: { active: boolean; live?: Record<string, number> }) {
  const led = useRef<THREE.MeshStandardMaterial>(null);
  const temp = live?.denature ?? 95;
  const hot = active && temp >= 85;
  useFrame((s) => {
    if (led.current) {
      led.current.emissive.set(hot ? "#fb923c" : active ? "#38bdf8" : "#34d399");
      led.current.emissiveIntensity = active ? 1.2 + Math.sin(s.clock.elapsedTime * (hot ? 8 : 5)) * 0.6 : 0.5;
    }
  });
  return (
    <group>
      <mesh position={[0, 0.07, 0]} castShadow>
        <boxGeometry args={[0.44, 0.14, 0.34]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
      </mesh>
      {/* sloped control panel */}
      <mesh position={[0, 0.15, 0.1]} rotation={[-0.5, 0, 0]}>
        <boxGeometry args={[0.4, 0.12, 0.02]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.155, 0.135]} rotation={[-0.5, 0, 0]}>
        <boxGeometry args={[0.2, 0.06, 0.012]} />
        <meshStandardMaterial ref={led} color="#0f172a" emissive="#34d399" emissiveIntensity={0.8} />
      </mesh>
      {/* heated lid + tube strip */}
      <mesh position={[0, 0.165, -0.06]} castShadow>
        <boxGeometry args={[0.38, 0.05, 0.2]} />
        <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.2} emissive={hot ? "#f97316" : "#0f172a"} emissiveIntensity={hot ? 0.55 : 0} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[-0.14 + i * 0.04, 0.175, -0.06]}>
          <cylinderGeometry args={[0.012, 0.012, 0.06, 8]} />
          <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.65} roughness={0.1} />
        </mesh>
      ))}
      <mesh position={[0.18, 0.06, 0.175]}>
        <cylinderGeometry args={[0.012, 0.012, 0.02, 10]} />
        <meshStandardMaterial color="#ef4444" roughness={0.4} />
      </mesh>
    </group>
  );
}

function CentrifugeModel({ active, live }: { active: boolean; live?: Record<string, number> }) {
  const rotor = useRef<THREE.Group>(null);
  const rpm = live?.rpm ?? 8000;
  useFrame((_, dt) => {
    if (rotor.current && active && rpm > 0) rotor.current.rotation.y += dt * Math.max(1.5, rpm / 900);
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

function MicroscopeModel({ scale = 1, live }: { scale?: number; live?: Record<string, number> }) {
  const lamp = live?.light ?? 70;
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
        <meshStandardMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={0.25 + (lamp / 100) * 1.4} />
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

function PipetteModel() {
  const colors = ["#38bdf8", "#facc15", "#22c55e"];
  return (
    <group>
      {/* rotating stand */}
      <mesh position={[0, 0.012, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.13, 0.024, 24]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.18, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.34, 12]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.33, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.075, 0.011, 10, 24]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} />
      </mesh>
      {colors.map((c, i) => {
        const a = -0.7 + i * 0.7;
        return (
          <group key={i} position={[Math.sin(a) * 0.08, 0.06, Math.cos(a) * 0.08]}>
            <mesh position={[0, 0.14, 0]} castShadow>
              <cylinderGeometry args={[0.016, 0.02, 0.28, 12]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <cylinderGeometry args={[0.018, 0.018, 0.06, 12]} />
              <meshStandardMaterial color={c} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.01, 0]}>
              <coneGeometry args={[0.018, 0.06, 10]} />
              <meshStandardMaterial color="#fbbf24" roughness={0.4} />
            </mesh>
          </group>
        );
      })}
      {/* tube rack next to the stand */}
      <TubeRack position={[0.22, 0, 0.03]} colors={["#38bdf8", "#22c55e", "#f97316"]} />
    </group>
  );
}

function GelModel({ active, live }: { active: boolean; live?: Record<string, number> }) {
  const led = useRef<THREE.MeshStandardMaterial>(null);
  const bands = useRef<THREE.Group>(null);
  const speed = Math.max(1, (live?.voltage ?? 100) / 28);
  useFrame((s) => {
    if (led.current) {
      led.current.emissiveIntensity = active ? 0.8 + Math.sin(s.clock.elapsedTime * speed) * 0.5 : 0.4;
    }
    if (bands.current && active) {
      bands.current.position.z = 0.02 + Math.sin(s.clock.elapsedTime * speed * 0.6) * 0.012;
    }
  });
  return (
    <group>
      {/* tank */}
      <mesh position={[0, 0.045, 0.04]} castShadow>
        <boxGeometry args={[0.46, 0.08, 0.28]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.28} roughness={0.05} />
      </mesh>
      {/* buffer */}
      <mesh position={[0, 0.035, 0.04]}>
        <boxGeometry args={[0.42, 0.04, 0.24]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.4} />
      </mesh>
      {/* gel slab */}
      <mesh position={[0, 0.04, 0.04]}>
        <boxGeometry args={[0.38, 0.018, 0.2]} />
        <meshStandardMaterial color="#99f6e4" transparent opacity={0.75} roughness={0.2} />
      </mesh>
      {/* wells */}
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[-0.14 + i * 0.07, 0.05, -0.03]}>
          <boxGeometry args={[0.035, 0.006, 0.03]} />
          <meshStandardMaterial color="#0f766e" transparent opacity={0.7} />
        </mesh>
      ))}
      {/* DNA bands moving through the gel while the current is on */}
      <group ref={bands} position={[0, 0.052, 0.02]}>
        {[-0.14, -0.07, 0, 0.07, 0.14].map((x, lane) => (
          <group key={x}>
            {[0.02, 0.07, 0.12].map((z, i) =>
              (lane + i) % 2 === 0 || lane === 0 ? (
                <mesh key={z} position={[x, 0, z]}>
                  <boxGeometry args={[0.032, 0.004, 0.018]} />
                  <meshStandardMaterial color={lane === 0 ? "#f97316" : "#2563eb"} emissive={lane === 0 ? "#f97316" : "#3b82f6"} emissiveIntensity={0.65} />
                </mesh>
              ) : null,
            )}
          </group>
        ))}
      </group>
      {/* electrodes */}
      {[-0.19, 0.19].map((x) => (
        <mesh key={x} position={[x, 0.1, -0.1]}>
          <cylinderGeometry args={[0.01, 0.01, 0.1, 8]} />
          <meshStandardMaterial color={x < 0 ? "#1f2937" : "#dc2626"} roughness={0.4} />
        </mesh>
      ))}
      {/* power supply behind */}
      <group position={[0, 0, -0.2]}>
        <mesh position={[0, 0.07, 0]} castShadow>
          <boxGeometry args={[0.34, 0.14, 0.1]} />
          <meshStandardMaterial color="#334155" roughness={0.45} />
        </mesh>
        <mesh position={[-0.06, 0.085, 0.054]}>
          <boxGeometry args={[0.14, 0.055, 0.012]} />
          <meshStandardMaterial ref={led} color="#0f172a" emissive="#34d399" emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[0.08, 0.07, 0.054]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.02, 12]} />
          <meshStandardMaterial color="#ef4444" roughness={0.4} />
        </mesh>
        <mesh position={[0.12, 0.07, 0.054]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.02, 12]} />
          <meshStandardMaterial color="#1f2937" roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  NEW STATION MODELS (molecular & microbiology)
// ─────────────────────────────────────────────────────────────────────────────

function SdsPageModel({ active, live }: { active: boolean; live?: Record<string, number> }) {
  const led = useRef<THREE.MeshStandardMaterial>(null);
  const speed = Math.max(1, (live?.voltage ?? 120) / 30);
  useFrame((s) => {
    if (led.current) led.current.emissiveIntensity = active ? 1.1 + Math.sin(s.clock.elapsedTime * speed) * 0.5 : 0.45;
  });
  const lanes = [-0.12, -0.06, 0, 0.06, 0.12];
  const bandYs = [0.11, 0.17, 0.23, 0.29, 0.35];
  return (
    <group>
      {/* buffer tank */}
      <mesh position={[0, 0.11, 0]} castShadow>
        <boxGeometry args={[0.44, 0.22, 0.22]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.28} roughness={0.05} />
      </mesh>
      <mesh position={[0, 0.09, 0]}>
        <boxGeometry args={[0.4, 0.13, 0.18]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.4} />
      </mesh>
      {/* glass plates + gel slab */}
      <mesh position={[0, 0.25, -0.055]}>
        <boxGeometry args={[0.36, 0.32, 0.012]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.3} roughness={0.05} />
      </mesh>
      <mesh position={[0, 0.25, 0.045]}>
        <boxGeometry args={[0.36, 0.32, 0.012]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.3} roughness={0.05} />
      </mesh>
      <mesh position={[0, 0.255, -0.005]}>
        <boxGeometry args={[0.3, 0.28, 0.018]} />
        <meshStandardMaterial color="#99f6e4" transparent opacity={0.72} roughness={0.2} />
      </mesh>
      {/* protein bands (ladder + sample lanes) */}
      {lanes.map((x, lane) =>
        bandYs.map((y, i) => {
          if ((lane + i) % 3 !== 0 && lane !== 0) return null;
          return (
            <mesh key={`${lane}-${i}`} position={[x, y, 0.006]}>
              <boxGeometry args={[0.04, 0.012, 0.004]} />
              <meshStandardMaterial color={lane === 0 ? "#1d4ed8" : "#7c3aed"} emissive="#7c3aed" emissiveIntensity={0.2} />
            </mesh>
          );
        }),
      )}
      {/* electrodes */}
      {[-0.19, 0.19].map((x) => (
        <mesh key={x} position={[x, 0.3, -0.09]}>
          <cylinderGeometry args={[0.008, 0.008, 0.34, 8]} />
          <meshStandardMaterial color={x < 0 ? "#1f2937" : "#dc2626"} roughness={0.4} />
        </mesh>
      ))}
      {/* power supply */}
      <group position={[0, 0, 0.2]}>
        <mesh position={[0, 0.08, 0]} castShadow>
          <boxGeometry args={[0.36, 0.16, 0.12]} />
          <meshStandardMaterial color="#334155" roughness={0.45} />
        </mesh>
        <mesh position={[-0.07, 0.095, 0.064]}>
          <boxGeometry args={[0.15, 0.06, 0.012]} />
          <meshStandardMaterial ref={led} color="#0f172a" emissive="#34d399" emissiveIntensity={0.6} />
        </mesh>
        <mesh position={[0.1, 0.08, 0.064]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.02, 12]} />
          <meshStandardMaterial color="#ef4444" roughness={0.4} />
        </mesh>
        <mesh position={[0.14, 0.08, 0.064]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.02, 12]} />
          <meshStandardMaterial color="#1f2937" roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
}

function WesternBlotModel({ active, live }: { active: boolean; live?: Record<string, number> }) {
  const tray = useRef<THREE.Group>(null);
  const speed = Math.max(1, (live?.transfer ?? 60) / 24);
  useFrame((s) => {
    if (tray.current && active) tray.current.position.x = Math.sin(s.clock.elapsedTime * speed) * 0.02;
  });
  return (
    <group>
      {/* transfer tank */}
      <mesh position={[0, 0.07, -0.02]} castShadow>
        <boxGeometry args={[0.48, 0.12, 0.3]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.28} roughness={0.05} />
      </mesh>
      <mesh position={[0, 0.055, -0.02]}>
        <boxGeometry args={[0.44, 0.06, 0.26]} />
        <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} />
      </mesh>
      {[-0.21, 0.21].map((x) => (
        <mesh key={x} position={[x, 0.1, -0.1]}>
          <cylinderGeometry args={[0.008, 0.008, 0.14, 8]} />
          <meshStandardMaterial color={x < 0 ? "#1f2937" : "#dc2626"} roughness={0.4} />
        </mesh>
      ))}
      {/* transfer cassette + membrane with bands */}
      <group ref={tray} position={[0, 0.14, -0.02]}>
        <mesh>
          <boxGeometry args={[0.34, 0.02, 0.2]} />
          <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.25} />
        </mesh>
        <mesh position={[0, 0.016, 0]}>
          <boxGeometry args={[0.28, 0.008, 0.14]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.5} />
        </mesh>
        {[0.03, 0.0, -0.03].map((x, i) => (
          <mesh key={x} position={[x, 0.022, -0.02 + i * 0.02]}>
            <boxGeometry args={[0.045, 0.004, 0.008]} />
            <meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.3} />
          </mesh>
        ))}
      </group>
      {/* wash tray + antibody bottles */}
      <mesh position={[-0.16, 0.03, 0.16]}>
        <boxGeometry args={[0.2, 0.04, 0.14]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
      </mesh>
      {[0.1, 0.17].map((x, i) => (
        <group key={x} position={[x, 0, 0.17]}>
          <mesh position={[0, 0.07, 0]} castShadow>
            <cylinderGeometry args={[0.035, 0.04, 0.14, 12]} />
            <meshStandardMaterial color={i === 0 ? "#7c3aed" : "#0ea5e9"} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <cylinderGeometry args={[0.016, 0.02, 0.05, 10]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
          </mesh>
        </group>
      ))}
      {/* ECL / shaker box */}
      <mesh position={[0.2, 0.03, 0.18]} castShadow>
        <boxGeometry args={[0.12, 0.06, 0.12]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
    </group>
  );
}

function ProteinAssayModel() {
  return (
    <group>
      <MicroplateModel position={[0, 0, 0.1]} scale={1.15} />
      {/* plate reader behind the plate */}
      <mesh position={[0, 0.09, -0.18]} castShadow>
        <boxGeometry args={[0.42, 0.18, 0.2]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
      </mesh>
      <mesh position={[-0.06, 0.11, -0.075]}>
        <boxGeometry args={[0.2, 0.08, 0.015]} />
        <meshStandardMaterial color="#1e293b" emissive="#a78bfa" emissiveIntensity={0.55} />
      </mesh>
      <mesh position={[0.14, 0.08, -0.075]}>
        <boxGeometry args={[0.05, 0.03, 0.02]} />
        <meshStandardMaterial color="#ef4444" roughness={0.4} />
      </mesh>
      {/* multi-channel pipette */}
      <group position={[0.32, 0.02, 0.06]} rotation={[0, 0, -0.35]}>
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[0.06, 0.22, 0.05]} />
          <meshStandardMaterial color="#334155" roughness={0.4} />
        </mesh>
        {[-0.08, -0.04, 0, 0.04, 0.08].map((z) => (
          <mesh key={z} position={[0, -0.015, z]}>
            <coneGeometry args={[0.012, 0.07, 8]} />
            <meshStandardMaterial color="#fbbf24" roughness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function ColonyCountModel({ active }: { active: boolean }) {
  const screen = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((s) => {
    if (screen.current) screen.current.emissiveIntensity = active ? 0.8 + Math.sin(s.clock.elapsedTime * 3) * 0.3 : 0.35;
  });
  return (
    <group>
      <PetriDish position={[0, 0, 0.04]} color="#f59e0b" colonies={16} scale={1.25} />
      <PetriDish position={[0.28, 0, 0.02]} color="#fb7185" colonies={8} scale={1.05} />
      <PetriDish position={[0.16, 0.036, 0.03]} color="#34d399" colonies={5} scale={0.95} />
      {/* automated colony counter */}
      <mesh position={[-0.28, 0.09, -0.08]} castShadow>
        <boxGeometry args={[0.3, 0.18, 0.3]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
      </mesh>
      <mesh position={[-0.28, 0.19, -0.08]}>
        <boxGeometry args={[0.22, 0.02, 0.22]} />
        <meshStandardMaterial color="#0f172a" roughness={0.3} />
      </mesh>
      <mesh position={[-0.28, 0.2, -0.08]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.085, 24]} />
        <meshStandardMaterial ref={screen} color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[-0.28, 0.11, 0.08]}>
        <boxGeometry args={[0.12, 0.05, 0.015]} />
        <meshStandardMaterial color="#0f172a" emissive="#34d399" emissiveIntensity={0.5} />
      </mesh>
      {/* magnifier lamp */}
      <group position={[0.3, 0.2, -0.12]}>
        <mesh>
          <torusGeometry args={[0.08, 0.012, 8, 24]} />
          <meshStandardMaterial color="#64748b" roughness={0.4} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.075, 24]} />
          <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.3} roughness={0.05} />
        </mesh>
      </group>
    </group>
  );
}

function FermentationModel({ active, live }: { active: boolean; live?: Record<string, number> }) {
  const impeller = useRef<THREE.Group>(null);
  const bubbles = useRef<THREE.Group>(null);
  const rpm = live?.rpm ?? 600;
  const ph = live?.ph ?? 7;
  const brothColor = ph < 5.5 ? "#f59e0b" : ph > 8 ? "#60a5fa" : "#d97706";
  useFrame((s, dt) => {
    if (impeller.current) impeller.current.rotation.y += (active ? Math.max(1.5, rpm / 120) : 0.8) * dt;
    if (bubbles.current) bubbles.current.position.y = Math.sin(s.clock.elapsedTime * 2.2) * 0.025;
  });
  return (
    <group>
      {/* vessel */}
      <mesh position={[0, 0.3, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.19, 0.56, 28, 1, true]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.26} roughness={0.05} side={THREE.DoubleSide} />
      </mesh>
      {/* broth */}
      <mesh position={[0, 0.24, 0]}>
        <cylinderGeometry args={[0.175, 0.175, 0.4, 24]} />
        <meshStandardMaterial color={brothColor} transparent opacity={0.72} roughness={0.3} />
      </mesh>
      {/* top plate + motor */}
      <mesh position={[0, 0.595, 0]} castShadow>
        <cylinderGeometry args={[0.21, 0.21, 0.05, 24]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.68, 0]}>
        <cylinderGeometry args={[0.075, 0.085, 0.13, 18]} />
        <meshStandardMaterial color="#334155" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.78, 0]}>
        <boxGeometry args={[0.22, 0.06, 0.14]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.78, 0.073]}>
        <boxGeometry args={[0.13, 0.04, 0.012]} />
        <meshStandardMaterial color="#0f172a" emissive="#34d399" emissiveIntensity={active ? 0.9 : 0.4} />
      </mesh>
      {/* impeller shaft + blades */}
      <group ref={impeller} position={[0, 0.3, 0]}>
        <mesh>
          <cylinderGeometry args={[0.012, 0.012, 0.52, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.25} />
        </mesh>
        {[0, Math.PI / 2].map((a) => (
          <mesh key={a} rotation={[0, a, Math.PI / 2]} position={[0, -0.18, 0]}>
            <boxGeometry args={[0.012, 0.22, 0.04]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} />
          </mesh>
        ))}
      </group>
      {/* bubbles */}
      <group ref={bubbles}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} position={[Math.sin(i * 1.4) * 0.11, 0.1 + i * 0.045, Math.cos(i * 2.1) * 0.11]}>
            <sphereGeometry args={[0.012 + (i % 3) * 0.005, 8, 8]} />
            <meshStandardMaterial color="#fef3c7" transparent opacity={0.65} />
          </mesh>
        ))}
      </group>
      {/* control panel */}
      <group position={[0.34, 0, 0.02]}>
        <mesh position={[0, 0.14, 0]} castShadow>
          <boxGeometry args={[0.14, 0.28, 0.2]} />
          <meshStandardMaterial color="#334155" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.19, 0.1]}>
          <boxGeometry args={[0.1, 0.07, 0.012]} />
          <meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.6} />
        </mesh>
        {[0.12, 0.09].map((y, i) => (
          <mesh key={y} position={[0, y, 0.1]}>
            <boxGeometry args={[0.08, 0.022, 0.012]} />
            <meshStandardMaterial color="#0f172a" emissive={i === 0 ? "#f59e0b" : "#ef4444"} emissiveIntensity={0.5} />
          </mesh>
        ))}
      </group>
      {/* feed bottles */}
      {[-0.27, -0.33].map((x, i) => (
        <Bottle key={x} position={[x, 0, 0.12]} color={i === 0 ? "#0ea5e9" : "#22c55e"} height={0.2} />
      ))}
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  REGISTERED SAMPLES (clickable 3D objects with info cards)
// ─────────────────────────────────────────────────────────────────────────────

function SampleVisual({ sample }: { sample: LabSample }) {
  const c = sample.color;
  if (sample.shape === "dish") {
    return (
      <group>
        <mesh position={[0, 0.022, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.13, 0.044, 24]} />
          <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.34} roughness={0.05} />
        </mesh>
        <mesh position={[0, 0.024, 0]}>
          <cylinderGeometry args={[0.115, 0.115, 0.02, 24]} />
          <meshStandardMaterial color={c} roughness={0.55} transparent opacity={0.85} />
        </mesh>
        {Array.from({ length: 9 }, (_, i) => {
          const a = i * 2.4;
          const r = 0.025 + ((i * 37) % 80) / 1000;
          return (
            <mesh key={i} position={[Math.cos(a) * r, 0.038, Math.sin(a) * r]}>
              <sphereGeometry args={[0.011, 8, 8]} />
              <meshStandardMaterial color={i % 3 === 0 ? "#fef08a" : "#f8fafc"} roughness={0.5} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.045, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.13, 0.006, 8, 24]} />
          <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.55} roughness={0.05} />
        </mesh>
      </group>
    );
  }
  if (sample.shape === "flask") {
    return (
      <group>
        <mesh position={[0, 0.08, 0]} castShadow>
          <coneGeometry args={[0.1, 0.16, 20, 1, true]} />
          <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.32} roughness={0.05} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <coneGeometry args={[0.083, 0.115, 20]} />
          <meshStandardMaterial color={c} transparent opacity={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.024, 0.042, 0.1, 16]} />
          <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.36} roughness={0.05} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.26, 0]}>
          <cylinderGeometry args={[0.027, 0.027, 0.025, 14]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.4} />
        </mesh>
      </group>
    );
  }
  if (sample.shape === "vial" || sample.shape === "tube") {
    const w = sample.shape === "tube" ? 0.03 : 0.04;
    const h = sample.shape === "tube" ? 0.15 : 0.14;
    return (
      <group>
        <mesh position={[0, h / 2 + 0.02, 0]} castShadow>
          <cylinderGeometry args={[w, w, h, 16]} />
          <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.42} roughness={0.05} />
        </mesh>
        <mesh position={[0, h * 0.42 + 0.02, 0]}>
          <cylinderGeometry args={[w * 0.78, w * 0.78, h * 0.64, 14]} />
          <meshStandardMaterial color={c} transparent opacity={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0, h + 0.045, 0]}>
          <cylinderGeometry args={[w * 0.95, w * 0.95, 0.045, 14]} />
          <meshStandardMaterial color={sample.shape === "tube" ? "#f97316" : "#e2e8f0"} roughness={0.45} />
        </mesh>
      </group>
    );
  }
  return (
    <group>
      <mesh position={[0, 0.125, 0]} castShadow>
        <cylinderGeometry args={[0.065, 0.068, 0.21, 18, 1, true]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.32} roughness={0.05} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.055, 0.058, 0.14, 16]} />
        <meshStandardMaterial color={c} transparent opacity={0.78} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.25, 0]}>
        <cylinderGeometry args={[0.035, 0.04, 0.04, 14]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.12, 0.064]}>
        <boxGeometry args={[0.06, 0.07, 0.004]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
    </group>
  );
}

function SampleMarker({
  sample,
  hovered,
  selected,
  onOpen,
}: {
  sample: LabSample;
  hovered: boolean;
  selected: boolean;
  onOpen: (sample: LabSample) => void;
}) {
  const ring = useRef<THREE.Mesh>(null);
  const shortName = useMemo(() => sample.name.split("،")[0], [sample.name]);
  const texture = useMemo(
    () => makeLabelTexture(shortName, hovered || selected ? "hover" : "idle"),
    [shortName, hovered, selected],
  );
  useFrame((s) => {
    if (!ring.current) return;
    const k = 1 + Math.sin(s.clock.elapsedTime * 3.2) * (hovered || selected ? 0.14 : 0.05);
    ring.current.scale.set(k, k, 1);
  });
  return (
    <group position={[sample.position[0], 1.0, sample.position[2]]}>
      <group
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onOpen(sample);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          useLabStore.getState().setHoveredSampleId(sample.id);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          useLabStore.getState().setHoveredSampleId(null);
          document.body.style.cursor = "auto";
        }}
      >
        <SampleVisual sample={sample} />
      </group>
      <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[0.2, 0.25, 32]} />
        <meshBasicMaterial color={hovered || selected ? "#facc15" : sample.color} transparent opacity={hovered || selected ? 0.95 : 0.45} />
      </mesh>
      {texture && (
        <sprite
          position={[0, 0.72, 0]}
          scale={[1.35, 1.35 / 4.8, 1]}
          onClick={(e) => {
            e.stopPropagation();
            onOpen(sample);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            useLabStore.getState().setHoveredSampleId(sample.id);
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            useLabStore.getState().setHoveredSampleId(null);
            document.body.style.cursor = "auto";
          }}
          renderOrder={11}
        >
          <spriteMaterial map={texture} transparent depthTest={false} depthWrite={false} toneMapped={false} />
        </sprite>
      )}
    </group>
  );
}

export function LabSamples({
  room,
  hoveredSampleId,
  selectedSampleId,
  onOpen,
}: {
  room: RoomId;
  hoveredSampleId: string | null;
  selectedSampleId: string | null;
  onOpen: (sample: LabSample) => void;
}) {
  const list = SAMPLES_BY_ROOM[room] ?? [];
  return (
    <group>
      {list.map((sample) => (
        <SampleMarker
          key={sample.id}
          sample={sample}
          hovered={hoveredSampleId === sample.id}
          selected={selectedSampleId === sample.id}
          onOpen={onOpen}
        />
      ))}
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  STATION WITH SPRITE LABEL + RING
// ─────────────────────────────────────────────────────────────────────────────

function StationModel({
  id,
  labelY,
  labelWidth = 1.65,
  position,
  hovered,
  active = false,
  done,
  onOpen,
}: {
  id: StationId;
  labelY: number;
  labelWidth?: number;
  position: [number, number, number];
  hovered: boolean;
  active?: boolean;
  done: boolean;
  onOpen: (id: StationId) => void;
}) {
  const ring = useRef<THREE.Mesh>(null);
  const live = useLabStore((s) => s.liveParams[id]);
  const exp = useMemo(() => LAB_EXPERIMENTS.find((e) => e.id === id)!, [id]);
  const running = active || hovered || done;
  const state = hovered || active ? "hover" : done ? "done" : "idle";
  const texture = useMemo(() => makeLabelTexture(exp.title, state), [exp.title, state]);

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
        {id === "ph" && <PhMeterModel live={live} />}
        {id === "saline" && <BalanceModel />}
        {id === "pcr" && <PcrModel active={running} live={live} />}
        {id === "centrifuge" && <CentrifugeModel active={running} live={live} />}
        {id === "cellcount" && <CellStationModel />}
        {id === "bradford" && <BradfordModel />}
        {id === "protein-assay" && <ProteinAssayModel />}
        {id === "microscope" && <MicroscopeModel live={live} />}
        {id === "pipette" && <PipetteModel />}
        {id === "gel" && <GelModel active={running} live={live} />}
        {id === "sds-page" && <SdsPageModel active={running} live={live} />}
        {id === "western-blot" && <WesternBlotModel active={running} live={live} />}
        {id === "colony-count" && <ColonyCountModel active={running} />}
        {id === "fermentation" && <FermentationModel active={running} live={live} />}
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

      {/* Floating label drawn inside WebGL (no DOM portal, no removeChild crash) */}
      {texture && (
        <sprite
          position={[0, labelY - 1.0, 0]}
          scale={[labelWidth, labelWidth / 4.8, 1]}
          onClick={(e) => {
            e.stopPropagation();
            onOpen(id);
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "auto";
          }}
          renderOrder={10}
        >
          <spriteMaterial
            map={texture}
            transparent
            depthTest={false}
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      )}
    </group>
  );
}

export function LabStations({
  hoveredId,
  activeId,
  progress,
  room,
  onOpen,
}: {
  hoveredId: StationId | null;
  activeId?: StationId | null;
  progress: Record<string, StationProgress>;
  room?: RoomId;
  onOpen: (id: StationId) => void;
}) {
  const list = room ? LAB_EXPERIMENTS.filter((e) => e.room === room) : LAB_EXPERIMENTS;
  return (
    <group>
      {list.map((exp) => (
        <StationModel
          key={exp.id}
          id={exp.id}
          labelY={exp.labelY}
          labelWidth={exp.labelWidth}
          position={exp.position}
          hovered={hoveredId === exp.id}
          active={activeId === exp.id}
          done={Boolean(progress[exp.id]?.done)}
          onOpen={onOpen}
        />
      ))}
    </group>
  );
}
