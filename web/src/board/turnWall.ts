import type { GameConfiguration } from "@/game/configuration";
import type { Wall } from "@/game/notation";
import { clamp } from "@/shared/numbers";

export function turnWall(configuration: GameConfiguration, wall: Wall): Wall {
  const { width, height, wallLength } = configuration;
  const orientation = wall.orientation === "h" ? "v" : "h";
  const [lastColumn, lastRow] =
    orientation === "h" ? [width - wallLength, height - 2] : [width - 2, height - wallLength];
  const anchor = { column: clamp(wall.anchor.column, 0, lastColumn), row: clamp(wall.anchor.row, 0, lastRow) };
  return { kind: "wall", anchor, orientation };
}
