import { useId, type ReactElement } from "react";

import { centerOf, SQUARE_SIZE } from "@/board/geometry";
import { WallShape } from "@/board/layers/WallShape";
import { glow, useBoardScene } from "@/board/scene";
import { readMove, type Square, type Wall } from "@/game/notation";
import type { Player } from "@/game/player";
import { playerColor, PlayerShape } from "@/icons/PlayerShape";

interface MovePreviewProps {
  readonly notation: string;
  readonly player: Player;
  readonly isLegal: boolean;
  readonly isPinned: boolean;
}

export function MovePreview({ notation, player, isLegal, isPinned }: MovePreviewProps): ReactElement {
  const move = readMove(notation);
  return (
    <g data-layer="preview" data-move={notation} data-legal={isLegal}>
      {move.kind === "wall" && isLegal && <LegalWall wall={move} player={player} isPinned={isPinned} />}
      {move.kind === "wall" && !isLegal && <RefusedWall wall={move} />}
      {move.kind === "pawn" && isLegal && <PawnGhost square={move.target} player={player} />}
    </g>
  );
}

function PawnGhost({ square, player }: { readonly square: Square; readonly player: Player }): ReactElement {
  const { geometry, unitsPerPixel } = useBoardScene();
  return (
    <PlayerShape
      player={player}
      center={geometry.squareCenter(square)}
      radius={SQUARE_SIZE * 0.36}
      fill={playerColor(player)}
      fillOpacity={0.55}
      stroke="var(--light)"
      strokeWidth={1.5 * unitsPerPixel}
    />
  );
}

interface LegalWallProps {
  readonly wall: Wall;
  readonly player: Player;
  readonly isPinned: boolean;
}

function LegalWall({ wall, player, isPinned }: LegalWallProps): ReactElement {
  const { unitsPerPixel } = useBoardScene();
  return (
    <>
      <WallShape
        wall={wall}
        fill={playerColor(player)}
        stroke="var(--light)"
        strokeWidth={(isPinned ? 2.5 : 1.5) * unitsPerPixel}
        style={glow("var(--light)", 7 * unitsPerPixel)}
      />
      {isPinned && (
        <WallShape
          wall={wall}
          margin={6 * unitsPerPixel}
          fill="none"
          stroke="var(--light)"
          strokeWidth={1.5 * unitsPerPixel}
          strokeDasharray={`${4 * unitsPerPixel} ${4 * unitsPerPixel}`}
        />
      )}
    </>
  );
}

function RefusedWall({ wall }: { readonly wall: Wall }): ReactElement {
  const { geometry, unitsPerPixel } = useBoardScene();
  const hatchId = useId();
  const stripe = 7 * unitsPerPixel;
  const { x, y } = centerOf(geometry.wallRectangle(wall));
  const arm = 3.6 * unitsPerPixel;
  return (
    <>
      <pattern id={hatchId} width={stripe} height={stripe} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width={stripe} height={stripe} fill="var(--danger)" fillOpacity="0.28" />
        <rect width={3 * unitsPerPixel} height={stripe} fill="var(--danger)" />
      </pattern>
      <WallShape wall={wall} fill={`url(#${hatchId})`} stroke="var(--danger)" strokeWidth={1.5 * unitsPerPixel} />
      <circle cx={x} cy={y} r={9 * unitsPerPixel} fill="var(--danger)" />
      <path
        d={`M${x - arm} ${y - arm}l${2 * arm} ${2 * arm}M${x + arm} ${y - arm}l${-2 * arm} ${2 * arm}`}
        stroke="var(--danger-ink)"
        strokeWidth={2 * unitsPerPixel}
        strokeLinecap="round"
      />
    </>
  );
}
