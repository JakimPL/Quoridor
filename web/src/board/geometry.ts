import { goalRow, type GameConfiguration } from "@/game/configuration";
import type { Square, Wall } from "@/game/notation";
import type { Player } from "@/game/player";

export const SQUARE_SIZE = 100;
export const GROOVE = 26;
export const MARGIN = 30;
export const PITCH = SQUARE_SIZE + GROOVE;
const WALL_THICKNESS = GROOVE * 0.62;
const WALL_INSET = 7;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Rectangle extends Point {
  readonly width: number;
  readonly height: number;
}

export class BoardGeometry {
  readonly configuration: GameConfiguration;
  readonly isFlipped: boolean;
  readonly width: number;
  readonly height: number;

  constructor(configuration: GameConfiguration, isFlipped: boolean) {
    this.configuration = configuration;
    this.isFlipped = isFlipped;
    this.width = boardLength(configuration.width);
    this.height = boardLength(configuration.height);
  }

  toShown(square: Square): Square {
    const { width, height } = this.configuration;
    if (this.isFlipped) return { column: width - 1 - square.column, row: square.row };
    return { column: square.column, row: height - 1 - square.row };
  }

  fromShown(shown: Square): Square {
    return this.toShown(shown);
  }

  squareRectangle(square: Square): Rectangle {
    const shown = this.toShown(square);
    return {
      x: MARGIN + shown.column * PITCH,
      y: MARGIN + shown.row * PITCH,
      width: SQUARE_SIZE,
      height: SQUARE_SIZE,
    };
  }

  squareCenter(square: Square): Point {
    return centerOf(this.squareRectangle(square));
  }

  areaRectangle(squares: readonly Square[]): Rectangle {
    const corners = squares.map((square) => this.squareRectangle(square));
    const x = Math.min(...corners.map((corner) => corner.x));
    const y = Math.min(...corners.map((corner) => corner.y));
    const right = Math.max(...corners.map((corner) => corner.x + corner.width));
    const bottom = Math.max(...corners.map((corner) => corner.y + corner.height));
    return expand({ x, y, width: right - x, height: bottom - y }, GROOVE / 2);
  }

  wallRectangle(wall: Wall): Rectangle {
    const touched = this.areaRectangle(this.squaresBeside(wall));
    const length = this.configuration.wallLength * PITCH - GROOVE - 2 * WALL_INSET;
    const center = centerOf(touched);
    const [width, height] = wall.orientation === "h" ? [length, WALL_THICKNESS] : [WALL_THICKNESS, length];
    return { x: center.x - width / 2, y: center.y - height / 2, width, height };
  }

  wallBadge(wall: Wall): Point {
    const center = centerOf(this.wallRectangle(wall));
    const anchor = this.squareCenter(wall.anchor);
    return wall.orientation === "h" ? { x: anchor.x, y: center.y } : { x: center.x, y: anchor.y };
  }

  isGoalOnTop(player: Player): boolean {
    return this.toShown({ column: 0, row: goalRow(this.configuration, player) }).row === 0;
  }

  private squaresBeside({ anchor, orientation }: Wall): readonly Square[] {
    const along = this.configuration.wallLength - 1;
    const opposite =
      orientation === "h"
        ? { column: anchor.column + along, row: anchor.row + 1 }
        : { column: anchor.column + 1, row: anchor.row + along };
    return [anchor, opposite];
  }
}

export function centerOf({ x, y, width, height }: Rectangle): Point {
  return { x: x + width / 2, y: y + height / 2 };
}

export function expand({ x, y, width, height }: Rectangle, by: number): Rectangle {
  return { x: x - by, y: y - by, width: width + 2 * by, height: height + 2 * by };
}

function boardLength(squares: number): number {
  return squares * PITCH - GROOVE + 2 * MARGIN;
}
