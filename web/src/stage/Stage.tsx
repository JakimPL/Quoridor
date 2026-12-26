import "@/stage/stage.css";

import type { ReactElement } from "react";

import { gatherBoardMarks } from "@/stage/boardMarks";
import type { GameTable } from "@/stage/useGameTable";
import type { BoardScene } from "@/board/scene";
import { FIRST_PLAYER, opponentOf, SECOND_PLAYER } from "@/game/player";
import type { PlayMode } from "@/game/session";
import { messages } from "@/messages";
import type { Settings } from "@/settings/settings";
import { ActionStrip } from "@/stage/ActionStrip";
import { BoardFrame } from "@/stage/BoardFrame";
import { PlayerRail } from "@/stage/PlayerRail";
import { describeRailState, type RailSources } from "@/stage/railState";

export interface StageActions {
  readonly takeBack: () => void;
  readonly flip: () => void;
  readonly playAgain: () => void;
}

interface StageProps {
  readonly table: GameTable;
  readonly mode: PlayMode;
  readonly scene: BoardScene;
  readonly settings: Settings;
  readonly isEngineOn: boolean;
  readonly showsRoutes: boolean;
  readonly canTakeBack: boolean;
  readonly actions: StageActions;
}

export function Stage(props: StageProps): ReactElement {
  const { table, mode, scene, settings, isEngineOn, showsRoutes, canTakeBack, actions } = props;
  const { shown, foreseen, entry, engine, hints, notice, canAct, isComputerThinking } = table;
  const topPlayer = scene.geometry.isFlipped ? FIRST_PLAYER : SECOND_PLAYER;
  const railSources: RailSources = {
    ...{ mode, foreseen, isEngineOn, isComputerThinking },
    geometry: scene.geometry,
    position: shown?.position ?? null,
    chances: engine.chances,
  };
  return (
    <main className="stage" data-region="stage" aria-label={messages.board}>
      <div className="arena">
        <PlayerRail side="top" state={describeRailState(topPlayer, railSources)} />
        <BoardFrame
          scene={scene}
          shown={shown}
          marks={gatherBoardMarks(table, {
            showsTargets: settings.showsTargets,
            showsRoutes: isEngineOn && showsRoutes,
          })}
          refusedPreview={entry.refusedPreview}
          pointing={{ onPoint: entry.point, onPress: entry.press }}
          canAct={canAct}
          showsNames={settings.showsNames}
          chances={engine.chances}
          topPlayer={topPlayer}
        />
        <PlayerRail side="bottom" state={describeRailState(opponentOf(topPlayer), railSources)} />
      </div>
      <ActionStrip
        notice={notice}
        canShowHint={hints.canReveal}
        canTakeBack={canTakeBack}
        actions={{
          ...actions,
          showHint: hints.revealNext,
          turnWall: entry.turnPinned,
          cancelWall: entry.cancelPinned,
          placeWall: entry.placePinned,
        }}
      />
    </main>
  );
}
