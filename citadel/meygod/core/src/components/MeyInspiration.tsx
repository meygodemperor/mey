"use client";

import type { ReactNode } from "react";
import { MeyShell, type MeyShellApi } from "./MeyShell";
import type { MeyCustomizeConfig } from "./MeyCustomizeProvider";

/** @deprecated Use `MeyShellApi`. */
export type MeyInspirationApi = MeyShellApi;

export interface MeyInspirationProps {
  /** The app's customization contract. */
  config: MeyCustomizeConfig;
  /** Ambient background layer. */
  background?: ReactNode;
  /** Shrine/nav slot. Receives the shell API. */
  nav?: (api: MeyShellApi) => ReactNode;
  /** Footer slot. Receives the shell API. */
  footer?: (api: MeyShellApi) => ReactNode;
  /** Main content. */
  children: ReactNode;
  /** Where the "Full editor" link points. */
  customizeHref?: string;
  /** Render the built-in quick customize panel. Default true. */
  showCustomizeTab?: boolean;
  /** Render the floating customize button. Default true. */
  floatingCustomize?: boolean;
  /** Wrap children in a semantic <main>. Default true. */
  main?: boolean;
  className?: string;
}

/**
 * MeyInspiration — deprecated alias for `MeyShell`.
 *
 * @deprecated Use `MeyShell` instead. `MeyShell` merges this shell and the
 * former stage shell, adds PWA wiring, a skip link, and landmarks.
 */
export function MeyInspiration(props: MeyInspirationProps) {
  return <MeyShell {...props} />;
}
