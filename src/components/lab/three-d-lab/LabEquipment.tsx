import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { useLabStore } from "@/lib/virtual-lab-3d/lab-store";
import { hazardSignTexture, hazardTexture, screenTexture, signTexture } from "./labTextures";

/**
 * Detailed, reusable laboratory equipment and consumables. Every component is
 * modelled at real-world scale (bench surface = y 1.0, models sit at y 0 of
 * their local group) and built from the existing primitive geometry so the
 * scene keeps the same WebGL engine, camera and interaction model.
 */

export type Vec3 = [number, number, number];
interface PlaceProps {
  position?: Vec3;
  rotation?: Vec3;
  scale?: number;
}
const P = ({ position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, children }: PlaceProps & { children: ReactNode }) => (
  <group position={position} rotation={rotation} scale={scale}>
    {children}
  </group>
);

// ── shared materials via JSX snippets ───────────────────────────────────────
const steel = { color: "#c3ccd4", metalness: 0.92, roughness: 0.24, envMapIntensity: 1.2 };
const darkSteel = { color: "#4b5563", metalness: 0.85, roughness: 0.32, envMapIntensity: 1.1 };
const glass = { color: "#dbeafe", transparent: true, opacity: 0.26, roughness: 0.04, metalness: 0.05, envMapIntensity: 1.4, clearcoat: 1, clearcoatRoughness: 0.04 };

// ── helpers ─────────────────────────────────────────────────────────────────
function Screen({
  position,
  rotation = [0, 0, 0],
  w,
  h,
  lines,
  id,
  accent = "#4ade80",
  curve = false,
}: {
  position: Vec3;
  rotation?: Vec3;
  w: number;
  h: number;
  lines: string[];
  id: string;
  accent?: string;
  curve?: boolean;
}) {
  const tex = useMemo(() => screenTexture(id, lines, accent, curve), [id, lines, accent, curve]);
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial
        map={tex ?? undefined}
        emissiveMap={tex ?? undefined}
        emissive="#ffffff"
        emissiveIntensity={0.95}
        roughness={0.2}
        metalness={0.1}
        toneMapped={false}
      />
    </mesh>
  );
}

function SignPanel({
  position,
  rotation = [0, 0, 0],
  w,
  h,
  title,
  id,
  sub,
  bg,
  fg,
  accent,
  latin,
  rtl,
  lines,
}: {
  position: Vec3;
  rotation?: Vec3;
  w: number;
  h: number;
  title: string;
  id: string;
  sub?: string;
  bg?: string;
  fg?: string;
  accent?: string;
  latin?: boolean;
  rtl?: boolean;
  lines?: string[];
}) {
  const tex = useMemo(
    () => signTexture(id, title, { sub, bg, fg, accent, latin, rtl, lines, width: 512, height: 160 }),
    [id, title, sub, bg, fg, accent, latin, rtl, lines],
  );
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={tex ?? undefined} roughness={0.55} metalness={0.05} />
    </mesh>
  );
}

/** Stainless handle bar (vertical or horizontal). */
function Handle({
  position,
  rotation = [0, 0, 0],
  length = 0.28,
  vertical = true,
  color = "#d5dde4",
}: {
  position: Vec3;
  rotation?: Vec3;
  length?: number;
  vertical?: boolean;
  color?: string;
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[vertical ? 0.016 : length, vertical ? length : 0.016, 0.016]} />
        <meshStandardMaterial {...steel} color={color} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[vertical ? 0 : s * (length / 2 - 0.02), vertical ? s * (length / 2 - 0.02) : 0, -0.012]}>
          <boxGeometry args={[0.012, 0.012, 0.024]} />
          <meshStandardMaterial {...steel} color={color} />
        </mesh>
      ))}
    </group>
  );
}

function useToggle(key: string) {
  const on = useLabStore((s) => Boolean(s.toggles[key]));
  const toggle = useLabStore((s) => s.toggle);
  return [on, () => toggle(key)] as const;
}

function interactive(toggle: () => void) {
  return {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      toggle();
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      document.body.style.cursor = "auto";
    },
  };
}

/** A hinged equipment door that opens outward when clicked (animated). */
export function OpeningDoor({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  width,
  height,
  hinge = "left",
  toggleKey,
  color = "#e8edf2",
  glassPane = false,
  handleColor = "#cbd5e1",
  depth = 0.05,
  label,
}: {
  position?: Vec3;
  rotation?: Vec3;
  width: number;
  height: number;
  hinge?: "left" | "right";
  toggleKey: string;
  color?: string;
  glassPane?: boolean;
  handleColor?: string;
  depth?: number;
  label?: boolean;
}) {
  const [open, toggle] = useToggle(toggleKey);
  const pivot = useRef<THREE.Group>(null);
  const dir = hinge === "left" ? 1 : -1;
  useFrame((_, dt) => {
    if (!pivot.current) return;
    const target = open ? dir * 1.65 : 0;
    pivot.current.rotation.y += (target - pivot.current.rotation.y) * Math.min(1, dt * 5);
  });
  return (
    <group position={position} rotation={rotation}>
      <group ref={pivot} position={[dir * width * 0.5, 0, depth / 2]}>
        <group position={[-dir * width * 0.5, 0, 0]} {...interactive(toggle)}>
          <mesh castShadow>
            <boxGeometry args={[width, height, depth]} />
            <meshStandardMaterial color={color} roughness={0.35} metalness={0.35} />
          </mesh>
          {glassPane ? (
            <mesh position={[0, 0.06, depth / 2 + 0.004]}>
              <boxGeometry args={[width * 0.72, height * 0.62, 0.012]} />
              <meshPhysicalMaterial {...glass} />
            </mesh>
          ) : (
            <mesh position={[0, 0, depth / 2 + 0.004]}>
              <boxGeometry args={[width * 0.86, height * 0.84, 0.01]} />
              <meshStandardMaterial color={color} roughness={0.42} metalness={0.3} />
            </mesh>
          )}
          <Handle
            position={[-dir * (width * 0.38), 0.02, depth / 2 + 0.05]}
            length={Math.min(0.42, height * 0.42)}
            color={handleColor}
          />
          {label ? (
            <mesh position={[dir * width * 0.2, height * 0.32, depth / 2 + 0.012]}>
              <boxGeometry args={[width * 0.3, 0.05, 0.008]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.5} />
            </mesh>
          ) : null}
        </group>
      </group>
    </group>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  CONSUMABLES
// ════════════════════════════════════════════════════════════════════════════

export function FalconTube({ position = [0, 0, 0], color = "#f97316", size = 15, rotation = [0, 0, 0] }: PlaceProps & { color?: string; size?: 15 | 50 }) {
  const s = size === 50 ? 1.55 : 1;
  return (
    <P position={position} rotation={rotation} scale={s}>
      <mesh position={[0, 0.03, 0]} castShadow>
        <coneGeometry args={[0.024, 0.06, 12]} />
        <meshPhysicalMaterial {...glass} opacity={0.34} />
      </mesh>
      <mesh position={[0, 0.062, 0]}>
        <coneGeometry args={[0.022, 0.05, 12]} />
        <meshStandardMaterial color={color} transparent opacity={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.135, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.024, 0.1, 12, 1, true]} />
        <meshPhysicalMaterial {...glass} opacity={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.135, 0]}>
        <cylinderGeometry args={[0.022, 0.021, 0.06, 12]} />
        <meshStandardMaterial color={color} transparent opacity={0.72} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.197, 0]} castShadow>
        <cylinderGeometry args={[0.028, 0.027, 0.032, 12]} />
        <meshStandardMaterial color={size === 50 ? "#2563eb" : "#f97316"} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.155, 0.026]}>
        <boxGeometry args={[0.034, 0.05, 0.003]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
    </P>
  );
}

export function MicroTube({ position = [0, 0, 0], color = "#38bdf8", rotation = [0, 0, 0] }: PlaceProps & { color?: string }) {
  return (
    <P position={position} rotation={rotation}>
      <mesh position={[0, 0.018, 0]} castShadow>
        <coneGeometry args={[0.014, 0.036, 10]} />
        <meshPhysicalMaterial {...glass} opacity={0.36} />
      </mesh>
      <mesh position={[0, 0.048, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.032, 10]} />
        <meshPhysicalMaterial {...glass} opacity={0.34} />
      </mesh>
      <mesh position={[0, 0.036, 0]}>
        <cylinderGeometry args={[0.011, 0.011, 0.022, 10]} />
        <meshStandardMaterial color={color} transparent opacity={0.85} />
      </mesh>
      <mesh position={[0, 0.07, 0]}>
        <cylinderGeometry args={[0.016, 0.016, 0.014, 10]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
      <mesh position={[0.005, 0.069, 0.012]} rotation={[0.4, 0, 0]}>
        <boxGeometry args={[0.022, 0.006, 0.016]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
    </P>
  );
}

function InstancedCylinders({
  items,
  radiusTop,
  radiusBottom,
  height,
  color,
  metalness = 0.1,
  roughness = 0.42,
}: {
  items: { x: number; y: number; z: number; s?: number; sy?: number }[];
  radiusTop: number;
  radiusBottom: number;
  height: number;
  color: string;
  metalness?: number;
  roughness?: number;
}) {
  const mesh = useMemo(() => {
    const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, 8);
    const mat = new THREE.MeshStandardMaterial({ color, metalness, roughness });
    const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
    const d = new THREE.Object3D();
    items.forEach((it, i) => {
      d.position.set(it.x, it.y, it.z);
      const s = it.s ?? 1;
      d.scale.set(s, it.sy ?? s, s);
      d.updateMatrix();
      inst.setMatrixAt(i, d.matrix);
    });
    inst.count = items.length;
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    return inst;
  }, [items, radiusTop, radiusBottom, height, color, metalness, roughness]);
  useEffect(() => () => {
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  }, [mesh]);
  return <primitive object={mesh} />;
}

export function TipBox({ position = [0, 0, 0], color = "#38bdf8", rotation = [0, 0, 0] }: PlaceProps & { color?: string }) {
  const tips = useMemo(() => {
    const out: { x: number; y: number; z: number }[] = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 8; c++) out.push({ x: -0.084 + c * 0.024, y: 0.062, z: -0.045 + r * 0.018 });
    return out;
  }, []);
  return (
    <P position={position} rotation={rotation}>
      <mesh position={[0, 0.032, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.23, 0.064, 0.16]} />
        <meshPhysicalMaterial color="#dbeafe" transparent opacity={0.55} roughness={0.12} clearcoat={0.8} />
      </mesh>
      <mesh position={[0, 0.036, 0]}>
        <boxGeometry args={[0.21, 0.02, 0.14]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
      <InstancedCylinders items={tips} radiusTop={0.006} radiusBottom={0.009} height={0.045} color="#fbbf24" />
      <mesh position={[0, 0.068, -0.078]} rotation={[-1.05, 0, 0]}>
        <boxGeometry args={[0.23, 0.012, 0.16]} />
        <meshPhysicalMaterial color="#dbeafe" transparent opacity={0.45} roughness={0.12} clearcoat={0.8} />
      </mesh>
      <mesh position={[0, 0.05, 0.082]}>
        <boxGeometry args={[0.12, 0.03, 0.006]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
    </P>
  );
}

export function Beaker({ position = [0, 0, 0], color = "#38bdf8", scale = 1, rotation = [0, 0, 0] }: PlaceProps & { color?: string }) {
  return (
    <P position={position} rotation={rotation} scale={scale}>
      <mesh position={[0, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.05, 0.13, 18, 1, true]} />
        <meshPhysicalMaterial {...glass} opacity={0.3} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.006, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.012, 18]} />
        <meshPhysicalMaterial {...glass} opacity={0.35} />
      </mesh>
      <mesh position={[0, 0.048, 0]}>
        <cylinderGeometry args={[0.046, 0.043, 0.084, 16]} />
        <meshStandardMaterial color={color} transparent opacity={0.72} roughness={0.25} />
      </mesh>
      {[0.04, 0.065, 0.09].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.056, 0.056, 0.004, 16, 1, true]} />
          <meshStandardMaterial color="#f8fafc" transparent opacity={0.7} />
        </mesh>
      ))}
      <mesh position={[0.052, 0.132, 0]}>
        <boxGeometry args={[0.022, 0.012, 0.03]} />
        <meshPhysicalMaterial {...glass} opacity={0.35} />
      </mesh>
    </P>
  );
}

