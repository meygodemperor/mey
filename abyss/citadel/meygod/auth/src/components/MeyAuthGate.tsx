"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useMeyAuth } from "../context";
import { MeyAuthDialog } from "./MeyAuthDialog";

export interface MeyAuthGateValue {
  /**
   * Run `action` now when signed in; otherwise open the dialog and remember
   * it, resuming the moment the visitor signs in.
   */
  requireAuth: (action: () => void | Promise<void>) => void;
  /** Open the dialog without a pending action (e.g. a nav "Sign in"). */
  openAuth: () => void;
  /** Dismiss the dialog and drop any pending action. */
  closeAuth: () => void;
  /** Whether the dialog is currently open. */
  isOpen: boolean;
}

const MeyAuthGateContext = createContext<MeyAuthGateValue | null>(null);

/**
 * MeyAuthGateProvider — mounts the shared auth dialog once and exposes
 * `requireAuth`. Must sit under `<MeyAuthProvider>`. An anonymous visitor's
 * intent (casting a spell, sealing the day) resumes automatically after an
 * inline sign-in.
 */
export function MeyAuthGateProvider({
  children,
  nextAfterLogin,
}: {
  children: ReactNode;
  nextAfterLogin?: string;
}) {
  const { user } = useMeyAuth();
  const [isOpen, setIsOpen] = useState(false);
  const pending = useRef<(() => void | Promise<void>) | null>(null);

  const openAuth = useCallback(() => setIsOpen(true), []);

  const closeAuth = useCallback(() => {
    pending.current = null;
    setIsOpen(false);
  }, []);

  const requireAuth = useCallback(
    (action: () => void | Promise<void>) => {
      if (user) {
        void action();
        return;
      }
      pending.current = action;
      setIsOpen(true);
    },
    [user],
  );

  // The moment a session appears, resume whatever the visitor came to do.
  useEffect(() => {
    if (!user || !pending.current) return;
    const action = pending.current;
    pending.current = null;
    setIsOpen(false);
    void action();
  }, [user]);

  const value = useMemo<MeyAuthGateValue>(
    () => ({ requireAuth, openAuth, closeAuth, isOpen }),
    [requireAuth, openAuth, closeAuth, isOpen],
  );

  return (
    <MeyAuthGateContext.Provider value={value}>
      {children}
      <MeyAuthDialog open={isOpen} onClose={closeAuth} next={nextAfterLogin} />
    </MeyAuthGateContext.Provider>
  );
}

/** Read the auth gate. Must be used under `MeyAuthGateProvider`. */
export function useMeyAuthGate(): MeyAuthGateValue {
  const ctx = useContext(MeyAuthGateContext);
  if (!ctx) {
    throw new Error("useMeyAuthGate must be used within a <MeyAuthGateProvider>.");
  }
  return ctx;
}
