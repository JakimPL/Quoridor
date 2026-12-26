import { describe, expect, test } from "vitest";

import { formatMove, NotationError, parseMove, readMove, readSquare, readWall } from "@/game/notation";

describe("reading moves", () => {
  test("a square is a pawn move", () => {
    expect(parseMove("e2")).toEqual({ kind: "pawn", target: { column: 4, row: 1 } });
  });

  test.each([
    ["c4h", { kind: "wall", anchor: { column: 2, row: 3 }, orientation: "h" }],
    ["a10v", { kind: "wall", anchor: { column: 0, row: 9 }, orientation: "v" }],
  ])("%s is a wall", (text, wall) => {
    expect(parseMove(text)).toEqual(wall);
  });

  test("spaces and capital letters are accepted", () => {
    expect(parseMove("  E2 ")).toEqual(parseMove("e2"));
  });

  test.each(["", "e", "e0", "22", "e2x", "e2hh", "é2"])("%j is not a move", (text) => {
    expect(parseMove(text)).toBeNull();
    expect(() => readMove(text)).toThrow(NotationError);
  });

  test("a square and a wall are told apart", () => {
    expect(() => readSquare("e2h")).toThrow(NotationError);
    expect(() => readWall("e2")).toThrow(NotationError);
  });
});

test.each(["a1", "i9", "z26", "c4h", "k11v"])("%s survives reading and writing", (notation) => {
  expect(formatMove(readMove(notation))).toBe(notation);
});
