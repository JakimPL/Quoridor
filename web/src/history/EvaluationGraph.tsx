import "@/history/evaluationGraph.css";

import { useId, type ReactElement } from "react";

import type { NodeId } from "@/game/tree";
import {
  drawSteps,
  layBands,
  traceRuns,
  type Evaluations,
  type GraphBand,
  type GraphPoint,
  type GraphRun,
  type GraphSize,
} from "@/history/graph";
import type { HistoryRow } from "@/history/rows";
import { messages } from "@/messages";
import { splitPercent } from "@/shared/numbers";

interface EvaluationGraphProps {
  readonly rows: readonly HistoryRow[];
  readonly evaluations: Evaluations;
  readonly playedPath: ReadonlySet<NodeId>;
  readonly current: NodeId;
  readonly size: GraphSize;
  readonly onVisit: (node: NodeId) => void;
}

export function EvaluationGraph(props: EvaluationGraphProps): ReactElement {
  const { rows, evaluations, playedPath, current, size, onVisit } = props;
  const bands = layBands(rows, size.rowHeight);
  const runs = traceRuns(bands, evaluations, size.width);
  const height = rows.length * size.rowHeight;
  const head = runs.flatMap((run) => run.points).find((point) => point.band.node.id === current);
  return (
    <svg
      className="evaluation-graph"
      width={size.width}
      height={height}
      role="img"
      aria-label={messages.evaluationGraph}
    >
      {runs
        .filter((run) => !run.isSide)
        .map((run) => (
          <RunArea key={runKey(run)} run={run} width={size.width} height={height} />
        ))}
      {runs.map((run) => (
        <RunTrace key={runKey(run)} run={run} playedPath={playedPath} />
      ))}
      {head !== undefined && <circle className="graph-head" cx={head.x} cy={head.band.bottom} r="4.5" />}
      {bands.map((band) => (
        <BandTarget
          key={band.node.id}
          band={band}
          chance={evaluations.get(band.node.id)}
          width={size.width}
          onVisit={onVisit}
        />
      ))}
    </svg>
  );
}

interface BandTargetProps {
  readonly band: GraphBand;
  readonly chance: number | undefined;
  readonly width: number;
  readonly onVisit: (node: NodeId) => void;
}

function BandTarget({ band, chance, width, onVisit }: BandTargetProps): ReactElement | null {
  if (chance === undefined) return null;
  return (
    <rect
      y={band.top}
      width={width}
      height={band.bottom - band.top}
      fill="transparent"
      onClick={() => {
        onVisit(band.node.id);
      }}
    >
      <title>{messages.gauge(splitPercent(chance))}</title>
    </rect>
  );
}

function RunTrace({
  run,
  playedPath,
}: {
  readonly run: GraphRun;
  readonly playedPath: ReadonlySet<NodeId>;
}): ReactElement {
  const played = run.points.filter((point) => playedPath.has(point.band.node.id));
  const ahead = run.points.slice(played.length);
  const turningPoint = played.at(-1);
  return (
    <g className="graph-trace" data-line={run.isSide ? "side" : "main"}>
      <path data-part="ahead" d={drawSteps(turningPoint?.x ?? run.startX, ahead)} />
      <path data-part="played" d={drawSteps(run.startX, played)} />
    </g>
  );
}

function RunArea({
  run,
  width,
  height,
}: {
  readonly run: GraphRun;
  readonly width: number;
  readonly height: number;
}): ReactElement {
  const clipId = useId();
  const middle = width / 2;
  const area = `${drawSteps(run.startX, run.points)}H${middle}V${topOf(run.points)}Z`;
  return (
    <>
      <clipPath id={`${clipId}-first`}>
        <rect width={middle} height={height} />
      </clipPath>
      <clipPath id={`${clipId}-second`}>
        <rect x={middle} width={middle} height={height} />
      </clipPath>
      <path d={area} fill="var(--player-first)" fillOpacity="0.38" clipPath={`url(#${clipId}-first)`} />
      <path d={area} fill="var(--player-second)" fillOpacity="0.38" clipPath={`url(#${clipId}-second)`} />
    </>
  );
}

function runKey(run: GraphRun): string {
  return run.points.map((point) => point.band.node.id).join("-");
}

function topOf(points: readonly GraphPoint[]): number {
  return points[0]?.band.top ?? 0;
}
