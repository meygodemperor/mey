/**
 * MeyMandalaTabs — a tab strip that opens as its mandala.
 *
 * Minimized, it is a little card at the top of its page: the selected
 * tab's eye small and centered on its own row, its name below — comic
 * framed, hard line and shadow. Open, it takes full
 * priority of the screen between the nav bars within the same page —
 * not an overlay and not a different page, just the mandala (sun/
 * lightning axials, way gateway) over the app's normal ambient
 * background. Only eyes named by a tab
 * wear a bottom tag and take picks — every other eye renders bare.
 * Picking a tagged eye selects that tab and returns to the normal page,
 * settled back to the card.
 *
 * Routing rule: expanded tabs always live on their own page, and every
 * pick navigates to a different page. Apps drive it controlled — the
 * card routes to the selector page (a sub-route of the section, the
 * pattern used here), and each pick routes to its tab's page. Left
 * uncontrolled, expansion happens in place as a standalone default.
 *
 * This is the mandala special case next to MeyTabs (traditional tabs:
 * strip + panels — the general management system). The panel contract
 * is incompatible with a mandala stage, so it stays separate; both
 * share the value/defaultValue/onValueChange contract (MeyTabsValueProps).
 */
"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import { cn } from "../cn";
import type { MeyCoreElement } from "../elements";
import { AXIAL_ORIGINS, AXIAL_UNITS, MeyAxial, type MeyAxialOrigin } from "../axial/MeyAxial";
import { GATEWAY_ORDER, GATEWAY_UNITS, MeyGateway, type MeyGatewayElement } from "../gateway/MeyGateway";
import { MeyEye, eyeDeadBelowFraction } from "../eye/MeyEye";
import { MeyEyeTag } from "../eye/MeyEyeTag";
import { MeyActionButton } from "../components/MeyActionButton";
import type { MeyTabsValueProps } from "./MeyTabs";
import "./mey-mandala-tabs.css";

/** The three mandala origins a tab strip can open as. */
export type MeyMandalaTabsOrigin = MeyAxialOrigin | "way";

/** One selectable eye. `element` must seat in the component's origin. */
export interface MeyMandalaTab {
  /** Value passed to `onValueChange` — matches the caller's content/route. */
  value: string;
  /** The seated eye this tab rides. */
  element: MeyGatewayElement;
  /** Bottom-tag words and the minimized card's name. */
  label: string;
}

/**
 * Why the expanded mandala changed state, passed as `onOpenChange`'s
 * second argument: `"pick"` when a tagged eye was picked (the close
 * that follows a pick — route on the pick and ignore this close),
 * `"dismiss"` for every other close (Escape). Undefined on open.
 * This replaces the app-side ref that suppressed close-after-pick.
 */
export type MeyMandalaTabsOpenReason = "pick" | "dismiss";

