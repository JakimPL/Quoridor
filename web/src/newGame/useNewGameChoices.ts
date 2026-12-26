import { useState } from "react";

import type { PlayMode } from "@/game/session";
import {
  chooseSide,
  readSetup,
  STANDARD_TEXTS,
  type NewGame,
  type SetupReading,
  type SetupTexts,
  type SideChoice,
} from "@/newGame/setup";

const PREFERRED_STRENGTH = "medium";

export interface NewGameChoices {
  readonly opponent: PlayMode["kind"];
  readonly side: SideChoice;
  readonly strength: string | null;
  readonly turnsBoard: boolean;
  readonly texts: SetupTexts;
  readonly reading: SetupReading;
  readonly isReady: boolean;
  readonly setOpponent: (opponent: PlayMode["kind"]) => void;
  readonly setSide: (side: SideChoice) => void;
  readonly setStrength: (strength: string) => void;
  readonly setTurnsBoard: (turnsBoard: boolean) => void;
  readonly setTexts: (texts: SetupTexts) => void;
  readonly complete: () => NewGame | null;
}

export function useNewGameChoices(strengths: readonly string[], turnsBoardNow: boolean): NewGameChoices {
  const [opponent, setOpponent] = useState<PlayMode["kind"]>("computer");
  const [side, setSide] = useState<SideChoice>("first");
  const [chosenStrength, setStrength] = useState<string | null>(null);
  const [turnsBoard, setTurnsBoard] = useState(turnsBoardNow);
  const [texts, setTexts] = useState(STANDARD_TEXTS);
  const strength = chosenStrength ?? preferredStrength(strengths);
  const reading = readSetup(texts);
  const isReady = reading.kind === "ready" && (opponent !== "computer" || strength !== null);

  const complete = (): NewGame | null => {
    const mode = chooseMode(opponent, side, strength);
    if (mode === null || reading.kind === "problem") return null;
    return { mode, configuration: reading.configuration, turnsBoard };
  };

  return {
    ...{ opponent, side, strength, turnsBoard, texts, reading, isReady },
    ...{ setOpponent, setSide, setStrength, setTurnsBoard, setTexts, complete },
  };
}

function preferredStrength(strengths: readonly string[]): string | null {
  return strengths.find((strength) => strength === PREFERRED_STRENGTH) ?? strengths[0] ?? null;
}

function chooseMode(opponent: PlayMode["kind"], side: SideChoice, strength: string | null): PlayMode | null {
  if (opponent !== "computer") return { kind: opponent };
  if (strength === null) return null;
  return { kind: "computer", humanSide: chooseSide(side, Math.random()), strength };
}
