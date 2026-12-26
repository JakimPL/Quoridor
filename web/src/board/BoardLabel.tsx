import type { ReactElement } from "react";

import { centerOf, type Rectangle } from "@/board/geometry";
import { useBoardScene } from "@/board/scene";

const LABEL_ROOM = 44;
const DISTANCE = 9;

interface BoardLabelProps {
  readonly beside: Rectangle;
  readonly tone: "plain" | "danger";
  readonly text: string;
}

export function BoardLabel({ beside, tone, text }: BoardLabelProps): ReactElement {
  const { geometry, unitsPerPixel } = useBoardScene();
  const across = `${((100 * centerOf(beside).x) / geometry.width).toFixed(2)}%`;
  const spaceAbove = beside.y / unitsPerPixel;
  const isAbove = spaceAbove > LABEL_ROOM;
  const top = isAbove ? spaceAbove - DISTANCE : (beside.y + beside.height) / unitsPerPixel + DISTANCE;
  return (
    <div
      className="board-label"
      data-tone={tone}
      style={{ left: across, top, transform: `translate(-${across}, ${isAbove ? "-100%" : "0"})` }}
    >
      {text}
    </div>
  );
}
