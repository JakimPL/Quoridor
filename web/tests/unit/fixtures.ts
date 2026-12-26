import type { GameConfiguration } from "@/game/configuration";
import type { Position } from "@/game/position";
import { createSession, reduceSession, type GameSession, type PlayMode } from "@/game/session";
import { createTree, growLine, type GameTree } from "@/game/tree";

export const CONFIGURATION: GameConfiguration = {
  width: 9,
  height: 9,
  wallsPerPlayer: 10,
  wallLength: 2,
  repetitionLimit: 3,
  moveLimit: 200,
};

export const AGAINST_COMPUTER: PlayMode = { kind: "computer", humanSide: 0, strength: "medium" };
export const ANALYSIS: PlayMode = { kind: "analysis" };

export function sessionWith(mode: PlayMode, moves: readonly string[]): GameSession {
  return reduceSession(createSession(1, CONFIGURATION, mode), { kind: "play", moves });
}

export function treeWith(moves: readonly string[]): GameTree {
  return growLine(createTree(), 0, moves).tree;
}

export const OPENING_POSITION: Position = {
  players: [
    { pawn: { column: 4, row: 0 }, wallsLeft: 10, stepsToGoal: 8, route: [] },
    { pawn: { column: 4, row: 8 }, wallsLeft: 10, stepsToGoal: 8, route: [] },
  ],
  walls: [],
  sideToMove: 0,
  outcome: { kind: "ongoing" },
  legalMoves: new Set(["d1", "e2", "f1", "e4h", "c3v"]),
  refusedWalls: new Map([
    ["d4h", { reason: "overlaps" }],
    ["a8v", { reason: "closes-route", player: 1 }],
  ]),
};
