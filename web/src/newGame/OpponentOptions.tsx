import type { ReactElement } from "react";

import type { PlayMode } from "@/game/session";
import { messages } from "@/messages";
import { ChoiceCards } from "@/newGame/ChoiceCards";
import type { SideChoice } from "@/newGame/setup";

interface OpponentOptionsProps {
  readonly opponent: PlayMode["kind"];
  readonly side: SideChoice;
  readonly strengths: readonly string[];
  readonly strength: string | null;
  readonly turnsBoard: boolean;
  readonly onSide: (side: SideChoice) => void;
  readonly onStrength: (strength: string) => void;
  readonly onTurnsBoard: (turnsBoard: boolean) => void;
}

const SIDES: readonly SideChoice[] = ["first", "second", "random"];
const SIDE_CARDS = SIDES.map((value) => ({ value, ...messages.setup.sides[value] }));

export function OpponentOptions(props: OpponentOptionsProps): ReactElement {
  const { opponent, side, strengths, strength, turnsBoard, onSide, onStrength, onTurnsBoard } = props;
  const strengthCards = strengths.map((value) => ({ value, name: messages.strengthName(value), detail: null }));
  return (
    <div className="setup-options">
      <div data-is-active={opponent === "computer"}>
        <fieldset>
          <legend>{messages.setup.side}</legend>
          <ChoiceCards group="side" cards={SIDE_CARDS} chosen={side} onChoose={onSide} />
        </fieldset>
        <fieldset>
          <legend>{messages.setup.strength}</legend>
          <ChoiceCards group="strength" cards={strengthCards} chosen={strength} onChoose={onStrength} />
        </fieldset>
      </div>
      <div data-is-active={opponent === "shared-screen"}>
        <label className="check">
          <input
            type="checkbox"
            checked={turnsBoard}
            onChange={(event) => {
              onTurnsBoard(event.target.checked);
            }}
          />
          {messages.setup.turnBoard}
        </label>
      </div>
    </div>
  );
}
