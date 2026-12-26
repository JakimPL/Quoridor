import type { GameTable } from "@/stage/useGameTable";
import type { BoardMarks, EngineMarks } from "@/board/marks";
import type { EngineView } from "@/engine/useEngineView";

export interface MarkChoices {
  readonly showsTargets: boolean;
  readonly showsRoutes: boolean;
}

export function gatherBoardMarks(table: GameTable, { showsTargets, showsRoutes }: MarkChoices): BoardMarks {
  const { shown, foreseen, entry, engine, hints, canAct } = table;
  return {
    engine: engineMarks(engine),
    routes: showsRoutes ? (foreseen ?? shown?.position ?? null) : null,
    hint: hints.hint === null || hints.stage === null ? null : { hint: hints.hint, stage: hints.stage },
    previews: entry.previews,
    showsTargets: showsTargets && canAct,
  };
}

function engineMarks({ steady, isCurrent, focus }: EngineView): EngineMarks | null {
  if (steady === null || !isCurrent) return null;
  const { lines } = steady.report;
  if (focus === null || focus.step === 0) {
    return { kind: "candidates", lines, focusedRank: focus?.rank ?? null };
  }
  return { kind: "continuation", moves: lines[focus.rank]?.moves.slice(0, focus.step + 1) ?? [] };
}
