import { useEffect, useState } from 'react';

export function useLocalStorage<T>(key: string, initialValue: T | (() => T)) {
  const [state, setState] = useState<T>(() => {
    const resolveInitial = () =>
      typeof initialValue === 'function' ? (initialValue as () => T)() : initialValue;
    if (typeof window === 'undefined') return resolveInitial();
    try {
      const saved = window.localStorage.getItem(key);
      return saved ? (JSON.parse(saved) as T) : resolveInitial();
    } catch {
      return resolveInitial();
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // Ignore quota or storage restriction errors silently
    }
  }, [key, state]);

  return [state, setState] as const;
}
