import { expect, test } from "vitest";

import { lastMoveOf, pawnTracks } from "@/board/pawnTracks";
import { formatSquare } from "@/game/notation";
import { CONFIGURATION } from "../fixtures";

test("each pawn leaves its own track, and walls leave none", () => {
  const tracks = pawnTracks({ configuration: CONFIGURATION, moves: ["e2", "c3h", "d2", "e8"] });
  expect(tracks.map((track) => track.map(formatSquare))).toEqual([
    ["e1", "e2", "d2"],
    ["e9", "e8"],
  ]);
});

test("the last move belongs to the player who made it", () => {
  expect(lastMoveOf({ configuration: CONFIGURATION, moves: ["e2", "c3h"] })).toEqual({ player: 1, notation: "c3h" });
  expect(lastMoveOf({ configuration: CONFIGURATION, moves: [] })).toBeNull();
});
