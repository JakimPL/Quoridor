import "@/newGame/newGameDialog.css";

import { useEffect, useRef, type ReactElement } from "react";

import type { PlayMode } from "@/game/session";
import { messages } from "@/messages";
import { BoardFields } from "@/newGame/BoardFields";
import { ChoiceCards } from "@/newGame/ChoiceCards";
import { OpponentOptions } from "@/newGame/OpponentOptions";
import type { NewGame } from "@/newGame/setup";
import { useNewGameChoices, type NewGameChoices } from "@/newGame/useNewGameChoices";
import { IconButton } from "@/shared/IconButton";

export interface Strengths {
  readonly names: readonly string[];
  readonly isUnreachable: boolean;
}

interface NewGameDialogProps {
  readonly strengths: Strengths;
  readonly turnsBoardNow: boolean;
  readonly onStart: (game: NewGame) => void;
  readonly onClose: () => void;
}

const OPPONENTS: readonly PlayMode["kind"][] = ["computer", "shared-screen", "analysis"];
const OPPONENT_CARDS = OPPONENTS.map((value) => ({ value, ...messages.setup.opponents[value] }));

export function NewGameDialog({ strengths, turnsBoardNow, onStart, onClose }: NewGameDialogProps): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const choices = useNewGameChoices(strengths.names, turnsBoardNow);

  useEffect(() => {
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLElement>("input:checked")?.focus();
  }, []);

  return (
    <dialog className="new-game" ref={dialog} aria-label={messages.newGame} onClose={onClose}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const game = choices.complete();
          if (game !== null) onStart(game);
        }}
      >
        <header>
          <h1>{messages.newGame}</h1>
          <IconButton icon="close" label={messages.close} onClick={onClose} />
        </header>
        <div className="new-game-body">
          <fieldset>
            <legend>{messages.setup.opponent}</legend>
            <ChoiceCards
              group="opponent"
              cards={OPPONENT_CARDS}
              chosen={choices.opponent}
              onChoose={choices.setOpponent}
            />
          </fieldset>
          <OpponentOptions
            opponent={choices.opponent}
            side={choices.side}
            strengths={strengths.names}
            strength={choices.strength}
            turnsBoard={choices.turnsBoard}
            onSide={choices.setSide}
            onStrength={choices.setStrength}
            onTurnsBoard={choices.setTurnsBoard}
          />
          <BoardFields texts={choices.texts} reading={choices.reading} onChange={choices.setTexts} />
        </div>
        <footer>
          <p role="status">{describeObstacle(choices, strengths)}</p>
          <button className="text-button" type="button" onClick={onClose}>
            {messages.setup.cancel}
          </button>
          <button className="text-button primary" type="submit" disabled={!choices.isReady}>
            {messages.setup.start}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

function describeObstacle({ reading, opponent }: NewGameChoices, { isUnreachable }: Strengths): string {
  if (reading.kind === "problem") return messages.setup.problems[reading.problem];
  return isUnreachable && opponent === "computer" ? messages.connectionLost : "";
}