export interface MeyMandalaTabsProps extends MeyTabsValueProps {
  /** Which mandala opens: sun/lightning axials, or the way gateway. Default "sun". */
  origin?: MeyMandalaTabsOrigin;
  /** The selectable eyes. Eyes without a tab render bare and take no picks. */
  tabs: MeyMandalaTab[];
  /** Controlled expanded state. */
  open?: boolean;
  /** Uncontrolled initial expanded state. */
  defaultOpen?: boolean;
  /** Fired when the expanded mandala opens or closes, with the reason
   * on close ("pick" after a tagged-eye pick, otherwise "dismiss"). */
  onOpenChange?: (open: boolean, reason?: MeyMandalaTabsOpenReason) => void;
  /** Fired with the picked tab when a tagged eye is picked, after
   * `onValueChange` and before the close — the routing hook for apps
   * whose picks navigate (the following close carries reason "pick"). */
  onPick?: (tab: MeyMandalaTab) => void;
  /** Pin the minimized card fixed at the top of the viewport, below the
   * axial nav (the Avatar seat mechanism, made kit-default): offsets/z
   * from the --mey-mandala-tabs-fixed-top/-top-sm/-z slots (desktop sm
   * tracks --mey-axial-nav-top-height), pointer events pass through at
   * the root so content scrolls beneath. Default: true for controlled
   * usage (`open` given — seat-routed pages), false uncontrolled inline. */
  fixed?: boolean;
  /** Depth eye-chain slot rendered above the card (e.g. a
   * MeyMandalaTabChain of ancestor eyes). Opt-in; absent = no slot. */
  chain?: ReactNode;
  /** Accessible name for the selector. Default "Mandala tabs". */
  label?: string;
  /** Render the minimized card. Default true. The selector page itself
   * passes false — there, only the mandala page shows, over the app's
   * own ambient background. */
  showCard?: boolean;
  /** Render the previous/next action buttons inside the minimized card,
   * stepping through the tabs in order. Default true; with fewer than
   * two tabs they stay visible but disabled and faded. */
  showArrows?: boolean;
  /** Reserve the fixed card's (or open stage's) height in document flow
   * with a kit spacer sibling — the flow-clearance contract that
   * replaces per-app hand-rolled spacers (MeyGalaxy/MeySuperpower/
   * MeySingularity/MeyParadise each invented one). Closed: card clearance
   * (mobile = card height, desktop = card + axial top height). Open
   * with `showCard={false}` (selector page): the stage variant reserves
   * the full viewport. Heights come from the
   * --mey-mandala-tabs-flow-spacer/-sm/-stage tokens. Default false —
   * uncontrolled inline usage stays spacer-free. */
  flowSpacer?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
}

function seatedElements(origin: MeyMandalaTabsOrigin): MeyGatewayElement[] {
  if (origin === "way") return [...GATEWAY_ORDER];
  return Object.values(AXIAL_ORIGINS[origin]) as MeyGatewayElement[];
}

