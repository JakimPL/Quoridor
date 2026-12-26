import type { ReactElement } from "react";

import { BrandMark } from "@/icons/BrandMark";
import { messages } from "@/messages";
import type { SettingName, Settings } from "@/settings/settings";
import { SettingsMenu } from "@/settings/SettingsMenu";
import { IconButton } from "@/shared/IconButton";

interface PageHeaderProps {
  readonly settings: Settings;
  readonly onToggleSetting: (name: SettingName) => void;
  readonly onNewGame: () => void;
}

export function PageHeader({ settings, onToggleSetting, onNewGame }: PageHeaderProps): ReactElement {
  return (
    <header className="page-header bar" data-region="header">
      <div className="brand">
        <BrandMark />
        <span>{messages.brand}</span>
      </div>
      <IconButton icon="plus" label={messages.newGame} onClick={onNewGame} />
      <SettingsMenu settings={settings} onToggle={onToggleSetting} />
    </header>
  );
}