export function Erlenmeyer({ position = [0, 0, 0], color = "#f59e0b", scale = 1, rotation = [0, 0, 0] }: PlaceProps & { color?: string }) {
  return (
    <P position={position} rotation={rotation} scale={scale}>
      <mesh position={[0, 0.085, 0]} castShadow>
        <coneGeometry args={[0.095, 0.17, 20, 1, true]} />
        <meshPhysicalMaterial {...glass} opacity={0.28} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <coneGeometry args={[0.082, 0.115, 20]} />
        <meshStandardMaterial color={color} transparent opacity={0.72} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.038, 0.085, 16, 1, true]} />
        <meshPhysicalMaterial {...glass} opacity={0.32} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.245, 0]}>
        <torusGeometry args={[0.024, 0.005, 8, 18]} />
        <meshPhysicalMaterial {...glass} opacity={0.45} />
      </mesh>
      <mesh position={[0, 0.13, 0.071]} rotation={[0.35, 0, 0]}>
        <boxGeometry args={[0.05, 0.03, 0.003]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
    </P>
  );
}

export function GraduatedCylinder({ position = [0, 0, 0], color = "#22d3ee", rotation = [0, 0, 0] }: PlaceProps & { color?: string }) {
  return (
    <P position={position} rotation={rotation}>
      <mesh position={[0, 0.012, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.06, 0.024, 16]} />
        <meshPhysicalMaterial {...glass} opacity={0.42} />
      </mesh>
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.032, 0.032, 0.28, 16, 1, true]} />
        <meshPhysicalMaterial {...glass} opacity={0.28} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.028, 0.028, 0.19, 14]} />
        <meshStandardMaterial color={color} transparent opacity={0.75} roughness={0.28} />
      </mesh>
      {[0.07, 0.11, 0.15, 0.19, 0.23].map((y) => (
        <mesh key={y} position={[0.02, y, 0.022]} rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[0.05, 0.003, 0.002]} />
          <meshStandardMaterial color="#f8fafc" transparent opacity={0.75} />
        </mesh>
      ))}
      <mesh position={[0, 0.31, 0]}>
        <cylinderGeometry args={[0.038, 0.036, 0.02, 16]} />
        <meshPhysicalMaterial {...glass} opacity={0.4} />
      </mesh>
    </P>
  );
}

export function ReagentBottle({
  position = [0, 0, 0],
  color = "#38bdf8",
  height = 0.22,
  label = "Reagent",
  rotation = [0, 0, 0],
  labeled = false,
}: PlaceProps & { color?: string; height?: number; label?: string; labeled?: boolean }) {
  const tex = useMemo(() => (labeled ? signTexture(`bottle-${label}`, label, { bg: "#f8fafc", fg: "#0f172a", accent: color, rtl: false, border: false, width: 256, height: 128 }) : null), [labeled, label, color]);
  return (
    <P position={position} rotation={rotation}>
      <mesh position={[0, height / 2, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.05, height, 14, 1, true]} />
        <meshPhysicalMaterial {...glass} color={color} opacity={0.42} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, height * 0.42, 0]}>
        <cylinderGeometry args={[0.039, 0.044, height * 0.76, 12]} />
        <meshStandardMaterial color={color} transparent opacity={0.82} roughness={0.25} />
      </mesh>
      <mesh position={[0, height + 0.02, 0]}>
        <cylinderGeometry args={[0.024, 0.028, 0.045, 12]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.55} />
      </mesh>
      {labeled ? (
        <mesh position={[0, height * 0.5, 0.047]} rotation={[0, 0, 0]}>
          <planeGeometry args={[0.062, height * 0.48]} />
          <meshStandardMaterial map={tex ?? undefined} roughness={0.55} />
        </mesh>
      ) : (
        <mesh position={[0, height * 0.55, 0.046]}>
          <boxGeometry args={[0.055, height * 0.42, 0.004]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.6} />
        </mesh>
      )}
    </P>
  );
}

export function TestTubeRack({ position = [0, 0, 0], colors = ["#f97316", "#38bdf8", "#a855f7", "#22c55e", "#ef4444", "#eab308"], rotation = [0, 0, 0] }: PlaceProps & { colors?: string[] }) {
  const n = colors.length;
  return (
    <P position={position} rotation={rotation}>
      <mesh position={[0, 0.008, 0]} castShadow>
        <boxGeometry args={[n * 0.052 + 0.05, 0.016, 0.11]} />
        <meshStandardMaterial color="#a8b4bf" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.115, -0.045]}>
        <boxGeometry args={[n * 0.052 + 0.04, 0.02, 0.012]} />
        <meshStandardMaterial color="#a8b4bf" roughness={0.45} metalness={0.25} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (n * 0.026 + 0.022), 0.062, -0.045]}>
          <boxGeometry args={[0.012, 0.12, 0.012]} />
          <meshStandardMaterial color="#a8b4bf" roughness={0.45} metalness={0.25} />
        </mesh>
      ))}
      {colors.map((c, i) => (
        <group key={i} position={[-((n - 1) * 0.052) / 2 + i * 0.052, 0.016, 0]}>
          <mesh position={[0, 0.065, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 0.13, 12, 1, true]} />
            <meshPhysicalMaterial {...glass} opacity={0.32} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.026, 0]}>
            <cylinderGeometry args={[0.015, 0.012, 0.052, 10]} />
            <meshStandardMaterial color={c} transparent opacity={0.85} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.137, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.018, 12]} />
            <meshStandardMaterial color={c} roughness={0.42} />
          </mesh>
        </group>
      ))}
    </P>
  );
}

export function GloveBox({ position = [0, 0, 0], rotation = [0, 0, 0], color = "#2563eb" }: PlaceProps & { color?: string }) {
  return (
    <P position={position} rotation={rotation}>
      <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.24, 0.09, 0.13]} />
        <meshStandardMaterial color={color} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.052, 0.066]}>
        <boxGeometry args={[0.15, 0.05, 0.004]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.55} />
      </mesh>
      <mesh position={[-0.09, 0.092, 0.005]}>
        <boxGeometry args={[0.05, 0.006, 0.06]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} />
      </mesh>
      <mesh position={[0.09, 0.092, 0.005]}>
        <boxGeometry args={[0.05, 0.006, 0.06]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} />
      </mesh>
    </P>
  );
}

export function SafetyGlasses({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  return (
    <P position={position} rotation={rotation}>
      <mesh position={[-0.045, 0.028, 0]} rotation={[0, 0.2, 0]}>
        <boxGeometry args={[0.085, 0.05, 0.012]} />
        <meshPhysicalMaterial {...glass} opacity={0.45} />
      </mesh>
      <mesh position={[0.045, 0.028, 0]} rotation={[0, -0.2, 0]}>
        <boxGeometry args={[0.085, 0.05, 0.012]} />
        <meshPhysicalMaterial {...glass} opacity={0.45} />
      </mesh>
      <mesh position={[0, 0.048, 0]}>
        <boxGeometry args={[0.03, 0.012, 0.018]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.085, 0.04, -0.07]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[0.01, 0.012, 0.15]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>
      ))}
    </P>
  );
}

export function LabCoat({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  return (
    <P position={position} rotation={rotation}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.04, 10]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.02, 0]}>
        <torusGeometry args={[0.1, 0.012, 8, 16, Math.PI]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.38, 0.02]} castShadow>
        <boxGeometry args={[0.46, 0.62, 0.1]} />
        <meshStandardMaterial color="#f4f6f8" roughness={0.85} />
      </mesh>
      <mesh position={[-0.27, -0.26, 0.02]} rotation={[0, 0, 0.18]}>
        <boxGeometry args={[0.14, 0.44, 0.09]} />
        <meshStandardMaterial color="#eef1f4" roughness={0.85} />
      </mesh>
      <mesh position={[0.27, -0.26, 0.02]} rotation={[0, 0, -0.18]}>
        <boxGeometry args={[0.14, 0.44, 0.09]} />
        <meshStandardMaterial color="#eef1f4" roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.38, 0.075]}>
        <boxGeometry args={[0.02, 0.6, 0.006]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.7} />
      </mesh>
      <mesh position={[0.12, -0.2, 0.076]}>
        <boxGeometry args={[0.09, 0.11, 0.006]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
      </mesh>
    </P>
  );
}

export function WasteBin({ position = [0, 0, 0], color = "#facc15", label = "biohazard", rotation = [0, 0, 0] }: PlaceProps & { color?: string; label?: string }) {
  const tex = useMemo(() => signTexture(`bin-${label}`, label === "biohazard" ? "بیوخطر" : label === "chemical" ? "شیمیایی" : "پسماند", { bg: color, fg: "#0f172a", accent: "#0f172a", width: 256, height: 128, border: false }), [label, color]);
  const [open, toggle] = useToggle(`bin:${label}:${position[0].toFixed(1)}`);
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      <mesh position={[0, 0.26, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.17, 0.145, 0.52, 20]} />
        <meshStandardMaterial color={color} roughness={0.55} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.155, 0.16, 0.06, 20]} />
        <meshStandardMaterial color="#334155" roughness={0.6} />
      </mesh>
      <group position={[0.15, 0.53, 0]} rotation={[0, 0, open ? -1.1 : 0]}>
        <mesh position={[-0.15, 0, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.18, 0.04, 20]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.5} />
        </mesh>
      </group>
      <mesh position={[0, 0.33, 0.164]}>
        <planeGeometry args={[0.18, 0.15]} />
        <meshStandardMaterial map={tex ?? undefined} roughness={0.6} />
      </mesh>
    </group>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  BENCH-TOP EQUIPMENT
