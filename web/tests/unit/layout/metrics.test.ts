import { describe, expect, test } from "vitest";

import { measurePage, type PageMetrics } from "@/layout/metrics";
import { CONFIGURATION } from "../fixtures";

const DESKTOPS = [
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1440],
] as const;
const PHONES = [
  [360, 640],
  [390, 664],
  [390, 844],
  [430, 932],
  [768, 1024],
] as const;

function stackedHeight({ density, stageHeight, historyHeight, engineHeight }: PageMetrics): number {
  return 2 * density.bar + 4 * density.gap + stageHeight + historyHeight + engineHeight + 16;
}

describe.each(DESKTOPS)("a desktop of %i by %i", (width, height) => {
  const metrics = measurePage({ width, height }, CONFIGURATION);

  test("shows everything side by side", () => {
    expect(metrics.arrangement).toBe("wide");
    expect(metrics.stageHeight).toBeLessThanOrEqual(height);
    expect(2 * metrics.wingWidth + metrics.stageWidth).toBeLessThan(width);
    expect(metrics.historyHeight + 2 * metrics.density.bar).toBe(metrics.stageHeight);
  });
});

describe.each(PHONES)("a phone of %i by %i", (width, height) => {
  const metrics = measurePage({ width, height }, CONFIGURATION);

  test("stacks everything on one screen", () => {
    expect(metrics.arrangement).toBe("stacked");
    expect(stackedHeight(metrics)).toBeLessThanOrEqual(height);
    expect(metrics.stageWidth).toBeLessThanOrEqual(width);
  });

  test("the history shows whole rows", () => {
    expect(metrics.historyHeight % metrics.density.historyRow).toBe(0);
    expect(metrics.historyHeight).toBeGreaterThanOrEqual(2 * metrics.density.historyRow);
  });
});

test.each([
  [9, 5],
  [5, 9],
  [11, 11],
])("a board of %i by %i fits the same stage", (width, height) => {
  const viewport = { width: 1440, height: 900 };
  const standard = measurePage(viewport, CONFIGURATION);
  const metrics = measurePage(viewport, { ...CONFIGURATION, width, height });
  expect(metrics.stageWidth).toBe(standard.stageWidth);
  expect(metrics.stageHeight).toBe(standard.stageHeight);
  expect(Math.max(metrics.boardWidth, metrics.boardHeight)).toBe(standard.boardWidth);
  expect(Math.sign(metrics.boardWidth - metrics.boardHeight)).toBe(Math.sign(width - height));
});
