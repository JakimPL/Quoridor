import { RequestRefusedError, ServerUnreachableError } from "@/api/errors";
import { decodePosition } from "@/api/positions";
import { encodeRecord } from "@/api/records";
import type { Hint } from "@/engine/hint";
import { readSquare } from "@/game/notation";
import type { Position } from "@/game/position";
import type { GameRecord } from "@/game/session";
import { decodeField, decodeList, decodeText, type Decoder } from "@/shared/decoding";

const FIRST_REFUSAL = 400;
const FIRST_SERVER_FAULT = 500;

const decodeHint: Decoder<Hint> = (input) => ({
  move: decodeField(input, "move", decodeText),
  area: decodeField(input, "area", decodeList(decodeText)).map(readSquare),
});

export async function fetchPosition(record: GameRecord, signal: AbortSignal): Promise<Position> {
  return decodePosition(await send("/api/games/view", encodeRecord(record), signal));
}

export async function fetchHint(record: GameRecord, signal: AbortSignal): Promise<Hint> {
  return decodeHint(await send("/api/games/hint", { game: encodeRecord(record) }, signal));
}

export async function fetchComputerMove(record: GameRecord, strength: string, signal: AbortSignal): Promise<string> {
  const answer = await send("/api/games/computer-move", { game: encodeRecord(record), strength }, signal);
  return decodeField(answer, "move", decodeText);
}

export async function fetchStrengths(signal: AbortSignal): Promise<readonly string[]> {
  return decodeList(decodeText)(await ask("/api/strengths", { signal }));
}

function send(path: string, body: object, signal: AbortSignal): Promise<unknown> {
  const headers = { "Content-Type": "application/json" };
  return ask(path, { method: "POST", headers, body: JSON.stringify(body), signal });
}

async function ask(path: string, request: RequestInit): Promise<unknown> {
  const { status, text } = await reach(path, request);
  if (status >= FIRST_SERVER_FAULT) throw new ServerUnreachableError(`${path} answered with status ${status}`);
  if (status >= FIRST_REFUSAL) throw new RequestRefusedError(text);
  return JSON.parse(text);
}

async function reach(path: string, request: RequestInit): Promise<{ status: number; text: string }> {
  try {
    const response = await fetch(path, request);
    return { status: response.status, text: await response.text() };
  } catch (error) {
    if (error instanceof TypeError) throw new ServerUnreachableError(path, { cause: error });
    throw error;
  }
}
