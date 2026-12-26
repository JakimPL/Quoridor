import { expect, test } from "vitest";

import { chooseCandidateLook, type CandidateLook } from "@/board/candidateLook";

const PLACED_PIECE = 1;

function restingLook(strength: number): CandidateLook {
  return chooseCandidateLook(strength, 0, null);
}

test("a stronger candidate shows more clearly than a weaker one", () => {
  const weak = restingLook(0);
  const middling = restingLook(0.5);
  const best = restingLook(1);
  for (const part of ["fill", "edge", "badge"] as const) {
    expect(middling[part]).toBeGreaterThan(weak[part]);
    expect(best[part]).toBeGreaterThan(middling[part]);
  }
});

test("the weakest candidate keeps an outline and a number that can be found", () => {
  const weakest = restingLook(0);
  expect(weakest.edge).toBeGreaterThan(weakest.fill);
  expect(weakest.badge).toBeGreaterThan(weakest.edge);
});

test("even the best candidate stays fainter than a placed piece and has no glow", () => {
  const best = restingLook(1);
  expect(best.fill).toBeLessThan(PLACED_PIECE / 2);
  expect(best.edge).toBeLessThan(PLACED_PIECE);
  expect(best.glow).toBe(0);
});

test("the candidate pointed at stands out and the others step back", () => {
  const best = restingLook(1);
  const weakest = restingLook(0);
  const focused = chooseCandidateLook(0, 3, 3);
  const passedOver = chooseCandidateLook(1, 0, 3);
  expect(focused.fill).toBeGreaterThan(best.fill);
  expect(focused.edge).toBeGreaterThan(best.edge);
  expect(focused.glow).toBeGreaterThan(best.glow);
  expect(passedOver.fill).toBeLessThan(weakest.fill);
  expect(passedOver.edge).toBeLessThan(weakest.edge);
  expect(passedOver.badge).toBeLessThan(weakest.badge);
});
