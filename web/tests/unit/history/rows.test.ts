import { expect, test } from "vitest";

import { growLine, movesTo, type GameTree } from "@/game/tree";
import { layRows, type HistoryRow } from "@/history/rows";
import { treeWith } from "../fixtures";

function summarize(rows: readonly HistoryRow[]): readonly string[] {
  return rows.map(
    ({ depth, round, cells }) => `${">".repeat(depth)}${round} ${cells.map((cell) => cell?.move ?? "-").join(" ")}`,
  );
}

function branch(tree: GameTree, after: readonly string[], moves: readonly string[]): GameTree {
  const start = [...tree.nodes.keys()].find((id) => movesTo(tree, id).join() === after.join());
  if (start === undefined) throw new Error("the branch must start inside the game");
  return growLine(tree, start, moves).tree;
}

test("a game is written in rounds", () => {
  expect(summarize(layRows(treeWith(["e2", "e8", "e3"])))).toEqual(["1 e2 e8", "2 e3 -"]);
});

test("an empty game has no rows", () => {
  expect(layRows(treeWith([]))).toEqual([]);
});

test("a side line follows the round it departs from", () => {
  const tree = branch(treeWith(["e2", "e8", "e3", "e7"]), ["e2"], ["d8h", "e3", "e8"]);
  expect(summarize(layRows(tree))).toEqual(["1 e2 e8", ">1 - d8h", ">2 e3 e8", "2 e3 e7"]);
});

test("a side line can have side lines of its own", () => {
  const outer = branch(treeWith(["e2", "e8"]), [], ["d1", "e8"]);
  const tree = branch(outer, ["d1"], ["d9"]);
  expect(summarize(layRows(tree))).toEqual(["1 e2 e8", ">1 d1 e8", ">>1 - d9"]);
});

test("several alternatives to one move are listed in the order they were tried", () => {
  const tree = branch(branch(treeWith(["e2"]), [], ["d1"]), [], ["f1"]);
  expect(summarize(layRows(tree))).toEqual(["1 e2 -", ">1 d1 -", ">1 f1 -"]);
});
