"use client";

import { useMemo } from "react";
import { installChannelOrigins, type StoreEntryData } from "@/lib/store-data";
import { useCardInstallStates, useMeyInstallChannel } from "@/lib/useInstallChannel";
import { InstallButtons } from "./InstallButtons";

/**
 * DetailInstallPanel — the discovery page's install panel. Same
 * opener channel as the grid: outcomes from the target app land
 * here as live card state.
 */
export function DetailInstallPanel({ entry }: { entry: StoreEntryData }) {
  const { states, mark } = useCardInstallStates();
  const origins = useMemo(() => installChannelOrigins([entry]), [entry]);

  useMeyInstallChannel(origins, (app, outcome) => {
    if (app === entry.name) mark(entry.key, outcome);
  });

  return (
    <InstallButtons
      entry={entry}
      installState={states[entry.key] ?? null}
      onInstallStart={(key) => mark(key, "installing")}
    />
  );
}

export default DetailInstallPanel;