// ════════════════════════════════════════════════════════════════════════════

export function AnalyticalBalance({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  const [on, toggle] = useToggle("balance");
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      <mesh position={[0, 0.045, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.36, 0.09, 0.36]} />
        <meshStandardMaterial color="#e5e9ee" roughness={0.4} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[0.3, 0.024, 0.3]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      {/* glass draft shield */}
      {[-1, 1].map((s) => (
        <mesh key={`gx${s}`} position={[s * 0.13, 0.235, 0]}>
          <boxGeometry args={[0.012, 0.28, 0.26]} />
          <meshPhysicalMaterial {...glass} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`gz${s}`} position={[0, 0.235, s * 0.12]}>
          <boxGeometry args={[0.26, 0.28, 0.012]} />
          <meshPhysicalMaterial {...glass} />
        </mesh>
      ))}
      <mesh position={[0, 0.375, 0]}>
        <boxGeometry args={[0.29, 0.012, 0.26]} />
        <meshPhysicalMaterial {...glass} opacity={0.4} />
      </mesh>
      {/* frame posts */}
      {[[-0.13, -0.12], [0.13, -0.12], [-0.13, 0.12], [0.13, 0.12]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.235, z]}>
          <boxGeometry args={[0.014, 0.28, 0.014]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      ))}
      <mesh position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.075, 0.02, 22]} />
        <meshStandardMaterial {...steel} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.03, 0.035, 0.02, 14]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      <Screen position={[0, 0.1, 0.182]} w={0.22} h={0.075} id="balance" lines={on ? ["0.0000 g"] : ["OFF"]} accent={on ? "#4ade80" : "#64748b"} />
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.07, 0.184]}>
          <boxGeometry args={[0.045, 0.02, 0.01]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

export function HotplateStirrer({ position = [0, 0, 0], rotation = [0, 0, 0], beakerColor = "#38bdf8" }: PlaceProps & { beakerColor?: string }) {
  const [on, toggle] = useToggle("hotplate");
  const stir = useRef<THREE.Mesh>(null);
  useFrame((_, dt) => {
    if (stir.current && on) stir.current.rotation.y += dt * 14;
  });
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      <mesh position={[0, 0.055, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.28, 0.11, 0.32]} />
        <meshStandardMaterial color="#f0f3f6" roughness={0.4} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.116, 0]}>
        <boxGeometry args={[0.23, 0.012, 0.23]} />
        <meshPhysicalMaterial color="#f8fafc" roughness={0.2} clearcoat={0.9} clearcoatRoughness={0.12} />
      </mesh>
      <mesh position={[0, 0.122, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.085, 0.1, 28]} />
        <meshStandardMaterial color={on ? "#f97316" : "#94a3b8"} emissive={on ? "#f97316" : "#000000"} emissiveIntensity={on ? 0.8 : 0} />
      </mesh>
      <Screen position={[0, 0.062, 0.162]} w={0.15} h={0.055} id="hotplate" lines={on ? ["300 °C"] : ["OFF"]} accent={on ? "#fb923c" : "#64748b"} />
      {[-0.1, -0.05].map((x, i) => (
        <mesh key={x} position={[x, 0.055, 0.164]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 0.022, 14]} />
          <meshStandardMaterial color={i === 0 ? "#334155" : "#94a3b8"} roughness={0.4} />
        </mesh>
      ))}
      <Beaker position={[0, 0.123, 0]} color={beakerColor} scale={1.15} />
      <mesh ref={stir} position={[0, 0.148, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <capsuleGeometry args={[0.006, 0.035, 4, 8]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.3} />
      </mesh>
    </group>
  );
}

export function VortexMixer({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  const [on, toggle] = useToggle("vortex");
  const cup = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (cup.current && on) cup.current.position.x = Math.sin(s.clock.elapsedTime * 42) * 0.005;
  });
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.17, 0.12, 0.19]} />
        <meshStandardMaterial color="#1f3b3a" roughness={0.42} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.018, 0]}>
        <boxGeometry args={[0.18, 0.036, 0.2]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <group ref={cup} position={[0, 0.13, -0.045]}>
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.042, 0.035, 0.05, 16]} />
          <meshStandardMaterial color="#111827" roughness={0.85} />
        </mesh>
      </group>
      <mesh position={[0, 0.07, 0.097]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.024, 0.024, 0.02, 16]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.4} />
      </mesh>
      <mesh position={[0.06, 0.105, 0.097]}>
        <boxGeometry args={[0.02, 0.012, 0.006]} />
        <meshStandardMaterial color={on ? "#4ade80" : "#64748b"} emissive={on ? "#4ade80" : "#000000"} emissiveIntensity={1} />
      </mesh>
    </group>
  );
}

export function WaterBath({ position = [0, 0, 0], rotation = [0, 0, 0], temp = "37.0" }: PlaceProps & { temp?: string }) {
  const [on, toggle] = useToggle("waterbath");
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.58, 0.24, 0.4]} />
        <meshStandardMaterial {...steel} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.245, 0]}>
        <boxGeometry args={[0.52, 0.015, 0.34]} />
        <meshStandardMaterial color={on ? "#7dd3fc" : "#94a3b8"} roughness={0.08} metalness={0.25} emissive={on ? "#0ea5e9" : "#000000"} emissiveIntensity={on ? 0.22 : 0} />
      </mesh>
      <mesh position={[0, 0.24, 0]}>
        <boxGeometry args={[0.56, 0.02, 0.38]} />
        <meshStandardMaterial {...steel} color="#aab6c0" roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.255, 0]}>
        <boxGeometry args={[0.5, 0.014, 0.32]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.5} roughness={0.06} clearcoat={1} />
      </mesh>
      {[-0.16, -0.08, 0, 0.08, 0.16].map((x, i) => (
        <FalconTube key={x} position={[x, 0.22, i % 2 ? 0.04 : -0.04]} color={["#f97316", "#38bdf8", "#a855f7", "#22c55e", "#ef4444"][i]} rotation={[i % 2 ? -0.12 : 0.1, 0, 0]} />
      ))}
      <Screen position={[0, 0.11, 0.203]} w={0.17} h={0.07} id="waterbath" lines={on ? [`${temp} °C`] : ["OFF"]} accent={on ? "#38bdf8" : "#64748b"} />
      <mesh position={[0.22, 0.13, 0.203]}>
        <boxGeometry args={[0.04, 0.04, 0.012]} />
        <meshStandardMaterial color="#ef4444" roughness={0.45} />
      </mesh>
      <mesh position={[-0.22, 0.13, 0.203]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.016, 12]} />
        <meshStandardMaterial color="#334155" roughness={0.4} />
      </mesh>
    </group>
  );
}

export function Spectrophotometer({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  const [on, toggle] = useToggle("spectro");
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.44, 0.2, 0.34]} />
        <meshStandardMaterial color="#e8edf2" roughness={0.4} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.206, -0.04]} castShadow>
        <boxGeometry args={[0.3, 0.026, 0.18]} />
        <meshStandardMaterial color="#334155" roughness={0.4} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.225, -0.04]}>
        <boxGeometry args={[0.1, 0.018, 0.05]} />
        <meshPhysicalMaterial {...glass} opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.235, -0.04]}>
        <boxGeometry args={[0.17, 0.006, 0.07]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.3} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.222, 0.06]}>
        <boxGeometry args={[0.12, 0.012, 0.05]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <mesh position={[-0.085, 0.215, 0.12]} rotation={[-0.45, 0, 0]}>
        <boxGeometry args={[0.2, 0.11, 0.02]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <Screen position={[-0.085, 0.217, 0.131]} rotation={[-0.45, 0, 0]} w={0.17} h={0.085} id="spectro" lines={on ? ["0.842 A"] : ["OFF"]} accent={on ? "#a78bfa" : "#64748b"} />
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0.08 + i * 0.035, 0.23, 0.115]} rotation={[-0.45, 0, 0]}>
          <boxGeometry args={[0.022, 0.014, 0.01]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0.2, 0.06, 0.17]}>
        <boxGeometry args={[0.05, 0.025, 0.012]} />
        <meshStandardMaterial color="#ef4444" roughness={0.45} />
      </mesh>
    </group>
  );
}

