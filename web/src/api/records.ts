import type { GameConfiguration } from "@/game/configuration";
import type { GameRecord } from "@/game/session";

const PLAYER_COUNT = 2;

interface ServerConfiguration {
  readonly width: number;
  readonly height: number;
  readonly walls_per_player: number;
  readonly wall_length: number;
  readonly players: number;
  readonly repetition_limit: number | null;
  readonly move_limit: number | null;
}

export interface ServerRecord {
  readonly configuration: ServerConfiguration;
  readonly start: null;
  readonly moves: readonly string[];
}

export function encodeRecord({ configuration, moves }: GameRecord): ServerRecord {
  return { configuration: encodeConfiguration(configuration), start: null, moves };
}

function encodeConfiguration(configuration: GameConfiguration): ServerConfiguration {
  return {
    width: configuration.width,
    height: configuration.height,
    walls_per_player: configuration.wallsPerPlayer,
    wall_length: configuration.wallLength,
    players: PLAYER_COUNT,
    repetition_limit: configuration.repetitionLimit,
    move_limit: configuration.moveLimit,
  };
}
