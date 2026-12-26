import { startingSquares } from "@/game/configuration";
import { readMove, type Square } from "@/game/notation";
import { playerWhoMadeMove, type PerPlayer, type Player } from "@/game/player";
import type { GameRecord } from "@/game/session";

export function pawnTracks({ configuration, moves }: GameRecord): PerPlayer<readonly Square[]> {
  const [first, second] = startingSquares(configuration);
  const tracks: PerPlayer<Square[]> = [[first], [second]];
  moves.forEach((notation, index) => {
    const move = readMove(notation);
    if (move.kind === "pawn") tracks[playerWhoMadeMove(index + 1)].push(move.target);
  });
  return tracks;
}

export interface LastMove {
  readonly player: Player;
  readonly notation: string;
}

export function lastMoveOf({ moves }: GameRecord): LastMove | null {
  const notation = moves.at(-1);
  return notation === undefined ? null : { player: playerWhoMadeMove(moves.length), notation };
}
