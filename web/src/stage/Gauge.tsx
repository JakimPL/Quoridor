import "@/stage/gauge.css";

import type { ReactElement } from "react";

import { FIRST_PLAYER, opponentOf, type PerPlayer, type Player } from "@/game/player";
import { playerColor } from "@/icons/PlayerShape";
import { messages } from "@/messages";
import { splitPercent } from "@/shared/numbers";

interface GaugeProps {
  readonly chances: PerPlayer<number> | null;
  readonly topPlayer: Player;
}

export function Gauge({ chances, topPlayer }: GaugeProps): ReactElement {
  if (chances === null) return <div className="gauge-space" />;
  const label = messages.gauge(splitPercent(chances[FIRST_PLAYER]));
  return (
    <div className="gauge-space">
      <div className="gauge" role="img" aria-label={label} title={label}>
        <i style={{ height: `${100 * chances[topPlayer]}%`, background: playerColor(topPlayer) }} />
        <i style={{ background: playerColor(opponentOf(topPlayer)) }} />
      </div>
      <span className="gauge-middle" />
    </div>
  );
}
