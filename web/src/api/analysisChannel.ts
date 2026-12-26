import { encodeRecord } from "@/api/records";
import { LINE_COUNT } from "@/engine/lineCount";
import { decodeReport, type EngineReport } from "@/engine/report";
import type { GameRecord } from "@/game/session";
import { decodeField, decodeNumber, decodeOptionalField, decodeText } from "@/shared/decoding";

export const RECONNECT_DELAY = 1_000;
export const LONGEST_LINE = 24;

export interface AnalysisSubject<Reference> {
  readonly reference: Reference;
  readonly record: GameRecord;
}

export interface AnalysisListener<Reference> {
  readonly onReport: (reference: Reference, report: EngineReport) => void;
  readonly onConnectionChange: (isConnected: boolean) => void;
}

interface NumberedSubject<Reference> extends AnalysisSubject<Reference> {
  readonly request: number;
}

export class AnalysisFailedError extends Error {
  override name = "AnalysisFailedError";
}

export class AnalysisChannel<Reference> {
  readonly #address: string;
  readonly #listener: AnalysisListener<Reference>;
  #socket: WebSocket | null = null;
  #reconnection: ReturnType<typeof setTimeout> | null = null;
  #subject: NumberedSubject<Reference> | null = null;
  #lastRequest = 0;

  constructor(address: string, listener: AnalysisListener<Reference>) {
    this.#address = address;
    this.#listener = listener;
  }

  analyze(subject: AnalysisSubject<Reference>): void {
    this.#lastRequest += 1;
    this.#subject = { ...subject, request: this.#lastRequest };
    if (this.#socket === null) this.#connect();
    else this.#sendSubject(this.#socket);
  }

  stop(): void {
    this.#subject = null;
    if (this.#reconnection !== null) clearTimeout(this.#reconnection);
    this.#reconnection = null;
    const socket = this.#socket;
    this.#socket = null;
    socket?.close();
  }

  #connect(): void {
    if (this.#reconnection !== null) clearTimeout(this.#reconnection);
    this.#reconnection = null;
    const socket = new WebSocket(this.#address);
    this.#socket = socket;
    socket.addEventListener("open", () => {
      this.#opened(socket);
    });
    socket.addEventListener("message", (event: MessageEvent<unknown>) => {
      this.#received(socket, event.data);
    });
    socket.addEventListener("close", () => {
      this.#closed(socket);
    });
  }

  #opened(socket: WebSocket): void {
    if (socket !== this.#socket) return;
    this.#listener.onConnectionChange(true);
    this.#sendSubject(socket);
  }

  #received(socket: WebSocket, data: unknown): void {
    if (socket !== this.#socket || typeof data !== "string") return;
    const message: unknown = JSON.parse(data);
    const request = decodeField(message, "request", decodeNumber);
    if (this.#subject?.request !== request) return;
    this.#listener.onReport(this.#subject.reference, readReport(message));
  }

  #closed(socket: WebSocket): void {
    if (socket !== this.#socket) return;
    this.#socket = null;
    this.#listener.onConnectionChange(false);
    this.#reconnection = setTimeout(() => {
      this.#connect();
    }, RECONNECT_DELAY);
  }

  #sendSubject(socket: WebSocket): void {
    if (this.#subject === null || socket.readyState !== WebSocket.OPEN) return;
    const { request, record } = this.#subject;
    socket.send(JSON.stringify({ request, game: encodeRecord(record), lines: LINE_COUNT, longest: LONGEST_LINE }));
  }
}

function readReport(message: unknown): EngineReport {
  const failure = decodeOptionalField(message, "error", decodeText);
  if (failure !== null) throw new AnalysisFailedError(failure);
  return decodeReport(message);
}
