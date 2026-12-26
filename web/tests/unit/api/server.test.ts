import { afterEach, describe, expect, test, vi } from "vitest";

import { RequestRefusedError, ServerUnreachableError } from "@/api/errors";
import { fetchComputerMove, fetchHint, fetchPosition, fetchStrengths } from "@/api/server";
import { CONFIGURATION } from "../fixtures";

const RECORD = { configuration: CONFIGURATION, moves: ["e2"] };
const SIGNAL = new AbortController().signal;

const ANSWERED_POSITION = {
  position: "d4 / / e2 e8 / 9 10 / 2",
  players: [
    { pawn: "e2", walls_left: 9, steps_to_goal: 8, route: ["e2", "f2"] },
    { pawn: "e8", walls_left: 10, steps_to_goal: 7, route: ["e8"] },
  ],
  walls: ["d4h"],
  side_to_move: 1,
  outcome: { name: "ongoing", winner: null },
  legal_moves: ["e7", "a1h"],
  refused_walls: [
    { wall: "d4v", reason: "crosses", player: null },
    { wall: "a8v", reason: "closes_route", player: 1 },
  ],
};

function answerWith(body: unknown, status = 200): ReturnType<typeof vi.fn<typeof fetch>> {
  const answer = vi.fn<typeof fetch>(() => Promise.resolve(new Response(JSON.stringify(body), { status })));
  vi.stubGlobal("fetch", answer);
  return answer;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("reading a position", () => {
  test("the server's words become the page's own", async () => {
    answerWith(ANSWERED_POSITION);
    const position = await fetchPosition(RECORD, SIGNAL);
    expect(position.players[0]).toEqual({
      pawn: { column: 4, row: 1 },
      wallsLeft: 9,
      stepsToGoal: 8,
      route: [
        { column: 4, row: 1 },
        { column: 5, row: 1 },
      ],
    });
    expect(position.sideToMove).toBe(1);
    expect(position.legalMoves).toEqual(new Set(["e7", "a1h"]));
    expect(position.refusedWalls.get("a8v")).toEqual({ reason: "closes-route", player: 1 });
  });

  test.each([
    [
      { name: "won", winner: 0 },
      { kind: "won", winner: 0 },
    ],
    [
      { name: "drawn_by_repetition", winner: null },
      { kind: "drawn", reason: "repetition" },
    ],
    [
      { name: "drawn_by_move_limit", winner: null },
      { kind: "drawn", reason: "move-limit" },
    ],
  ])("the end %j is understood", async (outcome, expected) => {
    answerWith({ ...ANSWERED_POSITION, outcome });
    expect((await fetchPosition(RECORD, SIGNAL)).outcome).toEqual(expected);
  });

  test("the whole game is sent", async () => {
    const answer = answerWith(ANSWERED_POSITION);
    await fetchPosition(RECORD, SIGNAL);
    const [path, request] = answer.mock.calls[0] ?? [];
    expect(path).toBe("/api/games/view");
    expect(request?.body).toBe(
      JSON.stringify({
        configuration: {
          width: 9,
          height: 9,
          walls_per_player: 10,
          wall_length: 2,
          players: 2,
          repetition_limit: 3,
          move_limit: 200,
        },
        start: null,
        moves: ["e2"],
      }),
    );
  });
});

test("hints, replies, and strengths are read", async () => {
  answerWith({ move: "c4h", area: ["b3", "c3"] });
  expect(await fetchHint(RECORD, SIGNAL)).toEqual({
    move: "c4h",
    area: [
      { column: 1, row: 2 },
      { column: 2, row: 2 },
    ],
  });
  expect(await fetchComputerMove(RECORD, "easy", SIGNAL)).toBe("c4h");
  answerWith(["easy", "strong"]);
  expect(await fetchStrengths(SIGNAL)).toEqual(["easy", "strong"]);
});

describe("problems", () => {
  test("a silent server is unreachable", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
    await expect(fetchStrengths(SIGNAL)).rejects.toThrow(ServerUnreachableError);
  });

  test("a broken server is unreachable", async () => {
    answerWith({}, 502);
    await expect(fetchStrengths(SIGNAL)).rejects.toThrow(ServerUnreachableError);
  });

  test("an impossible game is refused", async () => {
    answerWith({ detail: "illegal move" }, 422);
    await expect(fetchPosition(RECORD, SIGNAL)).rejects.toThrow(RequestRefusedError);
  });
});
