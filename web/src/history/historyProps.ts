import type { GameTree, NodeId } from "@/game/tree";
import type { Evaluations } from "@/history/graph";

export interface HistoryProps {
  readonly tree: GameTree;
  readonly current: NodeId;
  readonly evaluations: Evaluations | null;
  readonly playedPath: ReadonlySet<NodeId>;
  readonly onVisit: (node: NodeId) => void;
}
