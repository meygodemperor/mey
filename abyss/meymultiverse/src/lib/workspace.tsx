/**
 * Workspace context — the signed-in user, their accepted memberships,
 * and the active workspace (persisted per device). Pages read bible
 * rows from the synced mirrors filtered by the active workspace; this
 * provider only decides which workspace and what the caller's role is.
 * On sign-in it accepts any pending invite matched by email, then kicks
 * a flush so mirrors converge. On account switch every mirror snapshot
 * is dropped before the new account's rows can paint.
 */
"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import { resetMeyStoreCache } from "@meymatrix/pwa/sync";
import { getBrowserClient } from "@meymatrix/supabase/client";
import type { MemberRole, WorkspaceRow } from "./board-types";
import { membershipsStore, workspacesStore, kickFlush } from "./stores";
import { ROLE_RANK } from "./board-types";

export interface WorkspaceCtx {
  userId: string | null;
  email: string | null;
  ready: boolean;
  workspaces: WorkspaceRow[];
  active: WorkspaceRow | null;
  activeId: string | null;
  role: MemberRole | null;
  canEdit: boolean;
  isOwner: boolean;
  setActive: (id: string) => void;
}

const Ctx = createContext<WorkspaceCtx>({
  userId: null, email: null, ready: false, workspaces: [], active: null,
  activeId: null, role: null, canEdit: false, isOwner: false, setActive: () => {},
});

export function useWorkspace(): WorkspaceCtx {
  return useContext(Ctx);
}

const LS_KEY = "meymultiverse:active-workspace";

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [storedId, setStoredId] = useState<string | null>(null);
  const lastUserRef = useRef<string | null>(null);
  const acceptedRef = useRef<string | null>(null);

  const wsRows = useMeyStoreRows(workspacesStore);
  const msRows = useMeyStoreRows(membershipsStore);

  useEffect(() => {
    try {
      setStoredId(window.localStorage.getItem(LS_KEY));
    } catch {
      /* private mode */
    }
    const client = getBrowserClient();
    let mounted = true;
    void client.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      setUserId(data.user?.id ?? null);
      setEmail(data.user?.email ?? null);
      setAuthReady(true);
    });
    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null;
      // Account switch: never let the previous account's canon paint.
      if (lastUserRef.current && uid !== lastUserRef.current) {
        resetMeyStoreCache();
        acceptedRef.current = null;
      }
      lastUserRef.current = uid;
      setUserId(uid);
      setEmail(session?.user?.email ?? null);
      setAuthReady(true);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Accept pending invites for this email once per sign-in, then converge.
  useEffect(() => {
    if (!userId || acceptedRef.current === userId) return;
    acceptedRef.current = userId;
    void fetch("/api/memberships", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ accept: true }),
      credentials: "same-origin",
    }).then(() => kickFlush()).catch(() => {});
  }, [userId]);

  const value = useMemo<WorkspaceCtx>(() => {
    const myMs = (msRows ?? []).filter((m) => m.user_id === userId && m.accepted);
    const myWsIds = new Set(myMs.map((m) => m.workspace_id));
    // Until memberships mirror in, fall back to any mirrored workspace row
    // the user can see (RLS already scopes the pull to their memberships).
    const all = wsRows ?? [];
    const mine = myMs.length ? all.filter((w) => myWsIds.has(w.id)) : all;
    const active = mine.find((w) => w.id === storedId) ?? mine[0] ?? null;
    const role = active ? ((myMs.find((m) => m.workspace_id === active.id)?.role ?? null) as MemberRole | null) : null;
    return {
      userId,
      email,
      ready: authReady && wsRows !== null && msRows !== null,
      workspaces: mine,
      active,
      activeId: active?.id ?? null,
      role,
      canEdit: role != null && ROLE_RANK[role] >= ROLE_RANK.editor,
      isOwner: role === "owner",
      setActive: (id: string) => {
        setStoredId(id);
        try {
          window.localStorage.setItem(LS_KEY, id);
        } catch {
          /* ignore */
        }
      },
    };
  }, [authReady, email, msRows, storedId, userId, wsRows]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
