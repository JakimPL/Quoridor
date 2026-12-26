import {
  ARENA_GAP,
  COLUMN_GAP,
  CONTINUATION_ROW,
  ENGINE_MOVE_HEIGHT,
  FILE_NAMES_HEIGHT,
  GAUGE_SPACE,
  HISTORY_HEAD,
  RANK_NAMES_WIDTH,
  STAGE_GAP,
  type PageMetrics,
} from "@/layout/metrics";
import type { CustomStyle } from "@/shared/customStyle";

export function pageStyle(metrics: PageMetrics): CustomStyle {
  const { density } = metrics;
  return {
    "--bar": inPixels(density.bar),
    "--rail": inPixels(density.rail),
    "--strip": inPixels(density.strip),
    "--page-gap": inPixels(density.gap),
    "--notation-size": inPixels(density.notationSize),
    "--history-row": inPixels(density.historyRow),
    "--history-head": inPixels(HISTORY_HEAD),
    "--rank-names": inPixels(RANK_NAMES_WIDTH),
    "--file-names": inPixels(FILE_NAMES_HEIGHT),
    "--gauge-space": inPixels(GAUGE_SPACE),
    "--arena-gap": inPixels(ARENA_GAP),
    "--stage-gap": inPixels(STAGE_GAP),
    "--column-gap": inPixels(COLUMN_GAP),
    "--engine-move": inPixels(ENGINE_MOVE_HEIGHT),
    "--continuation-row": inPixels(CONTINUATION_ROW),
    "--continuation-rows": metrics.continuationRows,
    "--board-width": inPixels(metrics.boardWidth),
    "--board-height": inPixels(metrics.boardHeight),
    "--stage-width": inPixels(metrics.stageWidth),
    "--stage-height": inPixels(metrics.stageHeight),
    "--wing": inPixels(metrics.wingWidth),
    "--history-height": inPixels(metrics.historyHeight),
    "--engine-height": inPixels(metrics.engineHeight),
  };
}

function inPixels(length: number): string {
  return `${length}px`;
}