/** MeyMandalaTabs — minimized card, expanded mandala tab picker. */
export function MeyMandalaTabs({
  origin = "sun",
  tabs,
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen = false,
  onOpenChange,
  onPick,
  fixed,
  chain,
  label = "Mandala tabs",
  showCard = true,
  showArrows = true,
  flowSpacer = false,
  className,
  style,
  cssVars,
}: MeyMandalaTabsProps) {
  const cardRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const stageId = `${baseId}-stage`;

  const seated = useMemo(() => new Set(seatedElements(origin)), [origin]);
  const seatedTabs = useMemo(() => tabs.filter((t) => seated.has(t.element)), [tabs, seated]);
  const tabByElement = useMemo(() => {
    const map = new Map<MeyGatewayElement, MeyMandalaTab>();
    for (const tab of seatedTabs) {
      if (!map.has(tab.element)) map.set(tab.element, tab);
    }
    return map;
  }, [seatedTabs]);

  const [internalValue, setInternalValue] = useState(defaultValue ?? tabs[0]?.value ?? "");
  const resolvedValue = value !== undefined ? value : internalValue;
  const selected =
    seatedTabs.find((t) => t.value === resolvedValue) ?? seatedTabs[0] ?? tabs[0];

  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = open !== undefined ? open : internalOpen;
  // Controlled seat usage (Avatar mechanism) pins fixed by default;
  // uncontrolled inline usage (fixtures, explorers) stays in flow.
  const pinFixed = fixed ?? open !== undefined;

  const unseatedKey = tabs
    .filter((t) => !seated.has(t.element))
    .map((t) => t.value)
    .join(",");
  useEffect(() => {
    if (process.env.NODE_ENV === "production" || !unseatedKey) return;
    for (const name of unseatedKey.split(",")) {
      const tab = tabs.find((t) => t.value === name);
      if (tab) {
        console.warn(
          `MeyMandalaTabs: tab "${tab.value}" (${tab.element}) is not seated in the ${origin} mandala and will not render.`,
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unseatedKey, origin]);

  const setExpanded = useCallback(
    (next: boolean, reason?: MeyMandalaTabsOpenReason) => {
      if (open === undefined) setInternalOpen(next);
      onOpenChange?.(next, reason);
    },
    [open, onOpenChange],
  );

  const close = useCallback(
    (reason: MeyMandalaTabsOpenReason = "dismiss") => {
      setExpanded(false, reason);
    },
    [setExpanded],
  );

  // Focus rests on the card once the stage unmounts — the card itself is
  // inert while open, so it cannot take focus until after the close.
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      return;
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      cardRef.current?.focus({ preventScroll: true });
    }
  }, [isOpen]);

  const selectTab = useCallback(
    (tab: MeyMandalaTab) => {
      if (value === undefined) setInternalValue(tab.value);
      onValueChange?.(tab.value);
      onPick?.(tab);
      close("pick");
    },
    [value, onValueChange, onPick, close],
  );

  // Arrows step through the tabs in tab order, wrapping at both ends.
  // They only ever change the value — opening/closing stays with the
  // card (open) and the picks (select).
  const stepTab = useCallback(
    (direction: 1 | -1) => {
      if (seatedTabs.length < 2 || !selected) return;
      const index = seatedTabs.findIndex((t) => t.value === selected.value);
      const next = seatedTabs[(index + direction + seatedTabs.length) % seatedTabs.length];
      if (value === undefined) setInternalValue(next.value);
      onValueChange?.(next.value);
    },
    [seatedTabs, selected, value, onValueChange],
  );

  const handleSeat = useCallback(
    (element: MeyCoreElement) => {
      const tab = tabByElement.get(element as MeyGatewayElement);
      if (tab) selectTab(tab);
    },
    [tabByElement, selectTab],
  );

  const seatEnabled = useCallback(
    (element: MeyCoreElement) => tabByElement.has(element as MeyGatewayElement),
    [tabByElement],
  );

  // Seat buttons announce their tab's words (not "Mark <element>") and the
  // selected tab's seat carries aria-selected + the roving tab stop.
  const seatLabel = useCallback(
    (element: MeyCoreElement) =>
      tabByElement.get(element as MeyGatewayElement)?.label ?? `Mark ${element}`,
    [tabByElement],
  );
  const seatSelected = useCallback(
    (element: MeyCoreElement) =>
      tabByElement.get(element as MeyGatewayElement)?.value === selected?.value,
    [tabByElement, selected],
  );

  // Arrow/Home/End roving across the enabled seats in the expanded stage,
  // mirroring MeyTabsTrigger: focus only (Enter/Space on a seat picks it,
  // exactly like a native tab button click). From the stage itself (the
  // landing focus on open) Right/Down start at the first seat, Left/Up at
  // the last — never a dead key. Escape stays the document-level dismiss.
  const handleStageKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const root = stageRef.current;
    if (!root) return;
    const seats = Array.from(
      root.querySelectorAll<HTMLButtonElement>("button[data-axial-seat], button[data-gateway-seat]"),
    ).filter((seat) => !seat.disabled);
    if (!seats.length) return;
    const current = seats.indexOf(document.activeElement as HTMLButtonElement);
    let next = current;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = seats.length - 1;
    else if (event.key === "ArrowRight" || event.key === "ArrowDown")
      next = current < 0 ? 0 : (current + 1) % seats.length;
    else next = current < 0 ? seats.length - 1 : (current - 1 + seats.length) % seats.length;
    event.preventDefault();
    seats[next]?.focus();
  };

  // Tags wear the one mandala format — sun solid, every eye alike — so the
  // tab words read as mandala words, not per-eye theme colours.
  const tags = useCallback(
    (element: MeyCoreElement) => {
      const tab = tabByElement.get(element as MeyGatewayElement);
      if (!tab) return undefined;
      return {
        bottomTag: (
          <MeyEyeTag element="sun" variant="solid" size="sm">
            {tab.label}
          </MeyEyeTag>
        ),
      };
    },
    [tabByElement],
  );

  // While expanded the mandala holds the whole screen: the document
  // holds still, focus lands on it, and Escape acts as back — returning
  // to the normal page view untouched, same route.
  useEffect(() => {
    if (!isOpen) return;
    const root = document.documentElement;
    const prevOverflow = root.style.overflow;
    root.style.overflow = "hidden";
    stageRef.current?.focus({ preventScroll: true });

    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      root.style.overflow = prevOverflow;
    };
  }, [isOpen, close]);

  if (tabs.length === 0 || !selected) return null;

  const selectedIndex = seatedTabs.findIndex((t) => t.value === selected.value);
  const prevTab =
    seatedTabs.length > 1
      ? seatedTabs[(selectedIndex - 1 + seatedTabs.length) % seatedTabs.length]
      : undefined;
  const nextTab =
    seatedTabs.length > 1 ? seatedTabs[(selectedIndex + 1) % seatedTabs.length] : undefined;

  const aspect =
    origin === "way" ? GATEWAY_UNITS.w / GATEWAY_UNITS.h : AXIAL_UNITS.w / AXIAL_UNITS.h;
  const mandalaWidth = `min(100%, calc((100dvh - var(--mey-mandala-tabs-clear-top, 0px) - var(--mey-mandala-tabs-clear-bottom, 0px)) * ${aspect.toFixed(4)}))`;

  const root = (
    <div
      className={cn(
        "mey-mandala-tabs",
        pinFixed && "mey-mandala-tabs--fixed",
        chain && "mey-mandala-tabs--has-chain",
        className,
      )}
      style={{ ...cssVars, ...style }}
      data-mey-mandala-tabs
      data-origin={origin}
      data-state={isOpen ? "open" : "closed"}
    >
      {chain ? (
        <div className="mey-mandala-tabs__chain-slot" data-part="chain">
          {chain}
        </div>
      ) : null}
      {showCard ? (
        <div
          className="mey-mandala-tabs__card"
          data-part="card"
          {...(isOpen ? { inert: true } : {})}
        >
          {showArrows ? (
            <MeyActionButton
              element="sun"
              color="sun"
              icon="arrowLeft"
              label={prevTab ? `Previous tab: ${prevTab.label}` : "Previous tab"}
              size="sm"
              disabled={!prevTab}
              style={!prevTab ? { opacity: 0.45 } : undefined}
              onClick={() => stepTab(-1)}
            />
          ) : null}
          <button
            ref={cardRef}
            type="button"
            className="mey-mandala-tabs__card-main"
            aria-expanded={isOpen}
            aria-controls={isOpen ? stageId : undefined}
            aria-label={`${label}: ${selected.label}`}
            onClick={() => setExpanded(true)}
          >
            <span
              className="mey-mandala-tabs__card-eye"
              style={{ "--eye-dead-below": eyeDeadBelowFraction(selected.element, true).toFixed(4) } as CSSProperties}
            >
              <span className="mey-mandala-tabs__card-eye-box" aria-hidden="true">
                <MeyEye element={selected.element} fluid crop centerPupil />
              </span>
              <span className="mey-mandala-tabs__card-name">{selected.label}</span>
            </span>
          </button>
          {showArrows ? (
            <MeyActionButton
              element="sun"
              color="sun"
              icon="arrowRight"
              label={nextTab ? `Next tab: ${nextTab.label}` : "Next tab"}
              size="sm"
              disabled={!nextTab}
              style={!nextTab ? { opacity: 0.45 } : undefined}
              onClick={() => stepTab(1)}
            />
          ) : null}
        </div>
      ) : null}

      {isOpen ? (
        <div
          ref={stageRef}
          id={stageId}
          className="mey-mandala-tabs__stage"
          data-part="stage"
          role="region"
          aria-label={label}
          tabIndex={-1}
          onKeyDown={handleStageKeyDown}
        >
          <div
            className="mey-mandala-tabs__mandala"
            style={{ width: mandalaWidth, "--mey-mandala-tabs-aspect": aspect.toFixed(4) } as CSSProperties}
          >
            {origin === "way" ? (
              <MeyGateway
                fluid
                label={`${label} — the way mandala`}
                tags={tags}
                onSeat={handleSeat}
                seatEnabled={seatEnabled}
                seatLabel={seatLabel}
                seatSelected={seatSelected}
              />
            ) : (
              <MeyAxial
                origin={origin}
                fluid
                label={`${label} — the ${origin} axial`}
                tags={tags}
                onSeat={handleSeat}
                seatEnabled={seatEnabled}
                seatLabel={seatLabel}
                seatSelected={seatSelected}
              />
            )}
          </div>
        </div>
      ) : null}
    </div>
  );

  if (!flowSpacer) return root;
  return (
    <>
      <MeyMandalaTabsFlowSpacer stage={isOpen && !showCard} />
      {root}
    </>
  );
}

