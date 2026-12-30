import { useEffect } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * Realistic lighting rig for the 3D lab:
 *  - pre-filtered image-based lighting (PMREM generated offline from three's
 *    RoomEnvironment) so glass, stainless steel and the epoxy floor reflect a
 *    believable room instead of a black void;
 *  - ACES filmic tone mapping + soft PCF shadows;
 *  - a warm overhead key light that matches the ceiling LED panels, a cool
 *    window fill light and a gentle hemisphere/ambient base.
 */
export function LabEnvironment() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envScene = new RoomEnvironment();
    const rt = pmrem.fromScene(envScene, 0.04);
    // eslint-disable-next-line react-hooks/immutability
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.45;
    return () => {
      scene.environment = null;
      rt.dispose();
      pmrem.dispose();
      (envScene as unknown as { dispose?: () => void }).dispose?.();
    };
  }, [gl, scene]);

  const lowPower = typeof window !== "undefined" && (window.innerWidth < 900 || (navigator.hardwareConcurrency ?? 8) <= 4);

  return (
    <>
      <hemisphereLight args={["#eef7ff", "#9fa9a4", 0.34]} />
      <ambientLight intensity={0.16} />
      {/* ceiling LED key light (shadows) */}
      <directionalLight
        position={[2.5, 9, 3.5]}
        intensity={0.92}
        color="#fff7ea"
        castShadow
        shadow-mapSize={[lowPower ? 1024 : 2048, lowPower ? 1024 : 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={0.5}
        shadow-camera-far={24}
      />
      {/* cool daylight coming from the side windows */}
      <directionalLight position={[-7, 3.2, 2]} intensity={0.3} color="#dbeafe" />
      <directionalLight position={[7, 3.2, 2]} intensity={0.2} color="#e0f2fe" />
      {/* warm fill from the back bench LED strip */}
      <pointLight position={[0, 2.2, -4]} intensity={1.1} distance={8} decay={2} color="#fff1d6" />
    </>
  );
}
