import { expect, test } from "vitest";

import { blend, clamp, splitPercent } from "@/shared/numbers";

test.each([0, 0.004, 0.495, 0.505, 1])("the chances of both players add up for %d", (share) => {
  const [first, second] = splitPercent(share);
  expect(first + second).toBe(100);
});

test("a value is kept within its bounds", () => {
  expect([-1, 0.5, 7].map((value) => clamp(value, 0, 1))).toEqual([0, 0.5, 1]);
});

test("a blend runs from the lowest value to the highest as the share grows", () => {
  expect([0, 0.25, 1].map((share) => blend(2, 6, share))).toEqual([2, 3, 6]);
});
