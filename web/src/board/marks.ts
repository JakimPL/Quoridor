import type { EngineLine } from "@/engine/report";
import type { Hint, HintStage } from "@/engine/hint";
import type { Position } from "@/game/position";

export type EngineMarks =
  | { readonly kind: "candidates"; readonly lines: readonly EngineLine[]; readonly focusedRank: number | null }
  | { readonly kind: "continuation"; readonly moves: readonly string[] };

export interface PreviewedMove {
  readonly notation: string;
  readonly isLegal: boolean;
  readonly isPinned: boolean;
}

export interface RevealedHint {
  readonly hint: Hint;
  readonly stage: HintStage;
}

export interface BoardMarks {
  readonly engine: EngineMarks | null;
  readonly routes: Position | null;
  readonly hint: RevealedHint | null;
  readonly previews: readonly PreviewedMove[];
  readonly showsTargets: boolean;
}
