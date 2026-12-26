import type { ReactElement } from "react";

import type { PinnedWall } from "@/board/previews";
import { hintKind, hintStages, type Hint, type HintStage } from "@/engine/hint";
import { Icon } from "@/icons/Icon";
import { MoveText } from "@/icons/MoveText";
import { PlayerMark } from "@/icons/PlayerMark";
import { messages } from "@/messages";
import type { DecidedOutcome, GameResult, StripNotice } from "@/stage/notice";

export interface StripMessageActions {
  readonly turnWall: () => void;
  readonly cancelWall: () => void;
  readonly placeWall: () => void;
  readonly playAgain: () => void;
}

interface StripMessageProps {
  readonly notice: StripNotice;
  readonly actions: StripMessageActions;
}

export function StripMessage({ notice, actions }: StripMessageProps): ReactElement {
  return (
    <div className="strip-message" data-notice={notice.kind}>
      <StripContent notice={notice} actions={actions} />
    </div>
  );
}

function StripContent({ notice, actions }: StripMessageProps): ReactElement | null {
  switch (notice.kind) {
    case "none":
      return null;
    case "connection-lost":
      return <Alert icon="offline" text={messages.connectionLost} />;
    case "broken-game":
      return <Alert icon="alert" text={messages.gameCannotContinue} />;
    case "refusal":
      return (
        <span key={notice.refusal.id} className="strip-refusal">
          <Alert icon="alert" text={notice.refusal.text} />
        </span>
      );
    case "pinned-wall":
      return <PinnedWallControls wall={notice.wall} actions={actions} />;
    case "result":
      return <Result result={notice.result} onPlayAgain={actions.playAgain} />;
    case "hint-coming":
      return <HintPips lit={0} count={3} isComing />;
    case "hint":
      return <HintProgress hint={notice.hint} stage={notice.stage} />;
  }
}

function Alert({ icon, text }: { readonly icon: "offline" | "alert"; readonly text: string }): ReactElement {
  return (
    <>
      <Icon name={icon} />
      <span className="strip-text">{text}</span>
    </>
  );
}

function PinnedWallControls({
  wall,
  actions,
}: {
  readonly wall: PinnedWall;
  readonly actions: StripMessageActions;
}): ReactElement {
  return (
    <>
      <span className="strip-move">
        <MoveText notation={wall.notation} />
      </span>
      <button className="text-button" type="button" onClick={actions.turnWall}>
        <Icon name="rotate" />
        {messages.turnWall}
      </button>
      <button className="text-button" type="button" onClick={actions.cancelWall}>
        {messages.cancelWall}
      </button>
      <button className="text-button primary" type="button" disabled={!wall.isLegal} onClick={actions.placeWall}>
        {messages.placeWall}
      </button>
    </>
  );
}

function Result({
  result: { outcome, rounds },
  onPlayAgain,
}: {
  readonly result: GameResult;
  readonly onPlayAgain: () => void;
}): ReactElement {
  return (
    <>
      {outcome.kind === "won" && <PlayerMark player={outcome.winner} size={18} />}
      <span className="strip-text">
        {resultText(outcome)} · {messages.gameLength(rounds)}
      </span>
      <button className="text-button primary" type="button" onClick={onPlayAgain}>
        {messages.playAgain}
      </button>
    </>
  );
}

function resultText(outcome: DecidedOutcome): string {
  return outcome.kind === "won" ? messages.playerWins(outcome.winner) : messages.draw[outcome.reason];
}

function HintProgress({ hint, stage }: { readonly hint: Hint; readonly stage: HintStage }): ReactElement {
  const stages = hintStages(hint);
  return (
    <>
      <HintPips lit={stages.indexOf(stage) + 1} count={stages.length} isComing={false} />
      {stage === "kind" && <span className="strip-text">{messages.hintKind[hintKind(hint)]}</span>}
    </>
  );
}

function HintPips({
  lit,
  count,
  isComing,
}: {
  readonly lit: number;
  readonly count: number;
  readonly isComing: boolean;
}): ReactElement {
  return (
    <span className="hint-pips" data-is-coming={isComing} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <i key={index} data-is-lit={index < lit} />
      ))}
    </span>
  );
}
