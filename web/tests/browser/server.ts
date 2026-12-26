import { fileURLToPath } from "node:url";

export const PROJECT_DIRECTORY = fileURLToPath(new URL("../../..", import.meta.url));
export const SERVER_PORT = 8797;
export const SERVER_ADDRESS = serverAddress(SERVER_PORT);

export function serverAddress(port: number): string {
  return `http://127.0.0.1:${port}`;
}

export function startCommand(port: number): string {
  return `uv run quoridor play --port ${port}`;
}
