import { useRef, useEffect } from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import * as THREE from "three";

export default function Door({
  position,
  scale,
  rotation
}) {
  const group = useRef();

  const { scene, animations } =
    useGLTF("/models/door.glb");

  const { actions } =
    useAnimations(
      animations,
      group
    );

 useEffect(() => {
  const action =
    actions["Take 001"];

  if (action) {
    action.reset();

    action.setLoop(
      THREE.LoopRepeat,
      Infinity
    );

    action.play();
  }
}, [actions]);

  return (
    <group
      ref={group}
      position={position}
      scale={scale}
      rotation={rotation}
    >
      <primitive
        object={scene.clone()}
      />
    </group>
  );
}

useGLTF.preload(
  "/models/door.glb"
);