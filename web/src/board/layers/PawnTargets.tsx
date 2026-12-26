import type { ReactElement } from "react";

import { useBoardScene } from "@/board/scene";
import { readMove } from "@/game/notation";
import type { Position } from "@/game/position";

export function PawnTargets({ position }: { readonly position: Position }): ReactElement {
  const { geometry, unitsPerPixel } = useBoardScene();
  const steps = [...position.legalMoves].map(readMove).filter((move) => move.kind === "pawn");
  return (
    <g data-layer="targets">
      {steps.map(({ target }) => {
        const { x, y } = geometry.squareCenter(target);
        return (
          <circle
            key={`${target.column}-${target.row}`}
            cx={x}
            cy={y}
            r={Math.max(8, 3.5 * unitsPerPixel)}
            fill="var(--ink-3)"
          />
        );
      })}
    </g>
  );
}
