import { useMemo, type ReactNode } from "react";
import * as THREE from "three";
import type { RoomId } from "@/lib/virtual-lab-3d/lab-store";
import { ROOM_BY_ID, type LabRoomMeta } from "./rooms";
import {
  AnalyticalBalance,
  AutoclaveUnit,
  Beaker,
  BiosafetyCabinet,
  CO2Incubator,
  Erlenmeyer,
  EyewashStation,
  FireExtinguisher,
  FirstAidKit,
  FridgeUnit,
  FumeHoodUnit,
  GelDoc,
  GloveBox,
  GraduatedCylinder,
  HazardPlacard,
  HotplateStirrer,
  IncubatorUnit,
  LabCoat,
  LabShaker,
  MicroTube,
  Microcentrifuge,
  PipetteStand,
  RealTimePCR,
  ReagentBottle,
  SafetyBoard,
  SafetyGlasses,
  SafetyShower,
  ShakerIncubatorUnit,
  Spectrophotometer,
  TempHumidityDisplay,
  TestTubeRack,
  TipBox,
  UltraLowFreezerUnit,
  VentGrille,
  VortexMixer,
  WallControlPanel,
  WallShelfBottles,
  WasteStation,
  WaterBath,
  type Vec3,
} from "./LabEquipment";
import {
  ceilingTileTexture,
  daylightTexture,
  epoxyFloorTexture,
  signTexture,
  wallPaintTexture,
} from "./labTextures";

const HEIGHT = 3.4;
const BENCH_TOP = 0.99;

function tint(hex: string, delta: number) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + delta)));
  return `#${c.getHexString()}`;
}

// ─────────────────────────────────────────────────────────────────────────────
//  FURNITURE
// ─────────────────────────────────────────────────────────────────────────────

function CabinetDoor({
  position,
  rotationY = 0,
  width,
  height,
  color,
  drawer = false,
}: {
  position: Vec3;
  rotationY?: number;
  width: number;
  height: number;
  color: string;
  drawer?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0, 0.012]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.026]} />
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.1} envMapIntensity={0.7} />
      </mesh>
      <mesh position={[0, 0, 0.028]}>
        <boxGeometry args={[width * 0.82, height * (drawer ? 0.6 : 0.8), 0.012]} />
        <meshStandardMaterial color={tint(color, drawer ? -0.05 : 0.035)} roughness={0.46} metalness={0.08} />
      </mesh>
      {/* stainless pull handle */}
      <group position={[drawer ? 0 : width * 0.34, drawer ? 0 : height * 0.2, 0.062]}>
        <mesh castShadow>
          <boxGeometry args={[drawer ? Math.min(0.28, width * 0.5) : 0.016, drawer ? 0.016 : Math.min(0.3, height * 0.45), 0.016]} />
          <meshStandardMaterial color="#d7dfe6" metalness={0.9} roughness={0.24} envMapIntensity={1.2} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh
            key={s}
            position={[
              drawer ? s * (Math.min(0.28, width * 0.5) / 2 - 0.02) : 0,
              drawer ? 0 : s * (Math.min(0.3, height * 0.45) / 2 - 0.02),
              -0.012,
            ]}
          >
            <boxGeometry args={[0.012, 0.012, 0.024]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.28} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Outlet({ position, rotation = [0, 0, 0] }: { position: Vec3; rotation?: Vec3 }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh>
        <boxGeometry args={[0.14, 0.09, 0.014]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.42} />
      </mesh>
      {[-0.032, 0.032].map((x) => (
        <mesh key={x} position={[x, 0.004, 0.009]}>
          <boxGeometry args={[0.034, 0.05, 0.008]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, 0.009, 0.014]}>
        <boxGeometry args={[0.04, 0.01, 0.004]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} />
      </mesh>
    </group>
  );
}

function BackBench({ meta }: { meta: LabRoomMeta }) {
  const body = tint(meta.cabinet, -0.06);
  const door = meta.cabinet;
  const xs = [-5.25, -3.75, -2.25, -0.75, 0.75, 2.25, 3.75, 5.25];
  return (
    <group>
      {/* recessed kick plate */}
      <mesh position={[0, 0.055, -4.55]} receiveShadow>
        <boxGeometry args={[12.0, 0.11, 0.8]} />
        <meshStandardMaterial color="#2b343c" roughness={0.62} metalness={0.15} />
      </mesh>
      {/* cabinet carcass */}
      <mesh position={[0, 0.52, -4.5]} castShadow receiveShadow>
        <boxGeometry args={[12.1, 0.82, 0.88]} />
        <meshStandardMaterial color={body} roughness={0.44} metalness={0.1} envMapIntensity={0.7} />
      </mesh>
      {/* chemical-resistant epoxy countertop */}
      <mesh position={[0, 0.955, -4.44]} castShadow receiveShadow>
        <boxGeometry args={[12.3, 0.07, 1.04]} />
        <meshPhysicalMaterial color={meta.benchTop} roughness={0.3} metalness={0.04} clearcoat={0.55} clearcoatRoughness={0.22} envMapIntensity={1.0} />
      </mesh>
      {/* front edge band */}
      <mesh position={[0, 0.925, -3.92]}>
        <boxGeometry args={[12.3, 0.05, 0.03]} />
        <meshStandardMaterial color={tint(meta.benchTop, -0.16)} roughness={0.38} />
      </mesh>
      {/* doors and drawer stacks */}
      {xs.map((x, i) => {
        const isDrawer = i % 3 === 1;
        if (!isDrawer) {
          return <CabinetDoor key={x} position={[x, 0.5, -4.055]} width={1.38} height={0.72} color={door} />;
        }
        return (
          <group key={x}>
            {[0.7, 0.48, 0.26].map((y) => (
              <CabinetDoor key={y} position={[x, y, -4.055]} width={1.38} height={0.2} color={door} drawer />
            ))}
          </group>
        );
      })}
      {/* green / turquoise Genova trim line */}
      <mesh position={[0, 0.9, -3.94]}>
        <boxGeometry args={[12.1, 0.026, 0.03]} />
        <meshStandardMaterial color={meta.trim} roughness={0.38} metalness={0.35} />
      </mesh>
      {/* backsplash */}
      <mesh position={[0, 1.07, -4.955]}>
        <boxGeometry args={[12.3, 0.16, 0.03]} />
        <meshStandardMaterial color={tint(meta.benchTop, -0.1)} roughness={0.34} metalness={0.05} />
      </mesh>
      {/* electrical outlets along the backsplash */}
      {[-5.1, -3.0, 3.0, 5.1].map((x) => (
        <Outlet key={x} position={[x, 1.15, -4.93]} />
      ))}
      {/* wall shelves above the bench with bottles + LED strip */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 3.6, 0, 0]}>
          {[1.98, 2.32].map((y, idx) => (
            <group key={y}>
              <mesh position={[0, y, -4.9]} castShadow receiveShadow>
                <boxGeometry args={[4.6, 0.045, 0.36]} />
                <meshPhysicalMaterial color={meta.shelf} roughness={0.42} metalness={0.15} clearcoat={0.35} clearcoatRoughness={0.3} />
              </mesh>
              <mesh position={[0, y + 0.03, -5.03]}>
                <boxGeometry args={[4.6, 0.05, 0.02]} />
                <meshStandardMaterial color={tint(meta.shelf, -0.12)} roughness={0.5} metalness={0.25} />
              </mesh>
              {[-2.05, 2.05].map((bx) => (
                <mesh key={bx} position={[bx, y - 0.08, -4.93]} rotation={[0.75, 0, 0]}>
                  <boxGeometry args={[0.03, 0.03, 0.18]} />
                  <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.3} />
                </mesh>
              ))}
              {idx === 0 ? (
                <mesh position={[0, y - 0.03, -4.74]}>
                  <boxGeometry args={[4.4, 0.014, 0.03]} />
                  <meshStandardMaterial color="#fff8e7" emissive="#fff1d0" emissiveIntensity={1.6} toneMapped={false} />
                </mesh>
              ) : null}
            </group>
          ))}
          <WallShelfBottles position={[0, 0, -4.94]} shelfY={2.005} />
          {[-1.6, -0.5, 0.6, 1.6].map((dx, i) => (
            <ReagentBottle
              key={dx}
              position={[dx, 2.345, -4.9]}
              color={["#22c55e", "#3b82f6", "#a855f7", "#eab308"][i % 4]}
              height={0.19}
              labeled={i === 1}
              label={["Buffer", "Ethanol", "Acid", "Base"][i % 4]}
            />
          ))}
        </group>
      ))}
    </group>
  );
}

