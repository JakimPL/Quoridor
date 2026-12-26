import type { ReactElement } from "react";

import { SQUARE_SIZE } from "@/board/geometry";
import { MoveBadge } from "@/board/layers/MoveBadge";
import { WallShape } from "@/board/layers/WallShape";
import { useBoardScene } from "@/board/scene";
import { readMove, type Square } from "@/game/notation";
import { opponentOf, type Player } from "@/game/player";
import type { Position } from "@/game/position";
import { playerColor, PlayerShape } from "@/icons/PlayerShape";

interface ContinuationProps {
  readonly position: Position;
  readonly moves: readonly string[];
}

interface ContinuationStep {
  readonly notation: string;
  readonly player: Player;
  readonly from: Square;
}

export function Continuation({ position, moves }: ContinuationProps): ReactElement {
  const steps = listSteps(position, moves);
  return (
    <g data-layer="continuation">
      {steps.map((step, index) => (
        <StepTrack key={index} step={step} />
      ))}
      {steps.map((step, index) => (
        <StepShape key={index} step={step} label={index + 1} />
      ))}
    </g>
  );
}

function StepTrack({ step }: { readonly step: ContinuationStep }): ReactElement | null {
  const { geometry, unitsPerPixel } = useBoardScene();
  const move = readMove(step.notation);
  if (move.kind === "wall") return null;
  const from = geometry.squareCenter(step.from);
  const target = geometry.squareCenter(move.target);
  return (
    <line
      x1={from.x}
      y1={from.y}
      x2={target.x}
      y2={target.y}
      stroke={playerColor(step.player)}
      strokeWidth={3 * unitsPerPixel}
      strokeLinecap="round"
    />
  );
}

function StepShape({ step, label }: { readonly step: ContinuationStep; readonly label: number }): ReactElement {
  const { geometry, unitsPerPixel } = useBoardScene();
  const move = readMove(step.notation);
  const paint = { fill: playerColor(step.player), stroke: "var(--void)", strokeWidth: 1.5 * unitsPerPixel };
  if (move.kind === "wall") {
    return (
      <>
        <WallShape wall={move} fillOpacity={0.9} {...paint} />
        <MoveBadge notation={step.notation} label={label} player={step.player} opacity={1} />
      </>
    );
  }
  const center = geometry.squareCenter(move.target);
  return (
    <>
      <PlayerShape player={step.player} center={center} radius={SQUARE_SIZE * 0.26} {...paint} />
      <text x={center.x} y={center.y + 0.5 * unitsPerPixel} fontSize={11 * unitsPerPixel} fill="var(--void)">
        {label}
      </text>
    </>
  );
}

function listSteps(position: Position, moves: readonly string[]): readonly ContinuationStep[] {
  const pawns: [Square, Square] = [position.players[0].pawn, position.players[1].pawn];
  let player = position.sideToMove;
  return moves.map((notation) => {
    const step = { notation, player, from: pawns[player] };
    const move = readMove(notation);
    if (move.kind === "pawn") pawns[player] = move.target;
    player = opponentOf(player);
    return step;
  });
}
