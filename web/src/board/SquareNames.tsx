import type { ReactElement } from "react";

import { useBoardScene } from "@/board/scene";
import { columnName } from "@/game/notation";

export function RankNames({ isVisible }: { readonly isVisible: boolean }): ReactElement {
  const { geometry } = useBoardScene();
  const rows = Array.from({ length: geometry.configuration.height }, (_, row) => row);
  return (
    <div className="square-names rank-names" aria-hidden="true">
      {isVisible &&
        rows.map((row) => (
          <span key={row} style={{ top: share(geometry.squareCenter({ column: 0, row }).y, geometry.height) }}>
            {row + 1}
          </span>
        ))}
    </div>
  );
}

export function FileNames({ isVisible }: { readonly isVisible: boolean }): ReactElement {
  const { geometry } = useBoardScene();
  const columns = Array.from({ length: geometry.configuration.width }, (_, column) => column);
  return (
    <div className="square-names file-names" aria-hidden="true">
      {isVisible &&
        columns.map((column) => (
          <span key={column} style={{ left: share(geometry.squareCenter({ column, row: 0 }).x, geometry.width) }}>
            {columnName(column)}
          </span>
        ))}
    </div>
  );
}

function share(part: number, whole: number): string {
  return `${((100 * part) / whole).toFixed(2)}%`;
}
