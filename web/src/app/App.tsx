import { useState, type ReactElement } from "react";

import { fetchStrengths } from "@/api/server";
import { useServerAnswer } from "@/api/useServerAnswer";
import { GamePage } from "@/app/GamePage";
import { decodeTableView, openingView, type TableView } from "@/app/tableView";
import { hasSavedSession, useSavedSession, useSavedState } from "@/app/useSavedState";
import { STANDARD_CONFIGURATION } from "@/game/configuration";
import { createSession, type GameSession } from "@/game/session";
import type { NewGame } from "@/newGame/setup";
import { NewGameDialog } from "@/newGame/NewGameDialog";
import { decodeSettings, DEFAULT_SETTINGS, type Settings } from "@/settings/settings";

const VIEW_KEY = "quoridor.view";
const SETTINGS_KEY = "quoridor.settings";
const STRENGTHS_QUESTION = { key: "strengths", ask: fetchStrengths };

export function App(): ReactElement {
  const [isChoosingGame, setIsChoosingGame] = useState(() => !hasSavedSession());
  const [session, dispatch] = useSavedSession(createFirstSession);
  const [view, setView] = useSavedState<TableView>(VIEW_KEY, decodeTableView, openingView(session.mode));
  const [settings, setSettings] = useSavedState<Settings>(SETTINGS_KEY, decodeSettings, DEFAULT_SETTINGS);
  const strengths = useServerAnswer(STRENGTHS_QUESTION);

  const start = ({ mode, configuration, turnsBoard }: NewGame): void => {
    dispatch({ kind: "start", session: createSession(Date.now(), configuration, mode) });
    setView(openingView(mode));
    setSettings((known) => ({ ...known, turnsBoard }));
    setIsChoosingGame(false);
  };

  return (
    <>
      <GamePage
        session={session}
        dispatch={dispatch}
        view={view}
        onView={(change) => {
          setView((known) => ({ ...known, ...change }));
        }}
        settings={settings}
        onToggleSetting={(name) => {
          setSettings((known) => ({ ...known, [name]: !known[name] }));
        }}
        onNewGame={() => {
          setIsChoosingGame(true);
        }}
        onPlayAgain={() => {
          start({ ...session, turnsBoard: settings.turnsBoard });
        }}
      />
      {isChoosingGame && (
        <NewGameDialog
          strengths={{
            names: strengths.status === "answered" ? strengths.value : [],
            isUnreachable: strengths.status === "unreachable",
          }}
          turnsBoardNow={settings.turnsBoard}
          onStart={start}
          onClose={() => {
            setIsChoosingGame(false);
          }}
        />
      )}
    </>
  );
}

function createFirstSession(): GameSession {
  return createSession(Date.now(), STANDARD_CONFIGURATION, { kind: "analysis" });
}