function SideBench({ meta, side }: { meta: LabRoomMeta; side: -1 | 1 }) {
  const body = tint(meta.cabinet, -0.06);
  const door = meta.cabinet;
  const rotY = -side * (Math.PI / 2);
  return (
    <group>
      {/* kick + body */}
      <mesh position={[side * 6.55, 0.055, 0]} receiveShadow>
        <boxGeometry args={[0.74, 0.11, 4.4]} />
        <meshStandardMaterial color="#2b343c" roughness={0.62} />
      </mesh>
      <mesh position={[side * 6.52, 0.52, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.82, 0.82, 4.4]} />
        <meshStandardMaterial color={body} roughness={0.44} metalness={0.1} envMapIntensity={0.7} />
      </mesh>
      <mesh position={[side * 6.5, 0.955, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.97, 0.07, 4.64]} />
        <meshPhysicalMaterial color={meta.benchTop} roughness={0.3} metalness={0.04} clearcoat={0.55} clearcoatRoughness={0.22} envMapIntensity={1.0} />
      </mesh>
      <mesh position={[side * 6.0, 0.925, 0]}>
        <boxGeometry args={[0.03, 0.05, 4.64]} />
        <meshStandardMaterial color={tint(meta.benchTop, -0.16)} roughness={0.38} />
      </mesh>
      <mesh position={[side * 6.02, 0.9, 0]}>
        <boxGeometry args={[0.03, 0.026, 4.4]} />
        <meshStandardMaterial color={meta.trim} roughness={0.38} metalness={0.35} />
      </mesh>
      {/* backsplash against the wall */}
      <mesh position={[side * 6.96, 1.07, 0]}>
        <boxGeometry args={[0.03, 0.16, 4.64]} />
        <meshStandardMaterial color={tint(meta.benchTop, -0.1)} roughness={0.34} />
      </mesh>
      {/* doors / drawers facing the room */}
      {[-1.46, 0, 1.46].map((z, i) =>
        i === 1 ? (
          <group key={z}>
            {[0.7, 0.48, 0.26].map((y) => (
              <CabinetDoor key={y} position={[side * 6.05, y, z]} rotationY={rotY} width={1.38} height={0.2} color={door} drawer />
            ))}
          </group>
        ) : (
          <CabinetDoor key={z} position={[side * 6.05, 0.5, z]} rotationY={rotY} width={1.38} height={0.72} color={door} />
        ),
      )}
      {/* power drops above the side benches */}
      <Outlet position={[side * 6.96, 1.2, -0.9]} rotation={[0, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} />
      <Outlet position={[side * 6.96, 1.2, 0.9]} rotation={[0, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} />
    </group>
  );
}

function SinkUnit() {
  const cx = -1.15;
  const cz = 0.62;
  return (
    <group>
      {/* stainless rim + recessed basin */}
      <mesh position={[cx, BENCH_TOP + 0.008, cz]} castShadow>
        <boxGeometry args={[0.68, 0.02, 0.5]} />
        <meshStandardMaterial color="#c8d2db" metalness={0.92} roughness={0.22} envMapIntensity={1.3} />
      </mesh>
      <mesh position={[cx, BENCH_TOP + 0.014, cz]}>
        <boxGeometry args={[0.56, 0.012, 0.38]} />
        <meshStandardMaterial color="#8d9aa6" metalness={0.85} roughness={0.28} />
      </mesh>
      <mesh position={[cx, BENCH_TOP - 0.05, cz]}>
        <boxGeometry args={[0.54, 0.1, 0.36]} />
        <meshStandardMaterial color="#6f7c88" metalness={0.8} roughness={0.32} />
      </mesh>
      {/* drain */}
      <mesh position={[cx, BENCH_TOP + 0.021, cz]}>
        <cylinderGeometry args={[0.032, 0.032, 0.008, 18]} />
        <meshStandardMaterial color="#3f4a54" metalness={0.8} roughness={0.35} />
      </mesh>
      {/* laboratory gooseneck faucet */}
      <group position={[cx, BENCH_TOP, cz - 0.24]}>
        <mesh position={[0, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.042, 0.04, 16]} />
          <meshStandardMaterial color="#cfd8df" metalness={0.92} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.02, 0.022, 0.26, 14]} />
          <meshStandardMaterial color="#d4dde4" metalness={0.92} roughness={0.2} envMapIntensity={1.3} />
        </mesh>
        <mesh position={[0, 0.29, 0.085]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.085, 0.02, 12, 24, Math.PI]} />
          <meshStandardMaterial color="#d4dde4" metalness={0.92} roughness={0.2} envMapIntensity={1.3} />
        </mesh>
        <mesh position={[0, 0.245, 0.17]} castShadow>
          <cylinderGeometry args={[0.017, 0.019, 0.09, 14]} />
          <meshStandardMaterial color="#d4dde4" metalness={0.92} roughness={0.2} />
        </mesh>
        {[-0.07, 0.07].map((x) => (
          <group key={x} position={[x, 0.035, 0.03]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.014, 0.014, 0.03, 12]} />
              <meshStandardMaterial color="#c7d0d8" metalness={0.9} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.02, 0.04]} rotation={[0.5, 0, 0]}>
              <boxGeometry args={[0.02, 0.016, 0.09]} />
              <meshStandardMaterial color={x < 0 ? "#ef4444" : "#3b82f6"} roughness={0.4} />
            </mesh>
          </group>
        ))}
      </group>
      {/* soap dispenser + lab bottle */}
      <mesh position={[cx + 0.36, BENCH_TOP + 0.09, cz - 0.24]}>
        <boxGeometry args={[0.09, 0.18, 0.09]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.42} />
      </mesh>
      <mesh position={[cx + 0.36, BENCH_TOP + 0.12, cz - 0.18]}>
        <boxGeometry args={[0.02, 0.03, 0.08]} />
        <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.5} />
      </mesh>
    </group>
  );
}