export function PipetteStand({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  const colors = ["#38bdf8", "#facc15", "#22c55e", "#f472b6"];
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.015, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.13, 0.14, 0.03, 24]} />
        <meshStandardMaterial color="#d7dee5" roughness={0.45} metalness={0.15} />
      </mesh>
      <mesh position={[0, 0.2, 0]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 0.36, 12]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      <mesh position={[0, 0.37, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.085, 0.013, 10, 24]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      {colors.map((c, i) => {
        const a = (i / colors.length) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.09, 0.07, Math.sin(a) * 0.09]} rotation={[0, -a, 0]}>
            <mesh position={[0, 0.19, 0]} castShadow>
              <cylinderGeometry args={[0.015, 0.019, 0.32, 12]} />
              <meshStandardMaterial color="#eef2f5" roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.37, 0]}>
              <cylinderGeometry args={[0.017, 0.017, 0.05, 12]} />
              <meshStandardMaterial color={c} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.4, 0]}>
              <cylinderGeometry args={[0.008, 0.012, 0.035, 10]} />
              <meshStandardMaterial color="#475569" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.03, 0]}>
              <cylinderGeometry args={[0.012, 0.016, 0.05, 10]} />
              <meshStandardMaterial color="#334155" roughness={0.4} />
            </mesh>
            <mesh position={[0, -0.035, 0]}>
              <coneGeometry args={[0.012, 0.075, 10]} />
              <meshStandardMaterial color="#f8fafc" transparent opacity={0.75} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.27, 0]}>
              <boxGeometry args={[0.02, 0.022, 0.012]} />
              <meshStandardMaterial color="#0f172a" roughness={0.4} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function Microcentrifuge({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  const [on, toggle] = useToggle("microfuge");
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rotor.current && on) rotor.current.rotation.y += dt * 16;
  });
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.25, 0.2, 0.29]} />
        <meshStandardMaterial color="#dfe6ec" roughness={0.38} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[0.23, 0.024, 0.27]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.205, -0.02]} rotation={[-0.12, 0, 0]}>
        <boxGeometry args={[0.255, 0.04, 0.29]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.35} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.207, -0.02]} rotation={[-0.12, 0, 0]}>
        <boxGeometry args={[0.12, 0.012, 0.12]} />
        <meshPhysicalMaterial {...glass} opacity={0.5} />
      </mesh>
      <group ref={rotor} position={[0, 0.15, -0.02]}>
        <mesh>
          <cylinderGeometry args={[0.075, 0.075, 0.03, 20]} />
          <meshStandardMaterial {...steel} color="#8a96a3" roughness={0.35} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[Math.cos((i * Math.PI) / 3) * 0.058, 0.03, Math.sin((i * Math.PI) / 3) * 0.058]} rotation={[0.25 * Math.sin(i), 0, 0.25 * Math.cos(i)]}>
            <cylinderGeometry args={[0.011, 0.008, 0.045, 8]} />
            <meshStandardMaterial color={["#f97316", "#38bdf8", "#a855f7"][i % 3]} roughness={0.4} />
          </mesh>
        ))}
      </group>
      <Screen position={[0, 0.095, 0.147]} w={0.14} h={0.06} id="microfuge" lines={on ? ["12000 rpm"] : ["STOP"]} accent={on ? "#38bdf8" : "#64748b"} />
      {[-0.08, -0.04, 0].map((x) => (
        <mesh key={x} position={[x, 0.045, 0.148]}>
          <boxGeometry args={[0.028, 0.014, 0.01]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

export function CentrifugeBench({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  const [on, toggle] = useToggle("centrifuge");
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (rotor.current && on) rotor.current.rotation.y += dt * 11;
  });
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.28, 0.46]} />
        <meshStandardMaterial color="#e6ebf0" roughness={0.36} metalness={0.22} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.46, 0.04, 0.42]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.285, -0.01]} rotation={[-0.06, 0, 0]}>
        <boxGeometry args={[0.5, 0.03, 0.46]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.32} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.288, -0.02]} rotation={[-0.06, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.018, 24]} />
        <meshPhysicalMaterial {...glass} opacity={0.55} />
      </mesh>
      <group ref={rotor} position={[0, 0.24, 0]}>
        <mesh>
          <cylinderGeometry args={[0.14, 0.14, 0.028, 24]} />
          <meshStandardMaterial {...steel} color="#8b98a5" roughness={0.32} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[Math.cos((i * Math.PI) / 2) * 0.1, 0.028, Math.sin((i * Math.PI) / 2) * 0.1]} rotation={[0.35 * Math.sin((i * Math.PI) / 2), 0, -0.35 * Math.cos((i * Math.PI) / 2)]}>
            <cylinderGeometry args={[0.022, 0.02, 0.09, 10]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.35} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 0.19, 0.232]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[0.3, 0.09, 0.02]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <Screen position={[0, 0.19, 0.243]} rotation={[-0.25, 0, 0]} w={0.24} h={0.07} id="benchfuge" lines={on ? ["14000 rpm"] : ["STOP"]} accent={on ? "#f97316" : "#64748b"} />
      {[-0.16, -0.11, -0.06].map((x) => (
        <mesh key={x} position={[x, 0.1, 0.235]}>
          <boxGeometry args={[0.035, 0.022, 0.012]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0.17, 0.1, 0.235]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.024, 12]} />
        <meshStandardMaterial color="#ef4444" roughness={0.45} />
      </mesh>
    </group>
  );
}

export function ThermalCycler({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  const [on, toggle] = useToggle("cycler");
  const hot = useRef<THREE.MeshStandardMaterial>(null);
  useFrame((s) => {
    if (hot.current) hot.current.emissiveIntensity = on ? 0.55 + Math.sin(s.clock.elapsedTime * 3) * 0.25 : 0;
  });
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.46, 0.2, 0.36]} />
        <meshStandardMaterial color="#e9edf1" roughness={0.4} metalness={0.18} />
      </mesh>
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[0.44, 0.024, 0.34]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.215, -0.07]} castShadow>
        <boxGeometry args={[0.42, 0.05, 0.2]} />
        <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.24, -0.07]}>
        <boxGeometry args={[0.4, 0.012, 0.17]} />
        <meshStandardMaterial ref={hot} color="#334155" emissive="#f97316" emissiveIntensity={0} roughness={0.35} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-0.16 + i * 0.029, 0.252, -0.07]}>
          <cylinderGeometry args={[0.011, 0.011, 0.045, 8]} />
          <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.65} roughness={0.1} />
        </mesh>
      ))}
      <mesh position={[0, 0.19, 0.181]} rotation={[-0.35, 0, 0]}>
        <boxGeometry args={[0.36, 0.11, 0.02]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <Screen position={[0, 0.19, 0.192]} rotation={[-0.35, 0, 0]} w={0.28} h={0.07} id="cycler" lines={on ? ["95°C · 30x"] : ["IDLE"]} accent={on ? "#fb923c" : "#64748b"} />
      {[-0.18, 0.18].map((x, i) => (
        <mesh key={x} position={[x, 0.06, 0.182]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.02, 10]} />
          <meshStandardMaterial color={i === 0 ? "#22c55e" : "#ef4444"} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

export function RealTimePCR({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  const [on, toggle] = useToggle("qpcr");
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.52, 0.32, 0.42]} />
        <meshStandardMaterial color="#f0f3f6" roughness={0.38} metalness={0.16} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <boxGeometry args={[0.5, 0.04, 0.4]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[-0.08, 0.21, 0.212]} rotation={[-0.28, 0, 0]}>
        <boxGeometry args={[0.32, 0.17, 0.02]} />
        <meshStandardMaterial color="#0b1320" roughness={0.32} />
      </mesh>
      <Screen position={[-0.08, 0.212, 0.224]} rotation={[-0.28, 0, 0]} w={0.29} h={0.15} id="qpcr" lines={["qPCR"]} accent={on ? "#34d399" : "#475569"} curve={on} />
      <mesh position={[0.19, 0.24, 0.1]} castShadow>
        <boxGeometry args={[0.1, 0.16, 0.2]} />
        <meshStandardMaterial color="#dfe5eb" roughness={0.4} metalness={0.2} />
      </mesh>
      <mesh position={[0.19, 0.13, 0.1]}>
        <boxGeometry args={[0.08, 0.04, 0.14]} />
        <meshPhysicalMaterial {...glass} opacity={0.45} />
      </mesh>
      <mesh position={[0.19, 0.335, 0.1]}>
        <boxGeometry args={[0.11, 0.012, 0.21]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.12, 0.212]}>
        <boxGeometry args={[0.14, 0.035, 0.012]} />
        <meshStandardMaterial color={on ? "#34d399" : "#64748b"} emissive={on ? "#34d399" : "#000000"} emissiveIntensity={1.2} />
      </mesh>
    </group>
  );
}

export function LabShaker({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  const [on, toggle] = useToggle("labshaker");
  const tray = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (!tray.current) return;
    if (on) {
      tray.current.position.x = Math.sin(s.clock.elapsedTime * 16) * 0.018;
      tray.current.rotation.z = Math.sin(s.clock.elapsedTime * 16) * 0.035;
    } else {
      tray.current.position.x *= 0.9;
      tray.current.rotation.z *= 0.9;
    }
  });
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.46, 0.14, 0.36]} />
        <meshStandardMaterial color="#e2e8ee" roughness={0.4} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[0.42, 0.024, 0.32]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <group ref={tray} position={[0, 0.155, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.4, 0.024, 0.3]} />
          <meshStandardMaterial color="#8b98a5" roughness={0.3} metalness={0.55} />
        </mesh>
        <Erlenmeyer position={[-0.1, 0.012, 0]} color="#f59e0b" scale={0.95} />
        <Erlenmeyer position={[0.08, 0.012, 0.04]} color="#38bdf8" scale={0.8} />
        <Beaker position={[0.12, 0.012, -0.08]} color="#34d399" scale={0.8} />
      </group>
      <Screen position={[0, 0.07, 0.181]} w={0.18} h={0.06} id="labshaker" lines={on ? ["220 rpm"] : ["OFF"]} accent={on ? "#34d399" : "#64748b"} />
      <mesh position={[0.15, 0.07, 0.182]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.02, 14]} />
        <meshStandardMaterial color="#64748b" roughness={0.4} />
      </mesh>
    </group>
  );
}

export function GelDoc({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.42, 0.28, 0.36]} />
        <meshStandardMaterial color="#2b3440" roughness={0.42} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.012, 0]}>
        <boxGeometry args={[0.44, 0.024, 0.38]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.285, 0]}>
        <boxGeometry args={[0.4, 0.02, 0.34]} />
        <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.12, 0.182]}>
        <boxGeometry args={[0.3, 0.15, 0.014]} />
        <meshPhysicalMaterial color="#c4b5fd" transparent opacity={0.4} roughness={0.1} emissive="#7c3aed" emissiveIntensity={0.45} />
      </mesh>
      {[-0.09, -0.03, 0.03, 0.09].map((x, i) => (
        <mesh key={x} position={[x, 0.11 + (i % 2) * 0.02, 0.191]}>
          <boxGeometry args={[0.035, 0.012, 0.004]} />
          <meshStandardMaterial color="#f97316" emissive="#f97316" emissiveIntensity={0.8} />
        </mesh>
      ))}
      <Screen position={[0.16, 0.16, 0.182]} w={0.08} h={0.05} id="geldoc" lines={["365 nm"]} accent="#c4b5fd" />
    </group>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  FLOOR-STANDING EQUIPMENT
// ════════════════════════════════════════════════════════════════════════════

