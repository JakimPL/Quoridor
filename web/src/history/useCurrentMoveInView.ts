import { useLayoutEffect, useRef, type RefObject } from "react";

import type { NodeId } from "@/game/tree";

const CONTEXT = 1;

export function useCurrentMoveInView(
  current: NodeId,
  layoutKey: string,
  rowHeight: number,
): RefObject<HTMLDivElement | null> {
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (scroller.current !== null) revealCurrentMove(scroller.current, rowHeight);
  }, [current, layoutKey, rowHeight]);
  return scroller;
}

function revealCurrentMove(scroller: HTMLDivElement, rowHeight: number): void {
  const move = scroller.querySelector<HTMLElement>('[aria-current="step"]');
  if (move === null) {
    scroller.scrollTop = 0;
    return;
  }
  if (scroller.contains(document.activeElement)) move.focus({ preventScroll: true });
  const view = scroller.getBoundingClientRect();
  const box = move.getBoundingClientRect();
  const isVisible = box.top >= view.top + CONTEXT && box.bottom <= view.bottom - CONTEXT;
  if (isVisible) return;
  const centered = scroller.scrollTop + (box.top + box.bottom) / 2 - (view.top + view.bottom) / 2;
  scroller.scrollTop = Math.round(centered / rowHeight) * rowHeight;
}
