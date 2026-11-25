import { useState, useCallback } from "react";

export function useDirtyTabs(tabCount: number) {
  const [dirtyTabs, setDirtyTabs] = useState<boolean[]>(Array(tabCount).fill(false));

  const markDirty = useCallback((tabIndex: number) => {
    setDirtyTabs((prev) => {
      const next = [...prev];
      next[tabIndex] = true;
      return next;
    });
  }, []);

  const markClean = useCallback((tabIndex: number) => {
    setDirtyTabs((prev) => {
      const next = [...prev];
      next[tabIndex] = false;
      return next;
    });
  }, []);

  const isDirty = dirtyTabs.some(Boolean);
  const resetAll = useCallback(() => setDirtyTabs(Array(tabCount).fill(false)), [tabCount]);

  return { dirtyTabs, markDirty, markClean, isDirty, resetAll };
}
