import type { CSSProperties, ReactElement } from "react";

import { SQUARE_SIZE } from "@/board/geometry";
import { WallShape } from "@/board/layers/WallShape";
import { useBoardScene } from "@/board/scene";
import { readMove } from "@/game/notation";
import type { Player } from "@/game/player";
import { PlayerShape } from "@/icons/PlayerShape";

const PAWN_RADIUS = SQUARE_SIZE * 0.34;

interface MoveShapeProps {
  readonly notation: string;
  readonly player: Player;
  readonly fill: string;
  readonly fillOpacity?: number;
  readonly stroke: string;
  readonly strokeOpacity?: number;
  readonly strokeWidth: number;
  readonly style?: CSSProperties | undefined;
}

export function MoveShape({ notation, player, ...paint }: MoveShapeProps): ReactElement {
  const { geometry } = useBoardScene();
  const move = readMove(notation);
  if (move.kind === "wall") return <WallShape wall={move} {...paint} />;
  return <PlayerShape player={player} center={geometry.squareCenter(move.target)} radius={PAWN_RADIUS} {...paint} />;
}
