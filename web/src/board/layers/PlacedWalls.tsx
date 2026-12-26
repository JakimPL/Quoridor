import type { ReactElement } from "react";

import { WallShape } from "@/board/layers/WallShape";
import type { LastMove } from "@/board/pawnTracks";
import { glow, useBoardScene } from "@/board/scene";
import { formatMove, readMove, type Wall } from "@/game/notation";
import { playerColor } from "@/icons/PlayerShape";

interface PlacedWallsProps {
  readonly walls: readonly Wall[];
  readonly lastMove: LastMove | null;
}

export function PlacedWalls({ walls, lastMove }: PlacedWallsProps): ReactElement {
  return (
    <g data-layer="walls">
      {walls.map((wall) => (
        <WallShape key={formatMove(wall)} wall={wall} fill="var(--wall)" />
      ))}
      {lastMove !== null && <FreshWallFrame lastMove={lastMove} />}
    </g>
  );
}

function FreshWallFrame({ lastMove }: { readonly lastMove: LastMove }): ReactElement | null {
  const { unitsPerPixel } = useBoardScene();
  const move = readMove(lastMove.notation);
  if (move.kind !== "wall") return null;
  const color = playerColor(lastMove.player);
  return (
    <WallShape
      wall={move}
      margin={4 * unitsPerPixel}
      fill="none"
      stroke={color}
      strokeWidth={2.5 * unitsPerPixel}
      style={glow(color, 7 * unitsPerPixel)}
    />
  );
}
