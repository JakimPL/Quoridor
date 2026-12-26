export class ServerUnreachableError extends Error {
  override name = "ServerUnreachableError";
}

export class RequestRefusedError extends Error {
  override name = "RequestRefusedError";
}
