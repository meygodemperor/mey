/**
 * One mandala — the title over the mandala itself: the way gateway or a
 * sun/lightning axial, each seated eye wearing its word as a bottom tag.
 * The stage owns the viewport (full-bleed, no scroll); title and mandala
 * ride one centered column, so the slack above the title always matches
 * the slack below the mandala.
 *
 * Clicking a seat starts editing that eye's word: the eye flashes while an
 * input sits exactly where the tag was (measured off the live tag, or off
 * the eye-white rim for a first word), and stops flashing when you stop
 * focusing it — blur or Enter commits, Escape discards. Clicking the
 * editing eye again closes it; clicking another eye carries the edit over.
 */
"use client";

import { useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AXIAL_UNITS,
  GATEWAY_UNITS,
  MeyActionButton,
  MeyAxial,
  MeyEyeTag,
  MeyFABSection,
  MeyGateway,
  MeyMasterDetailLayout,
  SHARED_VIEW_BOX,
  type MeyCoreElement,
  type MeyGatewayElement,
} from "@meymatrix/ui";
import { useMeyStoreRow } from "@meymatrix/pwa/react";
import {
  deleteMeyMandala,
  meyMandalaStore,
  setMeyMandalaTitle,
  setMeyMandalaWord,
  swapMeyMandalaWords,
  upgradeMeyMandalaToWay,
} from "@/lib/mandala";
import SeatSlugHeader from "@/components/seat/SeatSlugHeader";
import MandalaCardList from "./MandalaCardList";
import MandalaDeleteDialog from "./MandalaDeleteDialog";
import MandalaUpgradeDialog from "./MandalaUpgradeDialog";

// MeyEye anchors bottom tags at the eye-white rim — (vby + vbh - 59) / vbh of
// the shared frame above its bottom edge. Bare eyes place their first word there.
const [, VBY, , VBH] = SHARED_VIEW_BOX.split(" ").map(Number);
const TAG_ANCHOR_PCT = ((VBY + VBH - 59) / VBH) * 100;

interface EditSpot {
  left: number;
  top: number;
  fontSize: string;
}

