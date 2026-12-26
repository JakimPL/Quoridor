import { useEffect, type Dispatch } from "react";

import { fetchComputerMove } from "@/api/server";
import { useServerAnswer, type Question } from "@/api/useServerAnswer";
import {
  awaitsComputer,
  currentRecord,
  currentReference,
  referenceKey,
  type GameSession,
  type SessionAction,
} from "@/game/session";
import { wait } from "@/shared/waiting";

export const SHORTEST_REPLY_TIME = 400;

export interface ComputerReply {
  readonly isThinking: boolean;
  readonly isUnreachable: boolean;
}

export function useComputerReply(
  session: GameSession,
  isReady: boolean,
  dispatch: Dispatch<SessionAction>,
): ComputerReply {
  const answer = useServerAnswer(isReady && awaitsComputer(session) ? askComputer(session) : null);
  const reply = answer.status === "answered" ? answer.value : null;

  useEffect(() => {
    if (reply !== null) dispatch(reply);
  }, [reply, dispatch]);

  return { isThinking: answer.status === "waiting", isUnreachable: answer.status === "unreachable" };
}

function askComputer(session: GameSession): Question<SessionAction> | null {
  const { mode } = session;
  if (mode.kind !== "computer") return null;
  const from = currentReference(session);
  return {
    key: referenceKey(from),
    ask: async (signal) => {
      const [move] = await Promise.all([
        fetchComputerMove(currentRecord(session), mode.strength, signal),
        wait(SHORTEST_REPLY_TIME, signal),
      ]);
      return { kind: "reply", from, move };
    },
  };
}
