"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MeyQuickInput, type MeyQuickItem } from "@meymatrix/ui";
import { listSessions, type SessionInfo } from "@/lib/opencode";

/** ⌘K command palette over sessions + app destinations (MeyQuickInput). */
export function CommandPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [sessions, setSessions] = useState<SessionInfo[]>([]);

  useEffect(() => {
    let alive = true;
    listSessions({ limit: 30 })
      .then((rows) => { if (alive && rows.length) setSessions(rows); })
      .catch(() => { /* commands still work offline */ });
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { alive = false; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  const items: MeyQuickItem[] = [
    { id: "new", label: "New session", hint: "⌘N", section: "Commands" },
    { id: "home", label: "Home — all sessions", section: "Commands" },
    { id: "settings", label: "Settings", section: "Commands" },
    { id: "settings-providers", label: "Settings · Providers", section: "Commands" },
    { id: "settings-models", label: "Settings · Models", section: "Commands" },
    { id: "settings-server", label: "Settings · Server", section: "Commands" },
    { id: "automations", label: "Automations", section: "Commands" },
    ...sessions.map((s) => ({
      id: `session:${s.id}`,
      label: s.title || "New session",
      hint: s.location?.directory ?? "",
      section: "Sessions",
      keywords: `${s.title} ${s.id}`,
    })),
  ];

  const go = (id: string) => {
    onClose();
    if (id.startsWith("session:")) router.push(`/session/${id.slice("session:".length)}`);
    else if (id === "new") router.push("/session/new");
    else if (id === "home") router.push("/");
    else if (id === "automations") router.push("/automations");
    else if (id.startsWith("settings-")) router.push(`/settings?tab=${id.slice("settings-".length)}`);
    else router.push("/settings");
  };

  return (
    <div className="oc-palette-backdrop" onMouseDown={onClose} role="presentation">
      <div className="oc-palette" onMouseDown={(e) => e.stopPropagation()}>
        <MeyQuickInput items={items} placeholder="Search sessions and commands…" prefix=">" onSelect={go} onClose={onClose} label="Command palette" />
      </div>
    </div>
  );
}
