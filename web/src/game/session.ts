import type { GameConfiguration } from "@/game/configuration";
import { playerToMoveAfter, type Player } from "@/game/player";
import {
  createTree,
  growLine,
  isEndOfLine,
  movesTo,
  nodeAt,
  rememberVisit,
  removeEnding,
  ROOT,
  type GameTree,
  type NodeId,
} from "@/game/tree";

export type PlayMode =
  | { readonly kind: "computer"; readonly humanSide: Player; readonly strength: string }
  | { readonly kind: "shared-screen" }
  | { readonly kind: "analysis" };

export interface GameRecord {
  readonly configuration: GameConfiguration;
  readonly moves: readonly string[];
}

export interface PositionReference {
  readonly game: number;
  readonly node: NodeId;
}

export interface GameSession {
  readonly id: number;
  readonly configuration: GameConfiguration;
  readonly mode: PlayMode;
  readonly tree: GameTree;
  readonly current: NodeId;
  readonly evaluations: ReadonlyMap<NodeId, number>;
}

export type SessionAction =
  | { readonly kind: "start"; readonly session: GameSession }
  | { readonly kind: "play"; readonly moves: readonly string[] }
  | { readonly kind: "reply"; readonly from: PositionReference; readonly move: string }
  | { readonly kind: "visit"; readonly node: NodeId }
  | { readonly kind: "take-back" }
  | { readonly kind: "evaluate"; readonly at: PositionReference; readonly firstPlayerChance: number };

export function createSession(id: number, configuration: GameConfiguration, mode: PlayMode): GameSession {
  return { id, configuration, mode, tree: createTree(), current: ROOT, evaluations: new Map() };
}

export function reduceSession(session: GameSession, action: SessionAction): GameSession {
  switch (action.kind) {
    case "start":
      return action.session;
    case "play":
      return playMoves(session, action.moves);
    case "reply":
      return isCurrent(session, action.from) ? playMoves(session, [action.move]) : session;
    case "visit":
      return { ...session, tree: rememberVisit(session.tree, action.node), current: action.node };
    case "take-back":
      return takeBack(session);
    case "evaluate":
      return evaluate(session, action.at, action.firstPlayerChance);
  }
}

export function currentReference(session: GameSession): PositionReference {
  return { game: session.id, node: session.current };
}

export function referenceKey(reference: PositionReference): string {
  return `${reference.game}/${reference.node}`;
}

export function currentRecord(session: GameSession): GameRecord {
  return { configuration: session.configuration, moves: movesTo(session.tree, session.current) };
}

export function sideToMoveAt(session: GameSession, node: NodeId): Player {
  return playerToMoveAfter(nodeAt(session.tree, node).moveNumber);
}

export function isHumanTurn(session: GameSession): boolean {
  return belongsToHuman(session.mode, sideToMoveAt(session, session.current));
}

export function awaitsComputer(session: GameSession): boolean {
  return !isHumanTurn(session) && isEndOfLine(session.tree, session.current);
}

export function takeBackTarget(session: GameSession): NodeId | null {
  if (!isEndOfLine(session.tree, session.current)) return null;
  let node = nodeAt(session.tree, session.current);
  while (node.move !== null) {
    node = nodeAt(session.tree, node.parent);
    if (belongsToHuman(session.mode, playerToMoveAfter(node.moveNumber))) return node.id;
  }
  return null;
}

function belongsToHuman(mode: PlayMode, player: Player): boolean {
  return mode.kind !== "computer" || mode.humanSide === player;
}

function isCurrent(session: GameSession, reference: PositionReference): boolean {
  return reference.game === session.id && reference.node === session.current;
}

function playMoves(session: GameSession, moves: readonly string[]): GameSession {
  const { tree, node } = growLine(session.tree, session.current, moves);
  return { ...session, tree, current: node };
}

function takeBack(session: GameSession): GameSession {
  const target = takeBackTarget(session);
  if (target === null) return session;
  const tree = removeEnding(session.tree, session.current, target);
  const evaluations = new Map([...session.evaluations].filter(([node]) => tree.nodes.has(node)));
  return { ...session, tree, current: target, evaluations };
}

function evaluate(session: GameSession, at: PositionReference, chance: number): GameSession {
  if (at.game !== session.id || !session.tree.nodes.has(at.node)) return session;
  return { ...session, evaluations: new Map(session.evaluations).set(at.node, chance) };
}
