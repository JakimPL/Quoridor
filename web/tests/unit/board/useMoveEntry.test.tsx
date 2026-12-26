import { act, renderHook, type RenderHookResult } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { useMoveEntry, type MoveEntry, type MoveEntryRules } from "@/board/useMoveEntry";
import { messages } from "@/messages";
import { CONFIGURATION, OPENING_POSITION } from "../fixtures";

const SHOWN = {
  key: "1/0",
  reference: { game: 1, node: 0 },
  record: { configuration: CONFIGURATION, moves: [] },
  position: OPENING_POSITION,
};
const RULES: MoveEntryRules = { canAct: true, confirmsWalls: false, reasonToWait: "Wait." };

const play = vi.fn<(notation: string) => void>();
const refuse = vi.fn<(reason: string) => void>();

function enterMoves(rules: Partial<MoveEntryRules> = {}): RenderHookResult<MoveEntry, unknown>["result"] {
  return renderHook(() => useMoveEntry(SHOWN, { ...RULES, ...rules }, { play, refuse })).result;
}

beforeEach(() => {
  play.mockReset();
  refuse.mockReset();
});

describe("with a mouse", () => {
  test("one click plays a step or a wall", () => {
    const entry = enterMoves();
    act(() => {
      entry.current.press("e4h", "fine");
    });
    expect(play).toHaveBeenCalledWith("e4h");
  });

  test("a refused wall is previewed with its reason and never played", () => {
    const entry = enterMoves();
    act(() => {
      entry.current.point("a8v");
    });
    expect(entry.current.previews).toEqual([{ notation: "a8v", isLegal: false, isPinned: false }]);
    expect(entry.current.refusedPreview?.verdict).toMatchObject({ refusal: { reason: "closes-route", player: 1 } });
    act(() => {
      entry.current.press("a8v", "fine");
    });
    expect(play).not.toHaveBeenCalled();
    expect(refuse).toHaveBeenCalledWith(
      messages.refusal({ kind: "refused-wall", refusal: { reason: "closes-route", player: 1 } }),
    );
  });
});

describe("with a finger", () => {
  test("a wall is marked first and placed with the second tap", () => {
    const entry = enterMoves();
    act(() => {
      entry.current.press("e4h", "coarse");
    });
    expect(play).not.toHaveBeenCalled();
    expect(entry.current.pinned).toEqual({ notation: "e4h", isLegal: true });
    act(() => {
      entry.current.press("e4h", "coarse");
    });
    expect(play).toHaveBeenCalledWith("e4h");
  });

  test("a step needs one tap", () => {
    const entry = enterMoves();
    act(() => {
      entry.current.press("e2", "coarse");
    });
    expect(play).toHaveBeenCalledWith("e2");
  });

  test("a marked wall can be turned and cancelled", () => {
    const entry = enterMoves();
    act(() => {
      entry.current.press("c3h", "coarse");
    });
    act(() => {
      entry.current.turnPinned();
    });
    expect(entry.current.pinned).toEqual({ notation: "c3v", isLegal: true });
    act(() => {
      entry.current.cancelPinned();
    });
    expect(entry.current.pinned).toBeNull();
  });
});

test("walls wait for confirmation when the player asks for it", () => {
  const entry = enterMoves({ confirmsWalls: true });
  act(() => {
    entry.current.press("e4h", "fine");
  });
  expect(play).not.toHaveBeenCalled();
  expect(entry.current.pinned?.notation).toBe("e4h");
});

test("out of turn nothing is marked and the reason is given", () => {
  const entry = enterMoves({ canAct: false });
  act(() => {
    entry.current.point("e4h");
    entry.current.press("e4h", "fine");
  });
  expect(entry.current.previews).toEqual([]);
  expect(refuse).toHaveBeenCalledWith("Wait.");
});

describe("typing", () => {
  test("a move is mistaken once no legal move starts like it", () => {
    const entry = enterMoves();
    const type = (text: string): boolean => {
      act(() => {
        entry.current.typed.change(text);
      });
      return entry.current.typed.isMistaken;
    };
    expect(["e", "E4", "e4h", "e4v", "x"].map(type)).toEqual([false, false, false, true, true]);
  });

  test("a played move leaves the field empty, a refused one stays", () => {
    const entry = enterMoves();
    act(() => {
      entry.current.typed.change("d4h");
    });
    act(() => {
      entry.current.submitTyped();
    });
    expect(entry.current.typed.text).toBe("d4h");
    act(() => {
      entry.current.typed.change("E2");
    });
    act(() => {
      entry.current.submitTyped();
    });
    expect(play).toHaveBeenCalledWith("e2");
    expect(entry.current.typed.text).toBe("");
  });
});
