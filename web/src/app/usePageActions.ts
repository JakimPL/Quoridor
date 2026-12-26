import type { Dispatch } from "react";

import type { TableView } from "@/app/tableView";
import { useKeyboard } from "@/app/useKeyboard";
import type { MoveEntry } from "@/board/useMoveEntry";
import type { GameSession, SessionAction } from "@/game/session";
import type { NodeId } from "@/game/tree";
import { MOVE_INPUT_ID } from "@/history/MoveInput";
import { steppingTargets, type SteppingTargets } from "@/history/stepping";

export interface PageActions {
  readonly targets: SteppingTargets;
  readonly visit: (node: NodeId | null) => void;
  readonly toggleEngine: () => void;
  readonly toggleRoutes: () => void;
  readonly flip: () => void;
}

export function usePageActions(
  { tree, current }: GameSession,
  dispatch: Dispatch<SessionAction>,
  { isEngineOn, isFlipped, showsRoutes }: TableView,
  onView: (change: Partial<TableView>) => void,
): PageActions {
  return {
    targets: steppingTargets(tree, current),
    visit: (node) => {
      if (node !== null) dispatch({ kind: "visit", node });
    },
    toggleEngine: () => {
      onView({ isEngineOn: !isEngineOn });
    },
    toggleRoutes: () => {
      onView({ showsRoutes: !showsRoutes });
    },
    flip: () => {
      onView({ isFlipped: !isFlipped });
    },
  };
}

export function usePageKeyboard({ targets, visit, toggleEngine, flip }: PageActions, entry: MoveEntry): void {
  const step = (target: keyof SteppingTargets) => () => {
    visit(targets[target]);
  };
  useKeyboard(
    new Map([
      ["ArrowUp", step("start")],
      ["ArrowLeft", step("back")],
      ["ArrowRight", step("forward")],
      ["ArrowDown", step("end")],
      ["h", toggleEngine],
      ["f", flip],
      ["/", focusMoveInput],
      ["Enter", entry.placePinned],
      ["Escape", entry.cancelPinned],
    ]),
  );
}

function focusMoveInput(): void {
  document.getElementById(MOVE_INPUT_ID)?.focus();
}
