
import {
  useEffect,
  useState,
  useRef
} from "react";

import {
  Canvas,
  useLoader
} from "@react-three/fiber";

import {
  Physics
} from "@react-three/rapier";

import {
  OrbitControls,
  useGLTF
} from "@react-three/drei";

import * as THREE from "three";

import Door from "./Door";
import Board, {
  getPitPosition,
  getStoragePosition
} from "./Board";

import StorageBowl from "./StorageBowl";
import AnimatedShell from "./AnimatedShell";

import { socket } from "../network/socket";

import {
  initAnimationEngine,
  playPick,
  playDrop,
  playStorage,
  playPaandi
} from "../engine/AnimationEngine";



// ==================================================
// PROP LOADER
// ==================================================

function Prop({
  modelPath,
  position = [0, 0, 0],
  scale = 1,
  rotation = [0, 0, 0]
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


// ==================================================
// ROOM ENVIRONMENT
// ==================================================

function Room({ storage }) {

  const wallTexture = useLoader(
    THREE.TextureLoader,
    "/textures/wall.jpg"
  );

  const tableTexture = useLoader(
    THREE.TextureLoader,
    "/textures/table.jpg"
  );

  const carpetTexture = useLoader(
    THREE.TextureLoader,
    "/textures/floor2.jpg"
  );

  const skyTexture = useLoader(
    THREE.TextureLoader,
    "/textures/summerSky.webp"
  );

  return (
    <>

      {/* FLOOR */}

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -4, 0]}
        receiveShadow
      >
        <planeGeometry args={[100, 100]} />

        <meshStandardMaterial
          color="#182d1b"
        />
      </mesh>


      {/* CARPET */}

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -3.8, -2]}
        receiveShadow
      >
        <planeGeometry args={[30, 20]} />

        <meshStandardMaterial
          map={carpetTexture}
        />
      </mesh>


      {/* BACK WALL */}

      <mesh position={[0, 6, -19]}>

        <planeGeometry args={[40, 20]} />

        <meshStandardMaterial
          map={wallTexture}
        />

      </mesh>


      {/* FRONT WALL */}

      <mesh
        position={[0, 6, 19]}
        rotation={[0, Math.PI, 0]}
      >

        <planeGeometry args={[40, 20]} />

        <meshStandardMaterial
          map={wallTexture}
        />

      </mesh>


      {/* LEFT WALL */}

      <mesh
        position={[-20, 6, 0]}
        rotation={[0, Math.PI / 2, 0]}
      >

        <planeGeometry args={[40, 20]} />

        <meshStandardMaterial
          map={wallTexture}
          depthWrite={false}
        />

      </mesh>


      {/* RIGHT WALL */}

      <mesh
        position={[20, 6, 0]}
        rotation={[0, -Math.PI / 2, 0]}
      >

        <planeGeometry args={[40, 20]} />

        <meshStandardMaterial
          map={wallTexture}
        />

      </mesh>


      {/* TABLE TOP */}

      <mesh
        position={[0, -1.2, -4]}
        receiveShadow
        castShadow
      >

        <boxGeometry args={[18, 0.4, 14]} />

        <meshStandardMaterial
          map={tableTexture}
        />

      </mesh>


      {/* SKY */}

      <mesh
        position={[19.8, 3, -1.5]}
        rotation={[0, -Math.PI / 2, 0]}
      >

        <planeGeometry args={[13, 15]} />

        <meshBasicMaterial
          map={skyTexture}
          depthWrite={false}
        />

      </mesh>


      {/* TABLE LEGS */}

      {[
        [-8, -2.7, -9],
        [8, -2.7, -9],
        [-8, -2.7, 0],
        [8, -2.7, 0]
      ].map((pos, i) => (

        <mesh
          key={i}
          position={pos}
          castShadow
        >

          <boxGeometry args={[0.5, 3, 0.5]} />

          <meshStandardMaterial
            color="#5a3a1b"
          />

        </mesh>

      ))}


      {/* PILLARS */}

      <Prop
        modelPath="/models/pillar.glb"
        position={[-5, -5.4, 11.5]}
        scale={7.5}
      />

      <Prop
        modelPath="/models/pillar.glb"
        position={[7, -5.4, -15]}
        scale={7.5}
      />


      {/* STORAGE BOWLS */}

   <StorageBowl
  position={[-3, 0.1, 1]}
  scale={0.1}
  count={storage?.player2 ?? 0}
