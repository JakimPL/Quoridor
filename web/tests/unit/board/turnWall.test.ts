import { expect, test } from "vitest";

import { turnWall } from "@/board/turnWall";
import { formatMove, readWall } from "@/game/notation";
import { CONFIGURATION } from "../fixtures";

test.each([
  ["c4h", "c4v"],
  ["c4v", "c4h"],
  ["h8h", "h8v"],
])("%s turns into %s", (before, after) => {
  expect(formatMove(turnWall(CONFIGURATION, readWall(before)))).toBe(after);
});

test("a turned wall stays on the board", () => {
  const configuration = { ...CONFIGURATION, wallLength: 4 };
  expect(formatMove(turnWall(configuration, readWall("a8h")))).toBe("a6v");
  expect(formatMove(turnWall(configuration, readWall("h1v")))).toBe("f1h");
});
