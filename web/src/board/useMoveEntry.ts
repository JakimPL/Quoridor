import type { PreviewedMove } from "@/board/marks";
import { describeEntry, isWall, type PinnedWall, type RefusedPreview } from "@/board/previews";
import type { PointingPrecision } from "@/board/target";
import { turnWall } from "@/board/turnWall";
import { useTypedMove, type TypedMove } from "@/board/useTypedMove";
import { formatMove, readMove } from "@/game/notation";
import { judgeMove, type Position } from "@/game/position";
import type { ShownPosition } from "@/game/useShownPosition";
import { messages } from "@/messages";
import { useStateFor } from "@/shared/useStateFor";

export interface MoveEntryRules {
  readonly canAct: boolean;
  readonly confirmsWalls: boolean;
  readonly reasonToWait: string;
}

export interface MoveEntryActions {
  readonly play: (notation: string) => void;
  readonly refuse: (reason: string) => void;
}

export interface MoveEntry {
  readonly previews: readonly PreviewedMove[];
  readonly foreseen: string | null;
  readonly refusedPreview: RefusedPreview | null;
  readonly pinned: PinnedWall | null;
  readonly typed: TypedMove;
  readonly point: (notation: string | null) => void;
  readonly press: (notation: string | null, precision: PointingPrecision) => void;
  readonly submitTyped: () => void;
  readonly turnPinned: () => void;
  readonly cancelPinned: () => void;
  readonly placePinned: () => void;
}

export function useMoveEntry(
  shown: ShownPosition | null,
  { canAct, confirmsWalls, reasonToWait }: MoveEntryRules,
  actions: MoveEntryActions,
): MoveEntry {
  const key = shown?.key ?? "";
  const [hovered, setHovered] = useStateFor<string | null>(key, null);
  const [pinned, setPinned] = useStateFor<string | null>(key, null);
  const position = canAct && shown !== null ? shown.position : null;
  const typed = useTypedMove(position);

  const attempt = (notation: string): boolean => {
    if (position !== null) return playIfLegal(position, notation, actions);
    actions.refuse(reasonToWait);
    return false;
  };
  const press = (notation: string | null, precision: PointingPrecision): void => {
    if (position === null) {
      actions.refuse(reasonToWait);
      return;
    }
    if (notation === null) return;
    const needsConfirmation = isWall(notation) && (precision === "coarse" || confirmsWalls);
    if (!needsConfirmation || notation === pinned) {
      attempt(notation);
      return;
    }
    setHovered(null);
    setPinned(notation);
  };

  return {
    ...describeEntry(position, pinned, hovered ?? typed.previewed),
    typed,
    press,
    point: (notation) => {
      if (notation !== hovered) setHovered(notation);
    },
    submitTyped: () => {
      if (attempt(typed.notation)) typed.clear();
    },
    turnPinned: () => {
      if (shown !== null && pinned !== null) setPinned(turnNotation(shown, pinned));
    },
    cancelPinned: () => {
      setPinned(null);
    },
    placePinned: () => {
      if (pinned !== null) attempt(pinned);
    },
  };
}

function playIfLegal(position: Position, notation: string, { play, refuse }: MoveEntryActions): boolean {
  const verdict = judgeMove(position, notation);
  if (verdict.kind === "legal") play(notation);
  else refuse(messages.refusal(verdict));
  return verdict.kind === "legal";
}

function turnNotation(shown: ShownPosition, notation: string): string {
  const move = readMove(notation);
  return move.kind === "wall" ? formatMove(turnWall(shown.record.configuration, move)) : notation;
}