/>

<StorageBowl
  position={[1, 0.1, -10]}
  scale={0.1}
  count={storage?.player1 ?? 0}
/>


      {/* PLANTS */}

      <Prop
        modelPath="/models/plant.glb"
        position={[16, 0.35, 15]}
        scale={7.5}
      />

      <Prop
        modelPath="/models/plant.glb"
        position={[17, 0.35, -17]}
        scale={7.5}
      />


      {/* DOOR */}

      <Door
        position={[40, -5, 7.3]}
        scale={100.8}
        rotation={[0, -Math.PI / 2, 0]}
      />

    </>
  );
}


// ==================================================
// MAIN GAME SCENE
// ==================================================

export default function GameScene() {

   const roomIdRef = useRef(null);


  // ==================================================
  // STATE
  // ==================================================

  const [playerIndex, setPlayerIndex] =
    useState(null);

const [gameState, setGameState] =
  useState(null);

// Board currently being displayed during animations.
const [displayBoard, setDisplayBoard] =
  useState(null);

// Text describing the current animation action.
const [animationMessage, setAnimationMessage] =
  useState("");

const [sfxQueue, setSfxQueue] =
  useState([]);

  const [isAnimating, setIsAnimating] =
    useState(false);

  const [turnPopup, setTurnPopup] =
    useState("");

  const [roomFull, setRoomFull] =
    useState(false);

 const [messages, setMessages] =
  useState([]);

const [chatInput, setChatInput] =
  useState("");

const [chatMinimized, setChatMinimized] =
  useState(false);

const [unreadMessages, setUnreadMessages] =
  useState(0);

  const [bgmEnabled, setBgmEnabled] =
    useState(false);

  const [bgmVolume, setBgmVolume] =
    useState(0.25);
const [niruthuMode, setNiruthuMode] =
  useState(false);

const [niruthuBusy, setNiruthuBusy] =
  useState(false);

  // ==================================================
  // REFS
  // ==================================================

  const playerIndexRef = useRef(null);

  const processingRef = useRef(false);

  const requestPendingRef = useRef(false);

  const bgmRef = useRef(null);
  
  const takSoundRef = useRef(null);
  
  const chatMinimizedRef = useRef(false);

  // ==================================================
  // ANIMATION ENGINE INITIALISATION
  // ==================================================

  useEffect(() => {

    initAnimationEngine(setSfxQueue);

  }, []);

useEffect(() => {
  chatMinimizedRef.current = chatMinimized;
}, [chatMinimized]);
  
  // ==================================================
  // BGM
  // ==================================================

  useEffect(() => {

    if (bgmRef.current) {
      bgmRef.current.volume = bgmVolume;
    }

  }, [bgmVolume]);


  const toggleBGM = async () => {

    if (!bgmRef.current) return;

    if (bgmEnabled) {

      bgmRef.current.pause();

      setBgmEnabled(false);

      return;
    }

    try {

      await bgmRef.current.play();

      setBgmEnabled(true);

    } catch (error) {

      console.error(
        "BGM playback error:",
        error
      );

    }

  };

    useEffect(() => {

  takSoundRef.current =
    new Audio("/audio/tak.mp3");

  takSoundRef.current.volume = 0.45;

}, []);


const playTak = () => {

  if (!takSoundRef.current)
    return;

  takSoundRef.current.currentTime = 0;

  takSoundRef.current.play()
    .catch(() => {});
};

  // ==================================================
  // POPUP
  // ==================================================

  const showPopup = (message, duration = 2000) => {

    setTurnPopup(message);

    setTimeout(() => {
      setTurnPopup("");
    }, duration);

  };

// ==================================================
// NIRUTHU ELIGIBILITY
// ==================================================

const currentBoard =
  displayBoard ?? gameState?.board ?? [];

const ownFourShellPits =
  playerIndex === null
    ? []
    : currentBoard
        .map((count, index) => ({
          count,
          index
        }))
        .filter(({ count, index }) => {

          const isMySide =
            playerIndex === 0
              ? index >= 0 && index <= 6
              : index >= 7 && index <= 13;

          return count === 4 && isMySide;
        })
        .map(({ index }) => index);

const eligiblePits =
  niruthuMode
    ? ownFourShellPits
    : [];

  useEffect(() => {
  if (!niruthuMode) return;
  if (!gameState) return;
  if (gameState.phase !== "PLAYING") return;

  if (ownFourShellPits.length === 0) {
    setNiruthuMode(false);

    showPopup(
      "No more eligible pits for Niruthu."
    );
  }
}, [
  gameState,
  niruthuMode,
  playerIndex,
  ownFourShellPits.length
]);
  
  // ==================================================
  // AUTOMATIC MOVE ANIMATION
  // ==================================================

 const executeMovePlan = async (plan) => {

  if (processingRef.current) return;

  processingRef.current = true;
  requestPendingRef.current = false;

  setIsAnimating(true);

  let handCount = 0;
  let droppedCount = 0;

  console.log("Executing move:", plan);

  try {

    for (const action of plan.actions) {

      const pitPosition =
        action.pit !== undefined
          ? getPitPosition(action.pit)
          : null;

      switch (action.type) {

        // ==========================================
        // PICK UP A CLUSTER
        // ==========================================

        case "pick": {

          handCount = action.count;
          droppedCount = 0;

          setAnimationMessage(
            `Picking up ${action.count} shells from pit ${action.pit + 1}`
          );

          // Empty the pit immediately on the visible board.
          setDisplayBoard((previous) => {
            const next = [...(previous ?? gameState?.board ?? [])];
            next[action.pit] = 0;
            return next;
          });

          await playPick(
            pitPosition,
            action.count
          );

          break;
        }


        // ==========================================
        // DROP ONE SHELL
        // ==========================================

        case "drop": {

          droppedCount++;

          setAnimationMessage(
            `Dropping shell ${droppedCount} of ${handCount} into pit ${action.pit + 1}`
          );

          playTak();

          await playDrop(pitPosition);

          // Update the pit after the shell lands.
          setDisplayBoard((previous) => {
            const next = [...(previous ?? gameState?.board ?? [])];
            next[action.pit] = (next[action.pit] ?? 0) + 1;
            return next;
          });

          break;
        }


        // ==========================================
        // PAANDI CAPTURE
        // ==========================================

        case "paandi": {

          setAnimationMessage(
            `Paandi! Collecting ${action.count} shells from pit ${action.pit + 1}`
          );

          await playPaandi(
            pitPosition,
            action.count
          );

          // The captured pit becomes empty.
          setDisplayBoard((previous) => {
            const next = [...(previous ?? gameState?.board ?? [])];
            next[action.pit] = 0;
            return next;
          });

          break;
        }


        // ==========================================
        // MOVE SHELLS INTO STORAGE
        // ==========================================

        case "storage": {

          setAnimationMessage(
            `Moving ${action.count} captured shells into storage`
          );

          const fromPosition =
            getPitPosition(action.fromPit);

          const toPosition =
            getStoragePosition(action.player);

          await playStorage(
            fromPosition,
            toPosition,
            action.count
          );

          break;
        }


        // ==========================================
        // TURN END
        // ==========================================

        case "turnEnd": {

          setAnimationMessage("Turn complete!");

          break;
        }


        default: {

          console.warn(
            "Unknown action:",
            action
          );

          break;
        }

      }
    }


    // ==============================================
    // CONFIRM MOVE TO SERVER
    // ==============================================

    if (playerIndexRef.current === plan.player) {

      console.log(
        "Sending move completion to server"
      );

      socket.emit("moveComplete", {
  roomId: roomIdRef.current,
  moveId: plan.moveId
});

    }

  } catch (error) {

    console.error(
      "Move animation failed:",
      error
    );

    processingRef.current = false;
    requestPendingRef.current = false;

    setIsAnimating(false);
    setAnimationMessage("Animation error. Please wait.");

  }

};

// ==================================================
// NIRUTHU ANIMATION
// ==================================================

const executeNiruthuPlan = async (plan) => {

  if (processingRef.current) return;

  processingRef.current = true;
  requestPendingRef.current = false;

  setNiruthuBusy(true);
  setIsAnimating(true);

  const pitPosition =
    getPitPosition(plan.pitIndex);

  const storagePosition =
    getStoragePosition(plan.playerIndex);

  console.log(
    "Executing Niruthu:",
    plan
  );

  try {

    setAnimationMessage(
      `Niruthu! Collecting 4 shells from pit ${plan.pitIndex + 1}`
    );

    // Empty the pit visually.
    setDisplayBoard((previous) => {

      const next = [...(previous ?? [])];

      next[plan.pitIndex] = 0;

      return next;
    });

    // Lift the four shells.
    await playPick(
      pitPosition,
      4
    );

    // Move them into the correct player's storage.
    await playStorage(
      pitPosition,
      storagePosition,
      4
    );

  } catch (error) {

    console.error(
      "Niruthu animation error:",
      error
    );

  } finally {

    // Only the player who initiated Niruthu
    // confirms completion to the server.
    if (
      playerIndexRef.current === plan.playerIndex
    ) {

      socket.emit("niruthuComplete", {
        roomId: roomIdRef.current,
        moveId: plan.moveId
      });

    }

  }

};
  // ==================================================
  // SOCKET EVENT LISTENERS
  // ==================================================

useEffect(() => {

  console.log("Waiting for socket connection...");

  // ----------------------------------------------
  // JOINED ROOM
  // ----------------------------------------------

  const handleJoinedRoom = (data) => {

    console.log(
      "Joined:",
      data.roomId,
      "Player:",
      data.playerIndex
    );

    roomIdRef.current = data.roomId;

    playerIndexRef.current = data.playerIndex;

    setPlayerIndex(data.playerIndex);

  };


  // ----------------------------------------------
  // GAME STARTED
  // ----------------------------------------------

  const handleGameStarted = (state) => {

    console.log("GAME STARTED:", state);

    setGameState(state);
    setDisplayBoard([...state.board]);

    const myTurn =
      state.currentPlayer === playerIndexRef.current;

    showPopup(
      myTurn ? "Your Turn!" : "Opponent's Turn",
      2500
    );

  };


  // ----------------------------------------------
  // MOVE PLAN
  // ----------------------------------------------

  const handleMovePlan = (plan) => {

    console.log("MOVE PLAN RECEIVED:", plan);

    executeMovePlan(plan);

  };

// ----------------------------------------------
// NIRUTHU PLAN
// ----------------------------------------------

const handleNiruthuPlan = (plan) => {

  console.log(
    "NIRUTHU PLAN RECEIVED:",
    plan
  );

  executeNiruthuPlan(plan);

};


// ----------------------------------------------
// NIRUTHU UPDATED
// ----------------------------------------------

const handleNiruthuUpdated = (state) => {

  console.log(
    "NIRUTHU STATE UPDATED:",
    state
  );

  setGameState(state);

  setDisplayBoard([...state.board]);

  setAnimationMessage("");

  processingRef.current = false;
  requestPendingRef.current = false;

  setIsAnimating(false);
  setNiruthuBusy(false);

  showPopup(
    "🐄 Pasu collected! Your turn remains unchanged.",
    2200
  );

};


// ----------------------------------------------
// NIRUTHU ERROR
// ----------------------------------------------

const handleNiruthuError = (data) => {

  console.log(
    "NIRUTHU ERROR:",
    data.message
  );

  requestPendingRef.current = false;

  setNiruthuBusy(false);

  showPopup(data.message);

};
  // ----------------------------------------------
  // STATE UPDATED
  // ----------------------------------------------

  const handleStateUpdated = (state) => {

    console.log("STATE UPDATED:", state);

    setGameState(state);
    setDisplayBoard([...state.board]);

    setAnimationMessage("");

    processingRef.current = false;
    requestPendingRef.current = false;

    setIsAnimating(false);

    const myTurn =
      state.currentPlayer === playerIndexRef.current;

    showPopup(
      myTurn ? "Your Turn!" : "Opponent's Turn",
      1800
    );

  };


  // ----------------------------------------------
  // TURN CHANGED
  // ----------------------------------------------

  const handleTurnChanged = (data) => {

    console.log("CURRENT PLAYER:", data.currentPlayer);

  };


  // ----------------------------------------------
  // INVALID MOVE
  // ----------------------------------------------

  const handleInvalidMove = (data) => {

    console.log("INVALID MOVE:", data.message);

    requestPendingRef.current = false;

    showPopup(data.message);

  };


  // ----------------------------------------------
  // CHAT MESSAGE
  // ----------------------------------------------

const handleChatMessage = (data) => {

  setMessages((previous) => [
    ...previous,
    {
      id: crypto.randomUUID(),
      player: data.player,
      message: data.message
    }
  ]);

  if (
    chatMinimizedRef.current &&
    data.player !== playerIndexRef.current
  ) {
    setUnreadMessages((previous) => previous + 1);
  }

};


  // ----------------------------------------------
  // PLAYER LEFT
  // ----------------------------------------------

  const handlePlayerLeft = () => {

    console.log("Opponent disconnected");

    processingRef.current = false;
    requestPendingRef.current = false;

    setIsAnimating(false);

    setGameState((previous) => {

      if (!previous) return previous;

      return {
        ...previous,
        phase: "WAITING",
        players: []
      };

    });

    showPopup(
      "Opponent disconnected. Waiting for a new player.",
      4000
    );

  };


  // ----------------------------------------------
  // ROOM ERROR
  // ----------------------------------------------

  const handleRoomError = (data) => {

    showPopup(data.message || "Room error.");

  };


  // ----------------------------------------------
  // REGISTER LISTENERS
  // ----------------------------------------------

  socket.on("joinedRoom", handleJoinedRoom);
  socket.on("gameStarted", handleGameStarted);
  socket.on("movePlan", handleMovePlan);
  socket.on("stateUpdated", handleStateUpdated);
  socket.on("turnChanged", handleTurnChanged);
  socket.on("invalidMove", handleInvalidMove);
  socket.on("chatMessage", handleChatMessage);
  socket.on("playerLeft", handlePlayerLeft);
  socket.on("roomError", handleRoomError);
  socket.on("niruthuPlan", handleNiruthuPlan);
socket.on("niruthuUpdated", handleNiruthuUpdated);
socket.on("niruthuError", handleNiruthuError);

  // ----------------------------------------------
  // AUTOMATIC MATCHMAKING
  // ----------------------------------------------

  const requestMatchmaking = () => {

    console.log("Requesting automatic matchmaking...");

    socket.emit("findRoom");

  };

  if (socket.connected) {

    requestMatchmaking();

  } else {

    socket.once("connect", requestMatchmaking);

  }


  // ----------------------------------------------
  // CLEANUP
  // ----------------------------------------------

  return () => {

    socket.off("joinedRoom", handleJoinedRoom);
    socket.off("gameStarted", handleGameStarted);
    socket.off("movePlan", handleMovePlan);
    socket.off("stateUpdated", handleStateUpdated);
    socket.off("turnChanged", handleTurnChanged);
    socket.off("invalidMove", handleInvalidMove);
    socket.off("chatMessage", handleChatMessage);
    socket.off("playerLeft", handlePlayerLeft);
    socket.off("roomError", handleRoomError);

    socket.off("connect", requestMatchmaking);
    socket.off("niruthuPlan", handleNiruthuPlan);
    socket.off("niruthuUpdated", handleNiruthuUpdated);
    socket.off("niruthuError", handleNiruthuError);
  };

}, []);


  // ==================================================
  // STARTING PIT CLICK
  // ==================================================

  
const handlePitClick = (pitIndex) => {

  console.log(
    "PIT CLICKED:",
    pitIndex
  );

  if (playerIndex === null) return;

  if (!gameState) return;

  if (gameState.phase !== "PLAYING") return;

  if (isAnimating) return;

  if (processingRef.current) return;

  if (requestPendingRef.current) return;


  // ==========================================
  // NIRUTHU MODE
  // ==========================================

  if (niruthuMode) {

    // Only highlighted eligible pits can be selected.
    if (!eligiblePits.includes(pitIndex)) {

      showPopup(
        "Select one of your highlighted 4-shell pits."
      );

      return;
    }

    console.log(
      "Requesting Niruthu capture:",
      pitIndex
    );

    requestPendingRef.current = true;

    setNiruthuBusy(true);

    socket.emit("niruthu", {
      roomId: roomIdRef.current,
      pitIndex
    });

    return;
  }


  // ==========================================
  // NORMAL MOVE
  // ==========================================

  if (
    gameState.currentPlayer !== playerIndex
  ) {

    showPopup("It is not your turn.");

    return;
  }

  console.log(
    "Requesting move plan..."
  );

  requestPendingRef.current = true;

  socket.emit("pickPit", {
    roomId: roomIdRef.current,
    pitIndex
  });

};

  // ==================================================
// TOGGLE NIRUTHU MODE
// ==================================================

const toggleNiruthu = () => {

  if (!gameState) return;

  if (gameState.phase !== "PLAYING") return;

  if (isAnimating || niruthuBusy) return;

  if (processingRef.current) return;

  if (requestPendingRef.current) return;


  // Cancel selection mode.
  if (niruthuMode) {

    setNiruthuMode(false);

    showPopup("Niruthu cancelled.");

    return;
  }


  // Check whether any eligible pits exist.
  if (ownFourShellPits.length === 0) {

    showPopup(
      "No eligible 4-shell pits on your side."
    );

    return;
  }

  setNiruthuMode(true);

  showPopup(
    `Niruthu activated! ${ownFourShellPits.length} eligible pit(s).`,
    2500
  );

};


  // ==================================================
  // CHAT
  // ==================================================

  const sendMessage = (event) => {

    event.preventDefault();

    const message = chatInput.trim();

    if (!message) return;

    socket.emit("chatMessage", {
      roomId: roomIdRef.current,
      message
    });

    setChatInput("");

  };


  const sendReaction = (message) => {

    socket.emit("chatMessage", {
      roomId: roomIdRef.current,
      message
    });

  };


  
  // ==================================================
  // TURN STATUS
  // ==================================================

  const isMyTurn =
    playerIndex !== null &&
    gameState !== null &&
    gameState.currentPlayer === playerIndex &&
    gameState.phase === "PLAYING" &&
    !isAnimating &&
    !processingRef.current;


  // ==================================================
  // ROOM FULL
  // ==================================================

  if (roomFull) {

    return (

      <div style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#21170e",
        color: "#ffe7a3",
        fontSize: 24
      }}>

        This room is full. Please try again later.

      </div>

    );

  }


  // ==================================================
  // JOINING
  // ==================================================

  if (playerIndex === null) {

    return (

      <div style={{
        width: "100vw",
        height: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#21170e",
        color: "#ffe7a3",
        fontSize: 20
      }}>

        Joining Pallanguzhi...

      </div>

    );

  }


  // ==================================================
  // MAIN UI
  // ==================================================

  return (

    <div style={{
      width: "100vw",
      height: "100vh",
      position: "relative",
      overflow: "hidden",
      background: "#21170e"
    }}>


      {/* ==========================================
          BACKGROUND MUSIC
      ========================================== */}

      <audio
        ref={bgmRef}
        src="/audio/bgm.mp3"
        loop
      />


     
{/* ==========================================
    CHAT PANEL
========================================== */}

{!chatMinimized ? (

  <div style={{

    position: "absolute",

    left: 12,
    top: 12,
    bottom: 12,

    width: 250,

    zIndex: 20,

    background: "rgba(30,20,12,0.95)",

    border: "1px solid #9b713b",

    borderRadius: 14,

    display: "flex",

    flexDirection: "column",

    padding: 12,

    color: "#ffe7a3"

  }}>

    {/* CHAT HEADER */}

    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      margin: "0 0 12px"
    }}>

      <h3 style={{
        margin: 0,
        fontSize: 17
      }}>

        🐚 Pallanguzhi Chat

      </h3>

      <button

        onClick={() => {
          chatMinimizedRef.current = true;
          setChatMinimized(true);
        }}

        title="Minimise chat"

        style={{

          background: "#6b4827",

          border: "1px solid #c99b4b",

          color: "#ffe7a3",

          borderRadius: 7,

          padding: "5px 9px",

          cursor: "pointer",

          fontSize: 16

        }}

      >

        −

      </button>

    </div>


    {/* CHAT MESSAGES */}

    <div style={{

      flex: 1,

      overflowY: "auto",

      display: "flex",

      flexDirection: "column",

      gap: 8

    }}>

      {messages.map((msg) => (

        <div
          key={msg.id}
          style={{

            padding: 9,

            borderRadius: 9,

            background:
              msg.player === playerIndex
                ? "rgba(179,129,56,0.35)"
                : "rgba(255,255,255,0.08)",

            overflowWrap: "anywhere"

          }}
        >

          <div style={{

            fontSize: 11,

            opacity: 0.7,

            marginBottom: 3

          }}>

            Player {msg.player + 1}

          </div>

          {msg.message}

        </div>

      ))}

    </div>


    {/* QUICK REACTIONS */}

    <div style={{

      display: "flex",

      flexWrap: "wrap",

      gap: 5,

      margin: "10px 0"

    }}>

      {[
        "Ada Paavi!",
        "Aiyoooo!",
        "Paandi!",
        "Super!",
        "😂",
        "👏"
      ].map((reaction) => (

        <button
          key={reaction}
          onClick={() => sendReaction(reaction)}
          style={{

            background: "#6b4827",

            border: "1px solid #c99b4b",

            color: "#ffe7a3",

            borderRadius: 7,

            padding: "5px 7px",

            cursor: "pointer",

            fontSize: 11

          }}
        >

          {reaction}

        </button>

      ))}

    </div>


    {/* CHAT INPUT */}

    <form
      onSubmit={sendMessage}
      style={{

        display: "flex",

        gap: 5

      }}
    >

      <input
        value={chatInput}
        onChange={(event) =>
          setChatInput(event.target.value)
        }
        placeholder="Say something..."
        maxLength={200}
        style={{

          flex: 1,

          minWidth: 0,

          padding: 9,

          borderRadius: 7,

          border: "1px solid #9b713b",

          background: "#24180e",

          color: "white"

        }}
      />

      <button
        type="submit"
        style={{

          background: "#b17b36",

          border: "none",

          borderRadius: 7,

          padding: "0 11px",

          cursor: "pointer"

        }}
      >

        ➤

      </button>

    </form>

  </div>

) : (

  /* MINIMISED CHAT BUTTON */

  <button

    onClick={() => {
      chatMinimizedRef.current = false;
      setChatMinimized(false);
      setUnreadMessages(0);
    }}

    title="Open chat"

    style={{

      position: "absolute",

      left: 20,

      bottom: 20,

      zIndex: 30,

      width: 58,

      height: 58,

      borderRadius: "50%",

      background: "#6b4827",

      border: "2px solid #c99b4b",

      color: "#ffe7a3",

      fontSize: 25,

      cursor: "pointer",

      boxShadow: "0 4px 15px rgba(0,0,0,0.5)"

    }}

  >

    💬

    {unreadMessages > 0 && (

      <span style={{

        position: "absolute",

        top: -5,

        right: -5,

        minWidth: 21,

        height: 21,

        padding: "0 4px",

        borderRadius: "50%",

        background: "#d94735",

        color: "white",

        fontSize: 11,

        fontWeight: "bold",

        display: "flex",

        alignItems: "center",

        justifyContent: "center",

        border: "2px solid #ffe7a3"

      }}>

        {unreadMessages > 99 ? "99+" : unreadMessages}

      </span>

    )}

  </button>

)}

      


      {/* ==========================================
          TURN STATUS
      ========================================== */}

      <div style={{

        position: "absolute",

        top: 18,

        left: "calc(50% + 125px)",

        transform: "translateX(-50%)",

        zIndex: 20,

        padding: "10px 22px",

        borderRadius: 12,

        background: "rgba(30,20,12,0.92)",

        border: "1px solid #c99b4b",

        color: "#ffe7a3",

        fontWeight: "bold",

        whiteSpace: "nowrap"

      }}>

        {!gameState || gameState.phase === "WAITING"
          ? "Waiting for opponent..."
          : isAnimating
            ? "🐚 Sowing..."
            : isMyTurn
              ? "✨ Your Turn"
              : "Opponent's Turn"}

      </div>

      {/* ==========================================
    NIRUTHU BUTTON
========================================== */}

