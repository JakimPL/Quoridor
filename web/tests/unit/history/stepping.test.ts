import { expect, test } from "vitest";

import { ROOT } from "@/game/tree";
import { steppingTargets } from "@/history/stepping";
import { treeWith } from "../fixtures";

test("the middle of a game can be left in every direction", () => {
  expect(steppingTargets(treeWith(["e2", "e8", "e3", "e7"]), 2)).toEqual({ start: ROOT, back: 1, forward: 3, end: 4 });
});

test("the ends of a game can be left in one direction", () => {
  const tree = treeWith(["e2", "e8"]);
  expect(steppingTargets(tree, ROOT)).toEqual({ start: null, back: null, forward: 1, end: 2 });
  expect(steppingTargets(tree, 2)).toEqual({ start: ROOT, back: 1, forward: null, end: null });
});
