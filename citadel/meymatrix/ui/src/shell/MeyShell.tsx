"use client";

import { useEffect, type CSSProperties, type ReactNode } from "react";
import type { MeyElement } from "../elements";
import { MeyProvider, resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { getElementTheme } from "../brand/registry";
import { getMeyTheme, themeIdentity } from "../brand/themes";
import { MeyModeProvider, themeVarsFor, useMeyMode } from "../brand/MeyMode";
import {
  MeyCustomizeProvider,
  useMeyCustomize,
  type MeyCustomizeConfig,
} from "../customize/MeyCustomizeProvider";
import { MeyBackground, type MeyBackgroundLayer } from "../background/MeyBackground";
import "./mey-shell.css";

/** API handed to the nav/footer slots. */
export interface MeyShellApi {
  /** Current motion policy. */
  motion: "auto" | "full" | "calm" | "off";
  /** Active element. */
  element: MeyElement;
}

export interface MeyShellProps {
  /** Deprecated styling vocabulary — prefer `theme`. Falls back to MeyProvider. */
  element?: MeyElement;
  /** Theme pack id (e.g. "porcelain"). Identity comes from the theme pack. */
  theme?: string;
  /** App customization contract. When provided, the shell installs the engine. */
  config?: MeyCustomizeConfig;
  /** Ambient background layer — used when the element declares no override. */
  background?: ReactNode;
  /** Composite stage layers forwarded to MeyBackground (e.g. ["halftone"]).
   * Omitted = the impl's default mix, exactly as before. */
  backgroundLayers?: MeyBackgroundLayer[];
  /** Effect names excluded from the stage impl's effects list (e.g.
   * ["caption"] on the sun stage). Omitted = nothing excluded. */
  backgroundFxExclude?: string[];
  /** Nav slot. Receives the shell API. */
  nav?: (api: MeyShellApi) => ReactNode;
  /** Footer slot. Receives the shell API. */
  footer?: (api: MeyShellApi) => ReactNode;
  /** Extra CSS custom properties, merged last. */
  cssVars?: CSSProperties;
  /** "app" locks the document into one dvh frame (no page scroll, no
   * overscroll bounce — the MeyEditorShell contract for the general
   * shell). "page" (default) is the classic scrolling document. */
  frame?: "page" | "app";
  /** Wrap children in a semantic <main id="mey-main">. Default true. */
  main?: boolean;
  /** Render the skip-to-content link. Default true. */
  skipLink?: boolean;
  /** PWA wiring node (e.g. the host app's register component). */
  pwa?: ReactNode;
  /** Content clearance for the fixed axial nav (default true when a
   * nav slot is rendered in page frame): the shell pads the content
   * wrapper by the nav's own exported zone tokens (top-height on
   * desktop, dock-height + safe-area + wallpaper inset on mobile) so
   * page content never loads under the nav — no per-page padding
   * hacks. Opt out (`false`) for self-clearing fixed stages (e.g.
   * MeyAvatar's 100dvh stages with their own --gateway-clear) and
   * app-frame shells (clearance never applies there). */
  navClearance?: boolean;
  /** Opt-in iOS Safari bottom-bar backing plate (z-1, WebKit-gated
   * flat solid below the dock zone — see mey-shell.css). Default
   * off = no plate rendered, exactly the pre-Round-17 behaviour. */
  iosBacking?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * MeyShell — the universal Mey app shell.
 *
 * Scopes the element's theme (cssVars), paints the ambient background, renders
 * the skip link + nav/main/footer landmarks, and — given a `config` — installs
 * the theme engine. A `pwa` node is rendered as-is.
 *
 * Z-stack (lowest to highest): ambient stage (MeyBackground) z-0 <
 * iOS Safari bottom-bar backing plate z-1 (only with `iosBacking`,
 * off by default) < content wrapper z-10 < dock/nav z-50. The
 * backing solidifies only the background below the dock zone and
 * can never paint over content or move the nav.
 */
/** Warn once per process when the deprecated `element` prop is used. */
let warnedElementProp = false;
/** Separate flag: an unknown-theme warning must not be suppressed by the
 * deprecation warning (or vice versa). */
let warnedUnknownTheme = false;

export function MeyShell(props: MeyShellProps) {
  if (process.env.NODE_ENV !== "production" && props.element && !warnedElementProp) {
    warnedElementProp = true;
    console.warn(
      "MeyShell: the `element` prop is deprecated styling vocabulary — pass `theme` instead (identity comes from the theme pack).",
    );
  }
  const themeMeta = props.theme ? getMeyTheme(props.theme) : undefined;
  if (props.theme && process.env.NODE_ENV !== "production" && !themeMeta && !warnedUnknownTheme) {
    warnedUnknownTheme = true;
    console.warn(`MeyShell: unknown theme "${props.theme}" — falling back to neutral.`);
  }
  const providerElement = useMeyElement();
  // Identity-less packs (neutral = "any") and unknown packs fall back to the
  // provider identity, then sun — a shell must never throw just because the
  // pack carries no fixed identity. Unknown theme ids never reach geometry
  // as cast elements; the warned fallback above replaces them.
  const identityFromTheme = themeMeta ? themeIdentity(props.theme) : undefined;
  const element = resolveMeyElement(
    props.element ?? identityFromTheme ?? props.config?.defaultElement ?? providerElement ?? "sun",
    providerElement,
    "MeyShell",
  );
  if (props.config) {
    return (
      <MeyProvider element={element}>
        <MeyModeProvider element={element} packId={props.theme}>
          <MeyCustomizeProvider config={props.config}>
            <ShellFrame {...props} element={element} />
          </MeyCustomizeProvider>
        </MeyModeProvider>
      </MeyProvider>
    );
  }
  return <StaticFrame {...props} element={element} />;
}

function ShellFrame(props: MeyShellProps & { element: MeyElement }) {
  const { theme, cssVars } = useMeyCustomize();
  return (
    <MeyProvider element={theme.element}>
      <MeyModeProvider element={theme.element} supported={props.theme ? getMeyTheme(props.theme)?.modes : undefined} packId={props.theme}>
        <Frame
          {...props}
          element={theme.element}
          motion={theme.motion}
          themeCssVars={cssVars}
          useOverride
        />
      </MeyModeProvider>
    </MeyProvider>
  );
}

function StaticFrame(props: MeyShellProps & { element: MeyElement }) {
  // Seed the mode from the bound pack's canonical mode (modes[0]), not the
  // element's — a light-canonical pack bound to a dark-canonical element
  // otherwise boots in the wrong mode (loop round 2 catch: dawn rendered
  // dark). Stored user mode still wins inside the provider.
  const packMeta = props.theme ? getMeyTheme(props.theme) : undefined;
  const packDefaultMode = packMeta?.modes[0];
  return (
    <MeyProvider element={props.element}>
      <MeyModeProvider element={props.element} supported={packMeta?.modes} packId={props.theme} defaultMode={packDefaultMode}>
        <Frame
          {...props}
          motion="auto"
          themeCssVars={{}}
          useOverride={false}
        />
      </MeyModeProvider>
    </MeyProvider>
  );
}

interface FrameProps extends MeyShellProps {
  element: MeyElement;
  motion: "auto" | "full" | "calm" | "off";
  themeCssVars: CSSProperties;
  useOverride: boolean;
}

function Frame({
  element,
  motion,
  themeCssVars,
  useOverride,
  theme,
  background,
  backgroundLayers,
  backgroundFxExclude,
  nav,
  footer,
  cssVars,
  frame = "page",
  main = true,
  skipLink = true,
  pwa,
  navClearance = true,
  iosBacking = false,
  className,
  children,
}: FrameProps) {
  const { mode } = useMeyMode();
  const appFrame = frame === "app";
  useEffect(() => {
    if (!appFrame) return;
    const root = document.documentElement;
    const prevRoot = root.style.overscrollBehavior;
    const prevBody = document.body.style.overscrollBehavior;
    root.style.overscrollBehavior = "none";
    document.body.style.overscrollBehavior = "none";
    return () => {
      root.style.overscrollBehavior = prevRoot;
      document.body.style.overscrollBehavior = prevBody;
    };
  }, [appFrame]);
  const BackgroundOverride = useOverride ? getElementTheme(element).components?.MeyBackground : undefined;
  const ambient = BackgroundOverride ? (
    <BackgroundOverride layers={backgroundLayers} fxExclude={backgroundFxExclude} />
  ) : (
    (background ?? <MeyBackground element={element} layers={backgroundLayers} fxExclude={backgroundFxExclude} />)
  );

  const api: MeyShellApi = {
    motion,
    element,
  };

  return (
    <div
      data-mey-shell
      data-element={element}
      data-mey-theme={theme}
      data-mey-mode={mode}
      data-mey-motion={motion}
      className={["relative min-h-screen", nav && navClearance && !appFrame ? "mey-shell--has-nav" : null, className]
        .filter(Boolean)
        .join(" ")}
      style={{
        ...(appFrame ? { height: "100dvh", overflow: "hidden" } : {}),
        background: "var(--background)",
        ...themeVarsFor(element, mode, theme),
        ...themeCssVars,
        ...cssVars,
        color: "var(--foreground, #fafafa)",
      }}
    >
      {skipLink && (
        <a
          href="#mey-main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:text-foreground focus:shadow-lg"
        >
          Skip to content
        </a>
      )}
      {ambient}
      {/* iOS Safari bottom-bar backing: shell-level plate between the
          ambient stage and the content wrapper (see mey-shell.css).
          Renders only when `iosBacking` is set — off by default. */}
      {iosBacking ? <div className="mey-shell-ios-backing" data-mey-ios-backing aria-hidden="true" /> : null}
      <div className="mey-shell-content relative z-10">
        {nav?.(api)}
        {main ? <main id="mey-main">{children}</main> : <div id="mey-main">{children}</div>}
        {footer?.(api)}
      </div>

      {pwa}
    </div>
  );
}
