import { useSyncExternalStore } from "react";

import type { Viewport } from "@/layout/metrics";

export function useViewport(): Viewport {
  const width = useSyncExternalStore(subscribeToResize, () => window.innerWidth);
  const height = useSyncExternalStore(subscribeToResize, () => window.innerHeight);
  return { width, height };
}

function subscribeToResize(onChange: () => void): () => void {
  window.addEventListener("resize", onChange);
  return () => {
    window.removeEventListener("resize", onChange);
  };
}
