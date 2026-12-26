import { createContext, useContext, type CSSProperties } from "react";

import type { BoardGeometry } from "@/board/geometry";

export interface BoardScene {
  readonly geometry: BoardGeometry;
  readonly unitsPerPixel: number;
}

export const BoardSceneContext = createContext<BoardScene | null>(null);

export function useBoardScene(): BoardScene {
  const scene = useContext(BoardSceneContext);
  if (scene === null) throw new Error("board layers must be drawn inside a board");
  return scene;
}

export function glow(color: string, radius: number): CSSProperties {
  return { filter: `drop-shadow(0 0 ${radius.toFixed(1)}px ${color})` };
}
