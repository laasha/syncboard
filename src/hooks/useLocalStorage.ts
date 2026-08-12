import { useState, useEffect, useCallback, useRef } from 'react';
import type { Dispatch, SetStateAction } from 'react';

/**
 * Syncs React state to localStorage with debounced writes.
 * Prevents main-thread jank from frequent JSON.stringify on large objects.
 */
export function useLocalStorage<T>(key: string, initialValue: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === 'undefined') return initialValue;
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        return JSON.parse(saved) as T;
      } catch {
        // Corrupt data — fall through to initial value
      }
    }
    return initialValue;
  });

  // Debounced localStorage write (500ms) to avoid main-thread jank
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const debouncedWrite = useCallback(
    (val: T) => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        try {
          localStorage.setItem(key, JSON.stringify(val));
        } catch (e) {
          console.warn(`[useLocalStorage] Failed to write key "${key}":`, e);
        }
      }, 500);
    },
    [key]
  );

  useEffect(() => {
    debouncedWrite(value);
  }, [value, debouncedWrite]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return [value, setValue];
}
