import { expect, test } from "vitest";

import { deeperReport, relativeStrength, type EngineLine, type EngineReport } from "@/engine/report";

function lineWith(chanceToWin: number, shareOfAttention = 0): EngineLine {
  return { moves: ["e2"], chanceToWin, shareOfAttention };
}

function reportAfter(simulations: number): EngineReport {
  return { simulations, chances: [0.5, 0.5], lines: [], isFinal: false };
}

test("the best line has full strength and weaker lines fade with their chance to win", () => {
  const lines = [lineWith(0.7), lineWith(0.65), lineWith(0.4)];
  const [best = 0, close = 0, weak = 0] = lines.map((line) => relativeStrength(line, lines));
  expect(best).toBe(1);
  expect(close).toBeLessThan(best);
  expect(weak).toBeLessThan(close);
  expect(weak).toBeGreaterThan(0);
});

test("equally good lines are equally strong however little one was studied", () => {
  const lines = [lineWith(0.6, 0.99), lineWith(0.6, 0.01)];
  expect(lines.map((line) => relativeStrength(line, lines))).toEqual([1, 1]);
});

test("a line that looks better than the leading one is capped at full strength", () => {
  const lines = [lineWith(0.6, 0.99), lineWith(0.9, 0.01)];
  expect(relativeStrength(lineWith(0.9), lines)).toBe(1);
});

test("a new analysis replaces an earlier one once it is as deep", () => {
  const known = reportAfter(5000);
  expect(deeperReport(known, reportAfter(1000))).toBe(known);
  const fresh = reportAfter(5000);
  expect(deeperReport(known, fresh)).toBe(fresh);
  expect(deeperReport(undefined, fresh)).toBe(fresh);
});