<div
  style={{
    position: "absolute",
    top: 75,
    left: "calc(50% + 125px)",
    transform: "translateX(-50%)",
    zIndex: 25
  }}
>

  <button
    onClick={toggleNiruthu}
    disabled={
      !gameState ||
      gameState.phase !== "PLAYING" ||
      isAnimating ||
      niruthuBusy
    }
    style={{

      padding: "11px 24px",

      borderRadius: 10,

      background: niruthuMode
        ? "#286b49"
        : "#6b4827",

      border: "2px solid #c99b4b",

      color: "#ffe7a3",

      fontSize: 15,

      fontWeight: "bold",

      cursor:
        isAnimating || niruthuBusy
          ? "not-allowed"
          : "pointer",

      opacity:
        isAnimating || niruthuBusy
          ? 0.55
          : 1,

      boxShadow:
        niruthuMode
          ? "0 0 14px rgba(80,220,140,0.5)"
          : "none"

    }}
  >

    {niruthuMode
      ? "🐄 CANCEL NIRUTHU"
      : "🐄 NIRUTHU"}

  </button>

  {niruthuMode && (

    <div
      style={{
        marginTop: 7,
        padding: "7px 12px",
        background: "rgba(30,20,12,0.95)",
        border: "1px solid #65e6a5",
        borderRadius: 8,
        color: "#a8f5c8",
        fontSize: 12,
        textAlign: "center",
        whiteSpace: "nowrap"
      }}
    >

      Select a glowing green pit

      <br />

      {eligiblePits.length} eligible pit(s) remaining

    </div>

  )}