function IslandBench({ meta }: { meta: LabRoomMeta }) {
  const body = tint(meta.cabinet, -0.06);
  const door = meta.cabinet;
  return (
    <group>
      <mesh position={[0, 0.055, 0.6]} receiveShadow>
        <boxGeometry args={[3.1, 0.11, 1.0]} />
        <meshStandardMaterial color="#2b343c" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.52, 0.6]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 0.82, 1.08]} />
        <meshStandardMaterial color={body} roughness={0.44} metalness={0.1} envMapIntensity={0.7} />
      </mesh>
      <mesh position={[0, 0.955, 0.6]} castShadow receiveShadow>
        <boxGeometry args={[3.42, 0.07, 1.3]} />
        <meshPhysicalMaterial color={meta.benchTop} roughness={0.3} metalness={0.04} clearcoat={0.55} clearcoatRoughness={0.22} envMapIntensity={1.0} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[0, 0.925, 0.6 + side * 0.65]}>
          <boxGeometry args={[3.42, 0.05, 0.03]} />
          <meshStandardMaterial color={tint(meta.benchTop, -0.16)} roughness={0.38} />
        </mesh>
      ))}
      {/* doors on both faces */}
      {[0, 1].map((faceSide) => {
        const z = 0.6 + (faceSide === 0 ? 0.545 : -0.545);
        const rotY = faceSide === 0 ? 0 : Math.PI;
        return (
          <group key={faceSide}>
            <CabinetDoor position={[-0.62, 0.5, z]} rotationY={rotY} width={1.02} height={0.72} color={door} />
            <group>
              {[0.7, 0.48, 0.26].map((y) => (
                <CabinetDoor key={y} position={[0.42, y, z]} rotationY={rotY} width={0.98} height={0.2} color={door} drawer />
              ))}
            </group>
            <CabinetDoor position={[1.18, 0.5, z]} rotationY={rotY} width={0.5} height={0.72} color={door} />
          </group>
        );
      })}
      <mesh position={[0, 0.9, 1.2]}>
        <boxGeometry args={[3.2, 0.026, 0.03]} />
        <meshStandardMaterial color={meta.trim} roughness={0.38} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.9, 0.0]}>
        <boxGeometry args={[3.2, 0.026, 0.03]} />
        <meshStandardMaterial color={meta.trim} roughness={0.38} metalness={0.35} />
      </mesh>
      <SinkUnit />
      {/* under-island storage: cart with drawers and a small waste drawer */}
      <group position={[1.45, 0, 0.62]}>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.4, 0.06, 0.5]} />
          <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.3} />
        </mesh>
        {[0.13, 0.21, 0.29].map((y) => (
          <mesh key={y} position={[0, y, 0.2]}>
            <boxGeometry args={[0.36, 0.07, 0.03]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.42} metalness={0.2} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  ROOM SHELL: floor, walls, ceiling, windows, door
// ─────────────────────────────────────────────────────────────────────────────

function EpoxyFloor({ meta, room }: { meta: LabRoomMeta; room: RoomId }) {
  const map = useMemo(() => epoxyFloorTexture(room, meta.floor, meta.floorLine, tint(meta.floor, -0.12)), [room, meta]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[14.4, 10.4]} />
        <meshPhysicalMaterial
          map={map ?? undefined}
          color="#ffffff"
          roughness={0.26}
          metalness={0.04}
          clearcoat={0.85}
          clearcoatRoughness={0.16}
          envMapIntensity={1.05}
        />
      </mesh>
      {/* coved skirting */}
      {[
        { p: [0, 0.06, -4.96] as Vec3, s: [14.2, 0.12, 0.05] as Vec3 },
        { p: [0, 0.06, 4.96] as Vec3, s: [14.2, 0.12, 0.05] as Vec3 },
        { p: [-6.96, 0.06, 0] as Vec3, s: [0.05, 0.12, 10.0] as Vec3 },
        { p: [6.96, 0.06, 0] as Vec3, s: [0.05, 0.12, 10.0] as Vec3 },
      ].map(({ p, s }, i) => (
        <mesh key={i} position={p} receiveShadow>
          <boxGeometry args={s} />
          <meshStandardMaterial color="#8f9ba6" roughness={0.4} metalness={0.35} />
        </mesh>
      ))}
      {/* Genova walkway line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 2.9]}>
        <planeGeometry args={[7.6, 0.07]} />
        <meshStandardMaterial color={meta.accent} transparent opacity={0.45} roughness={0.4} />
      </mesh>
      {/* floor drains near the safety station and island */}
      {[[-5.9, 3.6], [0.2, 1.35]].map(([x, z], i) => (
        <group key={i} position={[x, 0.005, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh>
            <planeGeometry args={[0.22, 0.22]} />
            <meshStandardMaterial color="#7b8792" metalness={0.7} roughness={0.35} />
          </mesh>
          {[-0.06, -0.02, 0.02, 0.06].map((dx) => (
            <mesh key={dx} position={[dx, 0.002, 0]}>
              <planeGeometry args={[0.012, 0.17]} />
              <meshStandardMaterial color="#2f3a42" metalness={0.5} roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function RoomWalls({ meta, room }: { meta: LabRoomMeta; room: RoomId }) {
  const backMap = useMemo(() => wallPaintTexture(`${room}-back`, meta.wall, meta.floorLine), [room, meta]);
  const sideMap = useMemo(() => wallPaintTexture(`${room}-side`, meta.wallSide, meta.floorLine), [room, meta]);
  return (
    <group>
      <mesh position={[0, HEIGHT / 2, -5.1]} castShadow receiveShadow>
        <boxGeometry args={[14.4, HEIGHT, 0.2]} />
        <meshPhysicalMaterial map={backMap ?? undefined} color="#ffffff" roughness={0.72} clearcoat={0.12} clearcoatRoughness={0.6} envMapIntensity={0.45} />
      </mesh>
      <mesh position={[0, HEIGHT / 2, 5.1]} receiveShadow>
        <boxGeometry args={[14.4, HEIGHT, 0.2]} />
        <meshPhysicalMaterial map={sideMap ?? undefined} color="#ffffff" roughness={0.72} clearcoat={0.12} clearcoatRoughness={0.6} envMapIntensity={0.45} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 7.1, HEIGHT / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.2, HEIGHT, 10.4]} />
          <meshPhysicalMaterial map={sideMap ?? undefined} color="#ffffff" roughness={0.72} clearcoat={0.12} clearcoatRoughness={0.6} envMapIntensity={0.45} />
        </mesh>
      ))}

      {/* structural corner posts (stainless corner guards) */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}-${sz}`} position={[sx * 6.94, 0.62, sz * 4.94]} castShadow>
            <boxGeometry args={[0.14, 1.24, 0.14]} />
            <meshStandardMaterial color="#c6d0d9" metalness={0.85} roughness={0.3} envMapIntensity={1.1} />
          </mesh>
        )),
      )}

      {/* ceiling coving / structural edge band all around */}
      {[
        { p: [0, 3.33, -4.96] as Vec3, s: [14.2, 0.12, 0.08] as Vec3 },
        { p: [0, 3.33, 4.96] as Vec3, s: [14.2, 0.12, 0.08] as Vec3 },
        { p: [-6.96, 3.33, 0] as Vec3, s: [0.08, 0.12, 10.0] as Vec3 },
        { p: [6.96, 3.33, 0] as Vec3, s: [0.08, 0.12, 10.0] as Vec3 },
      ].map(({ p, s }, i) => (
        <mesh key={i} position={p}>
          <boxGeometry args={s} />
          <meshStandardMaterial color="#dde4ea" roughness={0.5} metalness={0.15} />
        </mesh>
      ))}

      {/* Genova accent stripe + brand sign on the back wall */}
      <mesh position={[0, 2.7, -4.985]}>
        <boxGeometry args={[13.4, 0.055, 0.02]} />
        <meshStandardMaterial color={meta.accent} emissive={meta.accent} emissiveIntensity={0.35} roughness={0.4} />
      </mesh>
      <mesh position={[0, 3.03, -4.965]}>
        <boxGeometry args={[2.42, 0.46, 0.06]} />
        <meshStandardMaterial color="#0b2f2c" roughness={0.42} metalness={0.2} />
      </mesh>
      <BrandSign room={room} short={meta.short} />
      {/* soft LED backlight behind the sign */}
      <mesh position={[0, 3.03, -4.94]}>
        <boxGeometry args={[2.5, 0.06, 0.02]} />
        <meshStandardMaterial color="#5eead4" emissive="#2dd4bf" emissiveIntensity={1.6} toneMapped={false} />
      </mesh>

      {/* tinted accent panels (room identity) */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 5.6, 1.8, -4.97]}>
          <mesh>
            <boxGeometry args={[1.75, 1.3, 0.02]} />
            <meshStandardMaterial color={meta.accentSoft} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0, 0.014]}>
            <boxGeometry args={[1.85, 1.4, 0.012]} />
            <meshStandardMaterial color="#d4dde4" roughness={0.45} metalness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.022]}>
            <boxGeometry args={[1.75, 1.3, 0.01]} />
            <meshStandardMaterial color={meta.accentSoft} roughness={0.82} />
          </mesh>
        </group>
      ))}

      {/* wall clock on the left wall */}
      <group position={[-6.97, 2.9, 1.1]} rotation={[0, Math.PI / 2, 0]}>
        <mesh castShadow rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.04, 28]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.21, 0.21, 0.01,28]} />
          <meshStandardMaterial color="#f8fafc" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.05, 0.04]} rotation={[0, 0, -0.6]}>
          <boxGeometry args={[0.014, 0.13, 0.008]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
        <mesh position={[0.04, -0.03, 0.04]} rotation={[0, 0, -2.1]}>
          <boxGeometry args={[0.012, 0.1, 0.008]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      </group>

      {/* ventilation grilles high on the walls */}
      <VentGrille position={[-5.3, 3.02, -4.98]} w={0.55} h={0.28} />
      <VentGrille position={[5.3, 3.02, -4.98]} w={0.55} h={0.28} />
      <VentGrille position={[-6.98, 3.02, -3.6]} rotation={[0, Math.PI / 2, 0]} w={0.55} h={0.26} />
      <VentGrille position={[6.98, 3.02, -3.6]} rotation={[0, -Math.PI / 2, 0]} w={0.55} h={0.26} />
    </group>
  );
}

function BrandSign({ room, short }: { room: RoomId; short: string }) {
  const tex = useMemo(() => signTexture(`brand-${room}`, "GENOVA", { sub: `Virtual Lab · ${short}`, bg: "#0b3f3a", fg: "#f0fdfa", accent: "#5eead4", width: 768, height: 160 }), [room, short]);
  return (
    <mesh position={[0, 3.03, -4.928]}>
      <planeGeometry args={[2.34, 0.4]} />
      <meshStandardMaterial map={tex ?? undefined} roughness={0.45} metalness={0.1} emissiveMap={tex ?? undefined} emissive="#ffffff" emissiveIntensity={0.18} />
    </mesh>
  );
}

function SuspendedCeiling({ meta, room }: { meta: LabRoomMeta; room: RoomId }) {
  const map = useMemo(() => ceilingTileTexture(room, meta.ceiling, "#8e9aa5"), [room, meta]);
  const panels: [number, number][] = [
    [-3.6, -2.4],
    [0, -2.4],
    [3.6, -2.4],
    [-3.6, 1.8],
    [0, 1.8],
    [3.6, 1.8],
  ];
  const alongX = useMemo(() => Array.from({ length: 9 }, (_, i) => -4.8 + i * 1.2), []);
  const alongZ = useMemo(() => Array.from({ length: 12 }, (_, i) => -6.6 + i * 1.2), []);
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, HEIGHT, 0]}>
        <planeGeometry args={[14.4, 10.4]} />
        <meshStandardMaterial map={map ?? undefined} color="#ffffff" roughness={0.92} />
      </mesh>
      {/* T-bar grid */}
      {alongX.map((z) => (
        <mesh key={`x${z}`} position={[0, HEIGHT - 0.035, z]}>
          <boxGeometry args={[14.2, 0.035, 0.04]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.5} />
        </mesh>
      ))}
      {alongZ.map((x) => (
        <mesh key={`z${x}`} position={[x, HEIGHT - 0.035, 0]}>
          <boxGeometry args={[0.04, 0.035, 10.2]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.4} metalness={0.5} />
        </mesh>
      ))}
      {/* integrated LED panel lights */}
      {panels.map(([x, z], i) => (
        <group key={i} position={[x, HEIGHT - 0.06, z]}>
          <mesh>
            <boxGeometry args={[1.62, 0.055, 0.68]} />
            <meshStandardMaterial color="#dbe3ea" roughness={0.4} metalness={0.45} />
          </mesh>
          <mesh position={[0, -0.032, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.5, 0.56]} />
            <meshStandardMaterial color="#f6f9fc" emissive={meta.light} emissiveIntensity={1.5} toneMapped={false} roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.034, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.52, 0.58]} />
            <meshBasicMaterial color={meta.light} transparent opacity={0.16} />
          </mesh>
        </group>
      ))}
      {/* ceiling air diffusers */}
      {[
        [-2.2, 3.5],
        [2.2, 3.5],
        [-2.2, -0.4],
        [2.2, -0.4],
      ].map(([x, z], i) => (
        <group key={i} position={[x, HEIGHT - 0.055, z]}>
          <mesh>
            <boxGeometry args={[0.56, 0.04, 0.56]} />
            <meshStandardMaterial color="#e5ebf0" roughness={0.45} metalness={0.25} />
          </mesh>
          {[0.16, 0.08].map((s) => (
            <mesh key={s} position={[0, -0.024, 0]}>
              <boxGeometry args={[s, 0.02, 0.05]} />
              <meshStandardMaterial color="#64748b" roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
      {/* room-specific LED indirect cove accent */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 6.86, HEIGHT - 0.14, 0]}>
          <boxGeometry args={[0.04, 0.03, 8.6]} />
          <meshStandardMaterial color={meta.accent} emissive={meta.accent} emissiveIntensity={1.1} />
        </mesh>
      ))}
    </group>
  );
}

function WindowUnit({ position, rotation, w, h, id }: { position: Vec3; rotation: Vec3; w: number; h: number; id: string }) {
  const daylight = useMemo(() => daylightTexture(id), [id]);
  const frame = { color: "#b9c3cc", metalness: 0.88, roughness: 0.3, envMapIntensity: 1.2 };
  return (
    <group position={position} rotation={rotation}>
      {/* daylight backdrop behind the glass */}
      <mesh position={[0, 0, -0.14]}>
        <planeGeometry args={[w - 0.08, h - 0.08]} />
        <meshBasicMaterial map={daylight ?? undefined} toneMapped={false} />
      </mesh>
      {/* glass pane */}
      <mesh>
        <planeGeometry args={[w - 0.1, h - 0.1]} />
        <meshPhysicalMaterial color="#dcefff" transparent opacity={0.24} roughness={0.03} metalness={0.05} clearcoat={1} clearcoatRoughness={0.03} envMapIntensity={1.5} side={THREE.DoubleSide} />
      </mesh>
      {/* aluminium frame */}
      {[-1, 1].map((s) => (
        <mesh key={`v${s}`} position={[s * (w / 2 - 0.035), 0, 0.02]} castShadow>
          <boxGeometry args={[0.07, h, 0.09]} />
          <meshStandardMaterial {...frame} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`h${s}`} position={[0, s * (h / 2 - 0.035), 0.02]} castShadow>
          <boxGeometry args={[w, 0.07, 0.09]} />
          <meshStandardMaterial {...frame} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[0.045, h - 0.1, 0.07]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      <mesh position={[0, 0.12, 0.03]}>
        <boxGeometry args={[w - 0.1, 0.03, 0.06]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      {/* stone sill */}
      <mesh position={[0, -h / 2 - 0.03, 0.07]} castShadow>
        <boxGeometry args={[w + 0.18, 0.06, 0.24]} />
        <meshStandardMaterial color="#d8dfe5" roughness={0.45} metalness={0.1} />
      </mesh>
    </group>
  );
}

function RoomWindows({ room }: { room: RoomId }) {
  return (
    <group>
      {/* side-wall windows (aluminium frame + clear glass with daylight) */}
      <WindowUnit position={[-6.98, 2.08, 3.3]} rotation={[0, Math.PI / 2, 0]} w={1.7} h={1.5} id={`${room}-l`} />
      <WindowUnit position={[6.98, 2.08, 3.3]} rotation={[0, -Math.PI / 2, 0]} w={1.7} h={1.5} id={`${room}-r`} />
      {/* front-wall windows */}
      <WindowUnit position={[-4.55, 2.16, 4.98]} rotation={[0, Math.PI, 0]} w={2.0} h={1.36} id={`${room}-f1`} />
      <WindowUnit position={[4.62, 2.16, 4.98]} rotation={[0, Math.PI, 0]} w={1.8} h={1.36} id={`${room}-f2`} />
    </group>
  );
}

function GlassDoor({ meta }: { meta: LabRoomMeta }) {
  const frame = { color: "#b6c0c9", metalness: 0.9, roughness: 0.28, envMapIntensity: 1.2 };
  return (
    <group position={[0, 0, 4.97]}>
      {/* frame */}
      {[-0.74, 0.74].map((x) => (
        <mesh key={x} position={[x, 1.12, 0]} castShadow>
          <boxGeometry args={[0.09, 2.28, 0.13]} />
          <meshStandardMaterial {...frame} />
        </mesh>
      ))}
      <mesh position={[0, 2.28, 0]} castShadow>
        <boxGeometry args={[1.58, 0.09, 0.13]} />
        <meshStandardMaterial {...frame} />
      </mesh>
      {/* glass leaf */}
      <mesh position={[0, 1.12, 0]}>
        <boxGeometry args={[1.38, 2.2, 0.025]} />
        <meshPhysicalMaterial color="#d8ecff" transparent opacity={0.26} roughness={0.03} metalness={0.04} clearcoat={1} clearcoatRoughness={0.03} envMapIntensity={1.5} />
      </mesh>
      {/* push bars both sides */}
      {[-0.05, -0.09].map((z, i) => (
        <mesh key={z} position={[i === 0 ? -0.5 : 0.5, 1.05, z]}>
          <boxGeometry args={[0.035, 0.42, 0.035]} />
          <meshStandardMaterial {...frame} />
        </mesh>
      ))}
      <mesh position={[-0.5, 1.2, -0.07]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.12, 14]} />
        <meshStandardMaterial color="#8f9ba6" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* kick plate + threshold */}
      <mesh position={[0, 0.14, 0.0]}>
        <boxGeometry args={[1.36, 0.2, 0.03]} />
        <meshStandardMaterial color="#c3ccd4" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.012, 0.02]}>
        <boxGeometry args={[1.6, 0.024, 0.18]} />
        <meshStandardMaterial color="#a8b3bd" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.5, 0.02]}>
        <planeGeometry args={[0.5, 0.1]} />
        <meshStandardMaterial map={signTexture("door-brand", "GENOVA LAB", { bg: "#0f3f3a", fg: "#f0fdfa", accent: meta.accent, latin: true, width: 384, height: 96 })} roughness={0.45} />
      </mesh>
      {/* exit sign above the door */}
      <group position={[0, 2.58, 0]}>
        <mesh>
          <boxGeometry args={[0.72, 0.24, 0.05]} />
          <meshStandardMaterial color="#064e3b" emissive="#10b981" emissiveIntensity={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.03]}>
          <planeGeometry args={[0.6, 0.16]} />
          <meshBasicMaterial color="#d1fae5" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  SAFETY & SERVICES
// ─────────────────────────────────────────────────────────────────────────────

function SafetyInfrastructure({ room }: { room: RoomId }) {
  const baseTemp = room === "chemistry" ? 22 : room === "molecular" ? 21 : 23;
  return (
    <group>
      {/* emergency shower + eyewash at the front-left corner */}
      <SafetyShower position={[-6.78, 0, 4.05]} rotation={[0, Math.PI / 2, 0]} />
      <EyewashStation position={[-5.98, 0, 4.74]} rotation={[0, Math.PI, 0]} />
      {/* fire extinguisher, first-aid kit and live temperature display right of the door */}
      <FireExtinguisher position={[1.28, 0.86, 4.9]} rotation={[0, Math.PI, 0]} />
      <mesh position={[1.28, 1.25, 4.95]}>
        <boxGeometry args={[0.12, 0.04, 0.1]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.7} roughness={0.35} />
      </mesh>
      <FirstAidKit position={[1.92, 1.72, 4.93]} rotation={[0, Math.PI, 0]} />
      <TempHumidityDisplay position={[2.62, 1.9, 4.93]} rotation={[0, Math.PI, 0]} baseTemp={baseTemp} />
      {/* safety instruction board left of the door */}
      <SafetyBoard position={[-2.1, 1.85, 4.93]} rotation={[0, Math.PI, 0]} />
      {/* wall-mounted lab coats */}
      {[-1.12, -1.56].map((x) => (
        <group key={x} position={[x, 2.42, 4.92]}>
          <mesh>
            <boxGeometry args={[0.16, 0.05, 0.04]} />
            <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.5} />
          </mesh>
          <LabCoat position={[0, 0, -0.06]} rotation={[0, Math.PI, 0]} scale={1.05} />
        </group>
      ))}
      {/* waste segregation station */}
      <WasteStation position={[3.28, 0, 4.66]} rotation={[0, Math.PI, 0]} />
      {/* wall control panel on the right wall near the door */}
      <WallControlPanel position={[6.93, 1.62, 3.55]} rotation={[0, -Math.PI / 2, 0]} />
      {/* hazard placards near the chemical / biological work zones */}
      <HazardPlacard position={[6.94, 2.5, 0]} rotation={[0, -Math.PI / 2, 0]} kind={room === "chemistry" ? "chemical" : "biohazard"} />
      <HazardPlacard position={[-6.94, 2.5, 0]} rotation={[0, Math.PI / 2, 0]} kind={room === "chemistry" ? "flammable" : room === "molecular" ? "toxic" : "biohazard"} />
      {/* safety glasses & disposable gloves on the island */}
      <SafetyGlasses position={[1.18, BENCH_TOP, 0.88]} rotation={[0, -0.4, 0]} />
      <GloveBox position={[0.86, BENCH_TOP, 1.02]} rotation={[0, 0.2, 0]} />
    </group>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
//  ROOM-SPECIFIC DECOR
// ─────────────────────────────────────────────────────────────────────────────

function GasCylinder({ position, color = "#f97316", label = "N₂" }: { position: Vec3; color?: string; label?: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.58, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.165, 1.12, 22]} />
        <meshStandardMaterial color={color} metalness={0.35} roughness={0.42} envMapIntensity={0.9} />
      </mesh>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.17, 0.18, 0.06, 20]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.17, 0]}>
        <cylinderGeometry args={[0.065, 0.1, 0.1, 16]} />
        <meshStandardMaterial color="#b8c3cc" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.27, 0]}>
        <cylinderGeometry args={[0.028, 0.035, 0.1, 12]} />
        <meshStandardMaterial color="#64748b" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.32, 0.05]}>
        <torusGeometry args={[0.04, 0.01, 8, 16]} />
        <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.86, 0.165]}>
        <planeGeometry args={[0.2, 0.14]} />
        <meshStandardMaterial map={signTexture(`gas-${label}`, label, { bg: "#f8fafc", fg: "#0f172a", accent: color, latin: true, border: false, width: 256, height: 128 })} roughness={0.55} />
      </mesh>
      {/* wall strap */}
      <mesh position={[0, 0.8, -0.13]}>
        <boxGeometry args={[0.42, 0.06, 0.06]} />
        <meshStandardMaterial color="#334155" roughness={0.5} />
      </mesh>
      <Chain to={position} />
    </group>
  );
}

function Chain({ to }: { to: Vec3 }) {
  // short safety chain around the cylinder (two simple links)
  return (
    <group position={[-to[0] * 0.02, 1.02, -to[2] * 0.02]}>
      <mesh rotation={[0, 0.4, Math.PI / 2]}>
        <torusGeometry args={[0.18, 0.012, 6, 20]} />
        <meshStandardMaterial color="#9aa6b1" metalness={0.8} roughness={0.35} />
      </mesh>
    </group>
  );
}

function PetriStack({ position, colors = ["#f59e0b", "#fb7185", "#34d399"], rotation = [0, 0, 0], count = 4 }: { position: Vec3; colors?: string[]; rotation?: Vec3; count?: number }) {
  return (
    <group position={position} rotation={rotation}>
      {Array.from({ length: count }, (_, i) => (
        <group key={i} position={[0, i * 0.036, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.13, 0.13, 0.034, 26]} />
            <meshPhysicalMaterial color="#e2f2ff" transparent opacity={0.32} roughness={0.05} clearcoat={1} />
          </mesh>
          <mesh position={[0, 0.002, 0]}>
            <cylinderGeometry args={[0.118, 0.118, 0.02, 26]} />
            <meshStandardMaterial color={colors[i % colors.length]} roughness={0.55} transparent opacity={0.86} />
          </mesh>
          {Array.from({ length: 7 }, (_, k) => {
            const a = k * 2.399 + i;
            const r = 0.03 + ((k * 29 + i * 13) % 70) / 1000;
            return (
              <mesh key={k} position={[Math.cos(a) * r, 0.017, Math.sin(a) * r]}>
                <sphereGeometry args={[0.01, 8, 8]} />
                <meshStandardMaterial color={k % 3 === 0 ? "#fef08a" : "#f8fafc"} roughness={0.5} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
}

function CultureFlask({ position, color = "#f59e0b", scale = 1, rotation = [0, 0, 0] }: { position: Vec3; color?: string; scale?: number; rotation?: Vec3 }) {
  return (
    <group position={position} scale={scale} rotation={rotation}>
      <mesh position={[0, 0.09, 0]} castShadow>
        <cylinderGeometry args={[0.105, 0.125, 0.18, 22, 1, true]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.3} roughness={0.05} clearcoat={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.098, 0.114, 0.085, 22]} />
        <meshStandardMaterial color={color} transparent opacity={0.74} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.225, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.05, 0.11, 18]} />
        <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.35} roughness={0.05} />
      </mesh>
      <mesh position={[0, 0.29, 0]}>
        <cylinderGeometry args={[0.033, 0.033, 0.026, 16]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.085, 0.105]}>
        <planeGeometry args={[0.16, 0.09]} />
        <meshStandardMaterial map={signTexture("flask-label", "CULTURE", { bg: "#f8fafc", fg: "#0f172a", accent: color, latin: true, border: false, width: 256, height: 128 })} roughness={0.55} />
      </mesh>
    </group>
  );
}

function IceBucket({ position }: { position: Vec3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.075, 0]} castShadow>
        <cylinderGeometry args={[0.17, 0.14, 0.15, 20]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.5} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.145, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 0.03, 20]} />
        <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.65} roughness={0.12} />
      </mesh>
      {[-0.06, 0, 0.06].map((x, i) => (
        <MicroTube key={x} position={[x, 0.13, i === 1 ? 0.03 : -0.02]} rotation={[0.25, 0, i === 0 ? -0.2 : 0.15]} color={["#f97316", "#38bdf8", "#22c55e"][i]} />
      ))}
    </group>
  );
}

function ChemistryDecor({ meta }: { meta: LabRoomMeta }) {
  return (
    <group>
      {/* fume hood (front-left) */}
      <FumeHoodUnit position={[-2.4, 0, 4.44]} rotation={[0, Math.PI, 0]} accent={meta.accent} />
      {/* reagent fridge (back-right corner) */}
      <FridgeUnit position={[6.46, 0, -4.52]} toggleKey="door:fridge-chem" temp="4.0" accent="#22d3ee" title="REAGENT FRIDGE" />
      {/* compressed gas cylinder */}
      <GasCylinder position={[-6.55, 0, 4.6]} color="#f97316" label="N₂" />
      {/* back bench equipment */}
      <AnalyticalBalance position={[0.55, BENCH_TOP, -4.56]} />
      <HotplateStirrer position={[1.55, BENCH_TOP, -4.52]} beakerColor="#38bdf8" />
      <VortexMixer position={[2.95, BENCH_TOP, -4.58]} rotation={[0, 0.25, 0]} />
      <WaterBath position={[4.52, BENCH_TOP, -4.52]} temp="37.0" />
      {/* volumetric glassware cluster at the left end */}
      <Beaker position={[-6.0, BENCH_TOP, -4.58]} color="#38bdf8" scale={1.1} />
      <Erlenmeyer position={[-5.76, BENCH_TOP, -4.38]} color="#f59e0b" />
      <GraduatedCylinder position={[-5.62, BENCH_TOP, -4.72]} color="#22d3ee" />
      <ReagentBottle position={[-5.95, BENCH_TOP, -4.32]} color="#a855f7" height={0.24} labeled label="H₂SO₄" />
      {/* left bench (Bradford station at z=0) */}
      <Microcentrifuge position={[-6.5, BENCH_TOP, -1.72]} rotation={[0, Math.PI / 2, 0]} />
      <TipBox position={[-6.42, BENCH_TOP, -1.15]} color="#38bdf8" rotation={[0, Math.PI / 2, 0]} />
      <TestTubeRack position={[-6.48, BENCH_TOP, 1.45]} rotation={[0, Math.PI / 2, 0]} colors={["#f97316", "#fbbf24", "#38bdf8", "#a855f7", "#34d399"]} />
      <ReagentBottle position={[-6.5, BENCH_TOP, 1.9]} color="#0ea5e9" height={0.25} labeled label="Buffer" />
      <Erlenmeyer position={[-6.42, BENCH_TOP, 0.95]} color="#f472b6" />
      {/* right bench (BCA assay station at z=0) */}
      <Spectrophotometer position={[-0.0 + 6.5, BENCH_TOP, -1.7]} rotation={[0, -Math.PI / 2, 0]} />
      <PipetteStand position={[6.44, BENCH_TOP, 1.55]} scale={0.82} />
      <Beaker position={[6.45, BENCH_TOP, 1.05]} color="#34d399" />
      <TubeRackDummy position={[6.48, BENCH_TOP, -1.05]} />
      {/* island additions besides the pipette station */}
      <Beaker position={[0.72, BENCH_TOP, 0.42]} color="#f59e0b" scale={0.95} />
      <TipBox position={[1.32, BENCH_TOP, 0.36]} color="#f97316" />
      <GraduatedCylinder position={[1.32, BENCH_TOP, 0.8]} color="#38bdf8" />
      <TestTubeRack position={[0.35, BENCH_TOP, 1.0]} colors={["#38bdf8", "#fbbf24", "#a855f7", "#22c55e"]} />
    </group>
  );
}

function TubeRackDummy({ position }: { position: Vec3 }) {
  return <TestTubeRack position={position} colors={["#7c3aed", "#7c3aed", "#a855f7", "#c084fc"]} />;
}

function MolecularDecor() {
  return (
    <group>
      {/* floor equipment */}
      <UltraLowFreezerUnit position={[-6.42, 0, -4.52]} toggleKey="door:ultfreezer" />
      <FridgeUnit position={[6.46, 0, -4.52]} toggleKey="door:freezer-mol" temp="-20.0" accent="#38bdf8" title="FREEZER · -20°C" />
      <BiosafetyCabinet position={[-2.2, 0, 4.52]} rotation={[0, Math.PI, 0]} />
      <ShakerIncubatorUnit position={[3.0, 0, 4.5]} rotation={[0, Math.PI, 0]} />
      <CO2Incubator position={[6.5, 0, 4.02]} rotation={[0, -Math.PI / 2, 0]} />
      {/* back bench equipment */}
      <RealTimePCR position={[0.55, BENCH_TOP, -4.56]} />
      <Microcentrifuge position={[-0.62, BENCH_TOP, -4.58]} />
      <VortexMixer position={[2.3, BENCH_TOP, -4.58]} rotation={[0, -0.2, 0]} />
      <GelDoc position={[3.25, BENCH_TOP, -4.55]} />
      <Spectrophotometer position={[5.45, BENCH_TOP, -4.56]} rotation={[0, -0.15, 0]} />
      <TipBox position={[-0.1, BENCH_TOP, -4.4]} color="#38bdf8" />
      {/* left bench (western blot station z=0) */}
      <PipetteStand position={[-6.44, BENCH_TOP, -1.78]} scale={0.85} />
      <TipBox position={[-6.4, BENCH_TOP, -1.3]} color="#a855f7" rotation={[0, Math.PI / 2, 0]} />
      <IceBucket position={[-6.46, BENCH_TOP, 1.28]} />
      <TestTubeRack position={[-6.48, BENCH_TOP, 1.72]} rotation={[0, Math.PI / 2, 0]} colors={["#f97316", "#38bdf8", "#22c55e", "#a855f7"]} />
      <ReagentBottle position={[-6.5, BENCH_TOP, 0.95]} color="#f472b6" height={0.23} labeled label="Ab-HRP" />
      {/* right bench (SDS-PAGE station z=0) */}
      <WaterBath position={[6.45, BENCH_TOP, -1.72]} rotation={[0, -Math.PI / 2, 0]} temp="95.0" />
      <PipetteStand position={[6.44, BENCH_TOP, 1.58]} scale={0.85} />
      <TipBox position={[6.42, BENCH_TOP, 1.05]} color="#facc15" rotation={[0, -Math.PI / 2, 0]} />
      <Microcentrifuge position={[6.46, BENCH_TOP, -1.1]} rotation={[0, -Math.PI / 2, 0]} />
      {/* island besides the gel station */}
      <TipBox position={[1.05, BENCH_TOP, 0.48]} color="#a855f7" />
      <MicroTube position={[0.95, BENCH_TOP, 0.95]} color="#38bdf8" />
      <MicroTube position={[1.06, BENCH_TOP, 0.99]} color="#f97316" />
      <MicroTube position={[1.17, BENCH_TOP, 0.93]} color="#22c55e" />
      <VortexMixer position={[1.38, BENCH_TOP, 0.6]} rotation={[0, -0.3, 0]} scale={0.9} />
    </group>
  );
}

function MicrobiologyDecor() {
  return (
    <group>
      {/* floor equipment */}
      <IncubatorUnit position={[-6.45, 0, -4.5]} toggleKey="door:incubator-micro" temp="37.0" />
      <FridgeUnit position={[6.46, 0, -4.52]} toggleKey="door:fridge-micro" temp="4.0" accent="#34d399" title="CULTURE FRIDGE" />
      <BiosafetyCabinet position={[-4.68, 0, 4.52]} rotation={[0, Math.PI, 0]} />
      <ShakerIncubatorUnit position={[-2.55, 0, 4.5]} rotation={[0, Math.PI, 0]} />
      <AutoclaveUnit position={[3.35, 0, 4.42]} rotation={[0, Math.PI, 0]} />
      <CO2Incubator position={[6.5, 0, 4.0]} rotation={[0, -Math.PI / 2, 0]} />
      <GasCylinder position={[6.5, 0, -3.1]} color="#16a34a" label="CO₂" />
      {/* back bench equipment */}
      <VortexMixer position={[-3.05, BENCH_TOP, -4.6]} rotation={[0, 0.2, 0]} />
      <WaterBath position={[1.3, BENCH_TOP, -4.52]} temp="37.0" />
      <LabShaker position={[2.55, BENCH_TOP, -4.56]} />
      <PetriStack position={[3.6, BENCH_TOP, -4.6]} colors={["#f59e0b", "#fb7185", "#34d399"]} count={4} />
      <PetriStack position={[4.05, BENCH_TOP, -4.5]} colors={["#60a5fa", "#a78bfa"]} count={3} />
      <Erlenmeyer position={[4.5, BENCH_TOP, -4.55]} color="#f59e0b" scale={1.15} />
      <CultureFlask position={[-6.0, BENCH_TOP, -4.48]} color="#f59e0b" scale={1.05} />
      <ReagentBottle position={[-5.7, BENCH_TOP, -4.55]} color="#fbbf24" height={0.26} labeled label="LB Broth" />
      {/* left bench (fermentation station z=0) */}
      <PipetteStand position={[-6.44, BENCH_TOP, 1.6]} scale={0.85} />
      <TipBox position={[-6.42, BENCH_TOP, 1.1]} color="#38bdf8" rotation={[0, Math.PI / 2, 0]} />
      <GloveBox position={[-6.48, BENCH_TOP, -1.5]} rotation={[0, Math.PI / 2, 0]} />
      <Erlenmeyer position={[-6.45, BENCH_TOP, -1.9]} color="#34d399" scale={1.05} />
      <ReagentBottle position={[-6.5, BENCH_TOP, -0.95]} color="#f97316" height={0.24} labeled label="Glucose" />
      {/* right bench (microscope station z=0) */}
      <PetriStack position={[6.46, BENCH_TOP, -1.6]} colors={["#fb7185", "#f59e0b", "#34d399"]} count={4} />
      <CultureFlask position={[6.45, BENCH_TOP, -1.05]} color="#38bdf8" scale={1.05} />
      <TestTubeRack position={[6.48, BENCH_TOP, 1.15]} rotation={[0, -Math.PI / 2, 0]} colors={["#facc15", "#facc15", "#38bdf8", "#38bdf8", "#f97316"]} />
      <CultureFlask position={[6.46, BENCH_TOP, 1.62]} color="#f59e0b" scale={0.95} />
      <ReagentBottle position={[6.5, BENCH_TOP, 1.95]} color="#22c55e" height={0.22} labeled label="Agar" />
      {/* island is free in this room: full bench-top organisation */}
      <PipetteStand position={[-0.95, BENCH_TOP, 0.5]} scale={0.85} />
      <TipBox position={[0.25, BENCH_TOP, 0.34]} color="#38bdf8" />
      <TipBox position={[0.55, BENCH_TOP, 0.42]} color="#a855f7" />
      <VortexMixer position={[1.0, BENCH_TOP, 0.52]} rotation={[0, 0.2, 0]} />
      <PetriStack position={[1.35, BENCH_TOP, 0.95]} colors={["#f59e0b", "#fb7185"]} count={3} />
      <CultureFlask position={[-0.4, BENCH_TOP, 0.98]} color="#f59e0b" scale={0.9} />
      <Erlenmeyer position={[-0.05, BENCH_TOP, 0.9]} color="#34d399" scale={0.85} />
      <TestTubeRack position={[0.45, BENCH_TOP, 0.95]} colors={["#38bdf8", "#38bdf8", "#f97316", "#f97316"]} />
      <Beaker position={[0.85, BENCH_TOP, 0.92]} color="#22d3ee" scale={0.9} />
    </group>
  );
}

function RealisticDecor({ room, meta }: { room: RoomId; meta: LabRoomMeta }) {
  if (room === "chemistry") return <ChemistryDecor meta={meta} />;
  if (room === "molecular") return <MolecularDecor />;
  return <MicrobiologyDecor />;
}

function CeilingFillLights() {
  return (
    <>
      <pointLight position={[-3.4, 3.05, -1.8]} intensity={1.6} distance={8} decay={2} color="#fff8ec" />
      <pointLight position={[3.4, 3.05, -1.8]} intensity={1.6} distance={8} decay={2} color="#fff8ec" />
      <pointLight position={[0, 3.05, 2.4]} intensity={1.6} distance={8} decay={2} color="#fff8ec" />
    </>
  );
}

/** Drop-in replacement for the old flat room: realistic PBR shell, furniture,
 *  safety infrastructure, detailed equipment and Genova branding. */
export function RealisticLabRoom({ room = "chemistry" }: { room?: RoomId }) {
  const meta = ROOM_BY_ID[room];
  return (
    <group>
      <EpoxyFloor meta={meta} room={room} />
      <RoomWalls meta={meta} room={room} />
      <SuspendedCeiling meta={meta} room={room} />
      <RoomWindows room={room} />
      <GlassDoor meta={meta} />
      <BackBench meta={meta} />
      <SideBench meta={meta} side={-1} />
      <SideBench meta={meta} side={1} />
      <IslandBench meta={meta} />
      <SafetyInfrastructure room={room} />
      <RealisticDecor room={room} meta={meta} />
      <CeilingFillLights />
    </group>
  );
}

export function LabRealistic({ room, children }: { room: RoomId; children?: ReactNode }) {
  return (
    <group>
      <RealisticLabRoom room={room} />
      {children}
    </group>
  );
}
