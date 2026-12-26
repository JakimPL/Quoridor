import { PLAYERS } from "@/game/player";
import type { MoveNode, NodeId } from "@/game/tree";
import { isSideRow, type HistoryRow } from "@/history/rows";

const EDGE = 6;

export type Evaluations = ReadonlyMap<NodeId, number>;

export interface GraphSize {
  readonly width: number;
  readonly rowHeight: number;
}

export interface GraphBand {
  readonly node: MoveNode;
  readonly line: NodeId;
  readonly isSide: boolean;
  readonly top: number;
  readonly bottom: number;
}

export interface GraphPoint {
  readonly band: GraphBand;
  readonly x: number;
}

export interface GraphRun {
  readonly isSide: boolean;
  readonly startX: number;
  readonly points: readonly GraphPoint[];
}

export function graphX(firstPlayerChance: number, width: number): number {
  return EDGE + (width - 2 * EDGE) * (1 - firstPlayerChance);
}

export function layBands(rows: readonly HistoryRow[], rowHeight: number): readonly GraphBand[] {
  return rows.flatMap((row, index) =>
    PLAYERS.flatMap((player) => {
      const node = row.cells[player];
      const top = (index + player / 2) * rowHeight;
      if (node === null) return [];
      return [{ node, line: row.line, isSide: isSideRow(row), top, bottom: top + rowHeight / 2 }];
    }),
  );
}

export function traceRuns(bands: readonly GraphBand[], evaluations: Evaluations, width: number): readonly GraphRun[] {
  return [...Map.groupBy(bands, (band) => band.line).values()].flatMap((line) => traceLine(line, evaluations, width));
}

export function drawSteps(startX: number, points: readonly GraphPoint[]): string {
  const [first] = points;
  if (first === undefined) return "";
  const steps = points.map(({ x, band }) => `V${band.top}H${x.toFixed(1)}V${band.bottom}`);
  return `M${startX.toFixed(1)} ${first.band.top}${steps.join("")}`;
}

function traceLine(line: readonly GraphBand[], evaluations: Evaluations, width: number): readonly GraphRun[] {
  const runs: { isSide: boolean; startX: number; points: GraphPoint[] }[] = [];
  let openRun: GraphPoint[] | null = null;
  for (const band of line) {
    const chance = evaluations.get(band.node.id);
    if (chance === undefined) {
      openRun = null;
      continue;
    }
    const x = graphX(chance, width);
    if (openRun === null) {
      const before = evaluations.get(band.node.parent);
      openRun = [];
      runs.push({ isSide: band.isSide, startX: before === undefined ? x : graphX(before, width), points: openRun });
    }
    openRun.push({ band, x });
  }
  return runs;
}
