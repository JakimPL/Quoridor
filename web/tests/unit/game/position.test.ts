import { expect, test } from "vitest";

import { decidedChances, judgeMove, litPlayer } from "@/game/position";
import { OPENING_POSITION } from "../fixtures";

test.each([
  ["e2", { kind: "legal" }],
  ["e4h", { kind: "legal" }],
  ["d4h", { kind: "refused-wall", refusal: { reason: "overlaps" } }],
  ["a8v", { kind: "refused-wall", refusal: { reason: "closes-route", player: 1 } }],
  ["i9h", { kind: "off-board-wall" }],
  ["e5", { kind: "unreachable-square" }],
  ["castle", { kind: "unreadable" }],
])("%s is judged", (notation, verdict) => {
  expect(judgeMove(OPENING_POSITION, notation)).toEqual(verdict);
});

test("a decided game has certain chances", () => {
  expect(decidedChances({ kind: "won", winner: 1 })).toEqual([0, 1]);
  expect(decidedChances({ kind: "drawn", reason: "repetition" })).toEqual([0.5, 0.5]);
  expect(decidedChances({ kind: "ongoing" })).toBeNull();
});

test("the light falls on the player to move, then on the winner", () => {
  expect(litPlayer(OPENING_POSITION)).toBe(0);
  expect(litPlayer({ ...OPENING_POSITION, outcome: { kind: "won", winner: 1 } })).toBe(1);
  expect(litPlayer({ ...OPENING_POSITION, outcome: { kind: "drawn", reason: "move-limit" } })).toBeNull();
});
