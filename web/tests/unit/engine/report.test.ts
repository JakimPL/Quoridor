import { expect, test } from "vitest";

import { deeperReport, relativeAttention, type EngineLine, type EngineReport } from "@/engine/report";

function lineWith(shareOfAttention: number): EngineLine {
  return { moves: ["e2"], chanceToWin: 0.5, shareOfAttention };
}

function reportAfter(simulations: number): EngineReport {
  return { simulations, chances: [0.5, 0.5], lines: [], isFinal: false };
}

test("attention is measured against the most studied line", () => {
  const lines = [lineWith(0.6), lineWith(0.3), lineWith(0)];
  expect(lines.map((line) => relativeAttention(line, lines))).toEqual([1, 0.5, 0]);
});

test("lines nobody studied have no attention", () => {
  const lines = [lineWith(0)];
  expect(relativeAttention(lineWith(0), lines)).toBe(0);
});

test("a new analysis replaces an earlier one once it is as deep", () => {
  const known = reportAfter(5000);
  expect(deeperReport(known, reportAfter(1000))).toBe(known);
  const fresh = reportAfter(5000);
  expect(deeperReport(known, fresh)).toBe(fresh);
  expect(deeperReport(undefined, fresh)).toBe(fresh);
});
