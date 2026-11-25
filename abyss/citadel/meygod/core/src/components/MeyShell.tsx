"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "../cn";
import { getBrand, type MeyFontRole, type MeyEmblem } from "../brands";
import type { MeyMotion } from "../lib/motion";
import { MeyBrandProvider } from "./MeyBrandProvider";
import { MeyStageProvider, type MeyStageDefaults } from "./MeyStageContext";
import {
  MeyCustomizeProvider,
  useMeyCustomize,
  type MeyCustomizeConfig,
} from "./MeyCustomizeProvider";
import { MeyCustomizeTab } from "./MeyCustomizeTab";
import type { PwaConfig } from "@meygod/pwa";
import PwaRegister from "@meygod/pwa/register";

export type { MeyFontRole };

const FONT_VAR: Record<MeyFontRole, string> = {
  heading: "--font-heading",
  body: "--font-body",
  mono: "--font-mono",
  logo: "--font-logo",
  hero: "--font-hero",
  god: "--font-god",
};

/** API handed to the nav/footer slots so they can drive the customize panel. */
export interface MeyShellApi {
  /** Open the quick customize panel (no-op without a `config`). */
  openCustomize: () => void;
  closeCustomize: () => void;
  customizeOpen: boolean;
  /** Current motion policy — pass to `MeyShrineNav`. */
  motion: MeyMotion;
  /** Active brand — pass to `MeyShrineNav` / slots. */
  brand: MeyEmblem;
  /** True when the shell was given a `config` (customize engine active). */
  customizable: boolean;
}

export interface MeyShellProps {
  /** Enterprise brand whose theme this app is. Default "meygod". */
  brand?: MeyEmblem;
  /**
   * The app's customization contract. When provided, the shell installs the
   * customize engine (floating button + quick panel). Omit for a static shell.
   */
  config?: MeyCustomizeConfig;
  /**
   * Font role → CSS value, merged over the brand's `stage.fonts`. Wire the
   * next/font variables here when they differ from the brand defaults, e.g.
   * `{ heading: "var(--font-load-oswald)" }`.
   */
  fonts?: Partial<Record<MeyFontRole, string>>;
  /** Ambient effects — overrides the brand's `stage.effects`. */
  effects?: string[];
  /** Background density 0-100 — overrides the brand's `stage.density`. */
  density?: number;
  /** Background speed — overrides the brand's `stage.speed`. */
  speed?: number;
  /** Background opacity 0-1 — overrides the brand's `stage.opacity`. */
  opacity?: number;
  /** Extra CSS custom properties, merged last (highest priority). */
  cssVars?: CSSProperties;
  /** Ambient background layer — used when the brand declares no override. */
  background?: ReactNode;
  /** Nav slot. Receives the shell API. */
  nav?: (api: MeyShellApi) => ReactNode;
  /** Footer slot. Receives the shell API. */
  footer?: (api: MeyShellApi) => ReactNode;
  /** Wrap children in a semantic <main id="mey-main">. Default true. */
  main?: boolean;
  /** Render the skip-to-content link. Default true. */
  skipLink?: boolean;
  /** PWA wiring: `false` (default) off; `true` for defaults; or a `PwaConfig`. */
  pwa?: PwaConfig | boolean;
  /** Where the "Full editor" link in the quick panel points. */
  customizeHref?: string;
  /** Render the built-in quick customize panel. Default true when `config`. */
  showCustomizeTab?: boolean;
  /** Render the floating customize button. Default true when `config`. */
  floatingCustomize?: boolean;
  className?: string;
  children: ReactNode;
}

interface FrameProps extends MeyShellProps {
  /** Resolved brand name. */
  brandName: MeyEmblem;
  motion: MeyMotion;
  /** Extra cssVars from the customize engine. */
  themeCssVars: CSSProperties;
  /** Customize panel state (null in static mode). */
  customize: { open: boolean; setOpen: (v: boolean) => void } | null;
}

function SlidersIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <line x1="4" y1="6" x2="20" y2="6" />
      <circle cx="9" cy="6" r="2" fill="currentColor" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <circle cx="15" cy="12" r="2" fill="currentColor" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <circle cx="7" cy="18" r="2" fill="currentColor" />
    </svg>
  );
}

/**
 * MeyShell — the universal Mey app shell.
 *
 * One shell for every Mey app: it scopes the brand's theme (`cssVars`), wires
 * the font roles and stage defaults, paints the page background before
 * hydration (no FOUC), renders the skip link + nav/main/footer landmarks, and
 * — when given a `config` — installs the customize engine and its floating
 * button. It also wires the PWA service worker via the `pwa` prop.
 *
 * `MeySkeleton` is the loading-placeholder family; it is NOT this component.
 */
