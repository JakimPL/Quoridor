import { expect, test, type Page } from "@playwright/test";

import type { PlayMode } from "@/game/session";
import { reduceSession } from "@/game/session";
import { messages } from "@/messages";
import {
  AGAINST_COMPUTER,
  ANALYSIS,
  MIDDLE_GAME,
  ONLY_A_WALL_AVOIDS_LOSING,
  openGame,
  openSession,
  savedSession,
  SHARED_SCREEN,
  type SavedGame,
} from "./savedGame";
import { STANDARD_CONFIGURATION } from "@/game/configuration";
import { Table } from "./table";

type Places = Readonly<Record<string, string>>;

interface PageState {
  readonly name: string;
  readonly reach: (page: Page, table: Table) => Promise<void>;
}

const MEASURED =
  "[data-region], .strip > .icon-button, .navigation .icon-button, .move-form, .wall-rack, .engine-header .switch";
const ENDLESS = { ...STANDARD_CONFIGURATION, repetitionLimit: null, moveLimit: null };
const LONG_GAME = Array.from({ length: 50 }, () => ["d1", "d9", "e1", "e9"]).flat();
const FINISHED_GAME = [
  "e2",
  "a1h",
  "e3",
  "c1h",
  "e4",
  "a2h",
  "e5",
  "c2h",
  "e6",
  "a3h",
  "e7",
  "c3h",
  "e8",
  "e8h",
].concat(["d8", "a4h", "d9"]);

const SIZES = [
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 390, height: 844 },
  { width: 390, height: 664 },
];

function opened(name: string, game: Partial<SavedGame>, isAnalyzed: boolean): PageState {
  return {
    name,
    reach: async (page, table) => {
      await openGame(page, game);
      await expect(table.board).toHaveAttribute("aria-label", /^Board \d/);
      await expect(table.engineLines).toHaveCount(isAnalyzed ? 5 : 0);
    },
  };
}

function hinted(presses: number): PageState {
  return {
    name: `hint, step ${presses}`,
    reach: async (page, table) => {
      await openGame(page, { mode: AGAINST_COMPUTER, moves: ONLY_A_WALL_AVOIDS_LOSING });
      for (let press = 1; press <= presses; press += 1) {
        await table.button(messages.hint).click();
        await expect(page.locator('.hint-pips i[data-is-lit="true"]')).toHaveCount(press);
      }
    },
  };
}

const MODES: readonly [string, PlayMode][] = [
  ["analysis", ANALYSIS],
  ["two people", SHARED_SCREEN],
  ["the computer", AGAINST_COMPUTER],
];

const STATES: readonly PageState[] = [
  ...MODES.map(([name, mode]) => opened(`empty, ${name}`, { mode }, mode.kind === "analysis")),
  opened("short game", { moves: ["e2", "e8", "d4h"] }, true),
  opened("100 rounds", { moves: LONG_GAME, configuration: ENDLESS }, true),
  opened("100 rounds, engine off", { moves: LONG_GAME, configuration: ENDLESS, view: { isEngineOn: false } }, false),
  opened("routes", { moves: MIDDLE_GAME, view: { showsRoutes: true } }, true),
  opened("game over, engine on", { moves: FINISHED_GAME }, false),
  opened("game over, engine off", { mode: SHARED_SCREEN, moves: FINISHED_GAME }, false),
  opened("engine on against the computer", { mode: AGAINST_COMPUTER, view: { isEngineOn: true } }, true),
  hinted(1),
  hinted(2),
  hinted(3),
  {
    name: "many side lines",
    reach: async (page, table) => {
      const main = savedSession({
        mode: ANALYSIS,
        moves: MIDDLE_GAME,
        configuration: STANDARD_CONFIGURATION,
        view: {},
        settings: {},
      });
      const branched = [2, 6, 10, 14].reduce((session, node) => {
        const earlier = reduceSession(session, { kind: "visit", node });
        return reduceSession(earlier, { kind: "play", moves: ["a1h", "a8h", "c1h"] });
      }, main);
      await openSession(page, branched);
      await expect(table.engineLines).toHaveCount(5);
    },
  },
  {
    name: "refused move",
    reach: async (page, table) => {
      await openGame(page, { mode: SHARED_SCREEN });
      await table.waitForTurn();
      await table.type("e5");
      await expect(table.strip).toHaveAttribute("data-notice", "refusal");
    },
  },
  {
    name: "marked wall",
    reach: async (page, table) => {
      await openGame(page, { mode: SHARED_SCREEN, settings: { confirmsWalls: true } });
      await table.click("a8v");
      await expect(table.strip).toHaveAttribute("data-notice", "pinned-wall");
    },
  },
  {
    name: "continuation",
    reach: async (page, table) => {
      await openGame(page, { moves: MIDDLE_GAME });
      await expect(table.engineLines).toHaveCount(5);
      await table.engineLines.first().locator(".engine-step").nth(2).hover();
      await expect(table.layer("continuation")).toBeVisible();
    },
  },
  {
    name: "computer thinking",
    reach: async (page, table) => {
      await page.route("**/api/games/computer-move", () => undefined);
      await openGame(page, { mode: AGAINST_COMPUTER, moves: ["e2"] });
      await expect(page.locator('.rail[data-light="thinking"]')).toBeVisible();
      await expect(table.moves).toHaveCount(1);
      await page.unroute("**/api/games/computer-move");
    },
  },
  {
    name: "connection lost",
    reach: async (page, table) => {
      await openGame(page, { moves: MIDDLE_GAME });
      await expect(table.engineLines).toHaveCount(5);
      await page.route("**/api/**", (route) => route.abort());
      await page.keyboard.press("ArrowLeft");
      await expect(table.strip).toHaveAttribute("data-notice", "connection-lost");
      await page.unroute("**/api/**");
    },
  },
];

async function measurePlaces(page: Page): Promise<Places> {
  return page.evaluate((selector) => {
    const round = (value: number): number => Math.round(value * 100) / 100;
    const elements = [...document.querySelectorAll<HTMLElement>(selector)];
    return Object.fromEntries(
      elements.map((element, index) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        const name = element.dataset.region ?? element.getAttribute("aria-label") ?? element.className;
        return [`${index} ${name}`, [x, y, width, height].map(round).join(" ")];
      }),
    );
  }, MEASURED);
}

async function measureOverflow(page: Page): Promise<{ readonly across: number; readonly down: number }> {
  return page.evaluate(() => {
    const { scrollWidth, scrollHeight, clientWidth, clientHeight } = document.documentElement;
    return { across: scrollWidth - clientWidth, down: scrollHeight - clientHeight };
  });
}

async function expectCurrentMoveInView(table: Table): Promise<void> {
  if ((await table.moves.count()) === 0) return;
  await expect(table.currentMove).toBeInViewport({ ratio: 0.99 });
}

for (const { width, height } of SIZES) {
  test(`nothing moves and nothing scrolls at ${width} by ${height}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height });
    const table = new Table(page);
    let expected: Places | null = null;
    for (const { name, reach } of STATES) {
      await reach(page, table);
      const places = await measurePlaces(page);
      expected ??= places;
      expect.soft(places, `places in state: ${name}`).toEqual(expected);
      expect.soft(await measureOverflow(page), `scrolling in state: ${name}`).toEqual({ across: 0, down: 0 });
      await expectCurrentMoveInView(table);
    }
    expect(Object.keys(expected ?? {}).length).toBeGreaterThan(15);
  });
}
