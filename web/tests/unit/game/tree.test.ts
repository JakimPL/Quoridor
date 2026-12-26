import { beforeEach, describe, expect, test } from "vitest";

import {
  createTree,
  endOfLine,
  growLine,
  growTree,
  isEndOfLine,
  lineFrom,
  movesTo,
  nextNode,
  nodeAt,
  removeEnding,
  ROOT,
  type GameTree,
  type NodeId,
} from "@/game/tree";

describe("a game with a side line", () => {
  let tree: GameTree;
  let mainEnd: NodeId;
  let sideStart: NodeId;
  let branchPoint: NodeId;

  beforeEach(() => {
    const opening = growLine(createTree(), ROOT, ["e2", "e8"]);
    branchPoint = opening.node;
    const main = growLine(opening.tree, branchPoint, ["e3", "e7"]);
    mainEnd = main.node;
    const side = growTree(main.tree, branchPoint, "d3h");
    sideStart = side.node;
    tree = side.tree;
  });

  test("each line leads through its own moves", () => {
    expect(movesTo(tree, mainEnd)).toEqual(["e2", "e8", "e3", "e7"]);
    expect(movesTo(tree, sideStart)).toEqual(["e2", "e8", "d3h"]);
  });

  test("the first move tried stays the main line", () => {
    const [first] = nodeAt(tree, ROOT).children;
    expect(first).toBeDefined();
    expect(lineFrom(tree, first ?? ROOT).map((node) => node.move)).toEqual(["e2", "e8", "e3", "e7"]);
  });

  test("a move that was tried before leads to the same place", () => {
    const again = growTree(tree, branchPoint, "e3");
    expect(again.tree.nodes.size).toBe(tree.nodes.size);
    expect(movesTo(again.tree, again.node)).toEqual(["e2", "e8", "e3"]);
  });

  test("stepping forward follows the line visited last", () => {
    expect(nextNode(tree, branchPoint)).toBe(sideStart);
    const back = growTree(tree, branchPoint, "e3");
    expect(endOfLine(back.tree, branchPoint)).toBe(mainEnd);
  });

  test("removing an ending stops where another line begins", () => {
    const shorter = removeEnding(tree, mainEnd, ROOT);
    expect(shorter.nodes.has(mainEnd)).toBe(false);
    expect(nodeAt(shorter, branchPoint).children).toEqual([sideStart]);
    expect(isEndOfLine(shorter, sideStart)).toBe(true);
  });

  test("removed places are never reused", () => {
    const shorter = removeEnding(tree, sideStart, branchPoint);
    expect(growTree(shorter, branchPoint, "d4h").node).toBeGreaterThan(sideStart);
  });
});

test("an unknown place is reported", () => {
  expect(() => nodeAt(createTree(), 7)).toThrow(RangeError);
});
