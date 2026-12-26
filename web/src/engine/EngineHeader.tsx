import type { ReactElement } from "react";

import { messages } from "@/messages";
import { IconButton } from "@/shared/IconButton";
import { Switch } from "@/shared/Switch";

interface EngineHeaderProps {
  readonly isOn: boolean;
  readonly showsRoutes: boolean;
  readonly onToggle: () => void;
  readonly onToggleRoutes: () => void;
}

export function EngineHeader({ isOn, showsRoutes, onToggle, onToggleRoutes }: EngineHeaderProps): ReactElement {
  return (
    <div className="engine-header bar" data-region="engine-header" data-is-on={isOn}>
      <IconButton icon="route" label={messages.routes} aria-pressed={showsRoutes} onClick={onToggleRoutes} />
      <Switch label={messages.engine} hint={messages.engineSwitchHint} isOn={isOn} onToggle={onToggle} />
    </div>
  );
}
