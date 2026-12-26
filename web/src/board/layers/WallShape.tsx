import type { ReactElement, SVGProps } from "react";

import { expand } from "@/board/geometry";
import { useBoardScene } from "@/board/scene";
import type { Wall } from "@/game/notation";

const CORNER_SHARE = 2.8;

interface WallShapeProps extends SVGProps<SVGRectElement> {
  readonly wall: Wall;
  readonly margin?: number;
}

export function WallShape({ wall, margin = 0, ...paint }: WallShapeProps): ReactElement {
  const { geometry } = useBoardScene();
  const core = geometry.wallRectangle(wall);
  const { x, y, width, height } = expand(core, margin);
  const corner = Math.min(core.width, core.height) / CORNER_SHARE + margin;
  return <rect x={x} y={y} width={width} height={height} rx={corner} {...paint} />;
}
