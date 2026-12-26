import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

import { messages } from "@/messages";
import { NewGameDialog } from "@/newGame/NewGameDialog";
import type { NewGame } from "@/newGame/setup";

const onStart = vi.fn<(game: NewGame) => void>();
const onClose = vi.fn<() => void>();
const { setup } = messages;

function openDialog(strengths: readonly string[] = ["easy", "medium"]): void {
  render(
    <NewGameDialog
      strengths={{ names: strengths, isUnreachable: strengths.length === 0 }}
      turnsBoardNow={false}
      onStart={onStart}
      onClose={onClose}
    />,
  );
}

function startButton(): HTMLButtonElement {
  return screen.getByRole("button", { name: setup.start });
}

async function start(): Promise<void> {
  await userEvent.click(startButton());
}

beforeEach(() => {
  onStart.mockReset();
  onClose.mockReset();
});

test("a game against the computer starts with the chosen side and strength", async () => {
  openDialog();
  await userEvent.click(screen.getByRole("radio", { name: new RegExp(`^${setup.sides.second.name}`) }));
  await userEvent.click(screen.getByRole("radio", { name: "Easy" }));
  await start();
  expect(onStart.mock.calls[0]?.[0].mode).toEqual({ kind: "computer", humanSide: 1, strength: "easy" });
});

test("a custom board is passed on", async () => {
  openDialog();
  await userEvent.click(screen.getByRole("radio", { name: new RegExp(setup.opponents.analysis.name) }));
  const width = screen.getByRole("spinbutton", { name: setup.fields.width });
  await userEvent.clear(width);
  await userEvent.type(width, "7");
  await userEvent.clear(screen.getByRole("spinbutton", { name: setup.fields.moveLimit }));
  await start();
  expect(onStart.mock.calls[0]?.[0]).toMatchObject({
    mode: { kind: "analysis" },
    configuration: { width: 7, moveLimit: null },
  });
});

test("an impossible board is explained and cannot start", async () => {
  openDialog();
  const height = screen.getByRole("spinbutton", { name: setup.fields.height });
  await userEvent.clear(height);
  await userEvent.type(height, "40");
  expect(screen.getByRole("status").textContent).toBe(setup.problems.squares);
  expect(startButton().disabled).toBe(true);
});

test("without a server only games between people can start", async () => {
  openDialog([]);
  expect(startButton().disabled).toBe(true);
  expect(screen.getByRole("status").textContent).toBe(messages.connectionLost);
  await userEvent.click(screen.getByRole("radio", { name: new RegExp(setup.opponents["shared-screen"].name) }));
  expect(startButton().disabled).toBe(false);
});
