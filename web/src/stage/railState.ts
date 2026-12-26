import type { BoardGeometry } from "@/board/geometry";
import { FIRST_PLAYER, type PerPlayer, type Player } from "@/game/player";
import { litPlayer, type Position } from "@/game/position";
import type { PlayMode } from "@/game/session";
import { messages } from "@/messages";
import { splitPercent } from "@/shared/numbers";
import type { Prospects, RailRole, RailState } from "@/stage/PlayerRail";

export interface RailSources {
  readonly mode: PlayMode;
  readonly geometry: BoardGeometry;
  readonly position: Position | null;
  readonly foreseen: Position | null;
  readonly chances: PerPlayer<number> | null;
  readonly isEngineOn: boolean;
  readonly isComputerThinking: boolean;
}

export function describeRailState(player: Player, sources: RailSources): RailState {
  const { mode, geometry, position, isComputerThinking } = sources;
  const { wallsPerPlayer } = geometry.configuration;
  return {
    player,
    role: roleOf(player, mode),
    wallsLeft: position?.players[player].wallsLeft ?? wallsPerPlayer,
    wallsAtStart: wallsPerPlayer,
    light: chooseLight(player, position, isComputerThinking),
    prospects: findProspects(player, sources),
  };
}

function roleOf(player: Player, mode: PlayMode): RailRole | null {
  switch (mode.kind) {
    case "analysis":
      return null;
    case "shared-screen":
      return { name: messages.numberedPlayer(player), detail: null };
    case "computer":
      return mode.humanSide === player
        ? { name: messages.you, detail: null }
        : { name: messages.computer, detail: messages.strengthName(mode.strength) };
  }
}

function chooseLight(player: Player, position: Position | null, isComputerThinking: boolean): RailState["light"] {
  if (position === null || litPlayer(position) !== player) return "off";
  return isComputerThinking ? "thinking" : "on";
}

function findProspects(player: Player, sources: RailSources): Prospects | null {
  const { position, foreseen, chances, geometry, isEngineOn } = sources;
  if (!isEngineOn || position === null) return null;
  return {
    steps: position.players[player].stepsToGoal,
    foreseenSteps: foreseen?.players[player].stepsToGoal ?? null,
    percent: chances === null ? null : splitPercent(chances[FIRST_PLAYER])[player],
    isGoalOnTop: geometry.isGoalOnTop(player),
  };
}
