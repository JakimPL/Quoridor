import { readMove, type Move, type Square } from "@/game/notation";

export interface Hint {
  readonly move: string;
  readonly area: readonly Square[];
}

export type HintStage = "kind" | "area" | "move";

const WALL_STAGES: readonly HintStage[] = ["kind", "area", "move"];
const PAWN_STAGES: readonly HintStage[] = ["kind", "move"];

export function hintKind(hint: Hint): Move["kind"] {
  return readMove(hint.move).kind;
}

export function hintStages(hint: Hint): readonly HintStage[] {
  return hintKind(hint) === "wall" ? WALL_STAGES : PAWN_STAGES;
}
