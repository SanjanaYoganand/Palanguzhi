import { useGLTF } from "@react-three/drei";

export default function StaticShell({
  modelPath,
  position,
  scale,
  rotation
}) {
  const { scene } = useGLTF(modelPath);

  return (
    <primitive
      object={scene.clone()}
      position={position}
      scale={scale}
      rotation={rotation}
    />
  );
}