</div>

{/* ==========================================
    ANIMATION NARRATION
========================================== */}

{isAnimating && animationMessage && (

  <div
    style={{
      position: "absolute",
      top: 82,
      left: "calc(50% + 125px)",
      transform: "translateX(-50%)",

      zIndex: 25,

      padding: "14px 24px",

      minWidth: 300,
      textAlign: "center",

      background: "rgba(30, 20, 12, 0.95)",

      border: "2px solid #d6a64e",
      borderRadius: 12,

      color: "#ffe7a3",

      fontSize: 19,
      fontWeight: "bold",

      boxShadow: "0 5px 20px rgba(0,0,0,0.5)",

      pointerEvents: "none"
    }}
  >

    🐚 {animationMessage}

  </div>

)}

      {/* ==========================================
          TURN POPUP
      ========================================== */}

      {turnPopup && (

        <div style={{

          position: "absolute",

          top: "42%",

          left: "calc(50% + 125px)",

          transform: "translate(-50%, -50%)",

          padding: "18px 35px",

          background: "rgba(0,0,0,0.85)",

          color: "gold",

          fontSize: 23,

          fontWeight: "bold",

          borderRadius: 12,

          zIndex: 30,

          whiteSpace: "nowrap"

        }}>

          {turnPopup}

        </div>

      )}


      {/* ==========================================
          SOUND CONTROLS
      ========================================== */}

      <div style={{

        position: "absolute",

        right: 20,

        top: 20,

        zIndex: 30,

        display: "flex",

        alignItems: "center",

        gap: 10,

        background: "rgba(30,20,12,0.9)",

        padding: 10,

        borderRadius: 10,

        border: "1px solid #9b713b"

      }}>

        <button
          onClick={toggleBGM}
          style={{

            padding: "9px 13px",

            borderRadius: 8,

            background: "#5b3b20",

            border: "1px solid #c99b4b",

            color: "#ffe7a3",

            cursor: "pointer"

          }}
        >

          {bgmEnabled ? "🔊 Music On" : "🔇 Music Off"}

        </button>


        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={bgmVolume}
          onChange={(event) =>
            setBgmVolume(Number(event.target.value))
          }
          style={{
            width: 75,
            cursor: "pointer"
          }}
          title="Music volume"
        />

      </div>


      {/* ==========================================
          GAME CANVAS
      ========================================== */}

      <div style={{

        position: "absolute",

        left: 0,

        right: 0,

        top: 0,

        bottom: 0

      }}>

        <Canvas
          shadows
          camera={{

            position:
              playerIndex === 0
                ? [-9.5, 7.5, -22.5]
                : [-13.5, 7, 11.5],

            fov: 45

          }}
        >

          <Physics>


            {/* ANIMATED SHELLS */}

            {sfxQueue.map((effect) => (

              <AnimatedShell
                key={effect.id}
                effect={effect}
              />

            ))}


            {/* LIGHTING */}

            <ambientLight intensity={0.6} />

            <directionalLight
              position={[8, 10, 6]}
              intensity={3}
            />

            <directionalLight
              position={[-6, 5, -5]}
              intensity={0.8}
            />


            {/* ENVIRONMENT */}

            <Room storage={gameState?.storage} />


            {/* BOARD */}

        <Board
  boardState={displayBoard ?? gameState?.board}
  onPitClick={handlePitClick}
  eligiblePits={eligiblePits}
/>


            <OrbitControls />

          </Physics>

        </Canvas>

      </div>

    </div>

  );

}
