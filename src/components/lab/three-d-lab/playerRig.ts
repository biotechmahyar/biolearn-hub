/** Shared mutable rig between the walking Player and the VR stereo renderer.
 *  Kept outside React state so per-frame updates never trigger re-renders. */
export const playerRig = {
  x: 0,
  y: 1.62,
  z: 4.1,
  yaw: 0,
  pitch: 0,
  // extra look offsets used only in VR mode
  dragYaw: 0,
  dragPitch: 0,
  gyroYaw: 0,
  gyroPitch: 0,
};

export function resetVrLook() {
  playerRig.dragYaw = 0;
  playerRig.dragPitch = 0;
  playerRig.gyroYaw = 0;
  playerRig.gyroPitch = 0;
}
