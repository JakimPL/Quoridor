import { decodeField, decodeFlag, type Decoder } from "@/shared/decoding";

export interface Settings {
  readonly confirmsWalls: boolean;
  readonly showsTargets: boolean;
  readonly showsNames: boolean;
  readonly turnsBoard: boolean;
}

export type SettingName = keyof Settings;

export const SETTING_NAMES: readonly SettingName[] = ["confirmsWalls", "showsTargets", "showsNames", "turnsBoard"];

export const DEFAULT_SETTINGS: Settings = {
  confirmsWalls: false,
  showsTargets: true,
  showsNames: true,
  turnsBoard: false,
};

export const decodeSettings: Decoder<Settings> = (input) => ({
  confirmsWalls: decodeField(input, "confirmsWalls", decodeFlag),
  showsTargets: decodeField(input, "showsTargets", decodeFlag),
  showsNames: decodeField(input, "showsNames", decodeFlag),
  turnsBoard: decodeField(input, "turnsBoard", decodeFlag),
});
