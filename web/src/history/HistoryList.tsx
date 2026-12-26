import "@/history/historyList.css";

import type { ReactElement } from "react";

import type { HistoryProps } from "@/history/HistoryPanel";
import { MoveButton } from "@/history/MoveButton";
import { isSideRow, layRows, startsLine } from "@/history/rows";

export function HistoryList({ tree, current, onVisit }: HistoryProps): ReactElement {
  return (
    <div className="history-list">
      {layRows(tree).map((row) => (
        <span
          key={`${row.line}-${row.round}`}
          className="history-list-round"
          data-line={isSideRow(row) ? "side" : "main"}
          data-starts-line={startsLine(row)}
        >
          <span className="history-round">
            {row.round}
            {row.cells[0] === null ? "…" : "."}
          </span>
          {row.cells.map(
            (node) =>
              node !== null && (
                <MoveButton key={node.id} node={node} isCurrent={node.id === current} onVisit={onVisit} />
              ),
          )}
        </span>
      ))}
    </div>
  );
}
