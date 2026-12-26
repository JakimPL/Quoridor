import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { ServerUnreachableError } from "@/api/errors";
import { askUntilAnswered, RETRY_DELAY } from "@/api/persistence";
import { isAbort } from "@/shared/waiting";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

test("an unreachable server is asked again until it answers", async () => {
  const ask = vi
    .fn<() => Promise<string>>()
    .mockRejectedValueOnce(new ServerUnreachableError())
    .mockRejectedValueOnce(new ServerUnreachableError())
    .mockResolvedValue("e2");
  const onUnreachable = vi.fn();
  const answer = askUntilAnswered(ask, new AbortController().signal, onUnreachable);
  await vi.advanceTimersByTimeAsync(2 * RETRY_DELAY);
  expect(await answer).toBe("e2");
  expect(onUnreachable).toHaveBeenCalledTimes(2);
});

test("other problems are passed on at once", async () => {
  const ask = vi.fn(() => Promise.reject(new RangeError("broken")));
  await expect(askUntilAnswered(ask, new AbortController().signal, vi.fn())).rejects.toThrow(RangeError);
  expect(ask).toHaveBeenCalledOnce();
});

test("a question that no longer matters is dropped", async () => {
  const controller = new AbortController();
  const ask = vi.fn(() => Promise.reject(new ServerUnreachableError()));
  const answer = askUntilAnswered(ask, controller.signal, vi.fn()).catch(isAbort);
  await vi.advanceTimersByTimeAsync(RETRY_DELAY / 2);
  controller.abort();
  expect(await answer).toBe(true);
  await vi.advanceTimersByTimeAsync(5 * RETRY_DELAY);
  expect(ask).toHaveBeenCalledOnce();
});
