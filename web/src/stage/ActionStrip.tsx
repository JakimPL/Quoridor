import "@/stage/actionStrip.css";

import type { ReactElement } from "react";

import { messages } from "@/messages";
import { IconButton } from "@/shared/IconButton";
import type { StripNotice } from "@/stage/notice";
import { StripMessage, type StripMessageActions } from "@/stage/StripMessage";

export interface StripActions extends StripMessageActions {
  readonly showHint: () => void;
  readonly takeBack: () => void;
  readonly flip: () => void;
}

interface ActionStripProps {
  readonly notice: StripNotice;
  readonly canShowHint: boolean;
  readonly canTakeBack: boolean;
  readonly actions: StripActions;
}

export function ActionStrip({ notice, canShowHint, canTakeBack, actions }: ActionStripProps): ReactElement {
  return (
    <div className="strip" data-region="strip" data-notice={notice.kind}>
      <StripMessage notice={notice} actions={actions} />
      <IconButton icon="bulb" label={messages.hint} disabled={!canShowHint} onClick={actions.showHint} />
      <IconButton icon="undo" label={messages.takeBack} disabled={!canTakeBack} onClick={actions.takeBack} />
      <IconButton icon="flip" label={messages.flip} hint={messages.flipHint} onClick={actions.flip} />
    </div>
  );
}
