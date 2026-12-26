import type { GameConfiguration } from "@/game/configuration";
import { STANDARD_CONFIGURATION } from "@/game/configuration";
import { FIRST_PLAYER, SECOND_PLAYER, type Player } from "@/game/player";
import type { PlayMode } from "@/game/session";

export type SetupField = keyof GameConfiguration;
export type SetupTexts = Readonly<Record<SetupField, string>>;
export type SetupProblem = SetupField | "squares";
export type SideChoice = "first" | "second" | "random";
export type PresetName = "standard" | "small" | "large";

export type SetupReading =
  | { readonly kind: "ready"; readonly configuration: GameConfiguration }
  | { readonly kind: "problem"; readonly problem: SetupProblem };

export interface NewGame {
  readonly mode: PlayMode;
  readonly configuration: GameConfiguration;
  readonly turnsBoard: boolean;
}

interface Range {
  readonly lowest: number;
  readonly highest: number;
}

type BoardPreset = Pick<GameConfiguration, "width" | "height" | "wallsPerPlayer" | "wallLength">;

export const FIELD_RANGES: Readonly<Record<SetupField, Range>> = {
  width: { lowest: 2, highest: 26 },
  height: { lowest: 3, highest: 64 },
  wallsPerPlayer: { lowest: 0, highest: 255 },
  wallLength: { lowest: 1, highest: 11 },
  repetitionLimit: { lowest: 2, highest: 255 },
  moveLimit: { lowest: 1, highest: 65_535 },
};

export const PRESETS: Readonly<Record<PresetName, BoardPreset>> = {
  standard: { width: 9, height: 9, wallsPerPlayer: 10, wallLength: 2 },
  small: { width: 5, height: 5, wallsPerPlayer: 3, wallLength: 2 },
  large: { width: 11, height: 11, wallsPerPlayer: 12, wallLength: 2 },
};

export const PRESET_NAMES: readonly PresetName[] = ["standard", "small", "large"];
export const SETUP_FIELDS: readonly SetupField[] = [
  "width",
  "height",
  "wallsPerPlayer",
  "wallLength",
  "repetitionLimit",
  "moveLimit",
];
export const STANDARD_TEXTS: SetupTexts = writeSetup(STANDARD_CONFIGURATION);

const MOST_SQUARES = 128;

export function writeSetup(configuration: GameConfiguration): SetupTexts {
  return {
    width: String(configuration.width),
    height: String(configuration.height),
    wallsPerPlayer: String(configuration.wallsPerPlayer),
    wallLength: String(configuration.wallLength),
    repetitionLimit: String(configuration.repetitionLimit ?? ""),
    moveLimit: String(configuration.moveLimit ?? ""),
  };
}

export function applyPreset(texts: SetupTexts, name: PresetName): SetupTexts {
  const { width, height, wallsPerPlayer, wallLength } = PRESETS[name];
  return {
    ...texts,
    width: String(width),
    height: String(height),
    wallsPerPlayer: String(wallsPerPlayer),
    wallLength: String(wallLength),
  };
}

export function matchPreset(texts: SetupTexts): PresetName | null {
  const { width, height, wallsPerPlayer, wallLength } = texts;
  const isMatch = (preset: BoardPreset): boolean =>
    String(preset.width) === width &&
    String(preset.height) === height &&
    String(preset.wallsPerPlayer) === wallsPerPlayer &&
    String(preset.wallLength) === wallLength;
  return PRESET_NAMES.find((name) => isMatch(PRESETS[name])) ?? null;
}

export function readSetup(texts: SetupTexts): SetupReading {
  const configuration: GameConfiguration = {
    width: readCount(texts.width),
    height: readCount(texts.height),
    wallsPerPlayer: readCount(texts.wallsPerPlayer),
    wallLength: readCount(texts.wallLength),
    repetitionLimit: readLimit(texts.repetitionLimit),
    moveLimit: readLimit(texts.moveLimit),
  };
  const problem = findProblem(configuration);
  return problem === null ? { kind: "ready", configuration } : { kind: "problem", problem };
}

export function chooseSide(choice: SideChoice, random: number): Player {
  switch (choice) {
    case "first":
      return FIRST_PLAYER;
    case "second":
      return SECOND_PLAYER;
    case "random":
      return random < 0.5 ? FIRST_PLAYER : SECOND_PLAYER;
  }
}

function findProblem(configuration: GameConfiguration): SetupProblem | null {
  const { width, height, wallLength } = configuration;
  const outOfRange = SETUP_FIELDS.find((field) => !isInRange(configuration[field], FIELD_RANGES[field]));
  if (outOfRange !== undefined) return outOfRange;
  if (width * height > MOST_SQUARES) return "squares";
  return wallLength > Math.min(width, height) ? "wallLength" : null;
}

function isInRange(value: number | null, { lowest, highest }: Range): boolean {
  return value === null || (value >= lowest && value <= highest);
}

function readCount(text: string): number {
  return /^\d+$/.test(text.trim()) ? Number(text) : Number.NaN;
}

function readLimit(text: string): number | null {
  return text.trim() === "" ? null : readCount(text);
}
