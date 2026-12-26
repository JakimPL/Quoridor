import type { ReactElement } from "react";

import { messages } from "@/messages";
import { BoardPicture } from "@/newGame/BoardPicture";
import { ChoiceCards } from "@/newGame/ChoiceCards";
import {
  applyPreset,
  FIELD_RANGES,
  matchPreset,
  PRESET_NAMES,
  PRESETS,
  SETUP_FIELDS,
  type SetupField,
  type SetupProblem,
  type SetupReading,
  type SetupTexts,
} from "@/newGame/setup";

interface BoardFieldsProps {
  readonly texts: SetupTexts;
  readonly reading: SetupReading;
  readonly onChange: (texts: SetupTexts) => void;
}

const PRESET_CARDS = PRESET_NAMES.map((name) => ({
  value: name,
  name: messages.setup.presets[name],
  detail: messages.setup.boardSize(PRESETS[name].width, PRESETS[name].height),
}));

export function BoardFields({ texts, reading, onChange }: BoardFieldsProps): ReactElement {
  const problem = reading.kind === "problem" ? reading.problem : null;
  return (
    <fieldset className="setup-board">
      <legend>{messages.setup.board}</legend>
      <ChoiceCards
        group="preset"
        cards={PRESET_CARDS}
        chosen={matchPreset(texts)}
        onChoose={(name) => {
          onChange(applyPreset(texts, name));
        }}
      />
      <div className="setup-fields">
        {SETUP_FIELDS.map((field) => (
          <label key={field}>
            {messages.setup.fields[field]}
            <input
              className="field"
              type="number"
              min={FIELD_RANGES[field].lowest}
              max={FIELD_RANGES[field].highest}
              value={texts[field]}
              placeholder={placeholderFor(field)}
              aria-invalid={isAbout(problem, field)}
              onChange={(event) => {
                onChange({ ...texts, [field]: event.target.value });
              }}
            />
          </label>
        ))}
      </div>
      <div className="setup-picture">
        {reading.kind === "ready" && <BoardPicture configuration={reading.configuration} />}
      </div>
    </fieldset>
  );
}

function placeholderFor(field: SetupField): string | undefined {
  return field === "repetitionLimit" || field === "moveLimit" ? messages.setup.noLimit : undefined;
}

function isAbout(problem: SetupProblem | null, field: SetupField): boolean {
  if (problem === "squares") return field === "width" || field === "height";
  return problem === field;
}
