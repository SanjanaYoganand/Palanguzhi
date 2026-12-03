import { performMove } from "./gameLogic.js";

export function createMovePlan(state, startPit) {

  const player = state.currentPlayer;

  const playerStart =
    player === 0 ? 0 : 7;

  const playerEnd =
    player === 0 ? 6 : 13;

  // Only allow player to choose
  // their own side.

  if (
    startPit < playerStart ||
    startPit > playerEnd
  ) {
    return null;
  }

  if (state.board[startPit] <= 0) {
    return null;
  }

  return performMove(
    state,
    startPit
  );
}