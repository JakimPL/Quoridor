import { describe, expect, test } from "vitest";

import { growLine, ROOT } from "@/game/tree";
import { drawSteps, graphX, layBands, traceRuns } from "@/history/graph";
import { layRows } from "@/history/rows";
import { treeWith } from "../fixtures";

const WIDTH = 100;
const ROW_HEIGHT = 20;

test("the graph leans toward the player who is ahead", () => {
  expect(graphX(0.5, WIDTH)).toBe(WIDTH / 2);
  expect(graphX(0.9, WIDTH)).toBeLessThan(WIDTH / 2);
  expect(graphX(0.1, WIDTH)).toBeGreaterThan(WIDTH / 2);
});

test("every move takes half a row", () => {
  const bands = layBands(layRows(treeWith(["e2", "e8", "e3"])), ROW_HEIGHT);
  expect(bands.map(({ top, bottom }) => [top, bottom])).toEqual([
    [0, 10],
    [10, 20],
    [20, 30],
  ]);
});

describe("tracing evaluations", () => {
  const bands = layBands(layRows(treeWith(["e2", "e8", "e3", "e7"])), ROW_HEIGHT);

  test("unknown values split the graph", () => {
    const evaluations = new Map([
      [1, 0.5],
      [2, 0.6],
      [4, 0.7],
    ]);
    const runs = traceRuns(bands, evaluations, WIDTH);
    expect(runs.map((run) => run.points.map((point) => point.band.node.id))).toEqual([[1, 2], [4]]);
  });

  test("the graph starts from the value before the first move", () => {
    const [run] = traceRuns(
      bands,
      new Map([
        [ROOT, 0.8],
        [1, 0.5],
      ]),
      WIDTH,
    );
    expect(run?.startX).toBe(graphX(0.8, WIDTH));
  });

  test("nothing is drawn without values", () => {
    expect(traceRuns(bands, new Map(), WIDTH)).toEqual([]);
  });
});

test("the main graph passes a side line in one piece", () => {
  const main = treeWith(["e2", "e8", "e3"]);
  const { tree } = growLine(main, 1, ["d8h"]);
  const evaluations = new Map([
    [1, 0.5],
    [2, 0.5],
    [3, 0.5],
    [4, 0.2],
  ]);
  const runs = traceRuns(layBands(layRows(tree), ROW_HEIGHT), evaluations, WIDTH);
  expect(runs.map((run) => [run.isSide, run.points.length])).toEqual([
    [false, 3],
    [true, 1],
  ]);
  const [mainRun] = runs;
  expect(drawSteps(50, mainRun?.points ?? [])).toBe("M50.0 0V0H50.0V10V10H50.0V20V40H50.0V50");
});
