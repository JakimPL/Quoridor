import type { ReactElement } from "react";

import type { Point } from "@/board/geometry";
import { useBoardScene } from "@/board/scene";
import { readMove } from "@/game/notation";
import type { Player } from "@/game/player";
import { playerColor } from "@/icons/PlayerShape";

interface MoveBadgeProps {
  readonly notation: string;
  readonly label: number;
  readonly player: Player;
  readonly opacity: number;
}

export function MoveBadge({ notation, label, player, opacity }: MoveBadgeProps): ReactElement {
  const { unitsPerPixel } = useBoardScene();
  const { x, y } = useBadgePlace(notation);
  return (
    <g opacity={opacity}>
      <circle
        cx={x}
        cy={y}
        r={8.5 * unitsPerPixel}
        fill="var(--void)"
        stroke={playerColor(player)}
        strokeWidth={1.5 * unitsPerPixel}
      />
      <text x={x} y={y + 0.5 * unitsPerPixel} fontSize={10.5 * unitsPerPixel} fill="var(--ink)">
        {label}
      </text>
    </g>
  );
}

function useBadgePlace(notation: string): Point {
  const { geometry } = useBoardScene();
  const move = readMove(notation);
  return move.kind === "wall" ? geometry.wallBadge(move) : geometry.squareCenter(move.target);
}
