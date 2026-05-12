import { useEffect, useRef, useState } from "react";

/** Persist a piece of React state to localStorage so it survives navigation. */
export function usePersistentState<T>(key: string, initial: T) {
  const fullKey = `dropmastery::${key}`;
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(fullKey);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch { return initial; }
  });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    try { localStorage.setItem(fullKey, JSON.stringify(value)); } catch { /* quota */ }
  }, [fullKey, value]);
  return [value, setValue] as const;
}
