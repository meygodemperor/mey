/**
 * useBible — every mirrored row for the active workspace, filtered once,
 * plus the derived composer/calendar helpers pages share. UI truth is
 * IndexedDB; these rows are the mirrors (null while loading).
 */
"use client";

import { useMemo } from "react";
import { useMeyStoreRows } from "@meymatrix/pwa/react";
import type { CalendarConfig } from "./board-types";
import { computeComposer, type ComposerTotals } from "./composer";
import { useWorkspace } from "./workspace";
import {
  calendarStore, charactersStore, entriesStore, eventsStore, grantsStore, issuesStore,
  planesStore, placesStore, powersStore, relationshipsStore,
} from "./stores";

export const EMPTY_CALENDAR: CalendarConfig = { eras: [], today: { era: 0, month: 0, day: 1 } };

export function useBible() {
  const ws = useWorkspace();
  const wid = ws.activeId;
  const entries = useMeyStoreRows(entriesStore);
  const characters = useMeyStoreRows(charactersStore);
  const powers = useMeyStoreRows(powersStore);
  const grants = useMeyStoreRows(grantsStore);
  const relationships = useMeyStoreRows(relationshipsStore);
  const planes = useMeyStoreRows(planesStore);
  const places = useMeyStoreRows(placesStore);
  const calendarRows = useMeyStoreRows(calendarStore);
  const events = useMeyStoreRows(eventsStore);
  const issues = useMeyStoreRows(issuesStore);

  return useMemo(() => {
    const loading = [entries, characters, powers, grants, relationships, planes, places, calendarRows, events, issues].some((r) => r === null);
    const inWs = <T extends { workspace_id: string }>(rows: T[] | null) =>
      (rows ?? []).filter((r) => !wid || r.workspace_id === wid);
    const myEntries = inWs(entries);
    const myCharacters = inWs(characters);
    const myPowers = inWs(powers);
    const myGrants = inWs(grants);
    const calendarRow = inWs(calendarRows)[0] ?? null;
    const calendar: CalendarConfig = calendarRow?.config ?? EMPTY_CALENDAR;
    const entryById = new Map(myEntries.map((e) => [e.id, e]));
    const characterByEntry = new Map(myCharacters.map((c) => [c.entry_id, c]));
    const pool = ws.active?.points_pool ?? 100;

    const totalsFor = (characterId: string): ComposerTotals =>
      computeComposer(pool, myPowers, myGrants.filter((g) => g.character_id === characterId));

    return {
      ready: ws.ready && !loading,
      loading,
      workspace: ws.active,
      workspaceId: wid,
      role: ws.role,
      canEdit: ws.canEdit,
      isOwner: ws.isOwner,
      userId: ws.userId,
      email: ws.email,
      setActiveWorkspace: ws.setActive,
      workspaces: ws.workspaces,
      entries: myEntries,
      characters: myCharacters,
      powers: myPowers,
      grants: myGrants,
      relationships: inWs(relationships),
      planes: inWs(planes),
      places: inWs(places),
      events: inWs(events),
      issues: inWs(issues),
      calendarRow,
      calendar,
      pool,
      entryById,
      characterByEntry,
      totalsFor,
      grantsFor: (characterId: string) => myGrants.filter((g) => g.character_id === characterId),
    };
  }, [characters, calendarRows, entries, events, grants, issues, planes, places, powers, relationships, wid, ws]);
}

export type Bible = ReturnType<typeof useBible>;
