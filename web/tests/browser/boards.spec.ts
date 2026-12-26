import { expect, test } from "@playwright/test";

import { STANDARD_CONFIGURATION } from "@/game/configuration";
import { messages } from "@/messages";
import { Table } from "./table";

interface BoardCase {
  readonly width: number;
  readonly height: number;
  readonly moves: readonly string[];
}

const BOARDS: readonly BoardCase[] = [
  { width: 5, height: 5, moves: ["c2", "c4", "b2h", "d3v"] },
  { width: 11, height: 11, moves: ["f2", "f10", "j10h", "a1v"] },
  { width: 9, height: 5, moves: ["e2", "e4", "h4h", "a1v"] },
];

for (const { width, height, moves } of BOARDS) {
  test(`a board of ${width} by ${height} is set up and played`, async ({ page }) => {
    await page.goto("/");
    const dialog = page.getByRole("dialog", { name: messages.newGame });
    await dialog
      .getByRole("radio", { name: new RegExp(messages.setup.opponents.analysis.name) })
      .check({ force: true });
    await dialog.getByRole("spinbutton", { name: messages.setup.fields.width }).fill(String(width));
    await dialog.getByRole("spinbutton", { name: messages.setup.fields.height }).fill(String(height));
    await dialog.getByRole("button", { name: messages.setup.start }).click();
    const table = new Table(page, { ...STANDARD_CONFIGURATION, width, height });
    await table.play(...moves);
    await expect(table.placedWalls).toHaveCount(2);
    await expect(table.engineLines).toHaveCount(5);
    await table.board.screenshot({ path: test.info().outputPath("board.png") });
  });
}
