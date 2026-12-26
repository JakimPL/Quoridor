import { useRef, type MouseEvent, type PointerEvent } from "react";

import type { Point } from "@/board/geometry";
import type { BoardScene } from "@/board/scene";
import { locateMove, type PointingPrecision } from "@/board/target";
import { parseMove, type Orientation } from "@/game/notation";
import type { Position } from "@/game/position";

export interface BoardPointing {
  readonly onPoint: (notation: string | null) => void;
  readonly onPress: (notation: string | null, precision: PointingPrecision) => void;
}

interface PointerHandlers {
  readonly onPointerDown: (event: PointerEvent<SVGSVGElement>) => void;
  readonly onPointerMove: (event: PointerEvent<SVGSVGElement>) => void;
  readonly onPointerLeave: () => void;
  readonly onClick: (event: MouseEvent<SVGSVGElement>) => void;
}

export function useBoardPointer(
  { geometry, unitsPerPixel }: BoardScene,
  position: Position | null,
  { onPoint, onPress }: BoardPointing,
): PointerHandlers {
  const precision = useRef<PointingPrecision>("fine");
  const orientation = useRef<Orientation>("h");

  const locate = (event: MouseEvent<SVGSVGElement>): string | null => {
    if (position === null) return null;
    const place = {
      point: toBoardPoint(event, unitsPerPixel),
      precision: precision.current,
      previousOrientation: orientation.current,
    };
    const notation = locateMove(geometry, position, place);
    const move = notation === null ? null : parseMove(notation);
    if (move?.kind === "wall") orientation.current = move.orientation;
    return notation;
  };

  return {
    onPointerDown: (event) => {
      precision.current = event.pointerType === "touch" || event.pointerType === "pen" ? "coarse" : "fine";
    },
    onPointerMove: (event) => {
      if (event.pointerType !== "touch") onPoint(locate(event));
    },
    onPointerLeave: () => {
      onPoint(null);
    },
    onClick: (event) => {
      onPress(locate(event), precision.current);
    },
  };
}

function toBoardPoint(event: MouseEvent<SVGSVGElement>, unitsPerPixel: number): Point {
  const box = event.currentTarget.getBoundingClientRect();
  return { x: (event.clientX - box.left) * unitsPerPixel, y: (event.clientY - box.top) * unitsPerPixel };
}
