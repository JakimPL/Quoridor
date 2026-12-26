import "@/stage/boardFrame.css";

import type { ReactElement } from "react";

import { Board } from "@/board/Board";
import { BoardLabel } from "@/board/BoardLabel";
import type { BoardGeometry, Rectangle } from "@/board/geometry";
import type { BoardMarks, RevealedHint } from "@/board/marks";
import type { RefusedPreview } from "@/board/previews";
import { BoardSceneContext, type BoardScene } from "@/board/scene";
import { FileNames, RankNames } from "@/board/SquareNames";
import type { BoardPointing } from "@/board/useBoardPointer";
import { hintKind, type Hint } from "@/engine/hint";
import { readMove } from "@/game/notation";
import type { PerPlayer, Player } from "@/game/player";
import type { ShownPosition } from "@/game/useShownPosition";
import { messages } from "@/messages";
import { Gauge } from "@/stage/Gauge";

interface BoardFrameProps {
  readonly scene: BoardScene;
  readonly shown: ShownPosition | null;
  readonly marks: BoardMarks;
  readonly refusedPreview: RefusedPreview | null;
  readonly pointing: BoardPointing;
  readonly canAct: boolean;
  readonly showsNames: boolean;
  readonly chances: PerPlayer<number> | null;
  readonly topPlayer: Player;
}

export function BoardFrame(props: BoardFrameProps): ReactElement {
  const { scene, shown, marks, refusedPreview, pointing, canAct, showsNames, chances, topPlayer } = props;
  return (
    <BoardSceneContext value={scene}>
      <div className="board-frame">
        <RankNames isVisible={showsNames} />
        <div className="board-place" data-region="board">
          <Board shown={shown} marks={marks} pointing={pointing} canAct={canAct} />
          {marks.hint !== null && <HintLabel revealed={marks.hint} geometry={scene.geometry} />}
          {refusedPreview !== null && (
            <BoardLabel
              tone="danger"
              beside={rectangleOfMove(scene.geometry, refusedPreview.notation)}
              text={messages.refusal(refusedPreview.verdict)}
            />
          )}
        </div>
        <Gauge chances={chances} topPlayer={topPlayer} />
        <FileNames isVisible={showsNames} />
      </div>
    </BoardSceneContext>
  );
}

function HintLabel({
  revealed: { hint, stage },
  geometry,
}: {
  readonly revealed: RevealedHint;
  readonly geometry: BoardGeometry;
}): ReactElement | null {
  switch (stage) {
    case "kind":
      return null;
    case "area":
      return <BoardLabel tone="plain" beside={geometry.areaRectangle(hint.area)} text={messages.hintArea} />;
    case "move":
      return <BoardLabel tone="plain" beside={rectangleOfMove(geometry, hint.move)} text={hintMoveText(hint)} />;
  }
}

function hintMoveText(hint: Hint): string {
  return messages.hintMove[hintKind(hint)](hint.move);
}

function rectangleOfMove(geometry: BoardGeometry, notation: string): Rectangle {
  const move = readMove(notation);
  return move.kind === "wall" ? geometry.wallRectangle(move) : geometry.squareRectangle(move.target);
}
