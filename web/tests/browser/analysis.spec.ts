import { expect, test } from "@playwright/test";

import { FIRST_PLAYER } from "@/game/player";
import { messages } from "@/messages";
import { AGAINST_COMPUTER, MIDDLE_GAME, openGame } from "./savedGame";
import { Table } from "./table";

test("the engine ranks five lines and marks them on the board", async ({ page }) => {
  await openGame(page, { moves: MIDDLE_GAME });
  const table = new Table(page);
  await expect(table.engineLines).toHaveCount(5);
  await expect(table.layer("candidates").locator("text")).toHaveText(["5", "4", "3", "2", "1"]);
  const gauge = new RegExp(`^Chance to win: ${messages.playerName(FIRST_PLAYER)} \\d+ percent`);
  await expect(page.getByRole("img", { name: gauge })).toBeVisible();
  await table.waitForFullAnalysis();
});

test("a continuation is previewed and stepped into", async ({ page }) => {
  await openGame(page, { moves: ["e2", "e8"] });
  const table = new Table(page);
  await table.waitForFullAnalysis();
  const step = table.engineLines.first().locator(".engine-step").nth(1);
  await step.hover();
  await expect(table.layer("continuation")).toBeVisible();
  await expect(table.layer("candidates")).toHaveCount(0);
  const move = await step.textContent();
  await step.click();
  await expect(table.moves).toHaveCount(5);
  await expect(table.currentMove).toHaveText(move ?? "");
});

test("switching the engine off clears everything it knows and stops it", async ({ page }) => {
  const connections: string[] = [];
  let openConnections = 0;
  page.on("websocket", (socket) => {
    connections.push(socket.url());
    openConnections += 1;
    socket.on("close", () => {
      openConnections -= 1;
    });
  });
  await openGame(page, { moves: MIDDLE_GAME });
  const table = new Table(page);
  await expect(table.engineLines).toHaveCount(5);
  await table.engineSwitch.click();
  await expect(table.engineLines).toHaveCount(0);
  await expect(table.layer("candidates")).toHaveCount(0);
  await expect(page.locator(".gauge")).toHaveCount(0);
  await expect(page.locator(".evaluation-graph")).toHaveCount(0);
  await expect(table.button(messages.routes)).toBeHidden();
  await expect.poll(() => openConnections).toBe(0);
  const opened = connections.length;
  await page.keyboard.press("ArrowLeft");
  await expect(table.currentMove).toHaveText("a5h");
  await table.waitForTurn();
  expect(connections).toHaveLength(opened);
});

test("the engine stays silent in a game against the computer", async ({ page }) => {
  const connections: string[] = [];
  page.on("websocket", (socket) => connections.push(socket.url()));
  await openGame(page, { mode: AGAINST_COMPUTER });
  const table = new Table(page);
  await table.click("e2");
  await expect(table.moves).toHaveCount(2);
  expect(connections).toEqual([]);
});

test("another move from an earlier position starts a side line", async ({ page }) => {
  await openGame(page, { moves: ["e2", "e8", "e3", "e7"] });
  const table = new Table(page);
  await table.waitForTurn();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(table.currentMove).toHaveText("e8");
  await table.play("d4h", "e7");
  await expect(table.history.locator('[data-line="side"] .move-button')).toHaveText(["d4h", "e7"]);
  await expect(table.history.locator('[data-line="main"] .move-button')).toHaveText(["e2", "e8", "e3", "e7"]);
  await table.history.locator('[data-line="main"] .move-button').last().click();
  await expect(table.placedWalls).toHaveCount(0);
});

test("the graph remembers visited positions", async ({ page }) => {
  await openGame(page, { moves: ["e2", "e8", "e3", "e7"] });
  const table = new Table(page);
  const known = page.locator(".evaluation-graph rect title");
  await expect(known).toHaveCount(1);
  await page.keyboard.press("ArrowLeft");
  await expect(known).toHaveCount(2);
  await page.keyboard.press("ArrowLeft");
  await expect(known).toHaveCount(3);
  await page.locator(".evaluation-graph rect").last().click();
  await expect(table.currentMove).toHaveText("e7");
});

test("routes follow the wall being considered", async ({ page }) => {
  await openGame(page, {});
  const table = new Table(page);
  await table.button(messages.routes).click();
  await expect(table.layer("routes").locator("polyline")).toHaveCount(2);
  const steps = page.locator('.rail[data-player="0"] .rail-steps');
  await expect(steps).toHaveText("8");
  await table.point("e1h");
  await expect(steps).toHaveText("9");
  await expect(steps.locator('[data-is-changing="true"]')).toBeVisible();
});
