import { useState } from "react";

import { fetchPosition } from "@/api/server";
import { useServerAnswer } from "@/api/useServerAnswer";
import type { Position } from "@/game/position";
import { referenceKey, type GameRecord, type PositionReference } from "@/game/session";

export interface ShownPosition {
  readonly key: string;
  readonly reference: PositionReference;
  readonly record: GameRecord;
  readonly position: Position;
}

export interface PositionAnswer {
  readonly shown: ShownPosition | null;
  readonly isSettled: boolean;
  readonly isUnreachable: boolean;
  readonly isRefused: boolean;
}

export type PositionReader = (record: GameRecord, signal: AbortSignal) => Promise<Position>;

export function createPositionReader(): PositionReader {
  const known = new Map<string, Position>();
  return async (record, signal) => {
    const key = JSON.stringify(record);
    const position = known.get(key) ?? (await fetchPosition(record, signal));
    known.set(key, position);
    return position;
  };
}

export function useShownPosition(
  readPosition: PositionReader,
  reference: PositionReference,
  record: GameRecord,
): PositionAnswer {
  const key = referenceKey(reference);
  const answer = useServerAnswer({ key, ask: (signal) => readPosition(record, signal) });
  const [shown, setShown] = useState<ShownPosition | null>(null);
  if (answer.status === "answered" && shown?.key !== key) {
    setShown({ key, reference, record, position: answer.value });
  }
  return {
    shown,
    isSettled: shown?.key === key,
    isUnreachable: answer.status === "unreachable",
    isRefused: answer.status === "refused",
  };
}

export function usePositionAfter(
  readPosition: PositionReader,
  shown: ShownPosition | null,
  notation: string | null,
): Position | null {
  const question =
    shown === null || notation === null
      ? null
      : {
          key: `${shown.key}+${notation}`,
          ask: (signal: AbortSignal) =>
            readPosition({ ...shown.record, moves: [...shown.record.moves, notation] }, signal),
        };
  const answer = useServerAnswer(question);
  return answer.status === "answered" ? answer.value : null;
}
