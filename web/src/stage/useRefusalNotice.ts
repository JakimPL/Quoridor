import { useCallback, useEffect, useState } from "react";

const NOTICE_TIME = 2_400;

export interface RefusalNotice {
  readonly id: number;
  readonly text: string;
}

export interface RefusalNotices {
  readonly notice: RefusalNotice | null;
  readonly refuse: (text: string) => void;
  readonly dismiss: () => void;
}

export function useRefusalNotice(): RefusalNotices {
  const [notice, setNotice] = useState<RefusalNotice | null>(null);

  useEffect(() => {
    if (notice === null) return;
    const timer = setTimeout(() => {
      setNotice(null);
    }, NOTICE_TIME);
    return () => {
      clearTimeout(timer);
    };
  }, [notice]);

  const refuse = useCallback((text: string) => {
    setNotice((previous) => ({ id: (previous?.id ?? 0) + 1, text }));
  }, []);
  const dismiss = useCallback(() => {
    setNotice(null);
  }, []);

  return { notice, refuse, dismiss };
}
