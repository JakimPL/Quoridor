import { useEffect, useEffectEvent } from "react";

const TYPING_PLACES = "input, textarea, select, dialog, [popover]";

export type KeyActions = ReadonlyMap<string, () => void>;

export function useKeyboard(actions: KeyActions): void {
  const press = useEffectEvent((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || isTypingPlace(event.target)) return;
    if (event.key === "Enter" && event.target instanceof HTMLButtonElement) return;
    const action = actions.get(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    if (action === undefined) return;
    event.preventDefault();
    action();
  });

  useEffect(() => {
    const listener = (event: KeyboardEvent): void => {
      press(event);
    };
    document.addEventListener("keydown", listener);
    return () => {
      document.removeEventListener("keydown", listener);
    };
  }, []);
}

function isTypingPlace(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(TYPING_PLACES) !== null;
}
