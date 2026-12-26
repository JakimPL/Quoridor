import { useState } from "react";

import { parseMove } from "@/game/notation";
import type { Position } from "@/game/position";

export interface TypedMove {
  readonly text: string;
  readonly notation: string;
  readonly previewed: string | null;
  readonly isMistaken: boolean;
  readonly change: (text: string) => void;
  readonly setFocused: (isFocused: boolean) => void;
  readonly clear: () => void;
}

export function useTypedMove(position: Position | null): TypedMove {
  const [text, setText] = useState("");
  const [isFocused, setFocused] = useState(false);
  const notation = text.trim().toLowerCase();
  const isReadable = parseMove(notation) !== null;
  return {
    text,
    notation,
    previewed: isFocused && isReadable ? notation : null,
    isMistaken: position !== null && !canBecomeLegal(position, notation),
    change: setText,
    setFocused,
    clear: () => {
      setText("");
    },
  };
}

function canBecomeLegal(position: Position, beginning: string): boolean {
  return [...position.legalMoves].some((move) => move.startsWith(beginning));
}
