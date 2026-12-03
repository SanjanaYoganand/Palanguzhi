import Pit from "./Pit";
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";

import {
  Geometry,
  Base,
  Subtraction
} from "@react-three/csg";

export default function Board({
  boardState,
  onPitClick
}){

 const pits =
  boardState ??
  Array(14).fill(5);

   /*const woodTextures = useLoader(
    THREE.TextureLoader,
    [
      "/textures/wood.jpg",
      "/textures/wood1.jpg",
      "/textures/wood2.jpg",
      "/textures/wood4.jpg"
    ]
  );

  // pick ONE random texture ONCE per load (important)
  const woodTexture = useMemo(() => {
    const idx = Math.floor(Math.random() * woodTextures.length);
    return woodTextures[idx];
  }, [woodTextures]);*/

  const woodTexture = useLoader( THREE.TextureLoader, "/textures/wood.jpg" );
  return (
    <>
      {/* VISUAL BOARD */}
      <mesh position={[0, -0.3, -5]} receiveShadow>
        <Geometry>

          <Base>
            <boxGeometry args={[15, 1.25, 5]} />
          </Base>

          {pits.map((_, i) => {
            const row = i < 7 ? 0 : 1;
            const col = i < 7 ? i : 13 - i;

            return (
              <Subtraction
                key={i}
                position={[col * 2 - 6, 0.2, row * 2 - 1]}
              >
                <sphereGeometry args={[0.8, 32, 32]} />
              </Subtraction>
            );
          })}

        </Geometry>

        <meshStandardMaterial map={woodTexture} />
      </mesh>

      {/* PITS (STATIC ONLY) */}
      {pits.map((_, i) => {
        const row = i < 7 ? 0 : 1;
        const col = i < 7 ? i : 13 - i;

        return (
          <Pit
  key={i}
  pitIndex={i}
  count={pits[i]}
  onPitClick={onPitClick}
            position={[
              col * 2 - 6,
              -0.25,
              row * 2 - 1
            ]}
          />
        );
      })}
    </>
  );
}

// Board.jsx

export function getPitPosition(i) {
  const row = i < 7 ? 0 : 1;
  const col = i < 7 ? i : 13 - i;

  return [
    col * 2 - 6,
    -0.25,
    row * 2 - 1 - 5
  ];
}


export function getStoragePosition(playerIndex) {
  const positions = [
    [1, 0.1, -10],   // Player 1
    [-3, 0.1, 1]     // Player 2
  ];

  return positions[playerIndex];
}