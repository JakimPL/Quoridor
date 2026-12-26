import type { PinnedWall } from "@/board/previews";
import type { Hint, HintStage } from "@/engine/hint";
import type { Hints } from "@/engine/useHints";
import type { Player } from "@/game/player";
import type { DecidedOutcome } from "@/game/position";
import type { PlayMode } from "@/game/session";
import type { ShownPosition } from "@/game/useShownPosition";
import type { RefusalNotice } from "@/stage/useRefusalNotice";

export interface GameResult {
  readonly outcome: DecidedOutcome;
  readonly humanSide: Player | null;
  readonly rounds: number;
}

export type StripNotice =
  | { readonly kind: "connection-lost" }
  | { readonly kind: "broken-game" }
  | { readonly kind: "pinned-wall"; readonly wall: PinnedWall }
  | { readonly kind: "refusal"; readonly refusal: RefusalNotice }
  | { readonly kind: "result"; readonly result: GameResult }
  | { readonly kind: "hint"; readonly hint: Hint; readonly stage: HintStage }
  | { readonly kind: "hint-coming" }
  | { readonly kind: "none" };

export interface NoticeSources {
  readonly isConnectionLost: boolean;
  readonly isGameBroken: boolean;
  readonly pinned: PinnedWall | null;
  readonly refusal: RefusalNotice | null;
  readonly result: GameResult | null;
  readonly hints: Hints;
}

export function chooseNotice(sources: NoticeSources): StripNotice {
  const { isConnectionLost, isGameBroken, pinned, refusal, result, hints } = sources;
  if (isConnectionLost) return { kind: "connection-lost" };
  if (isGameBroken) return { kind: "broken-game" };
  if (pinned !== null) return { kind: "pinned-wall", wall: pinned };
  if (refusal !== null) return { kind: "refusal", refusal };
  if (result !== null) return { kind: "result", result };
  return hintNotice(hints);
}

export function findResult({ position: { outcome }, record }: ShownPosition, mode: PlayMode): GameResult | null {
  if (outcome.kind === "ongoing") return null;
  return {
    outcome,
    humanSide: mode.kind === "computer" ? mode.humanSide : null,
    rounds: Math.ceil(record.moves.length / 2),
  };
}

function hintNotice({ hint, stage, isWaiting }: Hints): StripNotice {
  if (isWaiting) return { kind: "hint-coming" };
  return hint === null || stage === null ? { kind: "none" } : { kind: "hint", hint, stage };
}
