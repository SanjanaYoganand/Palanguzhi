
import * as THREE from "three";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  useRef,
  useMemo
} from "react";

const shellConfigs = [
  {
    path: "/models/shell1.glb",
    scale: 0.02
  },
  {
    path: "/models/shell2.glb",
    scale: 0.0077
  },
  {
    path: "/models/shell3.glb",
    scale: 0.0057
  }
];

export default function AnimatedShell({ effect }) {

  const ref = useRef();

  const from = useMemo(
    () => new THREE.Vector3(...effect.from),
    [effect.id]
  );

  const to = useMemo(
    () => new THREE.Vector3(...effect.to),
    [effect.id]
  );

  const config = useMemo(() => {

    return shellConfigs[
      Math.floor(
        Math.random() * shellConfigs.length
      )
    ];

  }, [effect.id]);

  const gltf = useGLTF(config.path);

  const model = useMemo(
    () => gltf.scene.clone(),
    [gltf]
  );

useFrame(() => {

  if (!ref.current) return;

  const elapsed =
    Date.now() - effect.startTime;

  const duration =
    effect.duration || 800;

  const t = Math.min(
    elapsed / duration,
    1
  );

  // Smooth ease-in / ease-out
  const eased =
    t < 0.5
      ? 4 * t * t * t
      : 1 -
        Math.pow(
          -2 * t + 2,
          3
        ) / 2;

  ref.current.position.lerpVectors(
    from,
    to,
    eased
  );
});

  return (
    <primitive
      ref={ref}
      object={model}
      scale={config.scale}
      position={effect.from}
    />
  );
}


// Preload shell models.
useGLTF.preload("/models/shell1.glb");
useGLTF.preload("/models/shell2.glb");
useGLTF.preload("/models/shell3.glb");
