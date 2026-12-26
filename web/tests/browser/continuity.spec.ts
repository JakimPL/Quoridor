import { expect, test } from "@playwright/test";

import { messages } from "@/messages";
import { AGAINST_COMPUTER, openGame, SHARED_SCREEN } from "./savedGame";
import { PrivateServer } from "./server";
import { Table } from "./table";

test("a reload brings back the game, its side lines, and the view", async ({ page }) => {
  await openGame(page, { moves: ["e2", "e8", "e3"], view: { showsRoutes: true } });
  const table = new Table(page);
  await table.waitForTurn();
  await page.keyboard.press("ArrowLeft");
  await table.play("d4h");
  await table.button(messages.flip).click();
  await page.reload();
  await expect(table.currentMove).toHaveText("d4h");
  await expect(table.placedWalls).toHaveCount(1);
  await expect(table.moves).toHaveText(["e2", "e8", "e3", "d4h"]);
  await expect(table.layer("routes")).toBeVisible();
  await expect(page.locator('.rail[data-side="bottom"]')).toHaveAttribute("data-player", "1");
});

test("a damaged save starts fresh", async ({ page }) => {
  await page.goto("/icon.svg");
  await page.evaluate(() => {
    localStorage.setItem("quoridor.game", "{");
  });
  await page.goto("/");
  await expect(page.getByRole("dialog", { name: messages.newGame })).toBeVisible();
});

test.describe("when the server disappears", () => {
  test("an analysis says so and goes on once the server is back", async ({ page }) => {
    const server = new PrivateServer(8798);
    await server.start();
    try {
      await openGame(page, { moves: ["e2"] }, server.address);
      const table = new Table(page);
      await expect(table.engineLines).toHaveCount(5);
      await server.stop();
      await expect(table.notice).toHaveText(messages.connectionLost);
      await server.start();
      await expect(table.notice).toHaveText("");
      await table.play("e8");
      await expect(table.engineLines).toHaveCount(5);
    } finally {
      await server.stop();
    }
  });

  test("a computer reply arrives once the server is back", async ({ page }) => {
    const server = new PrivateServer(8799);
    await server.start();
    try {
      await openGame(page, { mode: AGAINST_COMPUTER }, server.address);
      const table = new Table(page);
      await table.waitForTurn();
      await server.stop();
      await table.click("e2");
      await expect(table.notice).toHaveText(messages.connectionLost);
      await server.start();
      await expect(table.moves).toHaveCount(2);
      await expect(table.notice).toHaveText("");
    } finally {
      await server.stop();
    }
  });
});

test("nothing is lost while two people play", async ({ page }) => {
  await openGame(page, { mode: SHARED_SCREEN });
  const table = new Table(page);
  await table.play("e2", "e8", "e3", "e7");
  await page.reload();
  await expect(table.moves).toHaveCount(4);
});
