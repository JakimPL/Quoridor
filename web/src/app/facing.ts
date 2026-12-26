import type { TableView } from "@/app/tableView";
import { SECOND_PLAYER } from "@/game/player";
import type { PlayMode } from "@/game/session";
import type { ShownPosition } from "@/game/useShownPosition";
import type { Settings } from "@/settings/settings";

export function facesSecondPlayer(
  { isFlipped }: TableView,
  { turnsBoard }: Settings,
  mode: PlayMode,
  shown: ShownPosition | null,
): boolean {
  const followsTurn = turnsBoard && mode.kind === "shared-screen";
  const isTurned = followsTurn && shown?.position.sideToMove === SECOND_PLAYER;
  return isFlipped !== isTurned;
}
