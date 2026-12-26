import { endOfLine, nextNode, nodeAt, ROOT, type GameTree, type NodeId } from "@/game/tree";

export interface SteppingTargets {
  readonly start: NodeId | null;
  readonly back: NodeId | null;
  readonly forward: NodeId | null;
  readonly end: NodeId | null;
}

export function steppingTargets(tree: GameTree, current: NodeId): SteppingTargets {
  const back = nodeAt(tree, current).parent;
  const forward = nextNode(tree, current);
  return {
    start: back === null ? null : ROOT,
    back,
    forward,
    end: forward === null ? null : endOfLine(tree, forward),
  };
}
