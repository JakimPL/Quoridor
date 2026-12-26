import type { ReactElement } from "react";

import { MoveShape } from "@/board/layers/MoveShape";
import { glow, useBoardScene } from "@/board/scene";
import type { Hint, HintStage } from "@/engine/hint";
import type { Player } from "@/game/player";
import { playerColor } from "@/icons/PlayerShape";

interface HintMarkProps {
  readonly hint: Hint;
  readonly stage: HintStage;
  readonly player: Player;
}

export function HintMark({ hint, stage, player }: HintMarkProps): ReactElement | null {
  const { geometry, unitsPerPixel } = useBoardScene();
  switch (stage) {
    case "kind":
      return null;
    case "area":
      return (
        <rect
          data-layer="hint-area"
          {...geometry.areaRectangle(hint.area)}
          rx="16"
          fill="var(--light)"
          fillOpacity="0.04"
          stroke="var(--light)"
          strokeOpacity="0.5"
          strokeWidth={1.25 * unitsPerPixel}
          strokeDasharray={`${7 * unitsPerPixel} ${6 * unitsPerPixel}`}
        />
      );
    case "move":
      return (
        <g data-layer="hint-move">
          <MoveShape
            notation={hint.move}
            player={player}
            fill={playerColor(player)}
            fillOpacity={0.4}
            stroke={playerColor(player)}
            strokeWidth={1.5 * unitsPerPixel}
            style={glow(playerColor(player), 4 * unitsPerPixel)}
          />
        </g>
      );
  }
}
