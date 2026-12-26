import { expect, test } from "@playwright/test";

import { FIRST_PLAYER } from "@/game/player";
import { messages } from "@/messages";
import { openGame, SHARED_SCREEN } from "./savedGame";
import { Table } from "./table";

test("two people play steps and walls on one screen", async ({ page }) => {
  await openGame(page, { mode: SHARED_SCREEN });
  const table = new Table(page);
  await table.play("e2", "e8", "d4h");
  await expect(table.placedWalls).toHaveCount(1);
  await expect(table.moves).toHaveText(["e2", "e8", "d4h"]);
  const summary = new RegExp(`^${messages.playerName(FIRST_PLAYER)}, Player 1\\. 9 walls left`);
  await expect(page.getByRole("group", { name: summary })).toBeVisible();
});

test("a refused wall explains itself and is not placed", async ({ page }) => {
  await openGame(page, { mode: SHARED_SCREEN, moves: ["e2", "e8", "d4h"] });
  const table = new Table(page);
  await table.point("d4v");
  await expect(table.layer("preview")).toHaveAttribute("data-legal", "false");
  await expect(page.locator(".board-label")).toHaveText("Walls can't cross.");
  await table.click("d4v");
  await expect(table.notice).toHaveText("Walls can't cross.");
  await expect(table.placedWalls).toHaveCount(1);
});

test("a wall that would shut a player in names the player", async ({ page }) => {
  const moves = ["d1v", "e8", "e1v", "e7"];
  await openGame(page, { mode: SHARED_SCREEN, moves });
  const table = new Table(page);
  await table.point("e2h");
  await expect(page.locator(".board-label")).toHaveText(
    `This would leave ${messages.playerName(FIRST_PLAYER)} with no way to reach the goal.`,
  );
});

test("moves can be typed", async ({ page }) => {
  await openGame(page, { mode: SHARED_SCREEN });
  const table = new Table(page);
  await table.waitForTurn();
  await page.keyboard.press("/");
  await page.keyboard.type("E2");
  await expect(table.layer("preview")).toHaveAttribute("data-move", "e2");
  await page.keyboard.press("Enter");
  await expect(table.currentMove).toHaveText("e2");
  await table.type("e5");
  await expect(table.notice).toHaveText(messages.refusal({ kind: "unreachable-square" }));
  await table.type("hello");
  await expect(table.notice).toHaveText(messages.refusal({ kind: "unreadable" }));
  await expect(table.moves).toHaveCount(1);
});

test("a finger marks a wall first and places it after", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await openGame(page, { mode: SHARED_SCREEN });
  const table = new Table(page);
  await table.tap("d4h");
  await expect(table.notice).toContainText("d4h");
  await expect(table.placedWalls).toHaveCount(0);
  await table.button(messages.turnWall).tap();
  await expect(table.notice).toContainText("d4v");
  await expect(table.button(messages.placeWall)).toBeInViewport({ ratio: 1 });
  await table.button(messages.placeWall).tap();
  await expect(table.placedWalls).toHaveCount(1);
  await expect(table.currentMove).toHaveText("d4v");
  await context.close();
});

test("the board turns around", async ({ page }) => {
  await openGame(page, { mode: SHARED_SCREEN });
  await new Table(page).button(messages.flip).click();
  await new Table(page, undefined, true).play("e2", "e8", "c3v");
});

test("a finished game names the winner and can be played again", async ({ page }) => {
  const race = ["e2", "a1h", "e3", "c1h", "e4", "a2h", "e5", "c2h", "e6", "a3h", "e7", "c3h", "e8", "e8h"];
  await openGame(page, { mode: SHARED_SCREEN, moves: race });
  const table = new Table(page);
  await table.play("d8", "a4h", "d9");
  await expect(table.notice).toContainText(`${messages.playerName(FIRST_PLAYER)} wins · 9 moves`);
  await table.button(messages.playAgain).click();
  await expect(table.moves).toHaveCount(0);
  await table.play("e2");
});
