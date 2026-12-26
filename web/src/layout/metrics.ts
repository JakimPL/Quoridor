import { BoardGeometry } from "@/board/geometry";
import type { GameConfiguration } from "@/game/configuration";
import { clamp } from "@/shared/numbers";
import { LINE_COUNT } from "@/engine/lineCount";

export type Arrangement = "wide" | "stacked";

export interface Viewport {
  readonly width: number;
  readonly height: number;
}

export interface Density {
  readonly bar: number;
  readonly rail: number;
  readonly strip: number;
  readonly gap: number;
  readonly historyRow: number;
  readonly engineLine: number;
  readonly notationSize: number;
}

export interface PageMetrics {
  readonly arrangement: Arrangement;
  readonly density: Density;
  readonly boardWidth: number;
  readonly boardHeight: number;
  readonly unitsPerPixel: number;
  readonly stageWidth: number;
  readonly stageHeight: number;
  readonly wingWidth: number;
  readonly historyHeight: number;
  readonly engineHeight: number;
  readonly continuationRows: number;
}

interface PageSpace {
  readonly arrangement: Arrangement;
  readonly density: Density;
  readonly boardSpace: number;
  readonly wingWidth: number;
  readonly historyHeight: number;
  readonly engineHeight: number;
}

export const RANK_NAMES_WIDTH = 18;
export const FILE_NAMES_HEIGHT = 16;
export const GAUGE_SPACE = 26;
export const ARENA_GAP = 6;
export const STAGE_GAP = 8;
export const COLUMN_GAP = 28;
export const HISTORY_HEAD = 26;
export const ENGINE_MOVE_HEIGHT = 26;
export const CONTINUATION_ROW = 22;

const SMALLEST_WIDE_PAGE = 980;
const SMALLEST_LANDSCAPE_PAGE = 640;
const ROOMY_WIDE_HEIGHT = 860;
const ROOMY_STACKED_HEIGHT = 760;
const PAGE_PADDING = 20;
const STACKED_PADDING = 12;
const STACKED_VERTICAL_PADDING = 8;
const VERTICAL_MARGIN = 24;
const SMALLEST_BOARD = 150;
const LARGEST_BOARD = 860;
const LARGEST_STACKED_BOARD = 700;
const NARROWEST_WING = 180;
const PREFERRED_WING = 264;
const WIDEST_WING = 440;
const ENGINE_LINE_PADDING = 14;
const FEWEST_HISTORY_ROWS = 2;
const TALLEST_STACKED_ENGINE_LINE = 44;
const BOARD_SIDES = RANK_NAMES_WIDTH + GAUGE_SPACE;

const WIDE: Density = { bar: 44, rail: 40, strip: 44, gap: 0, historyRow: 24, engineLine: 0, notationSize: 13 };
const ROOMY_WIDE: Density = { ...WIDE, historyRow: 26, notationSize: 14 };
const STACKED: Density = { bar: 44, rail: 38, strip: 44, gap: 6, historyRow: 26, engineLine: 30, notationSize: 13 };
const TIGHT_STACKED: Density = {
  bar: 38,
  rail: 32,
  strip: 38,
  gap: 4,
  historyRow: 24,
  engineLine: 21,
  notationSize: 13,
};

export function measurePage(viewport: Viewport, configuration: GameConfiguration): PageMetrics {
  const space = chooseArrangement(viewport) === "wide" ? wideSpace(viewport) : stackedSpace(viewport);
  const geometry = new BoardGeometry(configuration, false);
  const scale = Math.min(space.boardSpace / geometry.width, space.boardSpace / geometry.height);
  const lineHeight = space.engineHeight / LINE_COUNT;
  return {
    arrangement: space.arrangement,
    density: space.density,
    boardWidth: Math.round(geometry.width * scale),
    boardHeight: Math.round(geometry.height * scale),
    unitsPerPixel: 1 / scale,
    stageWidth: space.boardSpace + BOARD_SIDES,
    stageHeight: space.boardSpace + stageSurroundings(space.density),
    wingWidth: space.wingWidth,
    historyHeight: space.historyHeight,
    engineHeight: space.engineHeight,
    continuationRows: Math.max(
      1,
      Math.floor((lineHeight - ENGINE_MOVE_HEIGHT - ENGINE_LINE_PADDING) / CONTINUATION_ROW),
    ),
  };
}

function chooseArrangement({ width, height }: Viewport): Arrangement {
  const isLandscape = width > height && width >= SMALLEST_LANDSCAPE_PAGE;
  return width >= SMALLEST_WIDE_PAGE || isLandscape ? "wide" : "stacked";
}

function stageSurroundings({ rail, strip }: Density): number {
  return 2 * rail + FILE_NAMES_HEIGHT + 2 * ARENA_GAP + STAGE_GAP + strip;
}

function wideSpace({ width, height }: Viewport): PageSpace {
  const density = height >= ROOMY_WIDE_HEIGHT ? ROOMY_WIDE : WIDE;
  const columns = width - 2 * PAGE_PADDING - 2 * COLUMN_GAP - BOARD_SIDES;
  const wing = width >= SMALLEST_WIDE_PAGE ? PREFERRED_WING : NARROWEST_WING;
  const boardByHeight = height - VERTICAL_MARGIN - stageSurroundings(density);
  const boardSpace = Math.floor(clamp(Math.min(boardByHeight, columns - 2 * wing), SMALLEST_BOARD, LARGEST_BOARD));
  const sideHeight = boardSpace + stageSurroundings(density) - 2 * density.bar;
  return {
    arrangement: "wide",
    density,
    boardSpace,
    wingWidth: Math.floor(clamp((columns - boardSpace) / 2, NARROWEST_WING, WIDEST_WING)),
    historyHeight: sideHeight,
    engineHeight: sideHeight,
  };
}

function stackedSpace({ width, height }: Viewport): PageSpace {
  const density = height >= ROOMY_STACKED_HEIGHT ? STACKED : TIGHT_STACKED;
  const surroundings = 2 * STACKED_VERTICAL_PADDING + 4 * density.gap + 2 * density.bar + stageSurroundings(density);
  const smallestPanels = FEWEST_HISTORY_ROWS * density.historyRow + LINE_COUNT * density.engineLine;
  const boardByWidth = Math.min(width - 2 * STACKED_PADDING - BOARD_SIDES, LARGEST_STACKED_BOARD);
  const boardByHeight = height - surroundings - smallestPanels;
  const boardSpace = Math.floor(clamp(Math.min(boardByWidth, boardByHeight), SMALLEST_BOARD, LARGEST_STACKED_BOARD));
  const spare = Math.max(0, height - surroundings - smallestPanels - boardSpace);
  const historyRows = FEWEST_HISTORY_ROWS + shareOfSpareRows(spare / density.historyRow);
  const panels = smallestPanels + spare;
  const roomForEngine = panels - historyRows * density.historyRow;
  const engineLine = Math.min(TALLEST_STACKED_ENGINE_LINE, Math.floor(roomForEngine / LINE_COUNT));
  const engineHeight = engineLine * LINE_COUNT;
  return {
    arrangement: "stacked",
    density,
    boardSpace,
    wingWidth: 0,
    historyHeight: Math.floor((panels - engineHeight) / density.historyRow) * density.historyRow,
    engineHeight,
  };
}

function shareOfSpareRows(spareRows: number): number {
  return spareRows < 1 ? 0 : 1 + Math.floor((spareRows - 1) / 2);
}
