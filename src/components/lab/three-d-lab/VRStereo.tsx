import { useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { playerRig } from "./playerRig";

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/**
 * Cardboard / mobile VR stereo renderer. Rendered only while VR mode is on.
 * It takes over the R3F render loop (priority 1) and draws the same live scene
 * twice, once for each eye, with a slight camera separation. Looking around is
 * possible with touch/mouse drag and with the phone gyroscope.
 */
export function VRStereoRenderer({ focus }: { focus: [number, number] | null }) {
  const left = useRef<THREE.PerspectiveCamera | null>(null);
  const right = useRef<THREE.PerspectiveCamera | null>(null);
  const look = useRef({ yaw: 0, pitch: 0, baseYaw: 0, basePitch: 0, focusKey: "" });
  const gyroBase = useRef<{ gamma: number; beta: number } | null>(null);
  const dir = useRef(new THREE.Vector3());
  const eye = useRef(new THREE.Vector3());
  const rightVec = useRef(new THREE.Vector3());
  const tmp = useRef(new THREE.Vector3());

  if (!left.current) {
    left.current = new THREE.PerspectiveCamera(78, 1, 0.05, 60);
    right.current = new THREE.PerspectiveCamera(78, 1, 0.05, 60);
  }

  // Drag to look around, even while the pointer is over the HUD.
  useEffect(() => {
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const down = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest("button, a, input")) return;
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      playerRig.dragYaw = clamp(playerRig.dragYaw - dx * 0.0042, -2.2, 2.2);
      playerRig.dragPitch = clamp(playerRig.dragPitch - dy * 0.0036, -0.9, 0.9);
    };
    const up = () => {
      dragging = false;
    };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  // Phone gyroscope. If the browser asks for permission the UI button handles it.
  useEffect(() => {
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      if (!gyroBase.current) gyroBase.current = { gamma: e.gamma, beta: e.beta };
      const dg = e.gamma - gyroBase.current.gamma;
      const db = e.beta - gyroBase.current.beta;
      playerRig.gyroYaw = clamp(THREE.MathUtils.degToRad(-dg) * 1.15, -2.2, 2.2);
      playerRig.gyroPitch = clamp(THREE.MathUtils.degToRad(db) * 0.9, -0.9, 0.9);
    };
    window.addEventListener("deviceorientation", onOrient);
    return () => {
      window.removeEventListener("deviceorientation", onOrient);
      gyroBase.current = null;
    };
  }, []);

  useFrame(({ gl, scene, size }) => {
    const lc = left.current;
    const rc = right.current;
    if (!lc || !rc) return;

    const focusKey = focus ? `${focus[0].toFixed(2)},${focus[1].toFixed(2)}` : "";
    if (look.current.focusKey !== focusKey) {
      look.current.focusKey = focusKey;
      const e = eye.current.set(playerRig.x, playerRig.y, playerRig.z);
      if (focus) {
        const dx = focus[0] - e.x;
        const dz = focus[1] - e.z;
        const dy = 1.28 - e.y;
        look.current.baseYaw = Math.atan2(-dx, -dz);
        look.current.basePitch = clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.7, 0.7);
      } else {
        look.current.baseYaw = playerRig.yaw;
        look.current.basePitch = playerRig.pitch;
      }
    }

    // Smoothly ease the VR view toward the focused station/sample.
    const targetYaw = look.current.baseYaw + playerRig.dragYaw + playerRig.gyroYaw;
    const targetPitch = clamp(look.current.basePitch + playerRig.dragPitch + playerRig.gyroPitch, -1.1, 1.1);
    look.current.yaw += (targetYaw - look.current.yaw) * 0.16;
    look.current.pitch += (targetPitch - look.current.pitch) * 0.16;

    const yaw = look.current.yaw;
    const pitch = look.current.pitch;
    const cp = Math.cos(pitch);
    dir.current.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp).normalize();
    rightVec.current.set(Math.cos(yaw), 0, -Math.sin(yaw)).normalize();

    eye.current.set(playerRig.x, playerRig.y, playerRig.z);
    // Bring the eyes closer to the focused object so the station fills the view.
    if (focus) {
      tmp.current.set(focus[0] - eye.current.x, 0, focus[1] - eye.current.z);
      const d = tmp.current.length();
      if (d > 2.1) {
        tmp.current.multiplyScalar((d - 2.0) / d);
        eye.current.x += tmp.current.x;
        eye.current.z += tmp.current.z;
      }
    }

    const sep = 0.034;
    lc.position.copy(eye.current).addScaledVector(rightVec.current, -sep);
    rc.position.copy(eye.current).addScaledVector(rightVec.current, sep);
    lc.up.set(0, 1, 0);
    rc.up.set(0, 1, 0);
    lc.lookAt(tmp.current.copy(lc.position).add(dir.current));
    rc.lookAt(tmp.current.copy(rc.position).add(dir.current));

    const w = size.width;
    const h = Math.max(1, size.height);
    const half = w / 2;
    lc.aspect = half / h;
    rc.aspect = half / h;
    lc.updateProjectionMatrix();
    rc.updateProjectionMatrix();

    gl.setScissorTest(true);
    gl.setViewport(0, 0, half, h);
    gl.setScissor(0, 0, half, h);
    gl.render(scene, lc);
    gl.setViewport(half, 0, w - half, h);
    gl.setScissor(half, 0, w - half, h);
    gl.render(scene, rc);
    gl.setScissorTest(false);
  }, 1);

  return null;
}
