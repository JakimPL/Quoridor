import "@/engine/engineLines.css";

import type { ReactElement } from "react";

import { relativeAttention, type EngineLine } from "@/engine/report";
import type { EngineView, LineFocus } from "@/engine/useEngineView";
import { opponentOf, type Player } from "@/game/player";
import { readMove } from "@/game/notation";
import { MoveText } from "@/icons/MoveText";
import { PlayerMark } from "@/icons/PlayerMark";
import { messages } from "@/messages";
import type { CustomStyle } from "@/shared/customStyle";
import { toPercent } from "@/shared/numbers";

interface EngineLinesProps {
  readonly engine: EngineView;
  readonly onFollow: (moves: readonly string[]) => void;
}

interface LineEvents {
  readonly onFocus: (focus: LineFocus) => void;
  readonly onFollow: (step: number) => void;
}

export function EngineLines({ engine, onFollow }: EngineLinesProps): ReactElement {
  const { steady, isCurrent, isConnected, focus, setFocus } = engine;
  const clear = (): void => {
    setFocus(null);
  };
  return (
    <ol
      className="engine-lines"
      data-region="engine-lines"
      data-is-connected={isConnected}
      aria-label={messages.bestMoves}
      onPointerLeave={clear}
      onBlur={clear}
    >
      {steady?.report.lines.map((line, rank) => (
        <Line
          key={rank}
          line={line}
          rank={rank}
          player={steady.player}
          attention={relativeAttention(line, steady.report.lines)}
          isFocused={focus?.rank === rank}
          onFocus={setFocus}
          onFollow={(step) => {
            if (isCurrent) onFollow(line.moves.slice(0, step + 1));
          }}
        />
      ))}
    </ol>
  );
}

interface LineProps extends LineEvents {
  readonly line: EngineLine;
  readonly rank: number;
  readonly player: Player;
  readonly attention: number;
  readonly isFocused: boolean;
}

function Line(props: LineProps): ReactElement | null {
  const { line, rank, player, attention, isFocused, onFocus, onFollow } = props;
  const [move, ...continuation] = line.moves;
  if (move === undefined) return null;
  const percent = toPercent(line.chanceToWin);
  const style: CustomStyle = { "--attention": attention.toFixed(3) };
  const focusMove = (): void => {
    onFocus({ rank, step: 0 });
  };
  return (
    <li
      className="engine-line"
      data-player={player}
      data-is-focused={isFocused}
      style={style}
      onPointerEnter={focusMove}
    >
      <button
        className="engine-move"
        type="button"
        aria-label={messages.bestMove(rank + 1, move, percent)}
        onPointerEnter={focusMove}
        onFocus={focusMove}
        onClick={() => {
          onFollow(0);
        }}
      >
        <span className="engine-rank">{rank + 1}</span>
        <i className="engine-attention" />
        <span className="engine-notation">
          {readMove(move).kind === "pawn" && <PlayerMark player={player} size={12} />}
          <MoveText notation={move} />
        </span>
        <span className="engine-chance">
          {percent}
          <small>%</small>
        </span>
      </button>
      <Continuation
        moves={continuation}
        firstPlayer={opponentOf(player)}
        onFocus={(step) => {
          onFocus({ rank, step });
        }}
        onFollow={onFollow}
      />
    </li>
  );
}

interface ContinuationProps {
  readonly moves: readonly string[];
  readonly firstPlayer: Player;
  readonly onFocus: (step: number) => void;
  readonly onFollow: (step: number) => void;
}

function Continuation({ moves, firstPlayer, onFocus, onFollow }: ContinuationProps): ReactElement {
  return (
    <div className="engine-continuation">
      {moves.map((move, index) => {
        const step = index + 1;
        const focusStep = (): void => {
          onFocus(step);
        };
        return (
          <button
            key={step}
            className="engine-step"
            type="button"
            aria-label={messages.continuationMove(move, step + 1)}
            onPointerEnter={focusStep}
            onFocus={focusStep}
            onClick={() => {
              onFollow(step);
            }}
          >
            <PlayerMark player={index % 2 === 0 ? firstPlayer : opponentOf(firstPlayer)} size={8} />
            {move}
          </button>
        );
      })}
    </div>
  );
}
