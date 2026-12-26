import { expect, test } from "vitest";

import {
  decodeField,
  decodeList,
  decodeNullable,
  decodeNumber,
  decodeOneOf,
  decodeOptionalField,
  decodePair,
  decodeText,
  DecodingError,
} from "@/shared/decoding";

test("matching data passes through", () => {
  expect(decodeField({ moves: ["e2"] }, "moves", decodeList(decodeText))).toEqual(["e2"]);
  expect(decodePair(decodeNumber, decodeText)([1, "a"])).toEqual([1, "a"]);
  expect(decodeNullable(decodeNumber)(null)).toBeNull();
  expect(decodeOneOf("won", "drawn")("won")).toBe("won");
  expect(decodeOptionalField({}, "error", decodeText)).toBeNull();
});

test.each([
  ["text for a number", () => decodeNumber("1")],
  ["a missing field", () => decodeField({}, "move", decodeText)],
  ["a field of nothing", () => decodeField(null, "move", decodeText)],
  ["an unknown choice", () => decodeOneOf("won", "drawn")("lost")],
  ["a pair of three", () => decodePair(decodeNumber, decodeNumber)([1, 2, 3])],
  ["a wrong item", () => decodeList(decodeText)(["e2", 3])],
])("%s is refused", (_, decode) => {
  expect(decode).toThrow(DecodingError);
});

test("a problem names the field it comes from", () => {
  expect(() =>
    decodeField({ game: { width: "9" } }, "game", (game) => decodeField(game, "width", decodeNumber)),
  ).toThrow("game: width: expected a number");
});
