export type NodeId = number;

interface NodeLinks {
  readonly id: NodeId;
  readonly moveNumber: number;
  readonly children: readonly NodeId[];
  readonly lastVisitedChild: NodeId | null;
}

export interface RootNode extends NodeLinks {
  readonly parent: null;
  readonly move: null;
}

export interface MoveNode extends NodeLinks {
  readonly parent: NodeId;
  readonly move: string;
}

export type TreeNode = RootNode | MoveNode;

export interface GameTree {
  readonly nodes: ReadonlyMap<NodeId, TreeNode>;
  readonly nextId: NodeId;
}

export interface GrownTree {
  readonly tree: GameTree;
  readonly node: NodeId;
}

export const ROOT: NodeId = 0;

export function createTree(): GameTree {
  const root: RootNode = { id: ROOT, parent: null, move: null, moveNumber: 0, children: [], lastVisitedChild: null };
  return { nodes: new Map([[ROOT, root]]), nextId: ROOT + 1 };
}

export function nodeAt(tree: GameTree, id: NodeId): TreeNode {
  const node = tree.nodes.get(id);
  if (node === undefined) throw new RangeError(`the game has no node ${id}`);
  return node;
}

export function growTree(tree: GameTree, parentId: NodeId, move: string): GrownTree {
  const known = childWithMove(tree, parentId, move);
  if (known !== null) return { tree: rememberVisit(tree, known.id), node: known.id };
  return appendMove(tree, parentId, move);
}

export function growLine(tree: GameTree, startId: NodeId, moves: readonly string[]): GrownTree {
  return moves.reduce<GrownTree>((grown, move) => growTree(grown.tree, grown.node, move), { tree, node: startId });
}

export function rememberVisit(tree: GameTree, id: NodeId): GameTree {
  const node = nodeAt(tree, id);
  if (node.move === null) return tree;
  const parent = nodeAt(tree, node.parent);
  if (parent.lastVisitedChild === id) return tree;
  return replaceNode(tree, { ...parent, lastVisitedChild: id });
}

export function pathTo(tree: GameTree, id: NodeId): readonly MoveNode[] {
  const path: MoveNode[] = [];
  let node = nodeAt(tree, id);
  while (node.move !== null) {
    path.push(node);
    node = nodeAt(tree, node.parent);
  }
  return path.reverse();
}

export function movesTo(tree: GameTree, id: NodeId): readonly string[] {
  return pathTo(tree, id).map((node) => node.move);
}

export function moveNodeAt(tree: GameTree, id: NodeId): MoveNode {
  const node = nodeAt(tree, id);
  if (node.move === null) throw new RangeError("the start of the game has no move");
  return node;
}

export function lineFrom(tree: GameTree, firstId: NodeId): readonly MoveNode[] {
  const line: MoveNode[] = [];
  let next: NodeId | undefined = firstId;
  while (next !== undefined) {
    const node = moveNodeAt(tree, next);
    line.push(node);
    next = node.children[0];
  }
  return line;
}

export function nextNode(tree: GameTree, id: NodeId): NodeId | null {
  const { lastVisitedChild, children } = nodeAt(tree, id);
  return lastVisitedChild ?? children[0] ?? null;
}

export function endOfLine(tree: GameTree, id: NodeId): NodeId {
  let end = id;
  let next = nextNode(tree, end);
  while (next !== null) {
    end = next;
    next = nextNode(tree, end);
  }
  return end;
}

export function isEndOfLine(tree: GameTree, id: NodeId): boolean {
  return nodeAt(tree, id).children.length === 0;
}

export function removeEnding(tree: GameTree, endId: NodeId, keptId: NodeId): GameTree {
  let remaining = tree;
  let node = nodeAt(tree, endId);
  while (node.id !== keptId && node.move !== null && node.children.length === 0) {
    remaining = removeLeaf(remaining, node);
    node = nodeAt(remaining, node.parent);
  }
  return remaining;
}

function childWithMove(tree: GameTree, parentId: NodeId, move: string): TreeNode | null {
  const siblings = nodeAt(tree, parentId).children.map((id) => nodeAt(tree, id));
  return siblings.find((node) => node.move === move) ?? null;
}

function appendMove(tree: GameTree, parentId: NodeId, move: string): GrownTree {
  const parent = nodeAt(tree, parentId);
  const id = tree.nextId;
  const nodes = new Map(tree.nodes);
  nodes.set(id, {
    id,
    parent: parentId,
    move,
    moveNumber: parent.moveNumber + 1,
    children: [],
    lastVisitedChild: null,
  });
  nodes.set(parentId, { ...parent, children: [...parent.children, id], lastVisitedChild: id });
  return { tree: { nodes, nextId: id + 1 }, node: id };
}

function removeLeaf(tree: GameTree, leaf: MoveNode): GameTree {
  const parent = nodeAt(tree, leaf.parent);
  const nodes = new Map(tree.nodes);
  nodes.delete(leaf.id);
  nodes.set(parent.id, {
    ...parent,
    children: parent.children.filter((id) => id !== leaf.id),
    lastVisitedChild: parent.lastVisitedChild === leaf.id ? null : parent.lastVisitedChild,
  });
  return { ...tree, nodes };
}

function replaceNode(tree: GameTree, node: TreeNode): GameTree {
  return { ...tree, nodes: new Map(tree.nodes).set(node.id, node) };
}
