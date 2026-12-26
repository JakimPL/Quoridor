import { expect, test } from "vitest";

import { applyPreset, chooseSide, matchPreset, readSetup, writeSetup, type SetupTexts } from "@/newGame/setup";
import { CONFIGURATION } from "../fixtures";

const TEXTS = writeSetup(CONFIGURATION);

test("a setup survives writing and reading", () => {
  expect(readSetup(TEXTS)).toEqual({ kind: "ready", configuration: CONFIGURATION });
});

test("an empty limit switches the limit off", () => {
  const reading = readSetup({ ...TEXTS, repetitionLimit: "", moveLimit: " " });
  expect(reading).toMatchObject({ kind: "ready", configuration: { repetitionLimit: null, moveLimit: null } });
});

test.each<[string, Partial<SetupTexts>, string]>([
  ["no width", { width: "" }, "width"],
  ["a broken height", { height: "9.5" }, "height"],
  ["a flat board", { height: "2" }, "height"],
  ["too many squares", { width: "13", height: "13" }, "squares"],
  ["a wall longer than the board", { width: "9", height: "3", wallLength: "4" }, "wallLength"],
  ["an instant draw", { repetitionLimit: "1" }, "repetitionLimit"],
  ["negative walls", { wallsPerPlayer: "-1" }, "wallsPerPlayer"],
])("%s is a problem", (_, change, problem) => {
  expect(readSetup({ ...TEXTS, ...change })).toEqual({ kind: "problem", problem });
});

test("a preset changes the board and keeps the draw limits", () => {
  const texts = applyPreset({ ...TEXTS, moveLimit: "50" }, "small");
  expect(matchPreset(texts)).toBe("small");
  expect(texts.moveLimit).toBe("50");
});

test("a changed board matches no preset", () => {
  expect(matchPreset({ ...applyPreset(TEXTS, "large"), width: "10" })).toBeNull();
});

test("a surprise side can be either", () => {
  expect([chooseSide("random", 0.2), chooseSide("random", 0.8)]).toEqual([0, 1]);
  expect([chooseSide("first", 0.8), chooseSide("second", 0.2)]).toEqual([0, 1]);
});
