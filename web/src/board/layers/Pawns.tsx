import type { ReactElement } from "react";

import { SQUARE_SIZE } from "@/board/geometry";
import { glow, useBoardScene } from "@/board/scene";
import type { Square } from "@/game/notation";
import { PLAYERS, type Player } from "@/game/player";
import { litPlayer, type Position } from "@/game/position";
import { deepPlayerColor, playerColor, PlayerShape } from "@/icons/PlayerShape";

export function Pawns({ position }: { readonly position: Position }): ReactElement {
  const lit = litPlayer(position);
  return (
    <g data-layer="pawns">
      {PLAYERS.map((player) => (
        <Pawn key={player} player={player} square={position.players[player].pawn} isLit={player === lit} />
      ))}
    </g>
  );
}

interface PawnProps {
  readonly player: Player;
  readonly square: Square;
  readonly isLit: boolean;
}

function Pawn({ player, square, isLit }: PawnProps): ReactElement {
  const { geometry, unitsPerPixel } = useBoardScene();
  const center = geometry.squareCenter(square);
  return (
    <g opacity={isLit ? 1 : 0.82} style={isLit ? glow(playerColor(player), 10 * unitsPerPixel) : undefined}>
      {isLit && (
        <PlayerShape
          player={player}
          center={center}
          radius={SQUARE_SIZE * 0.46}
          fill="none"
          stroke="var(--light)"
          strokeWidth={2 * unitsPerPixel}
        />
      )}
      <PlayerShape player={player} center={center} radius={SQUARE_SIZE * 0.36} fill={deepPlayerColor(player)} />
      <PlayerShape player={player} center={center} radius={SQUARE_SIZE * 0.27} fill={playerColor(player)} />
      <PlayerShape
        player={player}
        center={center}
        radius={SQUARE_SIZE * 0.11}
        fill="var(--light)"
        fillOpacity={isLit ? 0.6 : 0.22}
      />
    </g>
  );
}
