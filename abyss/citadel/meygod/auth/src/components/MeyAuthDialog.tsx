"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MeyEye, MeyTagBox } from "@meygod/core";
import { useMeyAuth } from "../context";

const ACCENT = "#ff0606";

export interface MeyAuthDialogProps {
  /** Whether the dialog is mounted and visible. */
  open: boolean;
  /** Dismiss the dialog (Esc, backdrop, close button). */
  onClose: () => void;
  /**
   * Default landing path for the OAuth and email-confirmation redirects.
   * Falls back to the current path so the hero returns to what they were
   * doing. The gate's pending action is what actually resumes after an
   * inline sign-in; this is only used when the browser leaves the page.
   */
  next?: string;
}

/** Where to send the browser back to after it leaves for OAuth / email. */
function returnPath(next?: string): string {
  if (next) return next;
  if (typeof window === "undefined") return "/";
  return `${window.location.pathname}${window.location.search}`;
}

/**
 * MeyAuthDialog — the one gate into every Mey enterprise. Never a page: a
 * modal that carries the shared Google + email/password sign-in. Prefer
 * `useMeyAuthGate().requireAuth(fn)` over mounting this directly, so an
 * anonymous visitor's intent resumes the moment they sign in.
 */
export function MeyAuthDialog({ open, onClose, next }: MeyAuthDialogProps) {
  const { loading, signInWithGoogle, signInWithPassword, signUpWithPassword } =
    useMeyAuth();

  const panelRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Clear transient state each time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setBusy(false);
    setError(null);
    setNotice(null);
  }, [open]);

  // Lock body scroll and focus the first control while open.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const timer = window.setTimeout(() => {
      panelRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    }, 0);
    return () => {
      document.body.style.overflow = previous;
      window.clearTimeout(timer);
    };
  }, [open]);

  // Esc to dismiss, plus a light focus trap across the panel's controls.
  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const focusables = panelRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables || focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    },
    [onClose],
  );

  if (!open) return null;

  async function onGoogle() {
    setError(null);
    setBusy(true);
    const { error: err } = await signInWithGoogle(returnPath(next));
    if (err) {
      setError(err);
      setBusy(false);
    }
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    const { error: err } =
      mode === "signin"
        ? await signInWithPassword(email, password)
        : await signUpWithPassword(email, password);

    if (err) {
      setError(err);
      setBusy(false);
      return;
    }

    if (mode === "signup") {
      setNotice("Check your inbox to confirm, then return and sign in.");
      setBusy(false);
      setMode("signin");
      return;
    }

    // Signed in — the gate closes the dialog and resumes the pending action.
  }

  return (
    <div
      className="mey-auth-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={mode === "signin" ? "Sign in to Mey" : "Create a Mey account"}
        className="mey-auth-panel"
        onKeyDown={onKeyDown}
      >
        <div className="landing-card relative p-6 sm:p-7">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-md border-2 border-[#1a0b0b] bg-white font-mono text-sm leading-none text-[#1a0b0b] shadow-[2px_2px_0_#1a0b0b] transition-[translate,box-shadow] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0_#1a0b0b]"
          >
            ×
          </button>

          <div className="mx-auto w-[92px]">
            <MeyEye
              brand="god"
              fluid
              float
              glow={ACCENT}
              sticker
              motion="auto"
              label="The gate"
            />
          </div>

          <div className="mt-4 text-center">
            <MeyTagBox color="red" size="sm" tint={ACCENT}>
              One account, every site
            </MeyTagBox>
            <h2 className="mt-3 font-[family-name:var(--font-heading)] text-2xl font-bold uppercase tracking-wide text-[#1a0b0b]">
              {mode === "signin" ? "Enter the citadel" : "Take the oath"}
            </h2>
            <p className="mt-2 text-sm text-[var(--color-text-muted)]">
              One Mey login carries you across every enterprise.
            </p>
          </div>

          <div className="mt-6">
            <button
              type="button"
              onClick={onGoogle}
              disabled={busy || loading}
              data-autofocus
              className="btn-paper w-full"
            >
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3">
              <span className="h-px flex-1 bg-[#1a0b0b]/20" />
              <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[var(--color-text-muted)]">
                or
              </span>
              <span className="h-px flex-1 bg-[#1a0b0b]/20" />
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
                  Email
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  className="field mt-1"
                />
              </label>

              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-text-muted)]">
                  Password
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete={mode === "signin" ? "current-password" : "new-password"}
                  className="field mt-1"
                />
              </label>

              <button type="submit" disabled={busy || loading} className="mey-auth-submit">
                {busy ? "…" : mode === "signin" ? "Sign in" : "Create account"}
              </button>
            </form>

            {error && (
              <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-[#c1121f]">
                {error}
              </p>
            )}
            {notice && (
              <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-[#1a0b0b]">
                {notice}
              </p>
            )}

            <div className="mt-5 text-center">
              <button
                type="button"
                onClick={() => {
                  setMode(mode === "signin" ? "signup" : "signin");
                  setError(null);
                  setNotice(null);
                }}
                className="font-mono text-[10px] uppercase tracking-[0.25em] text-[var(--color-text-muted)] underline"
              >
                {mode === "signin" ? "No account? Take the oath" : "Already sworn? Sign in"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
