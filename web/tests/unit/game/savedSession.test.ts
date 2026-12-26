import { expect, test } from "vitest";

import { decodeSession, serializeSession } from "@/game/savedSession";
import { currentRecord, reduceSession, type GameSession } from "@/game/session";
import { DecodingError } from "@/shared/decoding";
import { AGAINST_COMPUTER, ANALYSIS, sessionWith } from "../fixtures";

function reload(session: GameSession): GameSession {
  return decodeSession(JSON.parse(serializeSession(session)));
}

test("a game with a side line comes back as it was left", () => {
  const main = sessionWith(ANALYSIS, ["e2", "e8", "e3"]);
  const branched = reduceSession(reduceSession(main, { kind: "visit", node: 2 }), { kind: "play", moves: ["d3h"] });
  const at = { game: branched.id, node: 2 };
  const session = reduceSession(branched, { kind: "evaluate", at, firstPlayerChance: 0.4 });
  const restored = reload(session);
  expect(currentRecord(restored)).toEqual(currentRecord(session));
  expect([...restored.tree.nodes.keys()].sort()).toEqual([...session.tree.nodes.keys()].sort());
  expect(restored.tree.nodes.get(2)?.children).toEqual(session.tree.nodes.get(2)?.children);
  expect(restored.evaluations).toEqual(session.evaluations);
  expect(restored.tree.nextId).toBe(session.tree.nextId);
});

test("the opponent comes back", () => {
  expect(reload(sessionWith(AGAINST_COMPUTER, ["e2"])).mode).toEqual(AGAINST_COMPUTER);
});

test.each([
  ["a missing current position", { current: 9 }],
  ["a move after a missing one", { moves: [{ id: 2, parent: 5, move: "e2" }] }],
  ["an unreadable move", { moves: [{ id: 1, parent: 0, move: "sideways" }] }],
  ["an unknown opponent", { mode: { kind: "somebody" } }],
])("%s is refused", (_, damage) => {
  const saved: unknown = JSON.parse(serializeSession(sessionWith(ANALYSIS, ["e2"])));
  expect(() => decodeSession(Object.assign({}, saved, damage))).toThrow(DecodingError);
});
