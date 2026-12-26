import { useEffect, useEffectEvent, useState } from "react";

import { RequestRefusedError } from "@/api/errors";
import { askUntilAnswered, type Ask } from "@/api/persistence";
import { isAbort } from "@/shared/waiting";

export interface Question<Answer> {
  readonly key: string;
  readonly ask: Ask<Answer>;
}

export type ServerAnswer<Answer> =
  | { readonly status: "idle" }
  | { readonly status: "waiting" }
  | { readonly status: "unreachable" }
  | { readonly status: "refused"; readonly detail: string }
  | { readonly status: "answered"; readonly value: Answer };

interface KeyedAnswer<Answer> {
  readonly key: string;
  readonly answer: ServerAnswer<Answer>;
}

export function useServerAnswer<Answer>(question: Question<Answer> | null): ServerAnswer<Answer> {
  const [latest, setLatest] = useState<KeyedAnswer<Answer> | null>(null);
  const [fault, setFault] = useState<Error | null>(null);
  const key = question?.key ?? null;
  if (fault !== null) throw fault;

  const ask = useEffectEvent((signal: AbortSignal, onUnreachable: () => void) =>
    question === null ? null : askUntilAnswered(question.ask, signal, onUnreachable),
  );

  useEffect(() => {
    if (key === null) return;
    const controller = new AbortController();
    const settle = (answer: ServerAnswer<Answer>): void => {
      if (!controller.signal.aborted) setLatest({ key, answer });
    };
    ask(controller.signal, () => {
      settle({ status: "unreachable" });
    })?.then(
      (value) => {
        settle({ status: "answered", value });
      },
      (error: unknown) => {
        if (error instanceof RequestRefusedError) settle({ status: "refused", detail: error.message });
        else if (!isAbort(error)) setFault(error instanceof Error ? error : new Error(String(error)));
      },
    );
    return () => {
      controller.abort();
    };
  }, [key]);

  if (key === null) return { status: "idle" };
  return latest?.key === key ? latest.answer : { status: "waiting" };
}
