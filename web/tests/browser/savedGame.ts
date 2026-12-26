import type { Page } from "@playwright/test";

import { openingView, type TableView } from "@/app/tableView";
import { STANDARD_CONFIGURATION, type GameConfiguration } from "@/game/configuration";
import { serializeSession } from "@/game/savedSession";
import { createSession, reduceSession, type GameSession, type PlayMode } from "@/game/session";
import { DEFAULT_SETTINGS, type Settings } from "@/settings/settings";

export const ANALYSIS: PlayMode = { kind: "analysis" };
export const SHARED_SCREEN: PlayMode = { kind: "shared-screen" };
export const AGAINST_COMPUTER: PlayMode = { kind: "computer", humanSide: 0, strength: "easy" };
export const MIDDLE_GAME = "e2 e8 e3 e7 e4 e6 e5h e4h d4 d6 c5h c4h c4 c6 c6v b3v b6h c3v c3 b6 a5h a6".split(" ");

export const ONLY_A_WALL_AVOIDS_LOSING = "d1 e8 c1 e7 b1 e6 a1 e5 a2 e4 a3 e3 a4 e2".split(" ");

export interface SavedGame {
  readonly mode: PlayMode;
  readonly moves: readonly string[];
  readonly configuration: GameConfiguration;
  readonly view: Partial<TableView>;
  readonly settings: Partial<Settings>;
}

const FRESH_GAME: SavedGame = {
  mode: ANALYSIS,
  moves: [],
  configuration: STANDARD_CONFIGURATION,
  view: {},
  settings: {},
};

export function savedSession({ mode, moves, configuration }: SavedGame): GameSession {
  return reduceSession(createSession(1, configuration, mode), { kind: "play", moves });
}

export async function openGame(page: Page, game: Partial<SavedGame>, address = ""): Promise<void> {
  const saved = { ...FRESH_GAME, ...game };
  await openSession(page, savedSession(saved), saved, address);
}

export async function openSession(
  page: Page,
  session: GameSession,
  { view, settings }: Pick<SavedGame, "view" | "settings"> = FRESH_GAME,
  address = "",
): Promise<void> {
  const entries = {
    "quoridor.game": serializeSession(session),
    "quoridor.view": JSON.stringify({ ...openingView(session.mode), ...view }),
    "quoridor.settings": JSON.stringify({ ...DEFAULT_SETTINGS, ...settings }),
  };
  await page.goto(`${address}/icon.svg`);
  await page.evaluate((saved) => {
    for (const [key, text] of Object.entries(saved)) localStorage.setItem(key, text);
  }, entries);
  await page.goto(`${address}/`);
}