function MandalaDetailBody({ id, embedded }: { id: string; embedded?: boolean }) {
  // Live row — `undefined` while the mirror loads, `null` when the id is dead.
  const row = useMeyStoreRow(meyMandalaStore, id);
  const [editing, setEditing] = useState<MeyGatewayElement | null>(null);
  const [draft, setDraft] = useState("");
  /* Title editing mirrors the eye-word editor: tap the name, type inline,
   * Enter/blur commits, Escape discards. */
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [spot, setSpot] = useState<EditSpot | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [busy, setBusy] = useState(false);
  // Swap mode — the FAB arms it, then two seat taps exchange only their
  // words (either side may be empty). Same seat twice cancels the pick.
  const [swapping, setSwapping] = useState(false);
  const [swapPick, setSwapPick] = useState<MeyGatewayElement | null>(null);
  // The eye whose editor a blur-commit just closed — the seat click that
  // follows a commit is the close tap, never a reopen.
  const justClosedRef = useRef<{ element: MeyGatewayElement; at: number } | null>(null);

  function openEditor(element: MeyCoreElement) {
    const key = element as MeyGatewayElement; // axial seats are gateway eyes; "style" never seats
    const closed = justClosedRef.current;
    if (closed && closed.element === key && Date.now() - closed.at < 333) {
      justClosedRef.current = null;
      return;
    }
    justClosedRef.current = null;
    const root = wrapRef.current;
    if (!root) return;
    const rootRect = root.getBoundingClientRect();
    const seat = root.querySelector(
      `[data-gateway-seat="${key}"], [data-axial-seat="${key}"]`,
    );
    if (!(seat instanceof HTMLElement)) return;
    let left: number;
    let top: number;
    let fontSize: string;
    const tag = seat.querySelector(".mey-eye__tag--bottom");
    if (tag instanceof HTMLElement) {
      // The live tag's own box: its center and type, pair-shift included.
      const r = tag.getBoundingClientRect();
      left = r.left + r.width / 2 - rootRect.left;
      top = r.top - rootRect.top;
      // The tag's cqi type drops to ~4px on phones — floor the input so the
      // caret stays workable; the committed tag keeps the measured size.
      // The floor is 1rem: below 16px iOS zooms on focus (and stays zoomed).
      fontSize = `max(${getComputedStyle(tag).fontSize}, 1rem)`;
    } else {
      // Bare eye — hang the input under the eye-white rim, where a tag would.
      const r = seat.getBoundingClientRect();
      left = r.left + r.width / 2 - rootRect.left;
      top = r.bottom - rootRect.top - (TAG_ANCHOR_PCT / 100) * r.height;
      fontSize = "1rem";
    }
    setEditing(key);
    setDraft(row?.words[key] ?? "");
    setSpot({ left, top, fontSize });
  }

  async function commit() {
    const element = editing;
    if (!element || !row) return;
    justClosedRef.current = { element, at: Date.now() };
    setEditing(null);
    setSpot(null);
    const value = draft.trim();
    setDraft("");
    if (value === (row.words[element] ?? "")) return;
    await setMeyMandalaWord(row.id, element, value);
  }

  function cancelEdit() {
    justClosedRef.current = null;
    setEditing(null);
    setSpot(null);
    setDraft("");
  }

  function openTitleEditor() {
    if (!row || editingTitle) return;
    setSwapping(false);
    setSwapPick(null);
    setTitleDraft(row.title);
    setEditingTitle(true);
  }

  async function commitTitle() {
    if (!editingTitle || !row) return;
    setEditingTitle(false);
    await setMeyMandalaTitle(row.id, titleDraft);
  }

  function cancelTitleEditor() {
    setEditingTitle(false);
    setTitleDraft("");
  }

  /**
   * Every seat tap lands here. In swap mode the eyes never move and no
   * editor opens — the first tap picks an eye (it flashes), the second
   * exchanges the two words; tapping the picked eye again cancels.
   */
  async function handleSeat(element: MeyCoreElement) {
    const key = element as MeyGatewayElement; // axial seats are gateway eyes; "style" never seats
    if (!swapping) {
      openEditor(element);
      return;
    }
    if (!row || busy) return;
    if (swapPick === null) {
      setSwapPick(key);
      return;
    }
    if (swapPick === key) {
      setSwapPick(null);
      return;
    }
    const first = swapPick;
    setSwapPick(null);
    setSwapping(false);
    setBusy(true);
    try {
      await swapMeyMandalaWords(row.id, first, key);
    } finally {
      setBusy(false);
    }
  }

  function toggleSwap() {
    if (busy) return;
    cancelEdit();
    setSwapPick(null);
    setSwapping((v) => !v);
  }

  async function upgrade() {
    if (busy || !row || row.type === "way") return;
    setBusy(true);
    try {
      await upgradeMeyMandalaToWay(row.id);
    } finally {
      setBusy(false);
      setUpgrading(false);
    }
  }

  async function remove() {
    if (busy || !row) return;
    setBusy(true);
    try {
      await deleteMeyMandala(row.id);
      router.push("/enlighten/mandala");
    } finally {
      setBusy(false);
      setConfirming(false);
    }
  }

  if (row === undefined) {
    return (
      <section className="av-section-tight">
        <div className="av-container">
          <p className="av-body">Opening…</p>
        </div>
      </section>
    );
  }

  if (row === null) {
    return (
      <section className="av-section-tight">
        <div className="av-container grid gap-4">
          <p className="av-body">That mandala isn&apos;t here — it may have been deleted.</p>
          <Link className="av-link" href="/enlighten/mandala">
            Back to the shelf
          </Link>
        </div>
      </section>
    );
  }

  // Fit the whole group above the fold: the mandala's width caps at the
  // nav-, title- and dock-safe height through the box's own aspect. The
  // paddings, title row and FAB rail ride in --mandala-clear.
  const aspect = (
    row.type === "way" ? GATEWAY_UNITS.w / GATEWAY_UNITS.h : AXIAL_UNITS.w / AXIAL_UNITS.h
  ).toFixed(4);
  const mandalaWidth = `min(100%, calc((100dvh - var(--mandala-clear)) * ${aspect}))`;

  const tags = (element: MeyCoreElement) => {
    const key = element as MeyGatewayElement; // axial seats are gateway eyes; "style" never seats
    if (editing === key) return undefined; // the input takes the tag's place
    const word = row.words[key];
    if (!word) return undefined;
    return {
      bottomTag: (
        <MeyEyeTag element="sun" variant="solid" size="sm">
          {word}
        </MeyEyeTag>
      ),
    };
  };

  // The flashing eye — the open editor, or the picked swap eye.
  const flash = editing ?? swapPick;

  return (
    <>
      {/* The viewport lock marker belongs to the standalone page, not the
          embedded pane stage: on the shelf the embedded detail sits in the
          DOM (display:none on mobile), and its marker locked the whole
          shelf document — no scroller anywhere, so touch drags over the
          cards activated them instead of scrolling. */}
      <section
        data-mandala-page={embedded ? undefined : true}
        className={
          embedded
            ? "relative grid h-full w-full place-items-center overflow-hidden px-0 py-4 [--mandala-clear:7rem] select-none"
            : "relative grid h-[100dvh] w-full place-items-center overflow-hidden px-0 pt-16 pb-28 [--mandala-clear:15rem] select-none sm:px-8 sm:pt-44 sm:pb-6 sm:[--mandala-clear:17rem]"
        }
      >
        <div className="grid w-full justify-items-center gap-3 sm:gap-4">
          <h1 className="font-heading m-0 max-w-[28ch] text-balance text-center text-2xl leading-tight font-bold sm:text-3xl">
            {editingTitle ? (
              <input
                value={titleDraft}
                autoFocus
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={() => void commitTitle()}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void commitTitle();
                  } else if (e.key === "Escape") {
                    cancelTitleEditor();
                  }
                }}
                placeholder="Mandala name"
                aria-label="Mandala name"
                className="w-full bg-transparent text-center outline-none"
                style={{ font: "inherit", color: "inherit" }}
              />
            ) : (
              <button
                type="button"
                onClick={openTitleEditor}
                aria-label={`Rename ${row.title}`}
                title="Tap to rename"
                className="cursor-pointer bg-transparent text-inherit"
                style={{ font: "inherit" }}
              >
                {row.title}
              </button>
            )}
          </h1>
          {swapping && (
            <p className="av-kicker m-0" role="status">
              {swapPick ? "Now tap the other eye." : "Tap two eyes to swap their words."}
            </p>
          )}
          <div ref={wrapRef} className="relative" style={{ width: mandalaWidth }}>
            {row.type === "way" ? (
              <MeyGateway
                fluid
                label={`${row.title} — the way mandala`}
                tags={tags}
                onSeat={handleSeat}
              />
            ) : (
              <MeyAxial
                origin={row.type}
                fluid
                label={`${row.title} — the ${row.type} axial`}
                tags={tags}
                onSeat={handleSeat}
              />
            )}
            {editing && spot && (
              <MeyEyeTag
                element="sun"
                variant="solid"
                size="sm"
                style={{
                  position: "absolute",
                  left: `${spot.left}px`,
                  top: `${spot.top}px`,
                  transform: "translateX(-50%)",
                  fontSize: spot.fontSize,
                  zIndex: 20,
                }}
              >
                <input
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onBlur={() => void commit()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void commit();
                    }
                    if (e.key === "Escape") {
                      e.preventDefault();
                      cancelEdit();
                    }
                  }}
                  aria-label={`Word for the ${editing} eye`}
                  maxLength={24}
                  spellCheck
                  autoCorrect="on"
                  autoCapitalize="words"
                  autoComplete="off"
                  style={{
                    width: "6.5rem",
                    minWidth: "5.5rem",
                    border: "none",
                    margin: 0,
                    padding: 0,
                    background: "transparent",
                    color: "inherit",
                    font: "inherit",
                    letterSpacing: "inherit",
                    textTransform: "uppercase",
                    textAlign: "center",
                    outline: "none",
                    userSelect: "text",
                    WebkitUserSelect: "text",
                  }}
                />
              </MeyEyeTag>
            )}
            {flash && (
              <style>{`
                @keyframes mey-mandala-flash {
                  0%, 100% { opacity: 1; }
                  50% { opacity: 0.33; }
                }
                [data-gateway-seat="${flash}"] > .mey-eye,
                [data-axial-seat="${flash}"] > .mey-eye {
                  animation: mey-mandala-flash 1.11s ease-in-out infinite;
                }
                @media (prefers-reduced-motion: reduce) {
                  [data-gateway-seat="${flash}"] > .mey-eye,
                  [data-axial-seat="${flash}"] > .mey-eye {
                    animation: none;
                  }
                }
              `}</style>
            )}
          </div>
          {embedded && (
            <div className="hidden flex-wrap items-center justify-center gap-2 pt-2 sm:flex">
              {row.type !== "way" ? (
                <MeyActionButton element="sun" color="water" icon="arrowUp" label="Upgrade" text="Upgrade" size="sm" onClick={() => setUpgrading(true)} disabled={busy} />
              ) : null}
              <MeyActionButton element="sun" color="sun" icon="swap" label={swapping ? "Cancel" : "Swap"} text={swapping ? "Cancel" : "Swap"} size="sm" onClick={toggleSwap} disabled={busy} />
              <MeyActionButton element="sun" color="cross" icon="x" label="Delete" text="Delete" size="sm" onClick={() => setConfirming(true)} disabled={busy} />
            </div>
          )}
        </div>
      </section>
      {/* Mobile: the same actions ride the FAB rail (icon circles above
          the dock) instead of an inline row under the mandala. The
          sm:hidden wrapper keeps desktop on the inline pane row above;
          on the shelf's mobile list view the detail pane is display:none,
          so this rail hides with it and the shelf FAB stands alone. */}
      {embedded && (
        <div className="sm:hidden">
          <MeyFABSection
            element="sun"
            label="Mandala actions"
            items={[
              ...(row.type === "way"
                ? []
                : [
                    {
                      id: "upgrade",
                      label: "Upgrade",
                      icon: "arrowUp" as const,
                      color: "water" as const,
                      onClick: () => setUpgrading(true),
                      disabled: busy,
                    },
                  ]),
              {
                id: "swap",
                label: swapping ? "Cancel" : "Swap",
                icon: "swap",
                color: "sun" as const,
                onClick: toggleSwap,
                disabled: busy,
              },
              {
                id: "delete",
                label: "Delete",
                icon: "x",
                color: "cross",
                onClick: () => setConfirming(true),
                disabled: busy,
              },
            ]}
          />
        </div>
      )}
      {!embedded && (
        <MeyFABSection
          element="sun"
          items={[
          {
            id: "back",
            label: "Back",
            icon: "arrowLeft",
            color: "sun",
            href: "/enlighten/mandala",
          },
          ...(row.type === "way"
            ? []
            : [
                {
                  id: "upgrade",
                  label: "Upgrade",
                  icon: "arrowUp" as const,
                  color: "water" as const,
                  onClick: () => setUpgrading(true),
                  disabled: busy,
                },
              ]),
          {
            id: "swap",
            label: swapping ? "Cancel" : "Swap",
            icon: "swap",
            color: "sun" as const,
            onClick: toggleSwap,
            disabled: busy,
          },
          {
            id: "delete",
            label: "Delete",
            icon: "x",
            color: "cross",
            onClick: () => setConfirming(true),
            disabled: busy,
          },
          ]}
        />
      )}
      <MandalaUpgradeDialog
        mandala={row}
        open={upgrading}
        busy={busy}
        onClose={() => setUpgrading(false)}
        onConfirm={() => void upgrade()}
      />
      <MandalaDeleteDialog
        mandala={row}
        open={confirming}
        busy={busy}
        onClose={() => setConfirming(false)}
        onConfirm={() => void remove()}
      />
    </>
  );
}

