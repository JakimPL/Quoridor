import type { ReactElement } from "react";

import { FIRST_PLAYER, SECOND_PLAYER } from "@/game/player";
import { playerColor, PlayerShape } from "@/icons/PlayerShape";

const SQUARE_CORNERS = [
  { x: 1, y: 1 },
  { x: 15, y: 1 },
  { x: 1, y: 15 },
  { x: 15, y: 15 },
];

export function BrandMark(): ReactElement {
  return (
    <svg className="brand-mark" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true">
      {SQUARE_CORNERS.map(({ x, y }) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="10" height="10" rx="2" fill="var(--slab-hi)" />
      ))}
      <rect y="11.6" width="26" height="2.8" rx="1.4" fill="var(--wall)" />
      <PlayerShape player={FIRST_PLAYER} center={{ x: 20, y: 6 }} radius={2.8} fill={playerColor(FIRST_PLAYER)} />
      <PlayerShape player={SECOND_PLAYER} center={{ x: 6, y: 20 }} radius={2.8} fill={playerColor(SECOND_PLAYER)} />
    </svg>
  );
}
