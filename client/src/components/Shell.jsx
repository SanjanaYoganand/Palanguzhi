import { useGLTF } from "@react-three/drei";

export default function Shell({
  position,
  modelPath,
  scale,
  rotation
}) {
  const { scene } = useGLTF(modelPath);

  return (
    <primitive
      object={scene.clone()}
      position={position}
      scale={scale}
      rotation={[
        rotation[0],
        rotation[1] + Math.random() * Math.PI * 2,
        rotation[2]
      ]}
    />
  );
}

useGLTF.preload("/models/shell1.glb");
useGLTF.preload("/models/shell2.glb");
useGLTF.preload("/models/shell3.glb");