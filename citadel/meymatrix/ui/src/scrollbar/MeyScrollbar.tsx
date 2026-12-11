"use client";

import { useEffect } from "react";
import "./scrollbar.css";

/**
 * MeyScrollbar — mount once in the app shell. Sets `data-mey-scrollbar`
 * on <html>; the stylesheet only applies under that attribute, so merely
 * importing the root barrel does not restyle every scrollbar in the app
 * (loop round 7: editor surfaces need native-thin bars).
 */
export function MeyScrollbar(): null {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.meyScrollbar = "";
    return () => {
      delete root.dataset.meyScrollbar;
    };
  }, []);
  return null;
}
