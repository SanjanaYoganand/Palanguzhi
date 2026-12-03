import { RigidBody } from "@react-three/rapier";
import { useGLTF } from "@react-three/drei";

export default function PhysicsShell({
  position,
  modelPath,
  scale,
  rotation,
  rotationJitter
}) {

  const { scene } = useGLTF(modelPath);

  return (
    <RigidBody
      position={position}
      colliders="hull"
      mass={1}
      friction={2}
      restitution={0}
      linearDamping={1}
      angularDamping={1}
      canSleep
    >
      <primitive
        object={scene.clone()}
        scale={scale}
        rotation={[
          rotation[0],
          rotation[1] + rotationJitter,
          rotation[2]
        ]}
      />
    </RigidBody>
  );
}