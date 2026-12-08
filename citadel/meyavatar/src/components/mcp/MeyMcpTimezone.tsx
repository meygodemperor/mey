/**
 * Fills the consent form with the browser's timezone — the server keeps it
 * on the token, so "today" on the board matches this device's 3am-shifted
 * day no matter where the MCP server runs.
 */
"use client";

import { useEffect } from "react";

export default function MeyMcpTimezone(): null {
  useEffect(() => {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    for (const input of document.querySelectorAll<HTMLInputElement>('input[name="timezone"]')) {
      input.value = timezone;
    }
  }, []);
  return null;
}