const HEIGHT_STYLE = {
  ["--mey-master-detail-height"]: "calc(100dvh - var(--mey-wallpaper-inset, 0px))",
  ["--mey-master-detail-pad-top"]: "8.75rem",
  ["--mey-master-detail-max"]: "77.5rem",
} as CSSProperties;

/**
 * The mandala page: card list left + mandala stage right on desktop
 * (stage fits its pane, no scroll), detail-only on mobile with a back
 * button to the shelf. `embedded` renders just the stage for the
 * shelf's detail pane (actions inline on desktop, FAB rail on mobile).
 */
export default function MandalaDetailStage({ id, embedded }: { id: string; embedded?: boolean }) {
  const router = useRouter();
  if (embedded) return <MandalaDetailBody id={id} embedded />;

  return (
    /* The detail page owns the viewport lock (its panes scroll themselves
       on desktop; the stage fits on mobile) — the shelf page does not. */
    <section data-mandala-page className="av-section-tight" style={{ paddingTop: 0, paddingBottom: 0 }}>
      <div className="av-container relative z-20">
        <SeatSlugHeader
          title="Mandala"
          centerHref="/enlighten"
          eyes={[
            { element: "sky", label: "Enlighten", href: "/enlighten" },
            { element: "sky", label: "Mandala", href: "/enlighten/mandala" },
          ]}
          prev={{ label: "Journal", href: "/enlighten/journal" }}
          next={{ label: "Journal", href: "/enlighten/journal" }}
        />
      </div>
      <div className="mt-6 px-[clamp(1.15rem,4vw,3rem)] md:-mt-[116px]">
        <MeyMasterDetailLayout
          style={HEIGHT_STYLE}
          mobileView="detail"
          detailScroll={false}
          onBack={() => router.push("/enlighten/mandala")}
          backLabel="Mandala"
          listLabel="Mandalas"
          detailLabel="Mandala"
          list={
            <MandalaCardList
              selectedId={id}
              onSelect={(next) => router.replace(`/enlighten/mandala/${next}`)}
            />
          }
          detail={<MandalaDetailBody id={id} embedded />}
        />
      </div>
    </section>
  );
}
