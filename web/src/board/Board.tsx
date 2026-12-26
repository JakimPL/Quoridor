import "@/board/board.css";

import type { ReactElement } from "react";

import { CandidateMoves } from "@/board/layers/CandidateMoves";
import { Continuation } from "@/board/layers/Continuation";
import { HintMark } from "@/board/layers/HintMark";
import { MovePreview } from "@/board/layers/MovePreview";
import { PawnTargets } from "@/board/layers/PawnTargets";
import { PawnTracks } from "@/board/layers/PawnTracks";
import { Pawns } from "@/board/layers/Pawns";
import { PlacedWalls } from "@/board/layers/PlacedWalls";
import { Routes } from "@/board/layers/Routes";
import { Surface } from "@/board/layers/Surface";
import type { BoardMarks, EngineMarks } from "@/board/marks";
import { lastMoveOf, pawnTracks, type LastMove } from "@/board/pawnTracks";
import { useBoardScene } from "@/board/scene";
import { useBoardPointer, type BoardPointing } from "@/board/useBoardPointer";
import { formatMove, formatSquare, readMove, type Square } from "@/game/notation";
import type { Position } from "@/game/position";
import type { ShownPosition } from "@/game/useShownPosition";
import { messages } from "@/messages";

interface BoardProps {
  readonly shown: ShownPosition | null;
  readonly marks: BoardMarks;
  readonly pointing: BoardPointing;
  readonly canAct: boolean;
}

export function Board({ shown, marks, pointing, canAct }: BoardProps): ReactElement {
  const scene = useBoardScene();
  const handlers = useBoardPointer(scene, shown?.position ?? null, pointing);
  return (
    <svg
      className="board"
      role="img"
      viewBox={`0 0 ${scene.geometry.width} ${scene.geometry.height}`}
      data-can-act={canAct}
      aria-label={shown === null ? messages.board : describeBoard(shown)}
      {...handlers}
    >
      {shown === null ? <Surface lastSquare={null} winner={null} /> : <PlayedBoard shown={shown} marks={marks} />}
    </svg>
  );
}

function PlayedBoard({ shown, marks }: { readonly shown: ShownPosition; readonly marks: BoardMarks }): ReactElement {
  const { position } = shown;
  const lastMove = lastMoveOf(shown.record);
  return (
    <>
      <PlayedSurface shown={shown} lastMove={lastMove} />
      {marks.engine?.kind !== "continuation" && <PathMarks marks={marks} position={position} />}
      {marks.engine !== null && <EngineLayer engine={marks.engine} position={position} />}
      <PlacedWalls walls={position.walls} lastMove={lastMove} />
      {marks.hint !== null && <HintMark {...marks.hint} player={position.sideToMove} />}
      <Pawns position={position} />
      {marks.previews.map((preview) => (
        <MovePreview key={preview.notation} {...preview} player={position.sideToMove} />
      ))}
    </>
  );
}

function PlayedSurface({
  shown: { record, position },
  lastMove,
}: {
  readonly shown: ShownPosition;
  readonly lastMove: LastMove | null;
}): ReactElement {
  const { outcome } = position;
  const lastSquare = lastMove === null ? null : pawnSquareOf(lastMove.notation);
  return (
    <>
      <Surface lastSquare={lastSquare} winner={outcome.kind === "won" ? outcome.winner : null} />
      <PawnTracks tracks={pawnTracks(record)} freshStepOf={lastSquare === null ? null : (lastMove?.player ?? null)} />
    </>
  );
}

function PathMarks({ marks, position }: { readonly marks: BoardMarks; readonly position: Position }): ReactElement {
  return (
    <>
      {marks.routes !== null && <Routes position={marks.routes} />}
      {marks.showsTargets && <PawnTargets position={position} />}
    </>
  );
}

function EngineLayer({
  engine,
  position,
}: {
  readonly engine: EngineMarks;
  readonly position: Position;
}): ReactElement {
  if (engine.kind === "continuation") return <Continuation position={position} moves={engine.moves} />;
  return <CandidateMoves lines={engine.lines} focusedRank={engine.focusedRank} player={position.sideToMove} />;
}

function pawnSquareOf(notation: string): Square | null {
  const move = readMove(notation);
  return move.kind === "pawn" ? move.target : null;
}

function describeBoard({ record, position }: ShownPosition): string {
  const { width, height } = record.configuration;
  const [first, second] = position.players;
  return messages.boardDescription(
    width,
    height,
    [formatSquare(first.pawn), formatSquare(second.pawn)],
    position.walls.map(formatMove),
  );
}
