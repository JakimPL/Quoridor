import { describe, expect, test } from "vitest";

import { awaitsComputer, currentRecord, isHumanTurn, reduceSession, takeBackTarget } from "@/game/session";
import { isEndOfLine, ROOT } from "@/game/tree";
import { AGAINST_COMPUTER, ANALYSIS, sessionWith } from "../fixtures";

describe("a game against the computer", () => {
  test("the computer is awaited after a human move", () => {
    const session = sessionWith(AGAINST_COMPUTER, ["e2"]);
    expect(isHumanTurn(session)).toBe(false);
    expect(awaitsComputer(session)).toBe(true);
  });

  test("the computer stays silent where the game already went on", () => {
    const session = reduceSession(sessionWith(AGAINST_COMPUTER, ["e2", "e8"]), { kind: "visit", node: 1 });
    expect(awaitsComputer(session)).toBe(false);
  });

  test("a reply is played from the position it was made for", () => {
    const session = sessionWith(AGAINST_COMPUTER, ["e2"]);
    const from = { game: session.id, node: session.current };
    const answered = reduceSession(session, { kind: "reply", from, move: "e8" });
    expect(currentRecord(answered).moves).toEqual(["e2", "e8"]);
    expect(reduceSession(answered, { kind: "reply", from, move: "d9" })).toBe(answered);
  });

  test("taking back removes the reply and the move before it", () => {
    const session = reduceSession(sessionWith(AGAINST_COMPUTER, ["e2", "e8", "e3", "e7"]), { kind: "take-back" });
    expect(currentRecord(session).moves).toEqual(["e2", "e8"]);
    expect(isEndOfLine(session.tree, session.current)).toBe(true);
  });

  test("taking back while the computer thinks removes the human move", () => {
    const session = reduceSession(sessionWith(AGAINST_COMPUTER, ["e2", "e8", "e3"]), { kind: "take-back" });
    expect(currentRecord(session).moves).toEqual(["e2", "e8"]);
  });

  test("the opening move of the computer stays", () => {
    const session = sessionWith({ kind: "computer", humanSide: 1, strength: "easy" }, ["e2"]);
    expect(takeBackTarget(session)).toBeNull();
    expect(reduceSession(session, { kind: "take-back" })).toBe(session);
  });
});

describe("a free analysis", () => {
  test("taking back removes one move and its evaluation", () => {
    const played = sessionWith(ANALYSIS, ["e2", "e8"]);
    const at = { game: played.id, node: played.current };
    const evaluated = reduceSession(played, { kind: "evaluate", at, firstPlayerChance: 0.6 });
    const session = reduceSession(evaluated, { kind: "take-back" });
    expect(currentRecord(session).moves).toEqual(["e2"]);
    expect(session.evaluations.size).toBe(0);
  });

  test("earlier positions keep the moves that follow", () => {
    const session = reduceSession(sessionWith(ANALYSIS, ["e2", "e8"]), { kind: "visit", node: 1 });
    expect(takeBackTarget(session)).toBeNull();
  });

  test("the start has nothing to take back", () => {
    expect(takeBackTarget(sessionWith(ANALYSIS, []))).toBeNull();
  });

  test("evaluations of another game are ignored", () => {
    const session = sessionWith(ANALYSIS, ["e2"]);
    const at = { game: session.id + 1, node: ROOT };
    expect(reduceSession(session, { kind: "evaluate", at, firstPlayerChance: 0.6 })).toBe(session);
  });
});
