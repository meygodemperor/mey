import { useEffect, useRef, useCallback } from "react";

export function useAutoSave<T>(key: string, data: T, enabled = true) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const save = useCallback(() => {
    if (!enabled) return;
    localStorage.setItem(`crucible_draft_${key}`, JSON.stringify(data));
  }, [key, data, enabled]);

  useEffect(() => {
    if (!enabled) return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(save, 2000);
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [save, enabled]);

  const loadDraft = useCallback((): T | null => {
    const raw = localStorage.getItem(`crucible_draft_${key}`);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }, [key]);

  const clearDraft = useCallback(() => {
    localStorage.removeItem(`crucible_draft_${key}`);
  }, [key]);

  return { loadDraft, clearDraft, save };
}
