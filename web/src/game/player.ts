export type Player = 0 | 1;
export type PerPlayer<Value> = readonly [Value, Value];

export const FIRST_PLAYER: Player = 0;
export const SECOND_PLAYER: Player = 1;
export const PLAYERS: PerPlayer<Player> = [FIRST_PLAYER, SECOND_PLAYER];

export function opponentOf(player: Player): Player {
  return player === FIRST_PLAYER ? SECOND_PLAYER : FIRST_PLAYER;
}

export function playerToMoveAfter(moveCount: number): Player {
  return moveCount % 2 === 0 ? FIRST_PLAYER : SECOND_PLAYER;
}

export function playerWhoMadeMove(moveNumber: number): Player {
  return playerToMoveAfter(moveNumber - 1);
}
