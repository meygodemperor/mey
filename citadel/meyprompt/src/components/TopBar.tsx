"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MeyIcon } from "@meymatrix/ui";
import { getServerInfo, isLiveMode, loadServerSettings } from "@/lib/opencode";
import { CommandPalette } from "./CommandPalette";

interface OpenTab { id: string; title: string }

const TABS_KEY = "meyprompt.tabs.v1";

/** The thin tab bar above the app card (Home / Search / Automations icons,
 * open-session pills, +, connection status) — mirrors the reference. */
export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [tabs, setTabs] = useState<OpenTab[]>([]);
  const [live, setLive] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const persist = useCallback((next: OpenTab[]) => {
    setTabs(next);
    try { localStorage.setItem(TABS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(TABS_KEY);
      if (raw) setTabs(JSON.parse(raw) as OpenTab[]);
    } catch { /* ignore */ }
    const onOpen = (e: Event) => {
      const detail = (e as CustomEvent<OpenTab>).detail;
      if (!detail?.id) return;
      setTabs((prev) => {
        const next = [...prev.filter((t) => t.id !== detail.id), detail];
        try { localStorage.setItem(TABS_KEY, JSON.stringify(next)); } catch { /* ignore */ }
        return next;
      });
    };
    const onLive = () => setLive(isLiveMode());
    const onSettings = () => { void probe(); };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    window.addEventListener("meyprompt:open-tab", onOpen);
    window.addEventListener("meyprompt:live", onLive);
    window.addEventListener("meyprompt:settings", onSettings);
    window.addEventListener("keydown", onKey);
    onLive();
    return () => {
      window.removeEventListener("meyprompt:open-tab", onOpen);
      window.removeEventListener("meyprompt:live", onLive);
      window.removeEventListener("meyprompt:settings", onSettings);
      window.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const probe = async () => {
    try { await getServerInfo(); setLive(true); }
    catch { setLive(false); }
  };

  useEffect(() => {
    void probe();
    const t = setInterval(probe, 20_000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const closeTab = (id: string) => {
    const next = tabs.filter((t) => t.id !== id);
    persist(next);
    if (pathname === `/session/${id}`) router.push("/");
  };

  const currentId = pathname?.startsWith("/session/") ? pathname.slice("/session/".length).split("/")[0] : null;
  const endpointHost = (() => {
    const ep = loadServerSettings().endpoint;
    if (ep.startsWith("/")) return "MeyAI";
    try { return new URL(ep).host; } catch { return ep; }
  })();

  return (
    <>
      <div className="oc-topbar">
        <Link className="oc-topbar__icon" href="/" aria-label="Home" title="Home">
          <MeyIcon name="folder" size={15} />
        </Link>
        <button type="button" className="oc-topbar__icon" aria-label="Search sessions" title="Search (⌘K)" onClick={() => setPaletteOpen(true)}>
          <MeyIcon name="search" size={15} />
        </button>
        <Link className="oc-topbar__icon oc-topbar-hide-mobile" href="/automations" aria-label="Automations" title="Automations">
          <MeyIcon name="clock" size={15} />
        </Link>
        {tabs.map((t) => (
          <span key={t.id} className="oc-topbar__tab" data-active={t.id === currentId ? "true" : undefined}>
            <Link href={`/session/${t.id}`} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "inherit", textDecoration: "none", minWidth: 0 }}>
              <span className="oc-topbar__chip" aria-hidden="true">{(t.title || "?").trim().charAt(0).toUpperCase()}</span>
              <span className="oc-topbar__tab-label">{t.title}</span>
            </Link>
            <button type="button" className="oc-topbar__tab-close" aria-label={`Close ${t.title}`} onClick={() => closeTab(t.id)}>×</button>
          </span>
        ))}
        <Link className="oc-topbar__icon" href="/settings" aria-label="Settings" title="Settings">
          <MeyIcon name="gear" size={15} />
        </Link>
        <Link className="oc-topbar__icon" href="/session/new" aria-label="New session" title="New session">
          <MeyIcon name="plus" size={15} />
        </Link>
        <span className="oc-topbar__status" title={live ? `Connected to ${endpointHost}` : `Not connected — server at ${endpointHost} unreachable`}>
          <span className="oc-topbar__dot" data-live={live ? "true" : undefined} />
          <span className="oc-topbar__status-text">{live ? endpointHost : "Offline"}</span>
        </span>
      </div>
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
    </>
  );
}
