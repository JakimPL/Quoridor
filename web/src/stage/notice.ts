import type { PinnedWall } from "@/board/previews";
import type { Hint, HintStage } from "@/engine/hint";
import type { Hints } from "@/engine/useHints";
import type { Outcome } from "@/game/position";
import type { ShownPosition } from "@/game/useShownPosition";
import type { RefusalNotice } from "@/stage/useRefusalNotice";

export type DecidedOutcome = Exclude<Outcome, { kind: "ongoing" }>;

export interface GameResult {
  readonly outcome: DecidedOutcome;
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

export function findResult({ position: { outcome }, record }: ShownPosition): GameResult | null {
  return outcome.kind === "ongoing" ? null : { outcome, rounds: Math.ceil(record.moves.length / 2) };
}

function hintNotice({ hint, stage, isWaiting }: Hints): StripNotice {
  if (isWaiting) return { kind: "hint-coming" };
  return hint === null || stage === null ? { kind: "none" } : { kind: "hint", hint, stage };
}