export function MeyShell(props: MeyShellProps) {
  if (props.config) {
    return (
      <MeyCustomizeProvider config={props.config}>
        <CustomizeShell {...props} />
      </MeyCustomizeProvider>
    );
  }
  return <StaticShell {...props} />;
}

function CustomizeShell(props: MeyShellProps) {
  const { theme, cssVars } = useMeyCustomize();
  const [open, setOpen] = useState(false);
  return (
    <ShellFrame
      {...props}
      brandName={theme.brand}
      motion={theme.motion}
      themeCssVars={cssVars}
      customize={{ open, setOpen }}
    />
  );
}

function StaticShell(props: MeyShellProps) {
  return (
    <ShellFrame
      {...props}
      brandName={props.brand ?? "meygod"}
      motion="auto"
      themeCssVars={{}}
      customize={null}
    />
  );
}

function ShellFrame({
  brandName,
  motion,
  themeCssVars,
  customize,
  fonts,
  effects,
  density,
  speed,
  opacity,
  cssVars,
  background,
  nav,
  footer,
  main = true,
  skipLink = true,
  pwa = false,
  customizeHref = "/customize",
  showCustomizeTab,
  floatingCustomize,
  className,
  children,
}: FrameProps) {
  const v = getBrand(brandName);
  const stage = v.stage;

  const resolvedFonts: Partial<Record<MeyFontRole, string>> = {
    ...(stage?.fonts ?? {}),
    ...(fonts ?? {}),
  };
  const stageDefaults: MeyStageDefaults = {
    fonts: resolvedFonts,
    effects: effects ?? stage?.effects ?? v.background.effects ?? [],
    density: density ?? stage?.density ?? 66,
    speed: speed ?? stage?.speed ?? 0.6,
    opacity: opacity ?? stage?.opacity ?? 0.8,
  };

  const fontVars: Record<string, string> = {};
  for (const role of Object.keys(resolvedFonts) as MeyFontRole[]) {
    const value = resolvedFonts[role];
    if (value) fontVars[FONT_VAR[role]] = value;
  }

  const rootStyle: CSSProperties = {
    ...(v.cssVars as CSSProperties),
    ...fontVars,
    ...themeCssVars,
    ...cssVars,
    background: v.inspiration.pageBg,
    color: "var(--color-text)",
    colorScheme: v.inspiration.colorScheme,
  };

  const BackgroundOverride = v.components?.Background;
  const ambient = BackgroundOverride ? (
    <BackgroundOverride brand={v} motion={motion} />
  ) : (
    background
  );

  const customizable = customize !== null;
  const api: MeyShellApi = {
    openCustomize: () => customize?.setOpen(true),
    closeCustomize: () => customize?.setOpen(false),
    customizeOpen: customize?.open ?? false,
    motion,
    brand: v.name,
    customizable,
  };

  const showTab = customizable && (showCustomizeTab ?? true);
  const showFloating = customizable && (floatingCustomize ?? true);
  const pwaConfig: PwaConfig | null = pwa ? (pwa === true ? {} : pwa) : null;

  return (
    <MeyBrandProvider brand={v.name}>
      <MeyStageProvider value={stageDefaults}>
        {/* Paint html/body before hydration so the first frame is already the
         * brand's background (no dark→light flash). */}
        <style>{`:root{color-scheme:${v.inspiration.colorScheme ?? "dark"}}html,body{background:${v.inspiration.pageBg}}`}</style>
        <div
          data-mey-shell
          data-brand={v.name}
          data-mey-motion={motion}
          className={cn("relative min-h-screen", className)}
          style={rootStyle}
        >
          {skipLink && (
            <a
              href="#mey-main"
              className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[var(--mey-z-toast)] focus:rounded focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-text focus:shadow-lg"
            >
              Skip to content
            </a>
          )}
          {ambient}
          <div className="relative z-10">
            {nav?.(api)}
            {main ? <main id="mey-main">{children}</main> : <div id="mey-main">{children}</div>}
            {footer?.(api)}
          </div>

          {showFloating && (
            <button
              onClick={() => customize?.setOpen(true)}
              className="fixed bottom-24 right-6 z-[80] inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/80 px-4 py-2.5 text-xs font-semibold text-text backdrop-blur-md transition-colors hover:border-accent sm:bottom-6"
              aria-label="Customize"
            >
              <SlidersIcon />
              Customize
            </button>
          )}

          {showTab && (
            <MeyCustomizeTab
              open={customize?.open ?? false}
              onClose={() => customize?.setOpen(false)}
              customizeHref={customizeHref}
            />
          )}

          {pwaConfig && <PwaRegister />}
        </div>
      </MeyStageProvider>
    </MeyBrandProvider>
  );
}
