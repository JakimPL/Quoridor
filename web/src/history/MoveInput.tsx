import type { ReactElement } from "react";

import type { TypedMove } from "@/board/useTypedMove";
import { messages } from "@/messages";

export const MOVE_INPUT_ID = "typed-move";

interface MoveInputProps {
  readonly typed: TypedMove;
  readonly onSubmit: () => void;
}

export function MoveInput({ typed, onSubmit }: MoveInputProps): ReactElement {
  return (
    <form
      className="move-form"
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault();
        if (typed.notation !== "") onSubmit();
      }}
    >
      <input
        className="field"
        id={MOVE_INPUT_ID}
        value={typed.text}
        placeholder={messages.typeMoveExample}
        title={messages.typeMoveHint}
        aria-label={messages.typeMove}
        aria-invalid={typed.isMistaken}
        spellCheck={false}
        autoCapitalize="off"
        onChange={(event) => {
          typed.change(event.target.value);
        }}
        onFocus={() => {
          typed.setFocused(true);
        }}
        onBlur={() => {
          typed.setFocused(false);
        }}
      />
    </form>
  );
}
