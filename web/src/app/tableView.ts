import { SECOND_PLAYER } from "@/game/player";
import type { PlayMode } from "@/game/session";
import { decodeField, decodeFlag, type Decoder } from "@/shared/decoding";

export interface TableView {
  readonly isFlipped: boolean;
  readonly isEngineOn: boolean;
  readonly showsRoutes: boolean;
}

export function openingView(mode: PlayMode): TableView {
  return {
    isFlipped: mode.kind === "computer" && mode.humanSide === SECOND_PLAYER,
    isEngineOn: mode.kind === "analysis",
    showsRoutes: false,
  };
}

export const decodeTableView: Decoder<TableView> = (input) => ({
  isFlipped: decodeField(input, "isFlipped", decodeFlag),
  isEngineOn: decodeField(input, "isEngineOn", decodeFlag),
  showsRoutes: decodeField(input, "showsRoutes", decodeFlag),
});
