import { useCallback, useState } from "react";

export function useStateFor<Value>(key: string, initial: Value): readonly [Value, (value: Value) => void] {
  const [held, setHeld] = useState({ key, value: initial });
  const setValue = useCallback(
    (value: Value) => {
      setHeld({ key, value });
    },
    [key],
  );
  return [held.key === key ? held.value : initial, setValue];
}
