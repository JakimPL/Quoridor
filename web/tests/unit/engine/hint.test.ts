import { expect, test } from "vitest";

import { hintKind, hintStages } from "@/engine/hint";

test("a wall is revealed through its area", () => {
  const hint = { move: "c4h", area: [] };
  expect(hintKind(hint)).toBe("wall");
  expect(hintStages(hint)).toEqual(["kind", "area", "move"]);
});

test("a pawn move is revealed right after its kind", () => {
  expect(hintStages({ move: "e2", area: [] })).toEqual(["kind", "move"]);
});
