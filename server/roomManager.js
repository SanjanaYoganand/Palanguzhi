
import { createInitialState } from "./gameState.js";

export const rooms = new Map();

export function createRoom(roomId) {
  const room = {
    id: roomId,

    state: createInitialState(),

    players: [],

    pendingPlan: null,
    pendingPlayerId: null,
    pendingMoveId: null
  };

  // Keep the player list synchronised.
  room.state.players = [];

  rooms.set(roomId, room);

  return room;
}

export function getRoom(roomId) {
  return rooms.get(roomId);
}

export function roomExists(roomId) {
  return rooms.has(roomId);
}

export function removePlayer(roomId, socketId) {
  const room = getRoom(roomId);

  if (!room) return null;

  const playerIndex = room.players.indexOf(socketId);

  if (playerIndex === -1) return null;

  room.players.splice(playerIndex, 1);

  room.state.players = [...room.players];

  // Cancel any unfinished move.
  room.pendingPlan = null;
  room.pendingPlayerId = null;
  room.pendingMoveId = null;

  if (room.players.length === 0) {
    rooms.delete(roomId);

    return {
      room: null,
      playerIndex,
      remainingPlayers: 0
    };
  }

  // The remaining player waits for a new opponent.
  room.state.phase = "WAITING";
  room.state.currentPlayer = 0;

  return {
    room,
    playerIndex,
    remainingPlayers: room.players.length
  };
}
