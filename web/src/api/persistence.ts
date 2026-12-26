import { ServerUnreachableError } from "@/api/errors";
import { wait } from "@/shared/waiting";

export const RETRY_DELAY = 1_000;

export type Ask<Answer> = (signal: AbortSignal) => Promise<Answer>;

export async function askUntilAnswered<Answer>(
  ask: Ask<Answer>,
  signal: AbortSignal,
  onUnreachable: () => void,
): Promise<Answer> {
  for (;;) {
    try {
      return await ask(signal);
    } catch (error) {
      if (!(error instanceof ServerUnreachableError)) throw error;
      onUnreachable();
    }
    await wait(RETRY_DELAY, signal);
  }
}
