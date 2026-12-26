import type { ReactElement } from "react";

import { playerWhoMadeMove } from "@/game/player";
import type { MoveNode, NodeId } from "@/game/tree";
import { MoveText } from "@/icons/MoveText";

interface MoveButtonProps {
  readonly node: MoveNode;
  readonly isCurrent: boolean;
  readonly onVisit: (node: NodeId) => void;
}

export function MoveButton({ node, isCurrent, onVisit }: MoveButtonProps): ReactElement {
  return (
    <button
      className="move-button"
      type="button"
      data-player={playerWhoMadeMove(node.moveNumber)}
      data-node={node.id}
      aria-current={isCurrent ? "step" : undefined}
      onClick={() => {
        onVisit(node.id);
      }}
    >
      <MoveText notation={node.move} />
    </button>
  );
}
