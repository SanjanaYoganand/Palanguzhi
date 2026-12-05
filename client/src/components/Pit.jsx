import { useState, useMemo } from "react";
import * as THREE from "three";
import StaticShell from "./StaticShell";
import {
  Html
} from "@react-three/drei";

export default function Pit({
  position,
  count,
  pitIndex,
  onPitClick,
  highlighted = false
}) {

export default function Pit({
  position,
  count,
  pitIndex,
  onPitClick
}){

  const [hovered, setHovered] =
    useState(false);

  const [arrangementIndex, setArrangementIndex] =
    useState(() =>
      Math.floor(Math.random() * 10)
    );

  const shellConfigs = [
    {
      path: "/models/shell1.glb",
      scale: 0.02,
      offset: [-0.5, 1.67, -5.7],
      rotationBias: 0
    },

    {
      path: "/models/shell2.glb",
      scale: 0.0077,
      offset: [0.03, 0.13, -5],
      rotationBias: Math.PI / 2
    },

    {
      path: "/models/shell3.glb",
      scale: 0.0057,
      offset: [-0.02, 0.4, -4.9],
      rotationBias: -Math.PI / 3
    }
  ];

  const arrangements = useMemo(
    () => [
      [
        [0.11, 0.00],
        [0.15, 0.02],
        [0.09, -0.42],
        [0.16, 0.09],
        [-0.39, -0.03]
      ],

      [
        [-0.22, 0.12],
        [0.28, 0.15],
        [0.05, -0.28],
        [-0.12, -0.14],
        [0.31, -0.09]
      ],

      [
        [0.00, 0.18],
        [-0.18, -0.06],
        [0.25, -0.22],
        [-0.32, 0.11],
        [0.15, 0.03]
      ],

      [
        [-0.11, 0.21],
        [0.22, 0.18],
        [-0.24, -0.17],
        [0.11, -0.31],
        [0.34, -0.02]
      ],

      [
        [0.31, 0.09],
        [-0.17, 0.19],
        [-0.27, -0.21],
        [0.04, -0.33],
        [0.19, -0.06]
      ],

      [
        [0.24, -0.11],
        [-0.09, 0.25],
        [-0.35, 0.01],
        [0.18, 0.22],
        [0.05, -0.29]
      ],

      [
        [-0.31, 0.04],
        [0.29, 0.13],
        [0.11, -0.26],
        [-0.07, -0.19],
        [0.18, 0.28]
      ],

      [
        [0.09, 0.29],
        [-0.28, 0.07],
        [0.33, -0.12],
        [-0.14, -0.24],
        [0.02, 0.02]
      ],

      [
        [0.17, -0.18],
        [-0.22, -0.12],
        [0.04, 0.27],
        [0.31, 0.08],
        [-0.15, 0.19]
      ],

      [
        [-0.08, 0.24],
        [0.26, -0.05],
        [-0.31, -0.11],
        [0.14, 0.18],
        [0.03, -0.32]
      ]
    ],
    []
  );

  const currentPattern =
    arrangements[arrangementIndex];

  return (
    <>

    {hovered && (
  <Html
    position={[
      0,
      1.1,
      0
    ]}
    center
  >
    <div
      style={{
        background:
          "rgba(30,20,10,0.9)",

        color:
          "#ffe7a3",

        padding:
          "6px 12px",

        borderRadius:
          "10px",

        border:
          "1px solid #c99b4b",

        fontSize:
          "14px",

        fontWeight:
          "bold",

        whiteSpace:
          "nowrap",

        pointerEvents:
          "none"
      }}
    >
      🐚 {count}
    </div>
  </Html>
)}

      {/* INVISIBLE RAYCAST COLLIDER */}

     <mesh
  position={[
    position[0],
    position[1],
    position[2] - 5
  ]}
  visible={false}
  onClick={() =>
    onPitClick?.(pitIndex)
  }
  onPointerEnter={() => {

    setHovered(true);

    setArrangementIndex(
      prev =>
        (prev + 1) %
        arrangements.length
    );
  }}
  onPointerLeave={() =>
    setHovered(false)
  }
>
        <cylinderGeometry
          args={[
            0.7,
            0.7,
            0.7,
            32
          ]}
        />

        <meshStandardMaterial />
      </mesh>

      {/* GLOW DISC */}

{(hovered || highlighted) && (
  <mesh
    position={[
      position[0],
      position[1] + 0.46,
      position[2] - 5
    ]}
    rotation={[
      -Math.PI / 2,
      0,
      0
    ]}
  >
    <circleGeometry
      args={[0.72, 64]}
    />

    <meshBasicMaterial
      color={
        highlighted
          ? "#65e6a5"
          : "#ffd54a"
      }
      transparent
      opacity={
        highlighted
          ? 0.55
          : 0.35
      }
      side={THREE.DoubleSide}
    />
  </mesh>
)}

      {/* SHELLS */}

      {Array.from({
        length: count
      }).map((_, index) => {

        const cfg =
          shellConfigs[
            index %
            shellConfigs.length
          ];

        const spread =
          currentPattern[
            index %
            currentPattern.length
          ];

        return (
          <StaticShell
            key={index}
            modelPath={cfg.path}
            scale={cfg.scale}

            position={[
              position[0] +
                spread[0] +
                cfg.offset[0],

              position[1] +
                0.05 +
                cfg.offset[1],

              position[2] +
                spread[1] +
                cfg.offset[2]
            ]}

            rotation={[
              cfg.rotationBias,
              cfg.rotationBias +
                index * 0.4,
              cfg.rotationBias
            ]}
          />
        );
      })}
    </>
  );
}