export function FridgeUnit({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  toggleKey = "fridge",
  temp = "4.0",
  accent = "#22d3ee",
  glassDoor = true,
  width = 0.86,
  height = 1.95,
  depth = 0.72,
  title = "LAB FRIDGE",
}: PlaceProps & { toggleKey?: string; temp?: string; accent?: string; glassDoor?: boolean; width?: number; height?: number; depth?: number; title?: string }) {
  const [open, toggle] = useToggle(toggleKey);
  const baseY = 0.05;
  const top = baseY + height;
  const openingBottom = baseY + 0.72;
  const doorTop = top - 0.2;
  const doorH = doorTop - openingBottom;
  const shelves = [baseY + 0.74, baseY + 1.12, baseY + 1.5];
  const contents = shelves.flatMap((sy, s) =>
    [-0.28, -0.14, 0, 0.14, 0.28].map((fx, i) => ({
      x: fx * (width / 0.86),
      y: sy + 0.01,
      z: 0.05,
      c: ["#38bdf8", "#34d399", "#f59e0b", "#f472b6", "#a78bfa"][(s * 2 + i) % 5],
    })),
  );
  const shell = <meshStandardMaterial color="#eef2f5" roughness={0.36} metalness={0.28} />;
  return (
    <group position={position} rotation={rotation}>
      {/* insulated shell (hollow, so the interior is visible when the door opens) */}
      <mesh position={[0, baseY + height / 2, -depth / 2 + 0.03]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.06]} />
        {shell}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (width / 2 - 0.03), baseY + height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.06, height, depth]} />
          {shell}
        </mesh>
      ))}
      <mesh position={[0, top - 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.08, depth]} />
        {shell}
      </mesh>
      <mesh position={[0, baseY + 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.08, depth]} />
        {shell}
      </mesh>
      {/* lower front panel (below the door) */}
      <mesh position={[0, (baseY + openingBottom) / 2, depth / 2 - 0.03]} castShadow receiveShadow>
        <boxGeometry args={[width, openingBottom - baseY, 0.06]} />
        {shell}
      </mesh>
      {/* header strip */}
      <mesh position={[0, top - 0.1, depth / 2 - 0.03]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.2, 0.06]} />
        {shell}
      </mesh>
      {/* kick plate + feet */}
      <mesh position={[0, 0.05, -0.01]}>
        <boxGeometry args={[width - 0.06, 0.1, depth - 0.06]} />
        <meshStandardMaterial color="#334155" roughness={0.6} />
      </mesh>
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => (
        <mesh key={`${sx}-${sz}`} position={[sx * (width / 2 - 0.07), 0.012, sz * (depth / 2 - 0.07)]}>
          <cylinderGeometry args={[0.03, 0.03, 0.03, 12]} />
          <meshStandardMaterial color="#475569" roughness={0.5} />
        </mesh>
      ))}
      {/* interior liner */}
      <mesh position={[0, baseY + height / 2, -depth / 2 + 0.07]}>
        <boxGeometry args={[width - 0.12, height - 0.12, 0.02]} />
        <meshStandardMaterial color="#d6e4ef" roughness={0.55} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (width / 2 - 0.068), baseY + height / 2, -0.01]}>
          <boxGeometry args={[0.016, height - 0.14, depth - 0.14]} />
          <meshStandardMaterial color="#e3edf5" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, baseY + 0.09, -0.01]}>
        <boxGeometry args={[width - 0.13, 0.02, depth - 0.14]} />
        <meshStandardMaterial color="#e3edf5" roughness={0.5} />
      </mesh>
      {/* glass shelves + contents */}
      {shelves.map((y) => (
        <mesh key={y} position={[0, y, -0.01]}>
          <boxGeometry args={[width - 0.13, 0.014, depth - 0.15]} />
          <meshPhysicalMaterial {...glass} opacity={0.45} />
        </mesh>
      ))}
      {contents.map((b, i) => (
        <ReagentBottle key={i} position={[b.x, b.y, b.z]} color={b.c} height={0.2} />
      ))}
      {/* interior light */}
      <mesh position={[0, top - 0.26, 0.1]}>
        <boxGeometry args={[width * 0.58, 0.02, 0.04]} />
        <meshStandardMaterial color="#f8fafc" emissive="#e0f2fe" emissiveIntensity={open ? 2.0 : 0.25} />
      </mesh>
      {/* hinged upper door + lower drawer */}
      <OpeningDoor
        position={[0, (openingBottom + doorTop) / 2, depth / 2 + 0.03]}
        width={width - 0.04}
        height={doorH}
        toggleKey={toggleKey}
        color="#f1f5f8"
        glassPane={glassDoor}
        handleColor="#cbd5e1"
        depth={0.06}
        hinge="right"
        label
      />
      <group position={[0, baseY + 0.36, depth / 2 + 0.02]} {...interactive(toggle)}>
        <mesh castShadow>
          <boxGeometry args={[width - 0.04, 0.52, 0.05]} />
          <meshStandardMaterial color="#e7edf2" roughness={0.36} metalness={0.28} />
        </mesh>
        <Handle position={[0, 0.18, 0.045]} length={width * 0.42} vertical={false} />
      </group>
      {/* vent grille on lower front */}
      <mesh position={[0, 0.17, depth / 2 + 0.01]}>
        <boxGeometry args={[width * 0.62, 0.07, 0.012]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.5} metalness={0.2} />
      </mesh>
      {/* header: brand + display */}
      <SignPanel position={[0, top - 0.05, depth / 2 + 0.005]} w={width * 0.56} h={0.07} id={`fridge-sign-${toggleKey}`} title={title} latin bg="#0f766e" accent={accent} />
      <mesh position={[0, top - 0.135, depth / 2 + 0.01]}>
        <boxGeometry args={[width * 0.46, 0.085, 0.012]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} />
      </mesh>
      <Screen position={[0, top - 0.135, depth / 2 + 0.019]} w={width * 0.4} h={0.068} id={`fridge-${toggleKey}`} lines={[`${open ? "DOOR" : temp + "°C"}`]} accent={accent} />
    </group>
  );
}

export function UltraLowFreezerUnit({ position = [0, 0, 0], rotation = [0, 0, 0], toggleKey = "ultfreezer" }: PlaceProps & { toggleKey?: string }) {
  const [open] = useToggle(toggleKey);
  const baseY = 0.05;
  const h = 2.0;
  const w = 0.98;
  const d = 0.82;
  const top = baseY + h;
  const openingBottom = baseY + 0.22;
  const openingTop = top - 0.24;
  const doorH = openingTop - openingBottom;
  const shelves = [baseY + 0.5, baseY + 0.86, baseY + 1.22, baseY + 1.56];
  const frost = ["#e0f2fe", "#bae6fd", "#dbeafe", "#cffafe"];
  const shell = <meshStandardMaterial color="#dde5ec" roughness={0.42} metalness={0.3} />;
  return (
    <group position={position} rotation={rotation}>
      {/* thick insulated shell (hollow) */}
      <mesh position={[0, baseY + h / 2, -d / 2 + 0.045]} castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.09]} />
        {shell}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 - 0.045), baseY + h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.09, h, d]} />
          {shell}
        </mesh>
      ))}
      <mesh position={[0, top - 0.045, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.09, d]} />
        {shell}
      </mesh>
      <mesh position={[0, baseY + 0.045, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.09, d]} />
        {shell}
      </mesh>
      {/* front frame: header, lower kick, jambs */}
      <mesh position={[0, top - 0.12, d / 2 - 0.045]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.24, 0.09]} />
        {shell}
      </mesh>
      <mesh position={[0, baseY + 0.11, d / 2 - 0.045]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.22, 0.09]} />
        {shell}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 - 0.025), (openingBottom + openingTop) / 2, d / 2 - 0.045]} castShadow>
          <boxGeometry args={[0.05, openingTop - openingBottom, 0.09]} />
          {shell}
        </mesh>
      ))}
      {/* base plinth + casters */}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[w - 0.08, 0.1, d - 0.08]} />
        <meshStandardMaterial color="#1e293b" roughness={0.55} />
      </mesh>
      {[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => (
        <mesh key={`${sx}-${sz}`} position={[sx * (w / 2 - 0.1), 0.03, sz * (d / 4)]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.04, 0.04, 0.04, 14]} />
          <meshStandardMaterial color="#0f172a" roughness={0.6} />
        </mesh>
      ))}
      {/* vacuum-insulated interior chamber */}
      <mesh position={[0, baseY + h / 2, -d / 2 + 0.1]}>
        <boxGeometry args={[w - 0.16, doorH + 0.06, 0.02]} />
        <meshStandardMaterial color="#b9d7ec" roughness={0.6} metalness={0.15} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 - 0.1), baseY + h / 2, 0]}>
          <boxGeometry args={[0.02, doorH + 0.06, d - 0.18]} />
          <meshStandardMaterial color="#c8e0f0" roughness={0.6} metalness={0.15} />
        </mesh>
      ))}
      <mesh position={[0, openingTop - 0.01, 0]}>
        <boxGeometry args={[w - 0.18, 0.02, d - 0.18]} />
        <meshStandardMaterial color="#c8e0f0" roughness={0.6} />
      </mesh>
      <mesh position={[0, openingBottom + 0.01, 0]}>
        <boxGeometry args={[w - 0.18, 0.02, d - 0.18]} />
        <meshStandardMaterial color="#c8e0f0" roughness={0.6} />
      </mesh>
      {/* stainless shelves + frosted cryo boxes */}
      {shelves.map((y, si) => (
        <group key={y}>
          <mesh position={[0, y, 0]}>
            <boxGeometry args={[w - 0.2, 0.02, d - 0.2]} />
            <meshStandardMaterial color="#9fb3c4" roughness={0.35} metalness={0.55} />
          </mesh>
          {[-0.28, -0.1, 0.08, 0.26].map((fx, fi) => (
            <group key={fx}>
              <mesh position={[fx, y + 0.07, 0.08]} castShadow>
                <boxGeometry args={[0.15, 0.1, 0.15]} />
                <meshStandardMaterial color={frost[(si + fi) % frost.length]} roughness={0.75} />
              </mesh>
              <mesh position={[fx, y + 0.13, 0.08]}>
                <boxGeometry args={[0.13, 0.012, 0.13]} />
                <meshStandardMaterial color={["#38bdf8", "#f472b6", "#a3e635", "#f59e0b"][fi]} roughness={0.5} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {/* frost glow strip inside */}
      <mesh position={[0, openingTop - 0.06, 0.14]}>
        <boxGeometry args={[w * 0.6, 0.02, 0.05]} />
        <meshStandardMaterial color="#e0f7ff" emissive="#7dd3fc" emissiveIntensity={open ? 2.2 : 0.25} toneMapped={false} />
      </mesh>
      {/* heavy hinged door */}
      <OpeningDoor
        position={[0, (openingBottom + openingTop) / 2, d / 2 + 0.075]}
        width={w - 0.12}
        height={doorH - 0.02}
        toggleKey={toggleKey}
        color="#e6edf2"
        handleColor="#475569"
        depth={0.12}
        hinge="right"
        label
      />
      {/* header: status LEDs + display */}
      {[-0.36, 0.36].map((x) => (
        <mesh key={x} position={[x, top - 0.055, d / 2 + 0.015]}>
          <boxGeometry args={[0.05, 0.025, 0.025]} />
          <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={open ? 1.6 : 0.8} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, top - 0.14, d / 2 + 0.01]}>
        <boxGeometry args={[0.6, 0.15, 0.02]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} />
      </mesh>
      <Screen position={[0, top - 0.14, d / 2 + 0.022]} w={0.52} h={0.105} id={`ult-${toggleKey}`} lines={[open ? "DOOR OPEN" : "-80.0°C"]} accent="#38bdf8" />
      {/* lower front: sign + vent grille */}
      <SignPanel position={[-0.21, baseY + 0.1, d / 2 + 0.006]} w={0.5} h={0.075} id={`ult-sign-${toggleKey}`} title="ULT FREEZER · -80°C" latin bg="#0c4a6e" accent="#38bdf8" />
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0.26, baseY + 0.055 + i * 0.035, d / 2 + 0.006]}>
          <boxGeometry args={[0.34, 0.018, 0.012]} />
          <meshStandardMaterial color="#64748b" roughness={0.5} metalness={0.3} />
        </mesh>
      ))}
    </group>
  );
}

