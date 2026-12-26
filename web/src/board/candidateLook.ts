import { blend } from "@/shared/numbers";

export interface CandidateLook {
  readonly fill: number;
  readonly edge: number;
  readonly glow: number;
  readonly badge: number;
}

interface LookRange {
  readonly weakest: CandidateLook;
  readonly strongest: CandidateLook;
}

const RESTING: LookRange = {
  weakest: { fill: 0.04, edge: 0.3, glow: 0, badge: 0.5 },
  strongest: { fill: 0.26, edge: 0.62, glow: 0, badge: 0.85 },
};
const FOCUSED: CandidateLook = { fill: 0.62, edge: 1, glow: 5, badge: 1 };
const PASSED_OVER: CandidateLook = { fill: 0.02, edge: 0.14, glow: 0, badge: 0.2 };

export function chooseCandidateLook(strength: number, rank: number, focusedRank: number | null): CandidateLook {
  if (focusedRank !== null) return focusedRank === rank ? FOCUSED : PASSED_OVER;
  const { weakest, strongest } = RESTING;
  return {
    fill: blend(weakest.fill, strongest.fill, strength),
    edge: blend(weakest.edge, strongest.edge, strength),
    glow: blend(weakest.glow, strongest.glow, strength),
    badge: blend(weakest.badge, strongest.badge, strength),
  };
}
