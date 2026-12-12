"use client";

import { useEffect } from "react";

/**
 * Theme-check deep links: a `#<fixture-slug>` hash should land on that
 * fixture in ONE navigate. Servers render the page top-down and the
 * browser's native anchor scroll races the (long) fixture render, so
 * on mount we scroll the hashed fixture into view ourselves.
 */
export function HashScroll() {
  useEffect(() => {
    const raw = window.location.hash;
    if (!raw || raw.length < 2) return;
    let id = raw.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      /* keep the raw hash */
    }
    document.getElementById(id)?.scrollIntoView();
  }, []);
  return null;
}
