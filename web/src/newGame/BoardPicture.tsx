import type { ReactElement } from "react";

import { startingSquares, type GameConfiguration } from "@/game/configuration";
import type { Square } from "@/game/notation";
import { PLAYERS } from "@/game/player";
import { playerColor, PlayerShape } from "@/icons/PlayerShape";

const SQUARE = 10;
const PITCH = 12.6;

export function BoardPicture({ configuration }: { readonly configuration: GameConfiguration }): ReactElement {
  const { width, height } = configuration;
  const pawns = startingSquares(configuration);
  const corner = ({ column, row }: Square): { x: number; y: number } => ({
    x: column * PITCH,
    y: (height - 1 - row) * PITCH,
  });
  return (
    <svg viewBox={`-1 -1 ${width * PITCH} ${height * PITCH}`} aria-hidden="true">
      {Array.from({ length: width * height }, (_, index) => {
        const { x, y } = corner({ column: index % width, row: Math.floor(index / width) });
        return <rect key={index} x={x} y={y} width={SQUARE} height={SQUARE} rx="2" fill="var(--slab-hi)" />;
      })}
      {PLAYERS.map((player) => {
        const { x, y } = corner(pawns[player]);
        const center = { x: x + SQUARE / 2, y: y + SQUARE / 2 };
        return <PlayerShape key={player} player={player} center={center} radius={3.4} fill={playerColor(player)} />;
      })}
    </svg>
  );
}
