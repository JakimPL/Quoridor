import { useId, type ReactElement } from "react";

interface SwitchProps {
  readonly label: string;
  readonly hint?: string;
  readonly isOn: boolean;
  readonly onToggle: () => void;
}

export function Switch({ label, hint, isOn, onToggle }: SwitchProps): ReactElement {
  const labelId = useId();
  return (
    <label className="switch-row" title={hint}>
      <span id={labelId}>{label}</span>
      <button
        className="switch"
        type="button"
        role="switch"
        aria-checked={isOn}
        aria-labelledby={labelId}
        onClick={onToggle}
      />
    </label>
  );
}
