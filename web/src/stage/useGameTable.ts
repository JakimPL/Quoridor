import { useState, type Dispatch } from "react";

import { useMoveEntry, type MoveEntry } from "@/board/useMoveEntry";
import { useEngineView, type EngineView } from "@/engine/useEngineView";
import { useHints, type Hints } from "@/engine/useHints";
import { isOngoing, type Position } from "@/game/position";
import {
  awaitsComputer,
  currentRecord,
  currentReference,
  isHumanTurn,
  type GameSession,
  type SessionAction,
} from "@/game/session";
import { useComputerReply } from "@/game/useComputerReply";
import {
  createPositionReader,
  usePositionAfter,
  useShownPosition,
  type PositionAnswer,
  type ShownPosition,
} from "@/game/useShownPosition";
import { messages } from "@/messages";
import { chooseNotice, findResult, type StripNotice } from "@/stage/notice";
import { useRefusalNotice } from "@/stage/useRefusalNotice";

export interface TablePreferences {
  readonly isEngineOn: boolean;
  readonly confirmsWalls: boolean;
}

export interface GameTable {
  readonly shown: ShownPosition | null;
  readonly foreseen: Position | null;
  readonly canAct: boolean;
  readonly isComputerThinking: boolean;
  readonly entry: MoveEntry;
  readonly engine: EngineView;
  readonly hints: Hints;
  readonly notice: StripNotice;
}

export function useGameTable(
  session: GameSession,
  dispatch: Dispatch<SessionAction>,
  { isEngineOn, confirmsWalls }: TablePreferences,
): GameTable {
  const [readPosition] = useState(createPositionReader);
  const answer = useShownPosition(readPosition, currentReference(session), currentRecord(session));
  const { shown } = answer;
  const isInPlay = answer.isSettled && shown !== null && isOngoing(shown.position);
  const canAct = isInPlay && isHumanTurn(session);
  const reply = useComputerReply(session, isInPlay, dispatch);
  const refusals = useRefusalNotice();
  const entry = useMoveEntry(
    shown,
    { canAct, confirmsWalls, reasonToWait: reasonToWait(session, answer) },
    {
      play: (notation) => {
        refusals.dismiss();
        dispatch({ kind: "play", moves: [notation] });
      },
      refuse: refusals.refuse,
    },
  );
  const engine = useEngineView(shown, isEngineOn, dispatch);
  const hints = useHints(shown, canAct && !isEngineOn);
  const foreseen = usePositionAfter(shown, isEngineOn ? entry.foreseen : null);
  const notice = chooseNotice({
    isConnectionLost: [answer, reply, hints].some((part) => part.isUnreachable) || !engine.isConnected,
    isGameBroken: answer.isRefused,
    pinned: entry.pinned,
    refusal: refusals.notice,
    result: shown === null ? null : findResult(shown, session.mode),
    hints,
  });
  return { shown, foreseen, canAct, isComputerThinking: reply.isThinking, entry, engine, hints, notice };
}

function reasonToWait(session: GameSession, { shown, isSettled }: PositionAnswer): string {
  if (isSettled && shown !== null && !isOngoing(shown.position)) return messages.gameIsOver;
  return isHumanTurn(session) || awaitsComputer(session) ? messages.waitForComputer : messages.computerMovesHere;
}