export interface MeyMandalaTabsFlowSpacerProps {
  /** Selector-stage variant: reserve the full viewport (100dvh) the
   * open fixed stage occupies. Default false = card clearance (mobile
   * card height only; desktop card + axial top height). */
  stage?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
}

/**
 * MeyMandalaTabsFlowSpacer — the flow-clearance spacer for seat pages,
 * standalone. MeyMandalaTabs' `flowSpacer` prop renders one for you;
 * reach for this when the spacer must branch independently of the tabs
 * component (e.g. an app wrapper choosing card vs selector page). The
 * underlying class `.mey-mandala-tabs__flow-spacer` (+ `--stage`) is
 * documented in mey-mandala-tabs.css for non-React contexts.
 */
export function MeyMandalaTabsFlowSpacer({ stage = false, className, style, cssVars }: MeyMandalaTabsFlowSpacerProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("mey-mandala-tabs__flow-spacer", stage && "mey-mandala-tabs__flow-spacer--stage", className)}
      style={{ ...cssVars, ...style }}
      data-mey-mandala-tabs-flow-spacer
      data-stage={stage ? "true" : undefined}
    />
  );
}

/** One eye in a depth chain. `href` renders a plain anchor (the kit
 * never depends on an app router); without it, `onEyePick` on the
 * chain makes the eye a button; with neither, the eye is bare. */
