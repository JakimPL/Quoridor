import { parseMove, type Square, type Wall } from "@/game/notation";
import { FIRST_PLAYER, type PerPlayer, type Player } from "@/game/player";

export interface PlayerStatus {
  readonly pawn: Square;
  readonly wallsLeft: number;
  readonly stepsToGoal: number;
  readonly route: readonly Square[];
}

export type Outcome =
  | { readonly kind: "ongoing" }
  | { readonly kind: "won"; readonly winner: Player }
  | { readonly kind: "drawn"; readonly reason: DrawReason };

export type DecidedOutcome = Exclude<Outcome, { kind: "ongoing" }>;

export type DrawReason = "repetition" | "move-limit";

export type Refusal =
  | { readonly reason: "no-walls-left" | "overlaps" | "crosses" }
  | { readonly reason: "closes-route"; readonly player: Player };

export interface Position {
  readonly players: PerPlayer<PlayerStatus>;
  readonly walls: readonly Wall[];
  readonly sideToMove: Player;
  readonly outcome: Outcome;
  readonly legalMoves: ReadonlySet<string>;
  readonly refusedWalls: ReadonlyMap<string, Refusal>;
}

export type MoveVerdict =
  | { readonly kind: "legal" }
  | { readonly kind: "refused-wall"; readonly refusal: Refusal }
  | { readonly kind: "off-board-wall" }
  | { readonly kind: "unreachable-square" }
  | { readonly kind: "unreadable" };

export type RefusedVerdict = Exclude<MoveVerdict, { kind: "legal" }>;

export function isOngoing(position: Position): boolean {
  return position.outcome.kind === "ongoing";
}

export function judgeMove(position: Position, notation: string): MoveVerdict {
  if (position.legalMoves.has(notation)) return { kind: "legal" };
  const refusal = position.refusedWalls.get(notation);
  if (refusal !== undefined) return { kind: "refused-wall", refusal };
  const move = parseMove(notation);
  if (move === null) return { kind: "unreadable" };
  return move.kind === "wall" ? { kind: "off-board-wall" } : { kind: "unreachable-square" };
}

export function decidedChances(outcome: Outcome): PerPlayer<number> | null {
  switch (outcome.kind) {
    case "ongoing":
      return null;
    case "won":
      return outcome.winner === FIRST_PLAYER ? [1, 0] : [0, 1];
    case "drawn":
      return [0.5, 0.5];
  }
}

export function litPlayer({ outcome, sideToMove }: Position): Player | null {
  switch (outcome.kind) {
    case "ongoing":
      return sideToMove;
    case "won":
      return outcome.winner;
    case "drawn":
      return null;
  }
}
