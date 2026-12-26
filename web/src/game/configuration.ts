import type { Square } from "@/game/notation";
import { FIRST_PLAYER, type PerPlayer, type Player } from "@/game/player";

export interface GameConfiguration {
  readonly width: number;
  readonly height: number;
  readonly wallsPerPlayer: number;
  readonly wallLength: number;
  readonly repetitionLimit: number | null;
  readonly moveLimit: number | null;
}

export const STANDARD_CONFIGURATION: GameConfiguration = {
  width: 9,
  height: 9,
  wallsPerPlayer: 10,
  wallLength: 2,
  repetitionLimit: 3,
  moveLimit: 200,
};

export function startingSquares({ width, height }: GameConfiguration): PerPlayer<Square> {
  const column = Math.floor(width / 2);
  return [
    { column, row: 0 },
    { column, row: height - 1 },
  ];
}

export function goalRow({ height }: GameConfiguration, player: Player): number {
  return player === FIRST_PLAYER ? height - 1 : 0;
}
