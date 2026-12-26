import type { ReactElement, SVGProps } from "react";

import type { Point } from "@/board/geometry";
import { FIRST_PLAYER, type PerPlayer, type Player } from "@/game/player";

const DIAMOND_HALF_SIDE = 0.78;
const DIAMOND_CORNER = 0.22;
const COLORS: PerPlayer<string> = ["var(--player-first)", "var(--player-second)"];
const DEEP_COLORS: PerPlayer<string> = ["var(--player-first-deep)", "var(--player-second-deep)"];

type Paint = Pick<
  SVGProps<SVGElement>,
  "fill" | "fillOpacity" | "stroke" | "strokeOpacity" | "strokeWidth" | "style" | "className"
>;

interface PlayerShapeProps extends Paint {
  readonly player: Player;
  readonly center: Point;
  readonly radius: number;
}

export function playerColor(player: Player): string {
  return COLORS[player];
}

export function deepPlayerColor(player: Player): string {
  return DEEP_COLORS[player];
}

export function PlayerShape({ player, center, radius, ...paint }: PlayerShapeProps): ReactElement {
  if (player === FIRST_PLAYER) return <circle cx={center.x} cy={center.y} r={radius} {...paint} />;
  const half = radius * DIAMOND_HALF_SIDE;
  return (
    <rect
      x={center.x - half}
      y={center.y - half}
      width={2 * half}
      height={2 * half}
      rx={radius * DIAMOND_CORNER}
      transform={`rotate(45 ${center.x} ${center.y})`}
      {...paint}
    />
  );
}
