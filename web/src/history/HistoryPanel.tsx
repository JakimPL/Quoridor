import "@/history/historyPanel.css";

import type { ReactElement } from "react";

import type { GameTree, NodeId } from "@/game/tree";
import type { Evaluations } from "@/history/graph";
import { HistoryList } from "@/history/HistoryList";
import { HistoryHead, HistoryTable } from "@/history/HistoryTable";
import { useCurrentMoveInView } from "@/history/useCurrentMoveInView";
import type { PageMetrics } from "@/layout/metrics";
import { messages } from "@/messages";

export interface HistoryProps {
  readonly tree: GameTree;
  readonly current: NodeId;
  readonly evaluations: Evaluations | null;
  readonly playedPath: ReadonlySet<NodeId>;
  readonly onVisit: (node: NodeId) => void;
}

interface HistoryPanelProps extends HistoryProps {
  readonly metrics: PageMetrics;
}

export function HistoryPanel({ metrics, ...history }: HistoryPanelProps): ReactElement {
  const { arrangement, historyHeight, density } = metrics;
  const isWide = arrangement === "wide";
  const scroller = useCurrentMoveInView(
    history.current,
    `${arrangement}-${historyHeight}-${history.tree.nextId}`,
    density.historyRow,
  );
  return (
    <section className="history" data-region="history" aria-label={messages.history}>
      {isWide && <HistoryHead />}
      <div className="history-scroller" ref={scroller}>
        {isWide ? (
          <HistoryTable {...history} rowHeight={density.historyRow} height={historyHeight} />
        ) : (
          <HistoryList {...history} />
        )}
      </div>
    </section>
  );
}
