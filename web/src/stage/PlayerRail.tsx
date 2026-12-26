import "@/stage/playerRail.css";

import type { ReactElement } from "react";

import type { Player } from "@/game/player";
import { Icon } from "@/icons/Icon";
import { PlayerMark } from "@/icons/PlayerMark";
import { messages } from "@/messages";
import { toPercent } from "@/shared/numbers";

const MOST_DRAWN_WALLS = 20;

export interface Prospects {
  readonly steps: number;
  readonly foreseenSteps: number | null;
  readonly chance: number | null;
  readonly isGoalOnTop: boolean;
}

export interface RailState {
  readonly player: Player;
  readonly role: string | null;
  readonly wallsLeft: number;
  readonly wallsAtStart: number;
  readonly light: "off" | "on" | "thinking";
  readonly prospects: Prospects | null;
}

interface PlayerRailProps {
  readonly side: "top" | "bottom";
  readonly state: RailState;
}

export function PlayerRail({ side, state }: PlayerRailProps): ReactElement {
  const { player, role, wallsLeft, wallsAtStart, light, prospects } = state;
  const chance = prospects?.chance ?? null;
  return (
    <div
      className="rail"
      role="group"
      data-region={`rail-${side}`}
      data-side={side}
      data-player={player}
      data-light={light}
      aria-label={describeRail(state)}
    >
      <i className="rail-beam" />
      <span className="rail-role">
        <PlayerMark player={player} size={20} />
        {role !== null && <span>{role}</span>}
      </span>
      <WallRack left={wallsLeft} atStart={wallsAtStart} />
      <span className="rail-steps">{prospects !== null && <Steps {...prospects} />}</span>
      <span className="rail-chance" title={messages.chanceToWin}>
        {chance !== null && (
          <>
            {toPercent(chance)}
            <small>%</small>
          </>
        )}
      </span>
    </div>
  );
}

function WallRack({ left, atStart }: { readonly left: number; readonly atStart: number }): ReactElement {
  const drawn = atStart <= MOST_DRAWN_WALLS ? Array.from({ length: atStart }, (_, index) => index < left) : [];
  return (
    <span className="wall-rack" title={messages.wallsLeft(left)}>
      {drawn.map((isLeft, index) => (
        <i key={index} data-is-left={isLeft} />
      ))}
      <b>{left}</b>
    </span>
  );
}

function Steps({ steps, foreseenSteps, isGoalOnTop }: Prospects): ReactElement {
  const isChanging = foreseenSteps !== null && foreseenSteps !== steps;
  return (
    <span title={messages.stepsToGoal} data-is-changing={isChanging} data-goal={isGoalOnTop ? "top" : "bottom"}>
      <Icon name="goal" />
      <b>{foreseenSteps ?? steps}</b>
    </span>
  );
}

function describeRail({ player, role, wallsLeft, light, prospects }: RailState): string {
  const summary = messages.playerSummary(player, role, wallsLeft, light !== "off");
  if (prospects === null) return summary;
  return (
    summary + messages.playerProspects(prospects.steps, prospects.chance === null ? null : toPercent(prospects.chance))
  );
}
