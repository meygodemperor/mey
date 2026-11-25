"use client";

import { useEffect, useState } from "react";
import { FESTIVAL } from "@/lib/festival";

/**
 * The visitor's own clock. This has to run in the browser — a server-rendered
 * "where you are" is really "where the build machine is". Until mount (and
 * therefore in the static HTML) it states the venue's own zone, which is
 * always true.
 */
export default function LocalTime() {
  const [label, setLabel] = useState("All times SAST (UTC+2)");

  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone === FESTIVAL.tz) return;
    const fmt = new Intl.DateTimeFormat("en-ZA", {
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    });
    setLabel(`That is ${fmt.format(new Date(FESTIVAL.start))} where you are`);
  }, []);

  return (
    <p className="m-0 text-[0.76rem] text-av-ink-faint" suppressHydrationWarning>
      {label}
    </p>
  );
}
