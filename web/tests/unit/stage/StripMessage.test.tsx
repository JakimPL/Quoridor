import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

import { SECOND_PLAYER } from "@/game/player";
import { messages } from "@/messages";
import { StripMessage, type StripMessageActions } from "@/stage/StripMessage";

const ACTIONS: StripMessageActions = {
  turnWall: vi.fn(),
  cancelWall: vi.fn(),
  placeWall: vi.fn(),
  playAgain: vi.fn(),
};

test("a refused wall can be turned but not placed", async () => {
  render(
    <StripMessage notice={{ kind: "pinned-wall", wall: { notation: "c4h", isLegal: false } }} actions={ACTIONS} />,
  );
  await userEvent.click(screen.getByRole("button", { name: messages.turnWall }));
  await userEvent.click(screen.getByRole("button", { name: messages.placeWall }));
  expect(ACTIONS.turnWall).toHaveBeenCalledOnce();
  expect(ACTIONS.placeWall).not.toHaveBeenCalled();
});

test("a draw names its reason", () => {
  const outcome = { kind: "drawn", reason: "repetition" } as const;
  render(
    <StripMessage notice={{ kind: "result", result: { outcome, humanSide: null, rounds: 12 } }} actions={ACTIONS} />,
  );
  expect(screen.getByText(/^Draw: the same position/).textContent).toContain(messages.gameLength(12));
});

test.each([
  [null, `${messages.playerName(SECOND_PLAYER)} wins`],
  [1, "You win"],
  [0, "The computer wins"],
] as const)("with a human on side %s a win of the second player reads: %s", (humanSide, text) => {
  const outcome = { kind: "won", winner: SECOND_PLAYER } as const;
  render(<StripMessage notice={{ kind: "result", result: { outcome, humanSide, rounds: 1 } }} actions={ACTIONS} />);
  expect(screen.getByText(new RegExp(`^${text}`))).toBeDefined();
});

test("the kind of a hinted move is told in words", () => {
  render(<StripMessage notice={{ kind: "hint", hint: { move: "c4h", area: [] }, stage: "kind" }} actions={ACTIONS} />);
  expect(screen.getByText(messages.hintKind.wall)).toBeDefined();
});
