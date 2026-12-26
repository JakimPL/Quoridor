import "@/history/navigationBar.css";

import type { ReactElement } from "react";

import type { TypedMove } from "@/board/useTypedMove";
import type { SteppingTargets } from "@/history/stepping";
import { MoveInput } from "@/history/MoveInput";
import type { NodeId } from "@/game/tree";
import type { IconName } from "@/icons/Icon";
import { messages } from "@/messages";
import { IconButton } from "@/shared/IconButton";

interface NavigationBarProps {
  readonly targets: SteppingTargets;
  readonly typed: TypedMove;
  readonly onVisit: (node: NodeId) => void;
  readonly onSubmitTyped: () => void;
}

interface StepButton {
  readonly target: keyof SteppingTargets;
  readonly icon: IconName;
  readonly label: string;
  readonly hint: string;
}

const STEP_BUTTONS: readonly StepButton[] = [
  { target: "start", icon: "first", label: messages.historyStart, hint: messages.historyStartHint },
  { target: "back", icon: "previous", label: messages.historyBack, hint: messages.historyBackHint },
  { target: "forward", icon: "next", label: messages.historyForward, hint: messages.historyForwardHint },
  { target: "end", icon: "last", label: messages.historyEnd, hint: messages.historyEndHint },
];

export function NavigationBar({ targets, typed, onVisit, onSubmitTyped }: NavigationBarProps): ReactElement {
  return (
    <div className="navigation bar" data-region="navigation" role="group" aria-label={messages.stepping}>
      {STEP_BUTTONS.map(({ target, icon, label, hint }) => {
        const node = targets[target];
        return (
          <IconButton
            key={target}
            icon={icon}
            label={label}
            hint={hint}
            disabled={node === null}
            onClick={() => {
              if (node !== null) onVisit(node);
            }}
          />
        );
      })}
      <MoveInput typed={typed} onSubmit={onSubmitTyped} />
    </div>
  );
}
