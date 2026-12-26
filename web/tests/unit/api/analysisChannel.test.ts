import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { AnalysisChannel, AnalysisFailedError, RECONNECT_DELAY } from "@/api/analysisChannel";
import type { EngineReport } from "@/engine/report";
import { CONFIGURATION } from "../fixtures";

class FakeSocket extends EventTarget {
  static readonly OPEN = 1;
  static opened: FakeSocket[] = [];
  readyState = 0;
  readonly sent: unknown[] = [];

  constructor() {
    super();
    FakeSocket.opened.push(this);
  }

  send(text: string): void {
    this.sent.push(JSON.parse(text));
  }

  close(): void {
    this.readyState = 3;
    this.dispatchEvent(new Event("close"));
  }

  accept(): void {
    this.readyState = FakeSocket.OPEN;
    this.dispatchEvent(new Event("open"));
  }

  receive(message: object): void {
    this.dispatchEvent(new MessageEvent("message", { data: JSON.stringify(message) }));
  }
}

const RECORD = { configuration: CONFIGURATION, moves: [] };
const REPORT = {
  simulations: 1000,
  chances: [0.6, 0.4],
  lines: [{ moves: ["e2", "e8"], chance_to_win: 0.6, share_of_attention: 0.9 }],
  is_final: false,
};

let reports: [string, EngineReport][];
let connections: boolean[];
let channel: AnalysisChannel<string>;

function latestSocket(): FakeSocket {
  const socket = FakeSocket.opened.at(-1);
  if (socket === undefined) throw new Error("no connection was opened");
  return socket;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("WebSocket", FakeSocket);
  FakeSocket.opened = [];
  reports = [];
  connections = [];
  channel = new AnalysisChannel("ws://test/api/analysis", {
    onReport: (reference, report) => reports.push([reference, report]),
    onConnectionChange: (isConnected) => connections.push(isConnected),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("a request waits for the connection", () => {
  channel.analyze({ reference: "start", record: RECORD });
  expect(latestSocket().sent).toEqual([]);
  latestSocket().accept();
  expect(latestSocket().sent).toMatchObject([{ request: 1, game: { moves: [] } }]);
});

test("answers to older requests are ignored", () => {
  channel.analyze({ reference: "start", record: RECORD });
  latestSocket().accept();
  channel.analyze({ reference: "later", record: { ...RECORD, moves: ["e2"] } });
  latestSocket().receive({ ...REPORT, request: 1 });
  latestSocket().receive({ ...REPORT, request: 2 });
  expect(FakeSocket.opened).toHaveLength(1);
  expect(reports.map(([reference]) => reference)).toEqual(["later"]);
  expect(reports[0]?.[1].lines[0]).toEqual({ moves: ["e2", "e8"], chanceToWin: 0.6, shareOfAttention: 0.9 });
});

test("a lost connection is reported and the last request is sent again", () => {
  channel.analyze({ reference: "start", record: RECORD });
  latestSocket().accept();
  latestSocket().close();
  expect(connections).toEqual([true, false]);
  vi.advanceTimersByTime(RECONNECT_DELAY);
  expect(FakeSocket.opened).toHaveLength(2);
  latestSocket().accept();
  expect(connections).toEqual([true, false, true]);
  expect(latestSocket().sent).toMatchObject([{ request: 1 }]);
});

test("a stopped channel stays closed", () => {
  channel.analyze({ reference: "start", record: RECORD });
  latestSocket().accept();
  const socket = latestSocket();
  channel.stop();
  socket.receive({ ...REPORT, request: 1 });
  vi.advanceTimersByTime(5 * RECONNECT_DELAY);
  expect(FakeSocket.opened).toHaveLength(1);
  expect(reports).toEqual([]);
  expect(connections).toEqual([true]);
});

test("stopping cancels a pending reconnection", () => {
  channel.analyze({ reference: "start", record: RECORD });
  latestSocket().close();
  channel.stop();
  vi.advanceTimersByTime(5 * RECONNECT_DELAY);
  expect(FakeSocket.opened).toHaveLength(1);
});

test("a failed analysis is reported as an error", () => {
  const problems: unknown[] = [];
  const collect = (event: ErrorEvent): void => {
    event.preventDefault();
    problems.push(event.error);
  };
  window.addEventListener("error", collect);
  channel.analyze({ reference: "start", record: RECORD });
  latestSocket().accept();
  latestSocket().receive({ request: 1, error: "the game must still be in progress" });
  window.removeEventListener("error", collect);
  expect(problems).toEqual([expect.any(AnalysisFailedError)]);
});