export function IncubatorUnit({ position = [0, 0, 0], rotation = [0, 0, 0], toggleKey = "incubator", temp = "37.0" }: PlaceProps & { toggleKey?: string; temp?: string }) {
  const [open] = useToggle(toggleKey);
  const baseY = 0.08;
  const w = 0.86;
  const h = 1.3;
  const d = 0.72;
  const top = baseY + h;
  const openingBottom = baseY + 0.22;
  const openingTop = top - 0.2;
  const shelves = [openingBottom + 0.16, openingBottom + 0.4, openingBottom + 0.63];
  const shell = <meshStandardMaterial color="#eef2f5" roughness={0.38} metalness={0.25} />;
  return (
    <group position={position} rotation={rotation}>
      {/* enamel shell (hollow) */}
      <mesh position={[0, baseY + h / 2, -d / 2 + 0.025]} castShadow receiveShadow>
        <boxGeometry args={[w, h, 0.05]} />
        {shell}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 - 0.025), baseY + h / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.05, h, d]} />
          {shell}
        </mesh>
      ))}
      <mesh position={[0, top - 0.025, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.05, d]} />
        {shell}
      </mesh>
      <mesh position={[0, baseY + 0.025, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.05, d]} />
        {shell}
      </mesh>
      {/* front frame */}
      <mesh position={[0, top - 0.1, d / 2 - 0.025]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.2, 0.05]} />
        {shell}
      </mesh>
      <mesh position={[0, (baseY + openingBottom) / 2, d / 2 - 0.025]} castShadow receiveShadow>
        <boxGeometry args={[w, openingBottom - baseY, 0.05]} />
        {shell}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 - 0.0225), (openingBottom + openingTop) / 2, d / 2 - 0.025]} castShadow>
          <boxGeometry args={[0.045, openingTop - openingBottom, 0.05]} />
          {shell}
        </mesh>
      ))}
      {/* plinth */}
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[w - 0.06, 0.08, d - 0.06]} />
        <meshStandardMaterial color="#334155" roughness={0.55} />
      </mesh>
      {/* stainless inner chamber */}
      <mesh position={[0, (openingBottom + openingTop) / 2, -d / 2 + 0.06]}>
        <boxGeometry args={[w - 0.1, openingTop - openingBottom + 0.04, 0.02]} />
        <meshStandardMaterial color="#c3ced8" roughness={0.32} metalness={0.62} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (w / 2 - 0.06), (openingBottom + openingTop) / 2, -0.02]}>
          <boxGeometry args={[0.016, openingTop - openingBottom + 0.04, d - 0.16]} />
          <meshStandardMaterial color="#cfd9e2" roughness={0.32} metalness={0.6} />
        </mesh>
      ))}
      <mesh position={[0, openingTop - 0.01, -0.02]}>
        <boxGeometry args={[w - 0.11, 0.02, d - 0.16]} />
        <meshStandardMaterial color="#cfd9e2" roughness={0.32} metalness={0.6} />
      </mesh>
      <mesh position={[0, openingBottom + 0.01, -0.02]}>
        <boxGeometry args={[w - 0.11, 0.02, d - 0.16]} />
        <meshStandardMaterial color="#cfd9e2" roughness={0.32} metalness={0.6} />
      </mesh>
      {/* shelves + cultures */}
      {shelves.map((y, si) => (
        <group key={y}>
          <mesh position={[0, y, -0.02]}>
            <boxGeometry args={[w - 0.12, 0.014, d - 0.16]} />
            <meshStandardMaterial color="#aeb9c3" roughness={0.3} metalness={0.6} />
          </mesh>
          <Erlenmeyer position={[-0.2, y + 0.01, 0.02]} color={["#f59e0b", "#38bdf8", "#34d399"][si]} scale={0.62} />
          <Beaker position={[-0.03, y + 0.01, 0.12]} color={["#f472b6", "#a855f7", "#22d3ee"][si]} scale={0.62} />
          <Erlenmeyer position={[0.13, y + 0.01, 0.02]} color={["#f59e0b", "#38bdf8", "#f472b6"][si]} scale={0.58} />
          <Beaker position={[0.27, y + 0.01, 0.1]} color={["#38bdf8", "#f59e0b", "#a855f7"][si]} scale={0.56} />
        </group>
      ))}
      {/* warm chamber light */}
      <mesh position={[0, openingTop - 0.05, 0.1]}>
        <boxGeometry args={[w * 0.55, 0.02, 0.04]} />
        <meshStandardMaterial color="#fff7ed" emissive="#fde68a" emissiveIntensity={open ? 2.0 : 0.55} />
      </mesh>
      {/* glass door */}
      <OpeningDoor
        position={[0, (openingBottom + openingTop) / 2, d / 2 + 0.03]}
        width={w - 0.12}
        height={openingTop - openingBottom - 0.03}
        toggleKey={toggleKey}
        color="#f1f5f8"
        glassPane
        depth={0.05}
        hinge="right"
        handleColor="#94a3b8"
      />
      {/* header display + lower sign */}
      <mesh position={[0, top - 0.1, d / 2 + 0.01]}>
        <boxGeometry args={[0.52, 0.13, 0.02]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} />
      </mesh>
      <Screen position={[0, top - 0.1, d / 2 + 0.022]} w={0.44} h={0.09} id={`inc-${toggleKey}`} lines={[open ? "DOOR" : `${temp}°C`]} accent="#34d399" />
      <SignPanel position={[-0.1, baseY + 0.11, d / 2 + 0.006]} w={0.42} h={0.065} id={`inc-sign-${toggleKey}`} title="INCUBATOR" latin bg="#065f46" accent="#34d399" />
    </group>
  );
}

export function CO2Incubator({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  return (
    <group position={position} rotation={rotation}>
      <IncubatorUnit position={[0, 0, 0]} rotation={[0, 0, 0]} toggleKey="co2inc" temp="37.0" />
      {/* CO2 supply line + gas badge */}
      <mesh position={[0.3, 1.42, -0.15]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.4, 8]} />
        <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.4} />
      </mesh>
      <SignPanel position={[0.25, 0.19, 0.367]} w={0.2} h={0.06} id="co2-sign" title="CO₂ 5%" latin bg="#0e7490" accent="#22d3ee" />
    </group>
  );
}

