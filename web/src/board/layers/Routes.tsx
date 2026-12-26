import type { ReactElement } from "react";

import type { Point } from "@/board/geometry";
import { toPoints } from "@/board/layers/PawnTracks";
import { useBoardScene } from "@/board/scene";
import { FIRST_PLAYER, PLAYERS, type Player } from "@/game/player";
import type { Position } from "@/game/position";
import { playerColor, PlayerShape } from "@/icons/PlayerShape";

const SIDE_SHIFT = 9;

export function Routes({ position }: { readonly position: Position }): ReactElement {
  return (
    <g data-layer="routes">
      {PLAYERS.map((player) => (
        <Route key={player} player={player} position={position} />
      ))}
    </g>
  );
}

function Route({ player, position }: { readonly player: Player; readonly position: Position }): ReactElement | null {
  const { geometry, unitsPerPixel } = useBoardScene();
  const shift = player === FIRST_PLAYER ? -SIDE_SHIFT : SIDE_SHIFT;
  const points = position.players[player].route.map((square) => shifted(geometry.squareCenter(square), shift));
  const end = points.at(-1);
  if (end === undefined || points.length < 2) return null;
  const dashes = player === FIRST_PLAYER ? [7, 5] : [1, 6];
  return (
    <>
      <polyline
        points={toPoints(points)}
        fill="none"
        stroke={playerColor(player)}
        strokeWidth={2 * unitsPerPixel}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={dashes.map((length) => length * unitsPerPixel).join(" ")}
      />
      <PlayerShape player={player} center={end} radius={6 * unitsPerPixel} fill={playerColor(player)} />
    </>
  );
}

function shifted({ x, y }: Point, by: number): Point {
  return { x: x + by, y: y + by };
}
