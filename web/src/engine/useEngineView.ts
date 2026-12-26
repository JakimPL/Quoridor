import { useState, type Dispatch } from "react";

import type { EngineReport } from "@/engine/report";
import { useAnalysis } from "@/engine/useAnalysis";
import type { PerPlayer, Player } from "@/game/player";
import { decidedChances, isOngoing } from "@/game/position";
import type { SessionAction } from "@/game/session";
import type { ShownPosition } from "@/game/useShownPosition";
import { useStateFor } from "@/shared/useStateFor";

export interface LineFocus {
  readonly rank: number;
  readonly step: number;
}

export interface SteadyReport {
  readonly key: string;
  readonly player: Player;
  readonly report: EngineReport;
}

export interface EngineView {
  readonly isConnected: boolean;
  readonly isCurrent: boolean;
  readonly steady: SteadyReport | null;
  readonly chances: PerPlayer<number> | null;
  readonly focus: LineFocus | null;
  readonly setFocus: (focus: LineFocus | null) => void;
}

export function useEngineView(
  shown: ShownPosition | null,
  isOn: boolean,
  dispatch: Dispatch<SessionAction>,
): EngineView {
  const watched = isOn ? shown : null;
  const studied = watched !== null && isOngoing(watched.position) ? watched : null;
  const { report, isConnected } = useAnalysis(studied, (at, firstPlayerChance) => {
    dispatch({ kind: "evaluate", at, firstPlayerChance });
  });
  const [focus, setFocus] = useStateFor<LineFocus | null>(shown?.key ?? "", null);
  const steady = useSteadyReport(studied, report, focus !== null);
  return {
    isConnected,
    isCurrent: steady !== null && steady.key === studied?.key,
    steady,
    chances: watched === null ? null : currentChances(watched, report, steady),
    focus,
    setFocus,
  };
}

function useSteadyReport(
  studied: ShownPosition | null,
  report: EngineReport | null,
  isPointedAt: boolean,
): SteadyReport | null {
  const [steady, setSteady] = useState<SteadyReport | null>(null);
  const isHeld = isPointedAt && steady?.key === studied?.key;
  if (studied !== null && report !== null && steady?.report !== report && !isHeld) {
    setSteady({ key: studied.key, player: studied.position.sideToMove, report });
  }
  return studied === null ? null : steady;
}

function currentChances(
  { position }: ShownPosition,
  report: EngineReport | null,
  steady: SteadyReport | null,
): PerPlayer<number> | null {
  return decidedChances(position.outcome) ?? report?.chances ?? steady?.report.chances ?? null;
}
