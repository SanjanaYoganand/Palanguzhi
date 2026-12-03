import {
  useState,
  useEffect,
  useMemo
} from "react";

import {
  useGLTF,
  Html
} from "@react-three/drei";

const shellConfigs = [
  {
    path: "/models/shell1.glb",
    scale: 0.10,
    rotation: [0, 0, 0]
  },
  {
    path: "/models/shell2.glb",
    scale: 0.038,
    rotation: [Math.PI / 2, 0, 0]
  },
  {
    path: "/models/shell3.glb",
    scale: 0.038,
    rotation: [-Math.PI / 3, 0, 0]
  }
];


// --------------------------------------------------
// Generate positions for shells inside the bowl
// --------------------------------------------------

function getShellPosition(index) {

  // Arrange shells in staggered layers
  const perLayer = 9;

  const layer = Math.floor(index / perLayer);
  const slot = index % perLayer;

  const angle =
    slot * 2.399 + layer * 0.35;

  const radius =
    layer === 0
      ? 0.32 + (slot % 3) * 0.055
      : 0.24 + (slot % 3) * 0.045;

  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;

  // Raise shells into the bowl's interior
  const y =
    1.15 +
    layer * 0.32 +
    (slot % 3) * 0.035;

  return [x, y, z];
}


// --------------------------------------------------
// Persistent shell inside storage
// --------------------------------------------------

function StorageShell({
  index
}) {

  const config =
    shellConfigs[
      index % shellConfigs.length
    ];

  const { scene } =
    useGLTF(config.path);

  const model =
    useMemo(
      () => scene.clone(),
      [scene]
    );

  const position =
    getShellPosition(index);

  return (
    <primitive
      object={model}
      position={position}
      scale={config.scale}
      rotation={[
  config.rotation[0] + Math.sin(index * 2.1) * 0.3,
  config.rotation[1] + index * 1.17,
  config.rotation[2] + Math.cos(index * 1.7) * 0.25
]}
    />
  );
}


// --------------------------------------------------
// STORAGE BOWL
// --------------------------------------------------

export default function StorageBowl({
  position,
  scale,
  rotation = [0, 0, 0],
  count = 0
}) {

  const [hovered, setHovered] =
    useState(false);

  const { scene } =
    useGLTF(
      "/models/storageBowl.glb"
    );

  const bowl =
    useMemo(
      () => scene.clone(),
      [scene]
    );


  // ------------------------------------------------
  // Bowl hover glow
  // ------------------------------------------------

  useEffect(() => {

    bowl.traverse((child) => {

      if (
        child.isMesh &&
        child.material
      ) {

        child.material =
          child.material.clone();

        child.material.emissive.set(
          hovered
            ? "#ffd54a"
            : "#000000"
        );

        child.material.emissiveIntensity =
          hovered
            ? 0.1
            : 0;

      }

    });

  }, [
    hovered,
    bowl
  ]);


  return (
    <>
      {/* ==========================================
          BOWL
      ========================================== */}

      <primitive
        object={bowl}
        position={position}
        scale={scale}
        rotation={rotation}
      />


      {/* ==========================================
          PERMANENT STORED SHELLS
      ========================================== */}

      <group
        position={position}
        rotation={rotation}
        scale={scale}
      >

        {Array.from({
          length: Math.max(0, count)
        }).map((_, index) => (

          <StorageShell
            key={index}
            index={index}
          />

        ))}

      </group>


      {/* ==========================================
          HOVER COUNT
      ========================================== */}

      {hovered && (

        <Html
          position={[
            position[0],
            position[1] + 1.8,
            position[2]
          ]}
          center
        >

          <div
            style={{
              background:
                "rgba(20, 12, 5, 0.9)",

              color:
                "#fff4d6",

              padding:
                "8px 14px",

              borderRadius:
                "10px",

              fontSize:
                "16px",

              fontWeight:
                "bold",

              whiteSpace:
                "nowrap",

              border:
                "1px solid rgba(255, 213, 74, 0.7)",

              boxShadow:
                "0 4px 12px rgba(0,0,0,0.4)"
            }}
          >

            🐚 {count}

          </div>

        </Html>

      )}


      {/* ==========================================
          RAYCAST COLLIDER
      ========================================== */}

      <mesh
        position={[
          position[0],
          position[1] + 0.2,
          position[2]
        ]}
        visible={false}
        onPointerEnter={() =>
          setHovered(true)
        }
        onPointerLeave={() =>
          setHovered(false)
        }
      >

        <cylinderGeometry
          args={[
            1.3,
            1.3,
            1,
            32
          ]}
        />

        <meshStandardMaterial />

      </mesh>

    </>
  );
}


useGLTF.preload(
  "/models/storageBowl.glb"
);

useGLTF.preload(
  "/models/shell1.glb"
);

useGLTF.preload(
  "/models/shell2.glb"
);

useGLTF.preload(
  "/models/shell3.glb"
);
