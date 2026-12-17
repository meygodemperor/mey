"use client";

import { useEffect } from "react";

/**
 * Deep links: a `#<id>` hash should land on that element in ONE navigate.
 * Servers render the page top-down and the browser's native anchor scroll
 * races the (long) page render, so on mount we scroll the hashed element
 * into view ourselves. Mount once in the app shell (template AppShell
 * does) instead of hand-rolling `scrollIntoView()` per page.
 */
export function MeyHashScroll() {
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
