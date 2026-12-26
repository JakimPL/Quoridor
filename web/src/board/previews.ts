import type { PreviewedMove } from "@/board/marks";
import { readMove } from "@/game/notation";
import { judgeMove, type Position, type RefusedVerdict } from "@/game/position";

export interface PinnedWall {
  readonly notation: string;
  readonly isLegal: boolean;
}

export interface RefusedPreview {
  readonly notation: string;
  readonly verdict: RefusedVerdict;
}

export interface EntryDescription {
  readonly previews: readonly PreviewedMove[];
  readonly foreseen: string | null;
  readonly refusedPreview: RefusedPreview | null;
  readonly pinned: PinnedWall | null;
}

const NOTHING_ENTERED: EntryDescription = { previews: [], foreseen: null, refusedPreview: null, pinned: null };

export function describeEntry(
  position: Position | null,
  pinned: string | null,
  pointedAt: string | null,
): EntryDescription {
  if (position === null) return NOTHING_ENTERED;
  const considered = pointedAt ?? pinned;
  return {
    previews: listPreviews(position, pinned, pointedAt),
    foreseen: findLegalWall(position, considered),
    refusedPreview: findRefusal(position, considered),
    pinned: pinned === null ? null : { notation: pinned, isLegal: position.legalMoves.has(pinned) },
  };
}

export function isWall(notation: string): boolean {
  return readMove(notation).kind === "wall";
}

function findLegalWall(position: Position, notation: string | null): string | null {
  return notation !== null && isWall(notation) && position.legalMoves.has(notation) ? notation : null;
}

function findRefusal(position: Position, notation: string | null): RefusedPreview | null {
  if (notation === null) return null;
  const verdict = judgeMove(position, notation);
  return verdict.kind === "refused-wall" ? { notation, verdict } : null;
}

function listPreviews(position: Position, pinned: string | null, pointedAt: string | null): readonly PreviewedMove[] {
  const preview = (notation: string, isPinned: boolean): PreviewedMove => ({
    notation,
    isLegal: position.legalMoves.has(notation),
    isPinned,
  });
  const previews = pinned === null ? [] : [preview(pinned, true)];
  if (pointedAt === null || pointedAt === pinned || !canBeDrawn(position, pointedAt)) return previews;
  return [...previews, preview(pointedAt, false)];
}

function canBeDrawn(position: Position, notation: string): boolean {
  const { kind } = judgeMove(position, notation);
  return kind === "legal" || kind === "refused-wall";
}
