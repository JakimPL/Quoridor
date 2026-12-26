import type { PerPlayer } from "@/game/player";
import { lineFrom, nodeAt, ROOT, type GameTree, type MoveNode, type NodeId } from "@/game/tree";

export interface HistoryRow {
  readonly line: NodeId;
  readonly depth: number;
  readonly round: number;
  readonly cells: PerPlayer<MoveNode | null>;
}

export function layRows(tree: GameTree): readonly HistoryRow[] {
  const [first] = nodeAt(tree, ROOT).children;
  return first === undefined ? [] : layLine(tree, first, 0);
}

export function isSideRow(row: HistoryRow): boolean {
  return row.depth > 0;
}

export function startsLine(row: HistoryRow): boolean {
  return rowHolds(row, row.line);
}

export function rowHolds(row: HistoryRow, id: NodeId): boolean {
  return row.cells.some((cell) => cell?.id === id);
}

function layLine(tree: GameTree, line: NodeId, depth: number): readonly HistoryRow[] {
  return pairIntoRounds(lineFrom(tree, line)).flatMap(([round, cells]) => [
    { line, depth, round, cells },
    ...cells.flatMap((cell) => (cell === null ? [] : laySideLines(tree, cell, depth + 1))),
  ]);
}

function laySideLines(tree: GameTree, node: MoveNode, depth: number): readonly HistoryRow[] {
  const [mainChoice, ...otherChoices] = nodeAt(tree, node.parent).children;
  return mainChoice === node.id ? otherChoices.flatMap((id) => layLine(tree, id, depth)) : [];
}

function pairIntoRounds(line: readonly MoveNode[]): readonly (readonly [number, HistoryRow["cells"]])[] {
  const rounds = new Map<number, [MoveNode | null, MoveNode | null]>();
  for (const node of line) {
    const round = Math.ceil(node.moveNumber / 2);
    const cells = rounds.get(round) ?? [null, null];
    cells[node.moveNumber % 2 === 1 ? 0 : 1] = node;
    rounds.set(round, cells);
  }
  return [...rounds];
}
