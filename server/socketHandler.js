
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
    // AUTOMATIC MATCHMAKING
    // ==================================================

    socket.on("findRoom", () => {

      // Prevent the same socket from joining twice.
      if (socket.data.roomId) {

        const existingRoom =
          getRoom(socket.data.roomId);

        if (existingRoom) {
          socket.emit("joinedRoom", {
            roomId: existingRoom.id,
            playerIndex:
              existingRoom.players.indexOf(socket.id)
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

        const roomId =
          `room-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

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

        if (playerIndex === -1) return;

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

        // Do not allow another action during an animation.
        if (
          room.pendingPlan ||
          room.pendingNiruthu
        ) {

          socket.emit("invalidMove", {
            message: "An action is already in progress."
          });

          return;
        }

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

        const moveId =
          `${socket.id}-${Date.now()}`;

        room.pendingPlan = plan;
        room.pendingPlayerId = socket.id;
        room.pendingMoveId = moveId;

        room.state.phase = "ANIMATING";

        console.log(
          `Player ${playerIndex + 1} started a move at pit ${pitIndex}`
        );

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

        if (!room.pendingPlan) return;

        if (
          socket.id !== room.pendingPlayerId
        ) {

          console.log(
            "Rejected unauthorised move completion:",
            socket.id
          );

          return;
        }

        if (
          moveId !== room.pendingMoveId
        ) return;

        const plan = room.pendingPlan;

        const before =
          getTotalShells(room.state);

        const afterBoard =
          plan.finalBoard.reduce(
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

        if (
          before.total !== afterBoard + afterStorage
        ) {
          console.error(
            "SHELL CONSERVATION VIOLATION!"
          );
        }

        room.state.board = [
          ...plan.finalBoard
        ];

        room.state.storage = {
          ...plan.finalStorage
        };

        room.state.currentPlayer =
          1 - room.state.currentPlayer;

        room.state.phase = "PLAYING";

        room.pendingPlan = null;
        room.pendingPlayerId = null;
        room.pendingMoveId = null;

        console.log(
          `Move complete. Next player: ${room.state.currentPlayer + 1}`
        );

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
    // NIRUTHU - REQUEST CAPTURE
    // ==================================================

    socket.on(
      "niruthu",
      ({ roomId, pitIndex }) => {

        const room = getRoom(roomId);

        if (!room) return;

        const playerIndex =
          room.players.indexOf(socket.id);

        if (playerIndex === -1) return;

        // Niruthu is only available between actions.
        if (room.state.phase !== "PLAYING") {

          socket.emit("niruthuError", {
            message: "Wait until the current animation finishes."
          });

          return;
        }

        if (
          room.pendingPlan ||
          room.pendingNiruthu
        ) {

          socket.emit("niruthuError", {
            message: "Another action is already in progress."
          });

          return;
        }

        // Validate pit index.
        if (
          !Number.isInteger(pitIndex) ||
          pitIndex < 0 ||
          pitIndex > 13
        ) {

          socket.emit("niruthuError", {
            message: "Invalid pit."
          });

          return;
        }

        // Validate that the pit belongs to this player.
        const playerStart =
          playerIndex === 0 ? 0 : 7;

        const playerEnd =
          playerIndex === 0 ? 6 : 13;

        if (
          pitIndex < playerStart ||
          pitIndex > playerEnd
        ) {

          socket.emit("niruthuError", {
            message: "You can only collect from your own side."
          });

          return;
        }

        // Exactly four shells are required.
        if (room.state.board[pitIndex] !== 4) {

          socket.emit("niruthuError", {
            message: "Niruthu can only be used on a pit containing exactly 4 shells."
          });

          return;
        }

        const moveId =
          `niruthu-${socket.id}-${Date.now()}`;

        room.pendingNiruthu = {
          pitIndex,
          playerIndex,
          playerId: socket.id,
          moveId,
          count: 4
        };

        // Lock the board during the capture animation.
        room.state.phase = "NIRUTHU_ANIMATING";

        console.log(
          `Player ${playerIndex + 1} initiated Niruthu at pit ${pitIndex}`
        );

        // Both clients animate the capture.
        io.to(roomId).emit("niruthuPlan", {
          pitIndex,
          playerIndex,
          count: 4,
          moveId
        });

      }
    );


    // ==================================================
    // NIRUTHU - CAPTURE ANIMATION FINISHED
    // ==================================================

    socket.on(
      "niruthuComplete",
      ({ roomId, moveId }) => {

        const room = getRoom(roomId);

        if (!room) return;

        const pending =
          room.pendingNiruthu;

        if (!pending) return;

        // Only the player who initiated the capture
        // may confirm its completion.
        if (
          socket.id !== pending.playerId
        ) {

          console.log(
            "Rejected unauthorised Niruthu completion:",
            socket.id
          );

          return;
        }

        // Reject stale completion messages.
        if (
          moveId !== pending.moveId
        ) return;

        if (
          room.state.phase !== "NIRUTHU_ANIMATING"
        ) return;

        const {
          pitIndex,
          playerIndex,
          count
        } = pending;

        // Revalidate before committing.
        if (
          room.state.board[pitIndex] !== 4
        ) {

          console.error(
            "Niruthu board validation failed."
          );

          room.pendingNiruthu = null;
          room.state.phase = "PLAYING";

          socket.emit("niruthuError", {
            message: "The pit state changed. Please try again."
          });

          return;
        }

        const before =
          getTotalShells(room.state);

        // Remove four shells from the selected pit.
        room.state.board = [
          ...room.state.board
        ];

        room.state.board[pitIndex] -= count;

        // Add the shells to the correct player's storage.
        room.state.storage = {
          player1:
            Number(room.state.storage?.player1 ?? 0),

          player2:
            Number(room.state.storage?.player2 ?? 0)
        };

        if (playerIndex === 0) {
          room.state.storage.player1 += count;
        } else {
          room.state.storage.player2 += count;
        }

        const after =
          getTotalShells(room.state);

        console.log("========== NIRUTHU AUDIT ==========");
        console.log("Before:", before);
        console.log("After:", after);
        console.log("===================================");

        if (before.total !== after.total) {
          console.error(
            "NIRUTHU SHELL CONSERVATION VIOLATION!"
          );
        }

        // Current player is deliberately unchanged.
        room.pendingNiruthu = null;

        room.state.phase = "PLAYING";

        console.log(
          `Player ${playerIndex + 1} collected 4 shells from pit ${pitIndex}.`
        );

        io.to(roomId).emit(
          "niruthuUpdated",
          room.state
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

  const boardTotal =
    state.board.reduce(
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
