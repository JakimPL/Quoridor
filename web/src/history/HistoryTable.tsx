import "@/history/historyTable.css";

import type { ReactElement } from "react";

import { FIRST_PLAYER, SECOND_PLAYER } from "@/game/player";
import type { MoveNode, NodeId } from "@/game/tree";
import { EvaluationGraph } from "@/history/EvaluationGraph";
import type { HistoryProps } from "@/history/historyProps";
import { MoveButton } from "@/history/MoveButton";
import { isSideRow, layRows, rowHolds, startsLine, type HistoryRow } from "@/history/rows";
import { PlayerMark } from "@/icons/PlayerMark";
import { HISTORY_HEAD } from "@/layout/metrics";
import { messages } from "@/messages";
import type { CustomStyle } from "@/shared/customStyle";

const SPINE_WIDTH = 96;
const SPINE_STYLE: CustomStyle = { "--spine": `${SPINE_WIDTH}px` };

interface HistoryTableProps extends HistoryProps {
  readonly rowHeight: number;
  readonly height: number;
}

export function HistoryTable(props: HistoryTableProps): ReactElement {
  const { tree, current, evaluations, playedPath, rowHeight, height, onVisit } = props;
  const rows = layRows(tree);
  const visibleRows = Math.floor((height - HISTORY_HEAD) / rowHeight);
  const lastRound = Math.max(0, ...rows.filter((row) => !isSideRow(row)).map((row) => row.round));
  return (
    <div className="history-table" style={SPINE_STYLE}>
      <div className="history-rows">
        {rows.map((row) => (
          <Row key={rowKey(row)} row={row} current={current} onVisit={onVisit} />
        ))}
        <FutureRounds after={lastRound} count={Math.max(0, visibleRows - rows.length)} />
      </div>
      <div className="history-spine">
        {evaluations !== null && (
          <EvaluationGraph
            rows={rows}
            evaluations={evaluations}
            playedPath={playedPath}
            current={current}
            size={{ width: SPINE_WIDTH, rowHeight }}
            onVisit={onVisit}
          />
        )}
      </div>
    </div>
  );
}

export function HistoryHead(): ReactElement {
  return (
    <div className="history-head" aria-hidden="true" style={SPINE_STYLE}>
      <PlayerMark player={FIRST_PLAYER} size={13} />
      <PlayerMark player={SECOND_PLAYER} size={13} />
    </div>
  );
}

interface RowProps {
  readonly row: HistoryRow;
  readonly current: NodeId;
  readonly onVisit: (node: NodeId) => void;
}

function Row({ row, current, onVisit }: RowProps): ReactElement {
  const [first, second] = row.cells;
  const style: CustomStyle = { "--depth": row.depth };
  const cell = (node: MoveNode | null): ReactElement | null =>
    node === null ? null : <MoveButton node={node} isCurrent={node.id === current} onVisit={onVisit} />;
  return (
    <div
      className="history-row"
      data-line={isSideRow(row) ? "side" : "main"}
      data-starts-line={startsLine(row)}
      data-is-current={rowHolds(row, current)}
      style={style}
      title={isSideRow(row) ? messages.sideLine : undefined}
    >
      <span className="history-round">{row.round}</span>
      <span className="history-cell">{cell(first)}</span>
      <span className="history-cell">{cell(second)}</span>
    </div>
  );
}

function FutureRounds({ after, count }: { readonly after: number; readonly count: number }): ReactElement {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="history-row" data-line="future" aria-hidden="true">
          <span className="history-round">{after + index + 1}</span>
        </div>
      ))}
    </>
  );
}

function rowKey(row: HistoryRow): string {
  return `${row.line}-${row.round}`;
}
