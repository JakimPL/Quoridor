import { expect, test, type Page } from "@playwright/test";

import { messages } from "@/messages";

const SIZES = [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
];

async function measureDialog(page: Page): Promise<readonly string[]> {
  return page.evaluate(() =>
    [...document.querySelectorAll(".new-game, .new-game fieldset, .new-game footer, .new-game button")].map(
      (element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return [x, y, width, height].map(Math.round).join(" ");
      },
    ),
  );
}

for (const { width, height } of SIZES) {
  test(`choices leave the new game window in place at ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    const dialog = page.getByRole("dialog", { name: messages.newGame });
    await expect(dialog.getByRole("radio", { name: "Medium" })).toBeChecked();
    const expected = await measureDialog(page);
    for (const opponent of Object.values(messages.setup.opponents)) {
      await dialog.getByRole("radio", { name: new RegExp(opponent.name) }).check({ force: true });
      expect(await measureDialog(page), opponent.name).toEqual(expected);
    }
    const repeats = dialog.getByRole("spinbutton", { name: messages.setup.fields.repetitionLimit });
    await repeats.fill("1");
    await expect(dialog.getByRole("status")).toHaveText(messages.setup.problems.repetitionLimit);
    expect(await measureDialog(page), "with a problem").toEqual(expected);
  });
}