export function BiosafetyCabinet({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  return (
    <group position={position} rotation={rotation}>
      {/* stand */}
      {[-0.68, 0.68].map((x) => (
        <group key={x}>
          {[-0.3, 0.3].map((z) => (
            <mesh key={z} position={[x, 0.42, z]} castShadow>
              <boxGeometry args={[0.07, 0.84, 0.07]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[0, 0.38, 0.3]}>
        <boxGeometry args={[1.3, 0.03, 0.03]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* cabinet body */}
      <mesh position={[0, 1.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 1.16, 0.8]} />
        <meshStandardMaterial color="#eef2f5" roughness={0.4} metalness={0.22} />
      </mesh>
      {/* inner stainless work chamber */}
      <mesh position={[0, 1.38, 0.36]}>
        <boxGeometry args={[1.42, 0.86, 0.08]} />
        <meshStandardMaterial {...steel} color="#b6c1cb" roughness={0.28} />
      </mesh>
      <mesh position={[0, 1.8, 0.41]}>
        <boxGeometry args={[1.42, 0.02, 0.06]} />
        <meshStandardMaterial color="#f8fafc" emissive="#f0fdfa" emissiveIntensity={1.4} />
      </mesh>
      <mesh position={[0, 1.02, 0.42]}>
        <boxGeometry args={[1.42, 0.08, 0.02]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.4} />
      </mesh>
      {/* slanted sash */}
      <mesh position={[0, 1.62, 0.42]} rotation={[-0.09, 0, 0]}>
        <boxGeometry args={[1.5, 0.66, 0.025]} />
        <meshPhysicalMaterial {...glass} opacity={0.22} />
      </mesh>
      <mesh position={[0, 1.96, 0.32]}>
        <boxGeometry args={[1.52, 0.05, 0.05]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.5} />
      </mesh>
      <mesh position={[0, 1.28, 0.44]}>
        <boxGeometry args={[1.5, 0.025, 0.025]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      {/* interior: UV lamp, pipettes, flask */}
      <mesh position={[0.3, 1.75, 0.3]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.5, 0.03, 0.05]} />
        <meshStandardMaterial color="#7c3aed" emissive="#7c3aed" emissiveIntensity={0.6} />
      </mesh>
      <Erlenmeyer position={[-0.35, 1.07, 0.3]} color="#f59e0b" scale={0.9} />
      <Beaker position={[0.0, 1.07, 0.34]} color="#38bdf8" scale={0.9} />
      <PipetteStand position={[0.42, 1.07, 0.26]} scale={0.55} />
      {/* control strip */}
      <mesh position={[0, 2.0, 0.38]}>
        <boxGeometry args={[0.7, 0.12, 0.04]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <Screen position={[0, 2.0, 0.402]} w={0.5} h={0.08} id="bsc" lines={["FLOW OK · 0.45 m/s"]} accent="#22d3ee" />
      <SignPanel position={[0.45, 1.4, 0.412]} w={0.28} h={0.16} id="bsc-bio" title="" bg="#facc15" accent="#111827" />
      <mesh position={[0.45, 1.4, 0.42]}>
        <planeGeometry args={[0.26, 0.14]} />
        <meshStandardMaterial map={hazardSignTexture("biohazard")} roughness={0.6} />
      </mesh>
    </group>
  );
}

export function AutoclaveUnit({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.66, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.92, 1.32, 0.78]} />
        <meshStandardMaterial color="#e3e9ee" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[0.84, 0.1, 0.7]} />
        <meshStandardMaterial color="#334155" roughness={0.55} />
      </mesh>
      {/* chamber door: heavy steel ring + glass porthole */}
      <mesh position={[0, 0.8, 0.4]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.31, 0.31, 0.08, 32]} />
        <meshStandardMaterial {...steel} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.8, 0.45]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.04, 28]} />
        <meshPhysicalMaterial {...glass} color="#bae6fd" opacity={0.5} />
      </mesh>
      <mesh position={[0, 0.8, 0.475]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.235, 0.022, 10, 32]} />
        <meshStandardMaterial {...steel} color="#8a97a4" />
      </mesh>
      {/* locking hand-wheel */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[Math.cos((i * Math.PI) / 2) * 0.07, 0.8 + Math.sin((i * Math.PI) / 2) * 0.07, 0.5]} rotation={[0, 0, (i * Math.PI) / 2]}>
          <boxGeometry args={[0.045, 0.02, 0.02]} />
          <meshStandardMaterial {...darkSteel} />
        </mesh>
      ))}
      <mesh position={[0, 0.8, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.06, 14]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      {/* control panel */}
      <mesh position={[0, 1.18, 0.4]}>
        <boxGeometry args={[0.56, 0.14, 0.03]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} />
      </mesh>
      <Screen position={[0, 1.18, 0.42]} w={0.44} h={0.1} id="autoclave" lines={["121°C · 15 min"]} accent="#4ade80" />
      {/* pressure gauge */}
      <mesh position={[-0.28, 1.34, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.055, 0.055, 0.03, 20]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[-0.28, 1.34, 0.417]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.055, 0.008, 8, 20]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      <mesh position={[-0.28, 1.34, 0.42]} rotation={[Math.PI / 2, 0, 0.6]}>
        <boxGeometry args={[0.006, 0.045, 0.004]} />
        <meshStandardMaterial color="#dc2626" />
      </mesh>
      <mesh position={[0.3, 1.34, 0.4]}>
        <cylinderGeometry args={[0.02, 0.02, 0.05, 10]} />
        <meshStandardMaterial color="#ef4444" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.36, 0.4]}>
        <boxGeometry args={[0.6, 0.03, 0.02]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.5} />
      </mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[-0.3 + i * 0.06, 0.24, 0.4]}>
          <boxGeometry args={[0.045, 0.02, 0.015]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

export function FumeHoodUnit({ position = [0, 0, 0], rotation = [0, 0, 0], accent = "#0d9488" }: PlaceProps & { accent?: string }) {
  const sash = useRef<THREE.Group>(null);
  const [open, toggle] = useToggle("fumehood");
  useFrame((_, dt) => {
    if (!sash.current) return;
    const target = open ? 0.4 : 0.0;
    sash.current.position.y += (target - sash.current.position.y) * Math.min(1, dt * 4);
  });
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      {/* base cabinet */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.9, 0.82]} />
        <meshStandardMaterial color="#d9e1e6" roughness={0.48} metalness={0.12} />
      </mesh>
      {[-0.4, 0.4].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.45, 0.42]}>
            <boxGeometry args={[0.72, 0.74, 0.02]} />
            <meshStandardMaterial color="#e9eef2" roughness={0.46} />
          </mesh>
          <Handle position={[x + 0.28, 0.6, 0.46]} length={0.2} />
        </group>
      ))}
      <mesh position={[0, 0.04, 0.42]}>
        <boxGeometry args={[1.58, 0.08, 0.02]} />
        <meshStandardMaterial color="#334155" roughness={0.6} />
      </mesh>
      {/* chemical-resistant worktop */}
      <mesh position={[0, 0.93, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[1.66, 0.06, 0.88]} />
        <meshPhysicalMaterial color="#26323a" roughness={0.36} clearcoat={0.4} clearcoatRoughness={0.3} metalness={0.05} />
      </mesh>
      {/* side walls + back baffle */}
      {[-0.78, 0.78].map((x) => (
        <mesh key={x} position={[x, 1.55, -0.02]} castShadow>
          <boxGeometry args={[0.06, 1.2, 0.8]} />
          <meshStandardMaterial color="#e6ecf0" roughness={0.42} metalness={0.28} />
        </mesh>
      ))}
      <mesh position={[0, 1.55, -0.38]}>
        <boxGeometry args={[1.6, 1.2, 0.06]} />
        <meshStandardMaterial color="#e9eef2" roughness={0.5} />
      </mesh>
      {/* interior back baffles */}
      {[1.15, 1.42, 1.7].map((y) => (
        <mesh key={y} position={[0, y, -0.33]}>
          <boxGeometry args={[1.5, 0.02, 0.06]} />
          <meshStandardMaterial {...steel} color="#aeb9c2" roughness={0.36} />
        </mesh>
      ))}
      {/* sash frame + glass */}
      <group ref={sash} position={[0, 0, 0.35]}>
        <mesh position={[0, 1.72, 0]}>
          <boxGeometry args={[1.54, 0.9, 0.02]} />
          <meshPhysicalMaterial {...glass} opacity={0.22} />
        </mesh>
        <mesh position={[0, 2.18, 0]}>
          <boxGeometry args={[1.56, 0.06, 0.04]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.26, 0]}>
          <boxGeometry args={[1.56, 0.05, 0.04]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.3, 0.03]}>
          <boxGeometry args={[0.5, 0.03, 0.025]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.4} metalness={0.4} />
        </mesh>
      </group>
      {/* canopy + exhaust collar + duct to ceiling */}
      <mesh position={[0, 2.22, -0.05]} castShadow>
        <boxGeometry args={[1.66, 0.44, 0.86]} />
        <meshStandardMaterial color="#e2e8ee" roughness={0.42} metalness={0.25} />
      </mesh>
      <mesh position={[0, 2.5, -0.12]}>
        <cylinderGeometry args={[0.17, 0.17, 0.2, 20]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.4} />
      </mesh>
      <mesh position={[0, 2.95, -0.12]} castShadow>
        <cylinderGeometry args={[0.16, 0.16, 0.72, 20]} />
        <meshStandardMaterial color="#c5ced7" roughness={0.4} metalness={0.45} />
      </mesh>
      {/* interior light, services and equipment */}
      <mesh position={[0, 2.02, 0.12]}>
        <boxGeometry args={[1.2, 0.03, 0.06]} />
        <meshStandardMaterial color="#f8fafc" emissive="#fef9c3" emissiveIntensity={1.3} />
      </mesh>
      {[-0.6, -0.45].map((x, i) => (
        <mesh key={x} position={[x, 1.28, -0.33]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.045, 10]} />
          <meshStandardMaterial color={i === 0 ? "#ef4444" : "#3b82f6"} roughness={0.4} />
        </mesh>
      ))}
      <HotplateStirrer position={[0.36, 0.96, 0.02]} rotation={[0, 0, 0]} />
      <ReagentBottle position={[-0.44, 0.96, 0.08]} color="#38bdf8" height={0.2} labeled label="HCl" />
      <ReagentBottle position={[-0.28, 0.96, -0.08]} color="#f59e0b" height={0.19} labeled label="NaOH" />
      <Beaker position={[-0.5, 0.96, -0.16]} color="#22d3ee" scale={0.9} />
      {/* hazard + flow panel */}
      <mesh position={[0.62, 2.26, 0.39]}>
        <planeGeometry args={[0.22, 0.22]} />
        <meshStandardMaterial map={hazardTexture()} roughness={0.55} />
      </mesh>
      <Screen position={[0, 2.27, 0.385]} w={0.4} h={0.08} id="fumehood" lines={["FLOW 0.5 m/s"]} accent={accent} />
      <mesh position={[-0.5, 2.28, 0.385]}>
        <planeGeometry args={[0.18, 0.18]} />
        <meshStandardMaterial map={hazardSignTexture("chemical")} roughness={0.6} />
      </mesh>
    </group>
  );
}

export function ShakerIncubatorUnit({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  const tray = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (!tray.current) return;
    tray.current.rotation.y = s.clock.elapsedTime * 1.8;
    tray.current.position.y = 0.56 + Math.sin(s.clock.elapsedTime * 5) * 0.008;
  });
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 1.0, 0.68]} />
        <meshStandardMaterial color="#edf1f4" roughness={0.4} metalness={0.22} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <boxGeometry args={[0.72, 0.06, 0.6]} />
        <meshStandardMaterial color="#334155" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.68, 0.345]}>
        <boxGeometry args={[0.6, 0.56, 0.02]} />
        <meshPhysicalMaterial {...glass} opacity={0.3} />
      </mesh>
      <mesh position={[0, 0.68, 0.33]}>
        <boxGeometry args={[0.64, 0.6, 0.015]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} />
      </mesh>
      <group ref={tray} position={[0, 0.56, 0.28]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.03, 24]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.45} />
        </mesh>
        <Erlenmeyer position={[-0.09, 0.016, 0.02]} color="#f59e0b" scale={0.8} />
        <Erlenmeyer position={[0.09, 0.016, -0.03]} color="#38bdf8" scale={0.75} />
        <Beaker position={[0.02, 0.016, 0.09]} color="#34d399" scale={0.7} />
      </group>
      <mesh position={[0, 0.92, 0.345]}>
        <boxGeometry args={[0.5, 0.11, 0.02]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} />
      </mesh>
      <Screen position={[0, 0.92, 0.357]} w={0.42} h={0.08} id="shaker-inc" lines={["37°C · 180 rpm"]} accent="#34d399" />
      <Handle position={[0.33, 0.68, 0.36]} length={0.24} />
    </group>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  SAFETY & BUILDING SERVICES
// ════════════════════════════════════════════════════════════════════════════

export function SafetyShower({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 1.25, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.04, 2.5, 14]} />
        <meshStandardMaterial color="#16a34a" roughness={0.42} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.11, 0.12, 0.06, 16]} />
        <meshStandardMaterial color="#14532d" roughness={0.5} />
      </mesh>
      <mesh position={[0, 2.5, 0.14]}>
        <boxGeometry args={[0.05, 0.05, 0.3]} />
        <meshStandardMaterial color="#16a34a" roughness={0.42} metalness={0.35} />
      </mesh>
      <mesh position={[0, 2.44, 0.28]}>
        <coneGeometry args={[0.19, 0.11, 22, 1, true]} />
        <meshStandardMaterial color="#d4dde4" roughness={0.3} metalness={0.6} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 2.38, 0.28]}>
        <cylinderGeometry args={[0.05, 0.09, 0.06, 16]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      {/* pull rod with triangle handle */}
      <mesh position={[0, 1.15, 0.1]}>
        <cylinderGeometry args={[0.012, 0.012, 0.95, 8]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      <mesh position={[0, 0.68, 0.1]} rotation={[0, 0, Math.PI / 3]}>
        <torusGeometry args={[0.085, 0.012, 8, 3]} />
        <meshStandardMaterial color="#f97316" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 2.62, 0.02]}>
        <planeGeometry args={[0.34, 0.34]} />
        <meshStandardMaterial map={signTexture("shower-sign", "دوش ایمنی", { bg: "#16a34a", fg: "#ffffff", accent: "#bbf7d0", width: 256, height: 256 })} roughness={0.55} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export function EyewashStation({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.05, 1.0, 14]} />
        <meshStandardMaterial color="#16a34a" roughness={0.42} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.14, 0.15, 0.06, 18]} />
        <meshStandardMaterial color="#14532d" roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.02, 0.02]}>
        <cylinderGeometry args={[0.15, 0.11, 0.08, 22]} />
        <meshStandardMaterial {...steel} color="#d5dde4" roughness={0.24} />
      </mesh>
      {[-0.06, 0.06].map((x) => (
        <group key={x} position={[x, 1.08, 0.04]}>
          <mesh>
            <cylinderGeometry args={[0.026, 0.03, 0.05, 12]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.03, 0.025]} rotation={[0.4, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.025, 12]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.4} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.96, 0.12]} rotation={[0.4, 0, 0]}>
        <boxGeometry args={[0.22, 0.1, 0.02]} />
        <meshStandardMaterial color="#22c55e" emissive="#16a34a" emissiveIntensity={0.3} roughness={0.4} />
      </mesh>
      <mesh position={[0.09, 1.0, 0.15]}>
        <planeGeometry args={[0.06, 0.06]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
    </group>
  );
}

