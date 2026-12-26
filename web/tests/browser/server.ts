import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";

export const PROJECT_DIRECTORY = fileURLToPath(new URL("../../..", import.meta.url));
export const SERVER_PORT = 8797;
export const SERVER_ADDRESS = serverAddress(SERVER_PORT);

const PROGRAM = ".venv/bin/quoridor";
const STARTUP_CHECK_DELAY = 100;
const STARTUP_CHECKS = 100;

export function serverAddress(port: number): string {
  return `http://127.0.0.1:${port}`;
}

export function startCommand(port: number): string {
  return `${PROGRAM} play --port ${port}`;
}

export class PrivateServer {
  readonly #port: number;
  #process: ChildProcess | null = null;

  constructor(port: number) {
    this.#port = port;
  }

  get address(): string {
    return serverAddress(this.#port);
  }

  async start(): Promise<void> {
    this.#process = spawn(PROGRAM, ["play", "--port", String(this.#port)], {
      cwd: PROJECT_DIRECTORY,
      stdio: "ignore",
    });
    await this.#waitUntilReady();
  }

  async stop(): Promise<void> {
    if (this.#process === null) return;
    const ended = once(this.#process, "exit");
    this.#process.kill("SIGKILL");
    await ended;
    this.#process = null;
  }

  async #waitUntilReady(): Promise<void> {
    for (let check = 0; check < STARTUP_CHECKS; check += 1) {
      const isReady = await fetch(`${this.address}/api/strengths`).then(
        (response) => response.ok,
        () => false,
      );
      if (isReady) return;
      await new Promise((resolve) => setTimeout(resolve, STARTUP_CHECK_DELAY));
    }
    throw new Error(`the server on port ${this.#port} did not start`);
  }
}
