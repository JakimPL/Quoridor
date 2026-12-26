import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

import { EngineLines } from "@/engine/EngineLines";
import type { EngineView } from "@/engine/useEngineView";
import { messages } from "@/messages";

const setFocus = vi.fn<EngineView["setFocus"]>();
const onFollow = vi.fn<(moves: readonly string[]) => void>();

const ENGINE: EngineView = {
  isConnected: true,
  isCurrent: true,
  steady: {
    key: "1/0",
    player: 1,
    report: {
      simulations: 1000,
      chances: [0.4, 0.6],
      isFinal: false,
      lines: [
        { moves: ["e8", "e3", "c4h"], chanceToWin: 0.6, shareOfAttention: 0.8 },
        { moves: ["d3h", "e3"], chanceToWin: 0.5, shareOfAttention: 0.2 },
      ],
    },
  },
  chances: [0.4, 0.6],
  focus: null,
  setFocus,
};

beforeEach(() => {
  setFocus.mockReset();
  onFollow.mockReset();
});

test("pressing a line plays its first move", async () => {
  render(<EngineLines engine={ENGINE} onFollow={onFollow} />);
  await userEvent.click(screen.getByRole("button", { name: messages.bestMove(2, "d3h", 50) }));
  expect(onFollow).toHaveBeenCalledWith(["d3h"]);
});

test("pressing a later move steps into the continuation", async () => {
  render(<EngineLines engine={ENGINE} onFollow={onFollow} />);
  const step = screen.getByRole("button", { name: messages.continuationMove("c4h", 3) });
  await userEvent.hover(step);
  expect(setFocus).toHaveBeenLastCalledWith({ rank: 0, step: 2 });
  await userEvent.click(step);
  expect(onFollow).toHaveBeenCalledWith(["e8", "e3", "c4h"]);
});

test("lines of an earlier position cannot be played", async () => {
  render(<EngineLines engine={{ ...ENGINE, isCurrent: false }} onFollow={onFollow} />);
  await userEvent.click(screen.getByRole("button", { name: messages.bestMove(1, "e8", 60) }));
  expect(onFollow).not.toHaveBeenCalled();
});

test("leaving the lines ends the preview", async () => {
  render(<EngineLines engine={ENGINE} onFollow={onFollow} />);
  await userEvent.hover(screen.getByRole("button", { name: messages.bestMove(1, "e8", 60) }));
  await userEvent.unhover(screen.getByRole("list"));
  expect(setFocus).toHaveBeenLastCalledWith(null);
});
