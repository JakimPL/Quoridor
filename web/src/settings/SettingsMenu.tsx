import "@/settings/settingsMenu.css";

import type { ReactElement } from "react";

import { messages } from "@/messages";
import { SETTING_NAMES, type SettingName, type Settings } from "@/settings/settings";
import { IconButton } from "@/shared/IconButton";
import { Switch } from "@/shared/Switch";

const MENU_ID = "settings-menu";

interface SettingsMenuProps {
  readonly settings: Settings;
  readonly onToggle: (name: SettingName) => void;
}

export function SettingsMenu({ settings, onToggle }: SettingsMenuProps): ReactElement {
  return (
    <>
      <IconButton icon="sliders" label={messages.settings} popoverTarget={MENU_ID} />
      <div className="settings-menu" id={MENU_ID} popover="auto">
        <h2>{messages.preferences.board}</h2>
        {SETTING_NAMES.map((name) => (
          <Switch
            key={name}
            label={messages.preferences[name]}
            isOn={settings[name]}
            onToggle={() => {
              onToggle(name);
            }}
          />
        ))}
        <h2>{messages.preferences.keyboard}</h2>
        <dl className="shortcuts">
          {messages.preferences.shortcuts.map(({ keys, action }) => (
            <div key={action}>
              <dt>
                {keys.map((key) => (
                  <kbd key={key}>{key}</kbd>
                ))}
              </dt>
              <dd>{action}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
