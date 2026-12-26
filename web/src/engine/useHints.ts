import { fetchHint } from "@/api/server";
import { useServerAnswer, type Question, type ServerAnswer } from "@/api/useServerAnswer";
import { hintStages, type Hint, type HintStage } from "@/engine/hint";
import type { ShownPosition } from "@/game/useShownPosition";
import { useStateFor } from "@/shared/useStateFor";

export interface Hints {
  readonly hint: Hint | null;
  readonly stage: HintStage | null;
  readonly isWaiting: boolean;
  readonly isUnreachable: boolean;
  readonly canReveal: boolean;
  readonly revealNext: () => void;
}

export function useHints(shown: ShownPosition | null, isOffered: boolean): Hints {
  const key = shown?.key ?? "";
  const [revealed, setRevealed] = useStateFor(key, 0);
  const answer = useServerAnswer(shown !== null && isOffered && revealed > 0 ? askForHint(shown) : null);
  return {
    ...describeProgress(answer, revealed),
    isUnreachable: answer.status === "unreachable",
    canReveal: isOffered && canRevealMore(answer, revealed),
    revealNext: () => {
      setRevealed(revealed + 1);
    },
  };
}

function askForHint({ key, record }: ShownPosition): Question<Hint> {
  return { key, ask: (signal) => fetchHint(record, signal) };
}

function describeProgress(answer: ServerAnswer<Hint>, revealed: number): Pick<Hints, "hint" | "stage" | "isWaiting"> {
  if (answer.status !== "answered") return { hint: null, stage: null, isWaiting: answer.status === "waiting" };
  return { hint: answer.value, stage: hintStages(answer.value)[revealed - 1] ?? null, isWaiting: false };
}

function canRevealMore(answer: ServerAnswer<Hint>, revealed: number): boolean {
  if (answer.status === "answered") return revealed < hintStages(answer.value).length;
  return answer.status === "idle";
}
