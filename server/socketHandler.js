

import {
  createMovePlan
} from "./movePlanner.js";

import {
  createRoom,
  getRoom,
  roomExists,
  removePlayer,
  rooms
} from "./roomManager.js";

export default function socketHandler(io) {

  io.on("connection", (socket) => {

    console.log("Connected:", socket.id);


    // ==================================================
    // JOIN ROOM
    // ==================================================

    // ==================================================
// AUTOMATIC MATCHMAKING
// ==================================================

socket.on("findRoom", () => {

  // Prevent the same socket from joining twice.
  if (socket.data.roomId) {

    const existingRoom = getRoom(socket.data.roomId);

    if (existingRoom) {
      socket.emit("joinedRoom", {
        roomId: existingRoom.id,
        playerIndex: existingRoom.players.indexOf(socket.id)
      });
    }

    return;
  }

  let room = null;

  // Find an existing room waiting for its second player.
  for (const [roomId, existingRoom] of rooms.entries()) {

    if (
      existingRoom.players.length === 1 &&
      existingRoom.state.phase === "WAITING"
    ) {
      room = existingRoom;
      break;
    }

  }

  // No waiting room? Create a new one.
  if (!room) {

    const roomId = `room-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

    room = createRoom(roomId);

    console.log("Created new room:", roomId);

  }

  const roomId = room.id;

  const playerIndex = room.players.length;

  room.players.push(socket.id);

  room.state.players = [...room.players];

  socket.join(roomId);

  socket.data.roomId = roomId;

  socket.emit("joinedRoom", {
    roomId,
    playerIndex
  });

  console.log(
    `${socket.id} joined ${roomId} as Player ${playerIndex + 1}`
  );

  // Start when two players have joined.
  if (room.players.length === 2) {

    room.state.phase = "PLAYING";

    room.state.currentPlayer =
      Math.floor(Math.random() * 2);

    console.log(
      `Game starting in ${roomId}. Player ${room.state.currentPlayer + 1} goes first.`
    );

    io.to(roomId).emit(
      "gameStarted",
      room.state
    );

    io.to(roomId).emit(
      "turnChanged",
      {
        currentPlayer: room.state.currentPlayer
      }
    );

  }

});


    // ==================================================
    // PLAYER SELECTS STARTING PIT
    // ==================================================

    socket.on(
      "pickPit",
      ({ roomId, pitIndex }) => {

        const room = getRoom(roomId);

        if (!room) return;

        const playerIndex =
          room.players.indexOf(socket.id);

        // Must belong to this room.
        if (playerIndex === -1) return;

        // Game must be active.
        if (room.state.phase !== "PLAYING") return;

        // Only the current player may initiate a move.
        if (
          playerIndex !== room.state.currentPlayer
        ) {

          socket.emit("invalidMove", {
            message: "It is not your turn."
          });

          return;
        }

        // Do not allow another move during animation.
        if (room.pendingPlan) {

          socket.emit("invalidMove", {
            message: "A move is already in progress."
          });

          return;
        }

        // Validate pit index.
        if (
          !Number.isInteger(pitIndex) ||
          pitIndex < 0 ||
          pitIndex > 13
        ) {

          socket.emit("invalidMove", {
            message: "Invalid pit."
          });

          return;
        }

        const plan = createMovePlan(
          room.state,
          pitIndex
        );

        if (!plan) {

          socket.emit("invalidMove", {
            message: "Invalid starting pit."
          });

          return;
        }

        // Generate a unique ID for this move.
        const moveId =
          `${socket.id}-${Date.now()}`;

        // Save the plan on the server.
        room.pendingPlan = plan;
        room.pendingPlayerId = socket.id;
        room.pendingMoveId = moveId;

        // Prevent another move while animations play.
        room.state.phase = "ANIMATING";

        console.log(
          `Player ${playerIndex + 1} started a move at pit ${pitIndex}`
        );

        // Both players receive the same animation plan.
        io.to(roomId).emit("movePlan", {
          ...plan,
          moveId
        });

      }
    );


    // ==================================================
    // MOVE FINISHED
    // ==================================================

    socket.on(
      "moveComplete",
      ({ roomId, moveId }) => {

        const room = getRoom(roomId);

        if (!room) return;

        // A move must actually be in progress.
        if (!room.pendingPlan) return;

        // Only the player who initiated the move
        // may confirm its completion.
        if (
          socket.id !== room.pendingPlayerId
        ) {

          console.log(
            "Rejected unauthorised move completion:",
            socket.id
          );

          return;
        }

        // Reject stale completion messages.
        if (
          moveId !== room.pendingMoveId
        ) return;

        const plan = room.pendingPlan;

        const before = getTotalShells(room.state);

const afterBoard = plan.finalBoard.reduce(
  (sum, count) => sum + count,
  0
);

const afterStorage =
  Number(plan.finalStorage?.player1 ?? 0) +
  Number(plan.finalStorage?.player2 ?? 0);

console.log("========== SHELL AUDIT ==========");
console.log("Before move:", before);
console.log("After move:", {
  boardTotal: afterBoard,
  storageTotal: afterStorage,
  total: afterBoard + afterStorage
});
console.log("==================================");

if (before.total !== afterBoard + afterStorage) {
  console.error("SHELL CONSERVATION VIOLATION!");
}

// Commit the server-generated board.
room.state.board = [
  ...plan.finalBoard
];

// Commit updated storage totals.
room.state.storage = {
  ...plan.finalStorage
};

room.state.currentPlayer =
  1 - room.state.currentPlayer;

        room.state.phase = "PLAYING";

        console.log(
          `Move complete. Next player: ${room.state.currentPlayer + 1}`
        );

        room.pendingPlan = null;
        room.pendingPlayerId = null;
        room.pendingMoveId = null;

        io.to(roomId).emit(
          "stateUpdated",
          room.state
        );

        io.to(roomId).emit(
          "turnChanged",
          {
            currentPlayer:
              room.state.currentPlayer
          }
        );

      }
    );


    // ==================================================
    // CHAT
    // ==================================================

    socket.on(
      "chatMessage",
      ({ roomId, message }) => {

        const room = getRoom(roomId);

        if (!room) return;

        const playerIndex =
          room.players.indexOf(socket.id);

        if (playerIndex === -1) return;

        if (typeof message !== "string") return;

        const cleanMessage =
          message.trim().slice(0, 200);

        if (!cleanMessage) return;

        io.to(roomId).emit(
          "chatMessage",
          {
            player: playerIndex,
            message: cleanMessage
          }
        );

      }
    );


    // ==================================================
    // DISCONNECT
    // ==================================================

    socket.on("disconnect", () => {

      console.log("Disconnected:", socket.id);

      const roomId = socket.data.roomId;

      if (!roomId) return;

      const result = removePlayer(
        roomId,
        socket.id
      );

      if (!result) return;

      if (result.room) {

        io.to(roomId).emit(
          "playerLeft",
          {
            remainingPlayers:
              result.remainingPlayers
          }
        );

      }

      console.log(
        `Player left room ${roomId}`
      );

    });

  });

}

function getTotalShells(state) {
  const boardTotal = state.board.reduce(
    (sum, count) => sum + count,
    0
  );

  const storageTotal =
    Number(state.storage?.player1 ?? 0) +
    Number(state.storage?.player2 ?? 0);

  return {
    boardTotal,
    storageTotal,
    total: boardTotal + storageTotal
  };
}