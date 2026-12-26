import { useEffect, useReducer, useState, type Dispatch, type SetStateAction } from "react";

import { reduceSession, type GameSession, type SessionAction } from "@/game/session";
import { decodeSession, serializeSession } from "@/game/savedSession";
import type { Decoder } from "@/shared/decoding";
import { readStored, store } from "@/shared/storage";

const SESSION_KEY = "quoridor.game";

export function hasSavedSession(): boolean {
  return readStored(SESSION_KEY, decodeSession) !== null;
}

export function useSavedSession(createSession: () => GameSession): readonly [GameSession, Dispatch<SessionAction>] {
  const [session, dispatch] = useReducer(
    reduceSession,
    null,
    () => readStored(SESSION_KEY, decodeSession) ?? createSession(),
  );
  useEffect(() => {
    store(SESSION_KEY, serializeSession(session));
  }, [session]);
  return [session, dispatch];
}

export function useSavedState<Value>(
  key: string,
  decode: Decoder<Value>,
  initial: Value,
): readonly [Value, Dispatch<SetStateAction<Value>>] {
  const [value, setValue] = useState(() => readStored(key, decode) ?? initial);
  useEffect(() => {
    store(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue];
}