export function FireExtinguisher({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.28, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.075, 0.44, 18]} />
        <meshStandardMaterial color="#dc2626" roughness={0.38} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.52, 0]}>
        <cylinderGeometry args={[0.02, 0.045, 0.07, 14]} />
        <meshStandardMaterial color="#991b1b" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.585, 0.01]}>
        <boxGeometry args={[0.13, 0.025, 0.03]} />
        <meshStandardMaterial color="#1f2937" roughness={0.45} />
      </mesh>
      <mesh position={[-0.02, 0.62, 0]}>
        <boxGeometry args={[0.04, 0.06, 0.02]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      <mesh position={[0.09, 0.3, 0.02]} rotation={[0, 0, -0.08]}>
        <cylinderGeometry args={[0.012, 0.012, 0.4, 8]} />
        <meshStandardMaterial color="#111827" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.32, 0.076]}>
        <boxGeometry args={[0.11, 0.15, 0.006]} />
        <meshStandardMaterial color="#fef2f2" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.36, 0.081]}>
        <boxGeometry args={[0.075, 0.035, 0.004]} />
        <meshStandardMaterial color="#dc2626" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.55, -0.085]}>
        <planeGeometry args={[0.2, 0.2]} />
        <meshStandardMaterial map={hazardSignTexture("flammable")} roughness={0.55} />
      </mesh>
    </group>
  );
}

export function FirstAidKit({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[0.42, 0.34, 0.12]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.45} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0, 0.064]}>
        <boxGeometry args={[0.06, 0.18, 0.008]} />
        <meshStandardMaterial color="#16a34a" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.064]}>
        <boxGeometry args={[0.18, 0.06, 0.008]} />
        <meshStandardMaterial color="#16a34a" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[0.16, 0.025, 0.03]} />
        <meshStandardMaterial color="#334155" roughness={0.45} />
      </mesh>
      {[-0.08, 0.08].map((x) => (
        <mesh key={x} position={[x, 0.16, 0.02]}>
          <boxGeometry args={[0.03, 0.04, 0.03]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      ))}
    </group>
  );
}

export function SafetyBoard({ position = [0, 0, 0], rotation = [0, 0, 0], lines }: PlaceProps & { lines?: string[] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[0.95, 0.68, 0.025]} />
        <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.2} />
      </mesh>
      <SignPanel
        position={[0, 0, 0.016]}
        w={0.9}
        h={0.63}
        id="safety-board"
        title="دستورالعمل ایمنی"
        sub="ماسک، دستکش و روپوش الزامی است"
        lines={lines ?? ["مسیر خروج را باز بگذارید", "مواد شیمیایی را در ظرف دربسته نگه دارید"]}
        bg="#0b3b33"
        accent="#5eead4"
      />
      {[-0.36, 0.36].map((x) => (
        <mesh key={x} position={[x, 0.36, 0.015]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.02, 8]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      ))}
    </group>
  );
}

export function HazardPlacard({ position = [0, 0, 0], rotation = [0, 0, 0], kind = "biohazard" }: PlaceProps & { kind?: "biohazard" | "chemical" | "flammable" | "toxic" }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[0.24, 0.24, 0.015]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.55} />
      </mesh>
      <mesh position={[0, 0, 0.009]}>
        <planeGeometry args={[0.21, 0.21]} />
        <meshStandardMaterial map={hazardSignTexture(kind)} roughness={0.55} />
      </mesh>
    </group>
  );
}

export function WasteStation({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  return (
    <group position={position} rotation={rotation}>
      {/* steel frame with three segregated bins */}
      {[-0.42, 0, 0.42].map((x) => (
        <mesh key={x} position={[x, 0.56, -0.02]}>
          <boxGeometry args={[0.03, 1.1, 0.03]} />
          <meshStandardMaterial {...steel} color="#9aa6b1" />
        </mesh>
      ))}
      <mesh position={[0, 1.12, -0.02]}>
        <boxGeometry args={[0.9, 0.03, 0.03]} />
        <meshStandardMaterial {...steel} color="#9aa6b1" />
      </mesh>
      <mesh position={[0, 0.02, -0.02]}>
        <boxGeometry args={[0.9, 0.04, 0.4]} />
        <meshStandardMaterial color="#475569" roughness={0.5} />
      </mesh>
      <WasteBin position={[-0.29, 0, 0.06]} color="#facc15" label="biohazard" />
      <WasteBin position={[0, 0, 0.06]} color="#f97316" label="chemical" />
      <WasteBin position={[0.29, 0, 0.06]} color="#94a3b8" label="general" />
    </group>
  );
}

export function WallControlPanel({ position = [0, 0, 0], rotation = [0, 0, 0] }: PlaceProps) {
  const [on, toggle] = useToggle("ventilation");
  return (
    <group position={position} rotation={rotation} {...interactive(toggle)}>
      <mesh castShadow>
        <boxGeometry args={[0.5, 0.62, 0.07]} />
        <meshStandardMaterial color="#dfe6ec" roughness={0.42} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.14, 0.04]}>
        <boxGeometry args={[0.4, 0.22, 0.02]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} />
      </mesh>
      <Screen position={[0, 0.14, 0.052]} w={0.36} h={0.17} id="vent-panel" lines={[on ? "VENTILATION ON" : "VENT OFF", "FILTER OK"]} accent={on ? "#34d399" : "#f59e0b"} />
      {[0.04, -0.04].map((y, r) =>
        [0, 1, 2].map((c) => (
          <mesh key={`${r}-${c}`} position={[-0.13 + c * 0.13, y, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.02, 14]} />
            <meshStandardMaterial color={["#22c55e", "#ef4444", "#f59e0b", "#0ea5e9", "#e2e8f0", "#a855f7"][r * 3 + c]} roughness={0.45} />
          </mesh>
        )),
      )}
      <mesh position={[0, -0.18, 0.045]}>
        <boxGeometry args={[0.1, 0.04, 0.02]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.18, 0.058]}>
        <boxGeometry args={[0.05, 0.02, 0.008]} />
        <meshStandardMaterial color={on ? "#4ade80" : "#64748b"} emissive={on ? "#4ade80" : "#000000"} emissiveIntensity={1.2} />
      </mesh>
      <mesh position={[0, -0.26, 0.04]}>
        <boxGeometry args={[0.3, 0.03, 0.012]} />
        <meshStandardMaterial color="#64748b" roughness={0.5} />
      </mesh>
    </group>
  );
}

/** Wall display with slowly changing temperature / humidity values (live text). */
export function TempHumidityDisplay({ position = [0, 0, 0], rotation = [0, 0, 0], baseTemp = 22 }: PlaceProps & { baseTemp?: number }) {
  const ref = useRef<THREE.CanvasTexture | null>(null);
  const meshRef = useRef<THREE.MeshStandardMaterial>(null);
  const acc = useRef(0);
  useEffect(() => {
    if (typeof document === "undefined") return;
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 160;
    const draw = (t: number, h: number) => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#07101c";
      ctx.fillRect(0, 0, 512, 160);
      ctx.strokeStyle = "rgba(148,163,184,0.4)";
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, 504, 152);
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.shadowColor = "#5eead4";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#5eead4";
      ctx.font = "700 62px 'Segoe UI', Arial, sans-serif";
      ctx.fillText(`${t.toFixed(1)}°C`, 26, 82);
      ctx.fillStyle = "#fbbf24";
      ctx.shadowColor = "#fbbf24";
      ctx.fillText(`${h.toFixed(0)}%`, 300, 82);
      ctx.shadowBlur = 0;
      ctx.font = "600 24px 'Segoe UI', Arial, sans-serif";
      ctx.fillStyle = "rgba(226,232,240,0.75)";
      ctx.fillText("TEMP", 26, 134);
      ctx.fillText("HUMIDITY", 300, 134);
    };
    draw(baseTemp, 45);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    ref.current = tex;
    if (meshRef.current) {
      meshRef.current.map = tex;
      meshRef.current.emissiveMap = tex;
      meshRef.current.needsUpdate = true;
    }
    (canvas as HTMLCanvasElement & { __draw?: (t: number, h: number) => void }).__draw = draw;
    return () => {
      tex.dispose();
      ref.current = null;
    };
  }, [baseTemp]);
  useFrame((s, dt) => {
    acc.current += dt;
    if (acc.current < 2) return;
    acc.current = 0;
    const canvas = ref.current?.image as HTMLCanvasElement | undefined;
    const draw = (canvas as (HTMLCanvasElement & { __draw?: (t: number, h: number) => void }) | undefined)?.__draw;
    if (!draw) return;
    const t = baseTemp + Math.sin(s.clock.elapsedTime * 0.21) * 0.6;
    const h = 45 + Math.sin(s.clock.elapsedTime * 0.13 + 1) * 3;
    draw(t, h);
    if (ref.current) ref.current.needsUpdate = true;
  });
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[0.56, 0.2, 0.05]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.028]}>
        <planeGeometry args={[0.52, 0.16]} />
        <meshStandardMaterial ref={meshRef} emissive="#ffffff" emissiveIntensity={1} roughness={0.2} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function VentGrille({ position = [0, 0, 0], rotation = [0, 0, 0], w = 0.5, h = 0.3 }: PlaceProps & { w?: number; h?: number }) {
  const slats = useMemo(() => Array.from({ length: Math.max(3, Math.round(h / 0.045)) }, (_, i) => -h / 2 + 0.04 + i * ((h - 0.08) / Math.max(1, Math.round(h / 0.045) - 1))), [h]);
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[w, h, 0.03]} />
        <meshStandardMaterial color="#d5dde4" roughness={0.45} metalness={0.35} />
      </mesh>
      {slats.map((y) => (
        <mesh key={y} position={[0, y, 0.02]} rotation={[0.5, 0, 0]}>
          <boxGeometry args={[w - 0.08, 0.012, 0.03]} />
          <meshStandardMaterial color="#6b7885" roughness={0.5} metalness={0.25} />
        </mesh>
      ))}
      {[-w * 0.44, w * 0.44].map((x) => (
        <mesh key={x} position={[x, 0, 0.012]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.006, 8]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      ))}
    </group>
  );
}

export function WallShelfBottles({ position = [0, 0, 0], shelfY = 1.99, colors = ["#0ea5e9", "#10b981", "#f59e0b", "#ef4444", "#6366f1", "#14b8a6", "#f97316"] }: { position: Vec3; shelfY?: number; colors?: string[] }) {
  return (
    <group position={position}>
      {[-2.05, -1.5, -0.95, -0.4, 0.15, 0.7, 1.25, 1.8].map((dx, i) => (
        <ReagentBottle key={i} position={[dx, shelfY, 0.06]} color={colors[i % colors.length]} height={i % 3 === 0 ? 0.27 : 0.21} labeled={i % 4 === 0} label={["PBS", "Tris", "EtOH", "Media"][i % 4]} />
      ))}
    </group>
  );
}
