import { expect, test } from "vitest";

import { chooseNotice, type NoticeSources } from "@/stage/notice";

const QUIET: NoticeSources = {
  isConnectionLost: false,
  isGameBroken: false,
  pinned: null,
  refusal: null,
  result: null,
  hints: {
    hint: null,
    stage: null,
    isWaiting: false,
    isUnreachable: false,
    canReveal: true,
    revealNext: () => undefined,
  },
};

test("a quiet game needs no notice", () => {
  expect(chooseNotice(QUIET).kind).toBe("none");
});

test("the most urgent notice is shown", () => {
  const hinted = { ...QUIET, hints: { ...QUIET.hints, hint: { move: "e2", area: [] }, stage: "kind" as const } };
  const refused = { ...hinted, refusal: { id: 1, text: "No." } };
  const pinned = { ...refused, pinned: { notation: "c4h", isLegal: true } };
  const lost = { ...pinned, isConnectionLost: true };
  expect([hinted, refused, pinned, lost].map((sources) => chooseNotice(sources).kind)).toEqual([
    "hint",
    "refusal",
    "pinned-wall",
    "connection-lost",
  ]);
});

test("a hint on its way is announced", () => {
  expect(chooseNotice({ ...QUIET, hints: { ...QUIET.hints, isWaiting: true } }).kind).toBe("hint-coming");
});
