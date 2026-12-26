import type { GameTable } from "@/stage/useGameTable";
import { hintKind } from "@/engine/hint";
import { messages } from "@/messages";

export function describeMoment({ shown, hints, isComputerThinking }: GameTable): string {
  if (shown === null) return "";
  const { outcome, sideToMove } = shown.position;
  if (outcome.kind !== "ongoing") return messages.result(outcome, null);
  if (hints.hint !== null && hints.stage !== null) {
    const kind = hintKind(hints.hint);
    return hints.stage === "move" ? messages.hintMove[kind](hints.hint.move) : messages.hintKind[kind];
  }
  return isComputerThinking ? messages.computerThinks(sideToMove) : messages.turnOf(sideToMove);
}
