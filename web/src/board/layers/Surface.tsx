import type { ReactElement } from "react";

import { MARGIN } from "@/board/geometry";
import { useBoardScene } from "@/board/scene";
import { isSameSquare, type Square } from "@/game/notation";
import { PLAYERS, type Player } from "@/game/player";
import { playerColor, PlayerShape } from "@/icons/PlayerShape";

interface SurfaceProps {
  readonly lastSquare: Square | null;
  readonly winner: Player | null;
}

export function Surface({ lastSquare, winner }: SurfaceProps): ReactElement {
  const { geometry, unitsPerPixel } = useBoardScene();
  return (
    <>
      <rect
        x={unitsPerPixel / 2}
        y={unitsPerPixel / 2}
        width={geometry.width - unitsPerPixel}
        height={geometry.height - unitsPerPixel}
        rx={MARGIN * 0.6}
        fill="var(--panel)"
        stroke="var(--edge)"
        strokeWidth={unitsPerPixel}
      />
      {PLAYERS.map((player) => (
        <GoalMarks key={player} player={player} isWinner={winner === player} />
      ))}
      {allSquares(geometry.configuration).map((square) => (
        <BoardSquare
          key={`${square.column}-${square.row}`}
          square={square}
          isLast={lastSquare !== null && isSameSquare(square, lastSquare)}
        />
      ))}
    </>
  );
}

function BoardSquare({ square, isLast }: { readonly square: Square; readonly isLast: boolean }): ReactElement {
  const { geometry } = useBoardScene();
  return <rect {...geometry.squareRectangle(square)} rx="11" fill={isLast ? "var(--slab-hi)" : "var(--slab)"} />;
}

function GoalMarks({ player, isWinner }: { readonly player: Player; readonly isWinner: boolean }): ReactElement {
  const { geometry, unitsPerPixel } = useBoardScene();
  const y = geometry.isGoalOnTop(player) ? MARGIN / 2 : geometry.height - MARGIN / 2;
  return (
    <>
      {indices(geometry.configuration.width).map((column) => (
        <PlayerShape
          key={column}
          player={player}
          center={{ x: geometry.squareCenter({ column, row: 0 }).x, y }}
          radius={Math.max(5.5, 2.6 * unitsPerPixel)}
          fill={playerColor(player)}
          fillOpacity={isWinner ? 1 : 0.6}
        />
      ))}
    </>
  );
}

function allSquares({ width, height }: { width: number; height: number }): readonly Square[] {
  return indices(height).flatMap((row) => indices(width).map((column) => ({ column, row })));
}

function indices(count: number): readonly number[] {
  return Array.from({ length: count }, (_, index) => index);
}
