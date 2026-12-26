import type { ReactElement } from "react";

import type { Player } from "@/game/player";
import { playerColor, PlayerShape } from "@/icons/PlayerShape";

interface PlayerMarkProps {
  readonly player: Player;
  readonly size: number;
}

export function PlayerMark({ player, size }: PlayerMarkProps): ReactElement {
  return (
    <svg className="player-mark" width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <PlayerShape player={player} center={{ x: 10, y: 10 }} radius={8.5} fill={playerColor(player)} />
    </svg>
  );
}
