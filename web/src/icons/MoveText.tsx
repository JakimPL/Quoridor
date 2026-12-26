import type { ReactElement } from "react";

import { readMove, type Orientation } from "@/game/notation";

export function MoveText({ notation }: { readonly notation: string }): ReactElement {
  const move = readMove(notation);
  return (
    <>
      {move.kind === "wall" && <WallMark orientation={move.orientation} />}
      {notation}
    </>
  );
}

function WallMark({ orientation }: { readonly orientation: Orientation }): ReactElement {
  return (
    <svg className="wall-mark" viewBox="0 0 11 11" aria-hidden="true">
      {orientation === "h" ? (
        <rect x="0" y="4" width="11" height="3" rx="1.2" />
      ) : (
        <rect x="4" y="0" width="3" height="11" rx="1.2" />
      )}
    </svg>
  );
}
