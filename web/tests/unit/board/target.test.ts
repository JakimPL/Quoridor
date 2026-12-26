import { describe, expect, test } from "vitest";

import { BoardGeometry, centerOf, type Point } from "@/board/geometry";
import { locateMove, type PointedPlace } from "@/board/target";
import { readWall } from "@/game/notation";
import { CONFIGURATION, OPENING_POSITION } from "../fixtures";

function pointAt(point: Point, options: Partial<PointedPlace> = {}): PointedPlace {
  return { point, precision: "fine", previousOrientation: "h", ...options };
}

describe.each([false, true])("pointing at a board, flipped: %s", (isFlipped) => {
  const geometry = new BoardGeometry(CONFIGURATION, isFlipped);

  test("a square the pawn can reach is a step", () => {
    const point = geometry.squareCenter({ column: 4, row: 1 });
    expect(locateMove(geometry, OPENING_POSITION, pointAt(point))).toBe("e2");
  });

  test("a square out of reach is nothing", () => {
    const point = geometry.squareCenter({ column: 4, row: 4 });
    expect(locateMove(geometry, OPENING_POSITION, pointAt(point))).toBeNull();
  });

  test.each(["a1h", "h8h", "c4h", "a1v", "h8v", "f5v"])("the middle of %s is that wall", (notation) => {
    const wall = readWall(notation);
    const place = pointAt(centerOf(geometry.wallRectangle(wall)), { previousOrientation: wall.orientation });
    expect(locateMove(geometry, OPENING_POSITION, place)).toBe(notation);
  });

  test("a finger reaches walls from farther away than a mouse", () => {
    const { x, y } = geometry.squareCenter({ column: 2, row: 4 });
    const place = pointAt({ x, y: y + 20 });
    expect(locateMove(geometry, OPENING_POSITION, place)).toBeNull();
    expect(locateMove(geometry, OPENING_POSITION, { ...place, precision: "coarse" })).toMatch(/h$/);
  });
});

test("walls span the length of the variant", () => {
  const geometry = new BoardGeometry({ ...CONFIGURATION, wallLength: 3 }, false);
  const corner = geometry.squareRectangle({ column: 8, row: 0 });
  const place = pointAt({ x: corner.x + 50, y: corner.y - 10 });
  expect(locateMove(geometry, OPENING_POSITION, place)).toBe("g1h");
});

test("a player without walls keeps their squares easy to hit", () => {
  const geometry = new BoardGeometry(CONFIGURATION, false);
  const [first, second] = OPENING_POSITION.players;
  const position = { ...OPENING_POSITION, players: [{ ...first, wallsLeft: 0 }, second] } as const;
  const { x, y } = geometry.squareRectangle({ column: 2, row: 4 });
  const place = pointAt({ x: x + 50, y: y + 10 });
  expect(locateMove(geometry, OPENING_POSITION, place)).toBe("c5h");
  expect(locateMove(geometry, position, place)).toBeNull();
});
