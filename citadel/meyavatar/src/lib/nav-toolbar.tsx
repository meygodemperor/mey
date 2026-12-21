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
