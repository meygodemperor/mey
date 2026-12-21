/**
 * NavToolbarActions — renders a page's action buttons into the V2 nav
 * toolbar's side slot (AvatarNavV2) instead of a floating FAB section.
 * Portals into the slot element when the V2 nav is mounted; falls back
 * to inline flow otherwise so actions never vanish under the old nav.
 */
"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export default function NavToolbarActions({ children, side = "left", invertMobile = false }: { children: ReactNode; side?: "left" | "right"; invertMobile?: boolean }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639.5px)");
    const sync = () => setMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const effectiveSide = invertMobile && mobile ? (side === "left" ? "right" : "left") : side;

  useEffect(() => {
    setTarget(document.querySelector<HTMLElement>(`[data-avatar-nav-toolbar-slot="${effectiveSide}"]`));
  }, [effectiveSide]);

  if (!target) return <>{children}</>;
  return createPortal(children, target);
}

/**
 * MasterDetailToolbarActions — the shared toolbar integration for
 * MeyMasterDetailLayout pages (journal, mandala, …). The layout is one
 * screen on desktop (>=768px, the layout's own breakpoint) and two
 * separate screens on mobile, so placement follows the layout, not the
 * page:
 *
 * - mode "page" (standalone master-detail page, detail pane):
 *   mobile shows the detail view alone — `mobileBack` left, `actions`
 *   right. Desktop shares one toolbar — `desktopNew` left (the
 *   collection's create action), `actions` right.
 * - mode "pane" (detail pane embedded in a shelf master-detail):
 *   desktop shares the shelf's toolbar — `actions` right (the shelf
 *   page owns the create action). Mobile hides the pane — nothing.
 *
 * Pane bodies own their action state (busy, dialogs); this component
 * only decides where those nodes land per layout mode.
 */
export function MasterDetailToolbarActions({
  mode,
  mobileBack,
  desktopNew,
  actions,
}: {
  mode: "page" | "pane";
  mobileBack?: ReactNode;
  desktopNew?: ReactNode;
  actions: ReactNode;
}) {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767.98px)");
    const sync = () => setMobile(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  if (mode === "pane") {
    if (mobile) return null;
    return <NavToolbarActions side="right">{actions}</NavToolbarActions>;
  }
  return (
    <>
      {mobile ? (
        mobileBack ? <NavToolbarActions side="left">{mobileBack}</NavToolbarActions> : null
      ) : desktopNew ? (
        <NavToolbarActions side="left">{desktopNew}</NavToolbarActions>
      ) : null}
      <NavToolbarActions side="right">{actions}</NavToolbarActions>
    </>
  );
}
