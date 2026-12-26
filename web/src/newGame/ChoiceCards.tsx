import type { ReactElement } from "react";

export interface ChoiceCard<Value extends string> {
  readonly value: Value;
  readonly name: string;
  readonly detail: string | null;
}

interface ChoiceCardsProps<Value extends string> {
  readonly group: string;
  readonly cards: readonly ChoiceCard<Value>[];
  readonly chosen: Value | null;
  readonly onChoose: (value: Value) => void;
}

export function ChoiceCards<Value extends string>(props: ChoiceCardsProps<Value>): ReactElement {
  const { group, cards, chosen, onChoose } = props;
  return (
    <div className="choice-cards">
      {cards.map(({ value, name, detail }) => (
        <label key={value} className="choice-card">
          <input
            type="radio"
            name={group}
            value={value}
            checked={value === chosen}
            onChange={() => {
              onChoose(value);
            }}
          />
          <span>
            {name}
            {detail !== null && <small>{detail}</small>}
          </span>
        </label>
      ))}
    </div>
  );
}
