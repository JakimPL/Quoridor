import "@/app/gamePage.css";

import type { Dispatch, ReactElement } from "react";

import { describeMoment } from "@/app/announcement";
import { facesSecondPlayer } from "@/app/facing";
import { PageHeader } from "@/app/PageHeader";
import type { TableView } from "@/app/tableView";
import { useGameTable } from "@/stage/useGameTable";
import { usePageActions, usePageKeyboard } from "@/app/usePageActions";
import { BoardGeometry } from "@/board/geometry";
import { EngineHeader } from "@/engine/EngineHeader";
import { EngineLines } from "@/engine/EngineLines";
import { EngineStatus } from "@/engine/EngineStatus";
import { takeBackTarget, type GameSession, type SessionAction } from "@/game/session";
import { pathTo } from "@/game/tree";
import { HistoryPanel } from "@/history/HistoryPanel";
import { NavigationBar } from "@/history/NavigationBar";
import { measurePage } from "@/layout/metrics";
import { pageStyle } from "@/layout/pageStyle";
import { useViewport } from "@/layout/useViewport";
import type { SettingName, Settings } from "@/settings/settings";
import { Stage } from "@/stage/Stage";

interface GamePageProps {
  readonly session: GameSession;
  readonly dispatch: Dispatch<SessionAction>;
  readonly view: TableView;
  readonly onView: (change: Partial<TableView>) => void;
  readonly settings: Settings;
  readonly onToggleSetting: (name: SettingName) => void;
  readonly onNewGame: () => void;
  readonly onPlayAgain: () => void;
}

export function GamePage(props: GamePageProps): ReactElement {
  const { session, dispatch, view, onView, settings, onToggleSetting, onNewGame, onPlayAgain } = props;
  const { isEngineOn, showsRoutes } = view;
  const { tree, current } = session;
  const table = useGameTable(session, dispatch, { isEngineOn, confirmsWalls: settings.confirmsWalls });
  const actions = usePageActions(session, dispatch, view, onView);
  usePageKeyboard(actions, table.entry);

  const configuration = table.shown?.record.configuration ?? session.configuration;
  const metrics = measurePage(useViewport(), configuration);
  const geometry = new BoardGeometry(configuration, facesSecondPlayer(view, settings, session.mode, table.shown));

  return (
    <div className="page" data-arrangement={metrics.arrangement} style={pageStyle(metrics)}>
      <PageHeader settings={settings} onToggleSetting={onToggleSetting} onNewGame={onNewGame} />
      <HistoryPanel
        metrics={metrics}
        tree={tree}
        current={current}
        evaluations={isEngineOn ? session.evaluations : null}
        playedPath={new Set(pathTo(tree, current).map((node) => node.id))}
        onVisit={actions.visit}
      />
      <NavigationBar
        targets={actions.targets}
        typed={table.entry.typed}
        onVisit={actions.visit}
        onSubmitTyped={table.entry.submitTyped}
      />
      <Stage
        table={table}
        mode={session.mode}
        scene={{ geometry, unitsPerPixel: metrics.unitsPerPixel }}
        settings={settings}
        isEngineOn={isEngineOn}
        showsRoutes={showsRoutes}
        canTakeBack={takeBackTarget(session) !== null}
        actions={{
          flip: actions.flip,
          takeBack: () => {
            dispatch({ kind: "take-back" });
          },
          playAgain: onPlayAgain,
        }}
      />
      <EngineHeader
        isOn={isEngineOn}
        showsRoutes={showsRoutes}
        onToggle={actions.toggleEngine}
        onToggleRoutes={actions.toggleRoutes}
      />
      <EngineLines
        engine={table.engine}
        onFollow={(moves) => {
          dispatch({ kind: "play", moves });
        }}
      />
      {metrics.arrangement === "wide" && <EngineStatus steady={table.engine.steady} />}
      <div className="announcement" role="status">
        {describeMoment(table)}
      </div>
    </div>
  );
}
