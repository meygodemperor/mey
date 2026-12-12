/**
 * Council consistency checker — findings only. It reads the user's own
 * bible rows and reports; it never fixes a row and never invents a fact.
 * Pure + shared: the route handler runs it server-side and regenerates
 * meymultiverse_findings; the client recomputes the same catalogue for
 * preflight/stale badges. Rule ids C1–C8 mirror the plan (§4 P14).
 */
import { calendarSortKey, computeComposer } from "./composer.ts";
import type {
  CalendarConfig,
  CharacterRow,
  EntryRow,
  EventRow,
  GrantRow,
  IssueRow,
  PlaceRow,
  PowerRow,
  RelationshipRow,
} from "./board-types";

export interface FindingDraft {
  rule: string;
  message: string;
  entity_id: string | null;
}

export interface CheckerData {
  pool: number;
  calendar: CalendarConfig | null;
  entries: EntryRow[];
  characters: CharacterRow[];
  powers: PowerRow[];
  grants: GrantRow[];
  relationships: RelationshipRow[];
  places: PlaceRow[];
  events: EventRow[];
  issues: IssueRow[];
}

const DEAD_RE = /\b(dead|deceased|killed|died|fallen)\b/i;

export function runChecker(data: CheckerData): FindingDraft[] {
  const findings: FindingDraft[] = [];
  const entryById = new Map(data.entries.map((e) => [e.id, e]));
  const nameOf = (id: string | null | undefined) =>
    id ? (entryById.get(id)?.title ?? "a missing entry") : "a missing entry";

  // C1 — overdrawn composer.
  for (const ch of data.characters) {
    const totals = computeComposer(
      data.pool,
      data.powers,
      data.grants.filter((g) => g.character_id === ch.id),
    );
    if (totals.overdrawn) {
      findings.push({
        rule: "C1",
        message: `${nameOf(ch.entry_id)} is ${totals.overage} PTS over pool (spent ${totals.spent} of ${totals.pool} PTS).`,
        entity_id: ch.id,
      });
    }
  }

  // C2 — dead hero acting in a later event.
  const eventKey = (ev: EventRow) =>
    calendarSortKey(data.calendar, ev.era_index, ev.month_index, ev.day);
  for (const ch of data.characters) {
    const flagged = DEAD_RE.test(ch.status_flag ?? "");
    const hasDeathDate = ch.died_era != null && ch.died_month != null && ch.died_day != null;
    if (!flagged && !hasDeathDate) continue;
    const deathKey = hasDeathDate
      ? calendarSortKey(data.calendar, ch.died_era ?? 0, ch.died_month ?? 0, ch.died_day ?? 1)
      : null;
    for (const ev of data.events) {
      if (ev.actor_entry_id !== ch.entry_id) continue;
      if (deathKey == null || eventKey(ev) > deathKey) {
        findings.push({
          rule: "C2",
          message: `${nameOf(ch.entry_id)} acts in “${nameOf(ev.entry_id)}” after their recorded death.`,
          entity_id: ev.id,
        });
      }
    }
    if (flagged && !hasDeathDate) {
      findings.push({
        rule: "C2",
        message: `${nameOf(ch.entry_id)} is marked dead but carries no death date on the calendar.`,
        entity_id: ch.id,
      });
    }
  }

  // C3 — event dated before the event it depends on.
  const eventById = new Map(data.events.map((e) => [e.id, e]));
  for (const ev of data.events) {
    if (!ev.depends_on_event_id) continue;
    const dep = eventById.get(ev.depends_on_event_id);
    if (!dep) {
      findings.push({
        rule: "C3",
        message: `“${nameOf(ev.entry_id)}” depends on a missing event.`,
        entity_id: ev.id,
      });
    } else if (eventKey(ev) < eventKey(dep)) {
      findings.push({
        rule: "C3",
        message: `“${nameOf(ev.entry_id)}” is dated before “${nameOf(dep.entry_id)}”, the event it depends on.`,
        entity_id: ev.id,
      });
    }
  }

  // C4 — duplicate entry names (case/space-insensitive).
  {
    const groups = new Map<string, EntryRow[]>();
    for (const e of data.entries) {
      const k = e.title.trim().toLowerCase();
      if (!k) continue;
      const arr = groups.get(k) ?? [];
      arr.push(e);
      groups.set(k, arr);
    }
    for (const arr of groups.values()) {
      if (arr.length > 1) {
        findings.push({
          rule: "C4",
          message: `“${arr[0].title}” is used by ${arr.length} entries — the bible cannot tell them apart.`,
          entity_id: arr[0].id,
        });
      }
    }
  }

  // C5 — orphan relationships (an endpoint was deleted → set null).
  for (const rel of data.relationships) {
    if (!rel.from_entry_id || !rel.to_entry_id) {
      const from = rel.from_entry_id ? nameOf(rel.from_entry_id) : "a deleted entry";
      const to = rel.to_entry_id ? nameOf(rel.to_entry_id) : "a deleted entry";
      findings.push({
        rule: "C5",
        message: `Relationship “${rel.label}” (${from} → ${to}) points at a missing entry.`,
        entity_id: rel.id,
      });
    }
  }

  // C6 — double-booked: one actor, two events, one calendar day.
  {
    const groups = new Map<string, EventRow[]>();
    for (const ev of data.events) {
      if (!ev.actor_entry_id) continue;
      const k = `${ev.actor_entry_id}|${ev.era_index}|${ev.month_index}|${ev.day}`;
      const arr = groups.get(k) ?? [];
      arr.push(ev);
      groups.set(k, arr);
    }
    for (const arr of groups.values()) {
      if (arr.length > 1) {
        findings.push({
          rule: "C6",
          message: `${nameOf(arr[0].actor_entry_id)} is committed twice on the same day (“${nameOf(arr[0].entry_id)}” and “${nameOf(arr[1].entry_id)}”).`,
          entity_id: arr[0].id,
        });
      }
    }
  }

  // C7 — empty required bible fields.
  for (const e of data.entries) {
    if (!e.body.trim()) {
      findings.push({
        rule: "C7",
        message: `“${e.title}” has no notes — an empty bible page.`,
        entity_id: e.id,
      });
    }
  }
  const placeByEntry = new Map(data.places.map((p) => [p.entry_id, p]));
  for (const e of data.entries) {
    if (e.kind !== "place") continue;
    const place = placeByEntry.get(e.id);
    if (!place) {
      findings.push({
        rule: "C7",
        message: `“${e.title}” is a place with no Haven pin.`,
        entity_id: e.id,
      });
    } else if (!place.plane_id) {
      findings.push({
        rule: "C7",
        message: `“${e.title}” is on no plane — pin it in the Haven seat.`,
        entity_id: e.id,
      });
    }
  }
  for (const p of data.powers) {
    if (!Array.isArray(p.tiers) || p.tiers.length === 0) {
      findings.push({
        rule: "C7",
        message: `Power “${p.name}” has no tiers — heroes cannot buy toward it.`,
        entity_id: p.id,
      });
    }
  }

  // C8 — issue spine gaps.
  for (const issue of data.issues) {
    const spine = Array.isArray(issue.spine) ? issue.spine : [];
    spine.forEach((entryId, i) => {
      if (!entryById.has(entryId)) {
        findings.push({
          rule: "C8",
          message: `Issue “${issue.title}” page ${i + 1} points at nothing.`,
          entity_id: issue.id,
        });
      }
    });
  }

  findings.sort((a, b) => a.rule.localeCompare(b.rule) || a.message.localeCompare(b.message));
  return findings;
}
