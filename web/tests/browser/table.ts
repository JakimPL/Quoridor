import { expect, type Locator, type Page } from "@playwright/test";

import { BoardGeometry, centerOf, GROOVE, type Point } from "@/board/geometry";
import { STANDARD_CONFIGURATION, type GameConfiguration } from "@/game/configuration";
import { readMove, type Move } from "@/game/notation";
import { messages } from "@/messages";

const FULL_ANALYSIS_TIMEOUT = 20_000;
const BESIDE_CROSSING = GROOVE * 0.8;

export class Table {
  readonly page: Page;
  readonly board: Locator;
  readonly strip: Locator;
  readonly notice: Locator;
  readonly history: Locator;
  readonly engineLines: Locator;
  readonly engineSwitch: Locator;
  readonly #geometry: BoardGeometry;

  constructor(page: Page, configuration: GameConfiguration = STANDARD_CONFIGURATION, isFlipped = false) {
    this.page = page;
    this.board = page.locator(".board");
    this.strip = page.locator(".strip");
    this.notice = page.locator(".strip-message");
    this.history = page.locator(".history");
    this.engineLines = page.locator(".engine-line");
    this.engineSwitch = page.getByRole("switch", { name: messages.engine });
    this.#geometry = new BoardGeometry(configuration, isFlipped);
  }

  button(name: string): Locator {
    return this.page.getByRole("button", { name, exact: true });
  }

  layer(name: string): Locator {
    return this.board.locator(`[data-layer="${name}"]`);
  }

  get placedWalls(): Locator {
    return this.board.locator('[data-layer="walls"] rect[fill="var(--wall)"]');
  }

  get currentMove(): Locator {
    return this.history.locator('[aria-current="step"]');
  }

  get moves(): Locator {
    return this.history.locator(".move-button");
  }

  async point(notation: string): Promise<void> {
    await this.waitForTurn();
    await this.board.hover({ position: await this.#placeOf(notation) });
  }

  async click(notation: string): Promise<void> {
    await this.waitForTurn();
    await this.board.click({ position: await this.#placeOf(notation) });
  }

  async tap(notation: string): Promise<void> {
    await this.waitForTurn();
    await this.board.tap({ position: await this.#placeOf(notation) });
  }

  async play(...notations: readonly string[]): Promise<void> {
    for (const notation of notations) {
      await this.click(notation);
      await expect(this.currentMove).toHaveText(notation);
    }
  }

  async type(text: string): Promise<void> {
    const field = this.page.getByRole("textbox", { name: messages.typeMove });
    await field.fill(text);
    await field.press("Enter");
  }

  async waitForFullAnalysis(): Promise<void> {
    const finalMark = this.page.locator('.engine-status [data-is-final="true"]');
    await expect(finalMark).toBeVisible({ timeout: FULL_ANALYSIS_TIMEOUT });
  }

  async waitForTurn(): Promise<void> {
    await expect(this.board).toHaveAttribute("data-can-act", "true");
  }

  async #placeOf(notation: string): Promise<Point> {
    const box = await this.board.boundingBox();
    if (box === null) throw new Error("the board is not on the page");
    const { x, y } = pointingPlace(this.#geometry, readMove(notation));
    return { x: (x / this.#geometry.width) * box.width, y: (y / this.#geometry.height) * box.height };
  }
}

function pointingPlace(geometry: BoardGeometry, move: Move): Point {
  if (move.kind === "pawn") return geometry.squareCenter(move.target);
  const { x, y } = centerOf(geometry.wallRectangle(move));
  return move.orientation === "h" ? { x: x + BESIDE_CROSSING, y } : { x, y: y + BESIDE_CROSSING };
}
