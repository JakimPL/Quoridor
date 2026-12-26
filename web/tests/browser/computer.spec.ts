import { expect, test } from "@playwright/test";

import { messages } from "@/messages";
import { AGAINST_COMPUTER, ONLY_A_WALL_AVOIDS_LOSING, openGame } from "./savedGame";
import { Table } from "./table";

test("a new game against the computer is set up and answered", async ({ page }) => {
  await page.goto("/");
  const dialog = page.getByRole("dialog", { name: messages.newGame });
  await dialog.getByRole("radio", { name: "Easy" }).check({ force: true });
  await dialog.getByRole("button", { name: messages.setup.start }).click();
  const table = new Table(page);
  await expect(table.engineSwitch).toHaveAttribute("aria-checked", "false");
  await table.click("e2");
  await expect(table.moves).toHaveCount(2);
  await table.waitForTurn();
});

test("the computer opens when the human plays second", async ({ page }) => {
  await openGame(page, { mode: { kind: "computer", humanSide: 1, strength: "easy" }, view: { isFlipped: true } });
  const table = new Table(page);
  await expect(table.moves).toHaveCount(1);
  await table.waitForTurn();
  await expect(table.button(messages.takeBack)).toBeDisabled();
});

test("taking back removes the reply and the move before it", async ({ page }) => {
  await openGame(page, { mode: AGAINST_COMPUTER });
  const table = new Table(page);
  await table.click("e2");
  await expect(table.moves).toHaveCount(2);
  await table.waitForTurn();
  await table.button(messages.takeBack).click();
  await expect(table.moves).toHaveCount(0);
  await table.click("d1");
  await expect(table.moves).toHaveCount(2);
  await expect(table.moves.first()).toHaveText("d1");
});

test("a move out of turn asks for patience", async ({ page }) => {
  await page.route("**/api/games/computer-move", () => undefined);
  await openGame(page, { mode: AGAINST_COMPUTER });
  const table = new Table(page);
  await table.click("e2");
  await expect(page.locator('.rail[data-light="thinking"]')).toHaveAttribute("data-player", "1");
  await table.board.click();
  await expect(table.notice).toHaveText(messages.waitForComputer);
});

test("a hint for a wall is revealed step by step", async ({ page }) => {
  await openGame(page, { mode: AGAINST_COMPUTER, moves: ONLY_A_WALL_AVOIDS_LOSING });
  const table = new Table(page);
  await table.waitForTurn();
  const hint = table.button(messages.hint);
  await hint.click();
  await expect(table.notice).toHaveText(messages.hintKind.wall);
  await expect(table.layer("hint-area")).toHaveCount(0);
  await hint.click();
  await expect(table.layer("hint-area")).toBeVisible();
  await expect(page.locator(".board-label")).toHaveText(messages.hintArea);
  await hint.click();
  await expect(table.layer("hint-move")).toBeVisible();
  await expect(page.locator(".board-label")).toHaveText(/^Wall [a-i][1-9][hv]$/);
  await expect(hint).toBeDisabled();
});

test("a hint for a pawn move skips the area", async ({ page }) => {
  await openGame(page, { mode: AGAINST_COMPUTER });
  const table = new Table(page);
  await table.waitForTurn();
  const hint = table.button(messages.hint);
  await hint.click();
  await expect(table.notice).toHaveText(messages.hintKind.pawn);
  await hint.click();
  await expect(page.locator(".board-label")).toHaveText("Pawn to e2");
});
