import type { ReactElement } from "react";

import type { Point } from "@/board/geometry";
import { glow, useBoardScene } from "@/board/scene";
import type { Square } from "@/game/notation";
import { PLAYERS, type PerPlayer, type Player } from "@/game/player";
import { playerColor } from "@/icons/PlayerShape";

interface PawnTracksProps {
  readonly tracks: PerPlayer<readonly Square[]>;
  readonly freshStepOf: Player | null;
}

export function PawnTracks({ tracks, freshStepOf }: PawnTracksProps): ReactElement {
  const { geometry, unitsPerPixel } = useBoardScene();
  return (
    <>
      {PLAYERS.map((player) => (
        <polyline
          key={player}
          points={toPoints(tracks[player].map((square) => geometry.squareCenter(square)))}
          fill="none"
          stroke={playerColor(player)}
          strokeOpacity="0.4"
          strokeWidth={3 * unitsPerPixel}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {freshStepOf !== null && <FreshStep player={freshStepOf} track={tracks[freshStepOf]} />}
    </>
  );
}

function FreshStep({ player, track }: { readonly player: Player; readonly track: readonly Square[] }): ReactElement {
  const { geometry, unitsPerPixel } = useBoardScene();
  return (
    <polyline
      points={toPoints(track.slice(-2).map((square) => geometry.squareCenter(square)))}
      fill="none"
      stroke={playerColor(player)}
      strokeWidth={3.5 * unitsPerPixel}
      strokeLinecap="round"
      style={glow(playerColor(player), 6 * unitsPerPixel)}
    />
  );
}

export function toPoints(points: readonly Point[]): string {
  return points.map(({ x, y }) => `${x},${y}`).join(" ");
}
