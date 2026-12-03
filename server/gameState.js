
export function createInitialState() {
  return {
    board: Array(14).fill(5),

    storage: {
      player1: 0,
      player2: 0
    },

    currentPlayer: 0,
    phase: "WAITING",
    selectedPit: null,
    hand: [],
    players: [],
    winner: null,
    round: 1
  };
}
