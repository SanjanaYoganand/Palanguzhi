export function performMove(state, startPit) {

  const board = [...state.board];

  const player = state.currentPlayer;

  const storage = {
  player1: state.storage?.player1 ?? 0,
  player2: state.storage?.player2 ?? 0
};

  /*
   * PLAYER SIDES
   *
   * Player 0 -> pits 0-6
   * Player 1 -> pits 7-13
   */

  const playerStart =
    player === 0 ? 0 : 7;

  const playerEnd =
    player === 0 ? 6 : 13;

  /*
   * Make sure the selected pit
   * actually belongs to the player.
   */

  if (
    startPit < playerStart ||
    startPit > playerEnd
  ) {
    return null;
  }

  /*
   * Cannot start from an empty pit.
   */

  if (board[startPit] <= 0) {
    return null;
  }

  /*
   * ----------------------------------------
   * INITIAL PICKUP
   * ----------------------------------------
   */

  let hand = board[startPit];

  board[startPit] = 0;

  let current = startPit;

  const steps = [];
  const actions = [];

  /*
   * The first action tells the client
   * to visually pick up the starting pit.
   */

  actions.push({
    type: "pick",
    pit: startPit,
    count: hand
  });


  /*
   * ----------------------------------------
   * CONTINUOUS SOWING
   * ----------------------------------------
   *
   * 1. Move anticlockwise.
   * 2. Drop one counter into every next pit.
   * 3. When the hand becomes empty:
   *
   *      next pit non-empty
   *          -> pick it up
   *          -> continue sowing
   *
   *      next pit empty
   *          -> check pit after it
   *          -> capture that pit if non-empty
   *          -> otherwise turn ends
   */

  while (true) {

    /*
     * --------------------------------------
     * DROP CURRENT HAND
     * --------------------------------------
     */

    while (hand > 0) {

      current =
        (current + 1) % 14;

      board[current] += 1;

      hand--;

      steps.push(current);

      actions.push({
        type: "drop",
        pit: current
      });
    }

    /*
     * --------------------------------------
     * HAND IS NOW EMPTY
     * --------------------------------------
     */

    const nextPit =
      (current + 1) % 14;

    /*
     * --------------------------------------
     * CONTINUE SOWING
     * --------------------------------------
     *
     * If the next pit contains counters,
     * pick ALL of them up.
     */

    if (board[nextPit] > 0) {

      hand =
        board[nextPit];

      board[nextPit] = 0;

      current =
        nextPit;

      actions.push({
        type: "pick",
        pit: nextPit,
        count: hand
      });

      continue;
    }

    /*
     * --------------------------------------
     * EMPTY PIT FOUND
     * --------------------------------------
     *
     * The next pit is empty.
     *
     * The pit AFTER that is the
     * Paandi capture pit.
     */

    const capturePit =
      (nextPit + 1) % 14;

    /*
     * --------------------------------------
     * PAANDI
     * --------------------------------------
     */

    if (board[capturePit] > 0) {

      const captured =
        board[capturePit];

      board[capturePit] = 0;

      actions.push({
        type: "paandi",
        pit: capturePit,
        player,
        count: captured
      });

      actions.push({
        type: "storage",
        player,
        fromPit: capturePit,
        count: captured
      });

      if (player === 0) {
  storage.player1 += captured;
} else {
  storage.player2 += captured;
}
    }

    /*
     * Whether we captured something
     * or got nothing, the turn is over.
     */

    actions.push({
      type: "turnEnd",
      pit: nextPit
    });

    break;
  }

  /*
   * ----------------------------------------
   * RETURN COMPLETE MOVE PLAN
   * ----------------------------------------
   */

return {
  startPit,

  steps,

  actions,

  finalBoard: board,

  finalStorage: storage,

  player,

  nextPlayer:
    player === 0
      ? 1
      : 0
};
}