export interface MeyMandalaTabChainEye {
  element: MeyGatewayElement;
  label: string;
  href?: string;
}

export interface MeyMandalaTabChainProps {
  /** Ancestor-first eye chain (own page last, by convention). */
  eyes: MeyMandalaTabChainEye[];
  /** Fired when a href-less eye is picked. Ignored for href eyes. */
  onEyePick?: (eye: MeyMandalaTabChainEye) => void;
  className?: string;
  style?: CSSProperties;
  /** Extra CSS custom properties applied to the root. */
  cssVars?: CSSProperties;
}

/**
 * MeyMandalaTabChain — a depth eye-chain in the mandala card's fixed
 * 44px pupil-centered boxes (the kit version of what apps hand-rolled
 * in slug headers). Render it standalone or into MeyMandalaTabs'
 * `chain` slot. No router dependency: hrefs are plain anchors.
 */
export function MeyMandalaTabChain({ eyes, onEyePick, className, style, cssVars }: MeyMandalaTabChainProps) {
  return (
    <div
      className={cn("mey-mandala-tabs__chain", className)}
      style={{ ...cssVars, ...style }}
      data-mey-mandala-tab-chain
    >
      {eyes.map((eye) => {
        const box = (
          <span className="mey-mandala-tabs__chain-eye">
            <MeyEye element={eye.element} fluid crop centerPupil label="" />
          </span>
        );
        if (eye.href) {
          return (
            <a
              key={`${eye.element}-${eye.label}`}
              href={eye.href}
              aria-label={eye.label}
              title={eye.label}
              className="mey-mandala-tabs__chain-link"
            >
              {box}
            </a>
          );
        }
        if (onEyePick) {
          return (
            <button
              key={`${eye.element}-${eye.label}`}
              type="button"
              aria-label={eye.label}
              title={eye.label}
              className="mey-mandala-tabs__chain-button"
              onClick={() => onEyePick(eye)}
            >
              {box}
            </button>
          );
        }
        return (
          <span key={`${eye.element}-${eye.label}`} title={eye.label} aria-hidden="true">
            {box}
          </span>
        );
      })}
    </div>
  );
}
