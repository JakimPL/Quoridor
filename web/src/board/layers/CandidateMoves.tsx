import type { ReactElement } from "react";

import { MoveBadge } from "@/board/layers/MoveBadge";
import { MoveShape } from "@/board/layers/MoveShape";
import { glow, useBoardScene } from "@/board/scene";
import { relativeAttention, type EngineLine } from "@/engine/report";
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

interface CandidateLook {
  readonly fill: number;
  readonly edge: number;
  readonly glow: number;
  readonly badge: number;
}

const FOCUSED_LOOK: CandidateLook = { fill: 0.96, edge: 1, glow: 12, badge: 1 };
const UNFOCUSED_LOOK: CandidateLook = { fill: 0.05, edge: 0.18, glow: 0, badge: 0.22 };
const FAINTEST_GLOW = 1;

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
      strokeWidth={1.5 * unitsPerPixel}
      style={look.glow > FAINTEST_GLOW ? glow(color, look.glow * unitsPerPixel) : undefined}
    />
  );
}

function listCandidates(lines: readonly EngineLine[], focusedRank: number | null): Candidate[] {
  return lines.flatMap((line, rank) => {
    const [notation] = line.moves;
    if (notation === undefined) return [];
    return [{ rank, notation, look: chooseLook(relativeAttention(line, lines), rank, focusedRank) }];
  });
}

function chooseLook(attention: number, rank: number, focusedRank: number | null): CandidateLook {
  if (focusedRank !== null) return focusedRank === rank ? FOCUSED_LOOK : UNFOCUSED_LOOK;
  return { fill: 0.12 + 0.82 * attention, edge: Math.max(0.55, attention), glow: 11 * attention, badge: 1 };
}
