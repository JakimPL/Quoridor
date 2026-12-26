export type Orientation = "h" | "v";

export interface Square {
  readonly column: number;
  readonly row: number;
}

export interface PawnMove {
  readonly kind: "pawn";
  readonly target: Square;
}

export interface Wall {
  readonly kind: "wall";
  readonly anchor: Square;
  readonly orientation: Orientation;
}

export type Move = PawnMove | Wall;

export class NotationError extends Error {
  override name = "NotationError";
}

const MOVE_PATTERN = /^(?<column>[a-z])(?<row>[1-9][0-9]*)(?<orientation>[hv]?)$/;
const FIRST_COLUMN_CODE = "a".charCodeAt(0);

export function columnName(column: number): string {
  return String.fromCharCode(FIRST_COLUMN_CODE + column);
}

export function formatSquare(square: Square): string {
  return `${columnName(square.column)}${square.row + 1}`;
}

export function formatMove(move: Move): string {
  return move.kind === "pawn" ? formatSquare(move.target) : `${formatSquare(move.anchor)}${move.orientation}`;
}

export function parseMove(text: string): Move | null {
  const { column, row, orientation } = MOVE_PATTERN.exec(text.trim().toLowerCase())?.groups ?? {};
  if (column === undefined || row === undefined) return null;
  const square = { column: column.charCodeAt(0) - FIRST_COLUMN_CODE, row: Number(row) - 1 };
  if (orientation === "h" || orientation === "v") return { kind: "wall", anchor: square, orientation };
  return { kind: "pawn", target: square };
}

export function readMove(notation: string): Move {
  const move = parseMove(notation);
  if (move === null) throw new NotationError(`not a move: ${notation}`);
  return move;
}

export function readSquare(notation: string): Square {
  const move = readMove(notation);
  if (move.kind !== "pawn") throw new NotationError(`not a square: ${notation}`);
  return move.target;
}

export function readWall(notation: string): Wall {
  const move = readMove(notation);
  if (move.kind !== "wall") throw new NotationError(`not a wall: ${notation}`);
  return move;
}

export function isSameSquare(first: Square, second: Square): boolean {
  return first.column === second.column && first.row === second.row;
}
