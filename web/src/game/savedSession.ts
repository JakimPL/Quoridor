import type { GameConfiguration } from "@/game/configuration";
import { decodeMove, decodePlayer } from "@/game/decoding";
import type { GameSession, PlayMode } from "@/game/session";
import { createTree, nodeAt, type GameTree, type MoveNode, type NodeId } from "@/game/tree";
import {
  decodeField,
  decodeList,
  decodeNullable,
  decodeNumber,
  decodeOneOf,
  decodePair,
  decodeText,
  DecodingError,
  type Decoder,
} from "@/shared/decoding";

interface SavedMove {
  readonly id: NodeId;
  readonly parent: NodeId;
  readonly move: string;
}

interface SavedSession {
  readonly id: number;
  readonly configuration: GameConfiguration;
  readonly mode: PlayMode;
  readonly moves: readonly SavedMove[];
  readonly current: NodeId;
  readonly evaluations: readonly (readonly [NodeId, number])[];
}

export function serializeSession(session: GameSession): string {
  const saved: SavedSession = {
    id: session.id,
    configuration: session.configuration,
    mode: session.mode,
    moves: [...session.tree.nodes.values()].filter((node) => node.move !== null).map(saveMove),
    current: session.current,
    evaluations: [...session.evaluations],
  };
  return JSON.stringify(saved);
}

export const decodeSession: Decoder<GameSession> = (input) => {
  const tree = restoreTree(decodeField(input, "moves", decodeList(decodeSavedMove)));
  const current = decodeField(input, "current", decodeNumber);
  requireNode(tree, current);
  return {
    id: decodeField(input, "id", decodeNumber),
    configuration: decodeField(input, "configuration", decodeConfiguration),
    mode: decodeField(input, "mode", decodeMode),
    tree,
    current,
    evaluations: new Map(decodeField(input, "evaluations", decodeList(decodePair(decodeNumber, decodeNumber)))),
  };
};

const decodeConfiguration: Decoder<GameConfiguration> = (input) => ({
  width: decodeField(input, "width", decodeNumber),
  height: decodeField(input, "height", decodeNumber),
  wallsPerPlayer: decodeField(input, "wallsPerPlayer", decodeNumber),
  wallLength: decodeField(input, "wallLength", decodeNumber),
  repetitionLimit: decodeField(input, "repetitionLimit", decodeNullable(decodeNumber)),
  moveLimit: decodeField(input, "moveLimit", decodeNullable(decodeNumber)),
});

const decodeMode: Decoder<PlayMode> = (input) => {
  const kind = decodeField(input, "kind", decodeOneOf("computer", "shared-screen", "analysis"));
  if (kind !== "computer") return { kind };
  return {
    kind,
    humanSide: decodeField(input, "humanSide", decodePlayer),
    strength: decodeField(input, "strength", decodeText),
  };
};

const decodeSavedMove: Decoder<SavedMove> = (input) => ({
  id: decodeField(input, "id", decodeNumber),
  parent: decodeField(input, "parent", decodeNumber),
  move: decodeField(input, "move", decodeMove),
});

function saveMove({ id, parent, move }: MoveNode): SavedMove {
  return { id, parent, move };
}

function restoreTree(moves: readonly SavedMove[]): GameTree {
  const inPlayingOrder = [...moves].sort((first, second) => first.id - second.id);
  return inPlayingOrder.reduce(restoreMove, createTree());
}

function restoreMove(tree: GameTree, { id, parent: parentId, move }: SavedMove): GameTree {
  requireNode(tree, parentId);
  const parent = nodeAt(tree, parentId);
  const nodes = new Map(tree.nodes);
  nodes.set(id, {
    id,
    parent: parentId,
    move,
    moveNumber: parent.moveNumber + 1,
    children: [],
    lastVisitedChild: null,
  });
  nodes.set(parentId, { ...parent, children: [...parent.children, id] });
  return { nodes, nextId: Math.max(tree.nextId, id + 1) };
}

function requireNode(tree: GameTree, id: NodeId): void {
  if (!tree.nodes.has(id)) throw new DecodingError(`the saved game has no node ${id}`);
}
