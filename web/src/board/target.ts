import { GROOVE, MARGIN, PITCH, SQUARE_SIZE, type BoardGeometry, type Point } from "@/board/geometry";
import { formatMove, type Orientation, type Square, type Wall } from "@/game/notation";
import type { Position } from "@/game/position";
import { clamp } from "@/shared/numbers";

const MOUSE_WALL_REACH = 0.24;
const TOUCH_WALL_REACH = 0.5;
const PAWN_PRIORITY = 0.12;

export type PointingPrecision = "fine" | "coarse";

export interface PointedPlace {
  readonly point: Point;
  readonly precision: PointingPrecision;
  readonly previousOrientation: Orientation;
}

interface GrooveDistance {
  readonly index: number;
  readonly distance: number;
}

export function locateMove(geometry: BoardGeometry, position: Position, place: PointedPlace): string | null {
  const { width, height } = geometry.configuration;
  const upright = nearestGroove(place.point.x, width);
  const level = nearestGroove(place.point.y, height);
  const distance = Math.min(upright.distance, level.distance);
  const square = squareUnder(geometry, place.point);
  if (square !== null && distance > GROOVE / 2 + SQUARE_SIZE * PAWN_PRIORITY) {
    const step = formatMove({ kind: "pawn", target: square });
    if (position.legalMoves.has(step)) return step;
  }
  if (distance > wallReach(position, place.precision)) return null;
  const orientation = chooseOrientation(upright, level, place.previousOrientation);
  return formatMove(orientation === "v" ? uprightWall(geometry, place, upright) : levelWall(geometry, place, level));
}

function squareUnder(geometry: BoardGeometry, { x, y }: Point): Square | null {
  const { width, height } = geometry.configuration;
  const column = squareIndex(x, width);
  const row = squareIndex(y, height);
  return column === null || row === null ? null : geometry.fromShown({ column, row });
}

function squareIndex(coordinate: number, count: number): number | null {
  const index = Math.floor((coordinate - MARGIN) / PITCH);
  const offset = coordinate - MARGIN - index * PITCH;
  return index >= 0 && index < count && offset <= SQUARE_SIZE ? index : null;
}

function nearestGroove(coordinate: number, count: number): GrooveDistance {
  const index = clamp(Math.round((coordinate - MARGIN + GROOVE / 2) / PITCH) - 1, 0, count - 2);
  const middle = MARGIN + (index + 1) * PITCH - GROOVE / 2;
  return { index, distance: Math.abs(coordinate - middle) };
}

function wallReach(position: Position, precision: PointingPrecision): number {
  if (position.players[position.sideToMove].wallsLeft === 0) return GROOVE / 2;
  return GROOVE / 2 + SQUARE_SIZE * (precision === "coarse" ? TOUCH_WALL_REACH : MOUSE_WALL_REACH);
}

function chooseOrientation(upright: GrooveDistance, level: GrooveDistance, previous: Orientation): Orientation {
  const isAtCrossing = upright.distance <= GROOVE / 2 && level.distance <= GROOVE / 2;
  if (isAtCrossing) return previous;
  return upright.distance < level.distance ? "v" : "h";
}

function uprightWall(geometry: BoardGeometry, { point }: PointedPlace, groove: GrooveDistance): Wall {
  const { height, wallLength } = geometry.configuration;
  const first = firstSquareAlong(point.y, height, wallLength);
  return wallBetween(
    geometry,
    { column: groove.index, row: first },
    { column: groove.index + 1, row: first + wallLength - 1 },
    "v",
  );
}

function levelWall(geometry: BoardGeometry, { point }: PointedPlace, groove: GrooveDistance): Wall {
  const { width, wallLength } = geometry.configuration;
  const first = firstSquareAlong(point.x, width, wallLength);
  return wallBetween(
    geometry,
    { column: first, row: groove.index },
    { column: first + wallLength - 1, row: groove.index + 1 },
    "h",
  );
}

function wallBetween(geometry: BoardGeometry, shownStart: Square, shownEnd: Square, orientation: Orientation): Wall {
  const start = geometry.fromShown(shownStart);
  const end = geometry.fromShown(shownEnd);
  const anchor = { column: Math.min(start.column, end.column), row: Math.min(start.row, end.row) };
  return { kind: "wall", anchor, orientation };
}

function firstSquareAlong(coordinate: number, count: number, wallLength: number): number {
  const middle = (coordinate - MARGIN + GROOVE / 2) / PITCH;
  return clamp(Math.round(middle - wallLength / 2), 0, count - wallLength);
}
