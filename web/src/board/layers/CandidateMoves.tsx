import type { ReactElement } from "react";

import { chooseCandidateLook, type CandidateLook } from "@/board/candidateLook";
import { MoveBadge } from "@/board/layers/MoveBadge";
import { MoveShape } from "@/board/layers/MoveShape";
import { glow, useBoardScene } from "@/board/scene";
import { relativeStrength, type EngineLine } from "@/engine/report";
import type { Player } from "@/game/player";
import { playerColor } from "@/icons/PlayerShape";

interface CandidateMovesProps {
  readonly lines: readonly EngineLine[];
  readonly player: Player;
  readonly focusedRank: number | null;
}

interface Candidate {
  readonly rank: number;
  readonly notation: string;
  readonly look: CandidateLook;
}

export function CandidateMoves({ lines, player, focusedRank }: CandidateMovesProps): ReactElement {
  const candidates = listCandidates(lines, focusedRank).reverse();
  return (
    <g data-layer="candidates">
      {candidates.map((candidate) => (
        <CandidateShape key={candidate.rank} candidate={candidate} player={player} />
      ))}
      {candidates.map(({ rank, notation, look }) => (
        <MoveBadge key={rank} notation={notation} label={rank + 1} player={player} opacity={look.badge} />
      ))}
    </g>
  );
}

function CandidateShape({
  candidate: { notation, look },
  player,
}: {
  readonly candidate: Candidate;
  readonly player: Player;
}): ReactElement {
  const { unitsPerPixel } = useBoardScene();
  const color = playerColor(player);
  return (
    <MoveShape
      notation={notation}
      player={player}
      fill={color}
      fillOpacity={look.fill}
      stroke={color}
      strokeOpacity={look.edge}
      strokeWidth={1.25 * unitsPerPixel}
      style={look.glow > 0 ? glow(color, look.glow * unitsPerPixel) : undefined}
    />
  );
}

function listCandidates(lines: readonly EngineLine[], focusedRank: number | null): Candidate[] {
  return lines.flatMap((line, rank) => {
    const [notation] = line.moves;
    if (notation === undefined) return [];
    return [{ rank, notation, look: chooseCandidateLook(relativeStrength(line, lines), rank, focusedRank) }];
  });
}
