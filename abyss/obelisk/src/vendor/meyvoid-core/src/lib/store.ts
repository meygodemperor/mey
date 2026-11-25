import { create, type StateCreator } from "zustand";
import { persist, type PersistOptions } from "zustand/middleware";

/**
 * Shared persisted-store skeleton.
 * Always uses skipHydration:true — consumers rehydrate behind HydrateGate.
 */
export function createPersistStore<T>(
  name: string,
  version: number,
  initializer: StateCreator<T, [], []>,
  opts: Partial<PersistOptions<T, T>> = {},
) {
  return create<T>()(
    persist(initializer, {
      name,
      version,
      skipHydration: true,
      ...opts,
    }),
  );
}
