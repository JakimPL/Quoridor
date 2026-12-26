import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";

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
  const result = { outcome: { kind: "drawn", reason: "repetition" }, rounds: 12 } as const;
  render(<StripMessage notice={{ kind: "result", result }} actions={ACTIONS} />);
  expect(screen.getByText(new RegExp(messages.draw.repetition)).textContent).toContain(messages.gameLength(12));
});

test("the kind of a hinted move is told in words", () => {
  render(<StripMessage notice={{ kind: "hint", hint: { move: "c4h", area: [] }, stage: "kind" }} actions={ACTIONS} />);
  expect(screen.getByText(messages.hintKind.wall)).toBeDefined();
});
