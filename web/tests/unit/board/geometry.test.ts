import { describe, expect, test } from "vitest";

import { BoardGeometry, centerOf, GROOVE, MARGIN, SQUARE_SIZE } from "@/board/geometry";
import { readWall } from "@/game/notation";
import { CONFIGURATION } from "../fixtures";

const upright = new BoardGeometry(CONFIGURATION, false);
const flipped = new BoardGeometry(CONFIGURATION, true);

test("the first row lies at the bottom", () => {
  const { x, y } = upright.squareRectangle({ column: 0, row: 0 });
  expect(x).toBe(MARGIN);
  expect(y + SQUARE_SIZE).toBe(upright.height - MARGIN);
});

test("turning the board around moves every place to the opposite one", () => {
  const { x, y } = upright.squareCenter({ column: 1, row: 2 });
  expect(flipped.squareCenter({ column: 1, row: 2 })).toEqual({ x: upright.width - x, y: upright.height - y });
  expect(flipped.fromShown(flipped.toShown({ column: 1, row: 2 }))).toEqual({ column: 1, row: 2 });
});

describe.each([
  ["upright", upright],
  ["flipped", flipped],
])("walls on the %s board", (_, geometry) => {
  test("a level wall lies in the groove above its squares", () => {
    const wall = geometry.wallRectangle(readWall("c4h"));
    const below = geometry.squareCenter({ column: 2, row: 3 });
    const above = geometry.squareCenter({ column: 3, row: 4 });
    expect(centerOf(wall).x).toBeCloseTo((below.x + above.x) / 2);
    expect(centerOf(wall).y).toBeCloseTo((below.y + above.y) / 2);
    expect(wall.height).toBeLessThan(GROOVE);
    expect(wall.width).toBeGreaterThan(2 * SQUARE_SIZE);
  });

  test("an upright wall lies in the groove right of its squares", () => {
    const wall = geometry.wallRectangle(readWall("c4v"));
    const left = geometry.squareCenter({ column: 2, row: 3 });
    const right = geometry.squareCenter({ column: 3, row: 4 });
    expect(centerOf(wall).x).toBeCloseTo((left.x + right.x) / 2);
    expect(centerOf(wall).y).toBeCloseTo((left.y + right.y) / 2);
    expect(wall.width).toBeLessThan(GROOVE);
  });
});

test("goals change sides when the board turns", () => {
  expect(upright.isGoalOnTop(0)).toBe(true);
  expect(flipped.isGoalOnTop(0)).toBe(false);
});
