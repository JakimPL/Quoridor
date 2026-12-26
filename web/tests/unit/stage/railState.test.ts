import { expect, test } from "vitest";

import { BoardGeometry } from "@/board/geometry";
import { messages } from "@/messages";
import { describeRailState, type RailSources } from "@/stage/railState";
import { AGAINST_COMPUTER, ANALYSIS, CONFIGURATION, OPENING_POSITION } from "../fixtures";

const SOURCES: RailSources = {
  mode: ANALYSIS,
  geometry: new BoardGeometry(CONFIGURATION, false),
  position: OPENING_POSITION,
  foreseen: null,
  chances: [0.6, 0.4],
  isEngineOn: true,
  isComputerThinking: false,
};

test("the light marks whose turn it is", () => {
  expect([describeRailState(0, SOURCES).light, describeRailState(1, SOURCES).light]).toEqual(["on", "off"]);
  expect(describeRailState(0, { ...SOURCES, isComputerThinking: true }).light).toBe("thinking");
});

test("a considered wall shows the steps it would leave", () => {
  const [first, second] = OPENING_POSITION.players;
  const foreseen = { ...OPENING_POSITION, players: [first, { ...second, stepsToGoal: 11 }] } as const;
  expect(describeRailState(1, { ...SOURCES, foreseen }).prospects).toMatchObject({ steps: 8, foreseenSteps: 11 });
});

test("nothing the engine knows is shown while it is off", () => {
  expect(describeRailState(0, { ...SOURCES, isEngineOn: false }).prospects).toBeNull();
});

test("people and the computer are told apart by name", () => {
  const sources = { ...SOURCES, mode: AGAINST_COMPUTER };
  expect(describeRailState(0, sources).role?.name).toBe(messages.you);
  expect(describeRailState(1, sources).role).toEqual({
    name: messages.computer,
    detail: messages.strengthName("medium"),
  });
  expect(describeRailState(0, SOURCES).role).toBeNull();
});
