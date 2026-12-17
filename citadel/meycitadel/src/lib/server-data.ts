import { createServerSupabaseClient } from "@meymatrix/supabase/server";
import { myProfile } from "./session";
import type {
  AnnouncementRow,
  AnnouncementView,
  BookingRow,
  BookingView,
  EnrolmentRow,
  EnrolmentView,
  JournalRow,
  LedgerRow,
  LedgerView,
  MembershipRow,
  ProfileRow,
  ProgrammeItemRow,
  ProgrammeRow,
  ProgrammeView,
  RoomRow,
  RotaRow,
  RotaView,
  SanctuaryRow,
  TaskRow,
  TaskView,
} from "./board-types";

/**
 * Server data layer — every read behind the pages. Membership tiers
 * derive from stays (meycitadel_memberships view); practice progress
 * derives from completions, never a stored counter. The house board
 * (bookings, rota, tasks) is keeper-wide; a guest reads their own rows.
 */

type Client = Awaited<ReturnType<typeof createServerSupabaseClient>>;

async function client(): Promise<Client> {
  return createServerSupabaseClient();
}

export async function getProfiles(): Promise<Map<string, ProfileRow>> {
  const sb = await client();
  const { data } = await sb.from("meycitadel_profiles").select("*");
  return new Map(((data ?? []) as ProfileRow[]).map((p) => [p.id, p]));
}

export async function getSanctuary(): Promise<SanctuaryRow | null> {
  const sb = await client();
  const { data } = await sb
    .from("meycitadel_sanctuaries")
    .select("*")
    .order("created_at")
    .limit(1)
    .maybeSingle();
  return (data as SanctuaryRow | null) ?? null;
}

export async function getRooms(): Promise<RoomRow[]> {
  const sb = await client();
  const { data } = await sb.from("meycitadel_rooms").select("*").order("sort");
  return (data ?? []) as RoomRow[];
}

export async function getBookings(): Promise<BookingView[]> {
  const sb = await client();
  const me = await myProfile();
  let query = sb.from("meycitadel_bookings").select("*").order("check_in");
  if (me && me.kind !== "keeper") query = query.eq("profile_id", me.id);
  const [{ data }, profiles, rooms] = await Promise.all([query, getProfiles(), getRooms()]);
  const roomMap = new Map(rooms.map((r) => [r.id, r]));
  return ((data ?? []) as BookingRow[])
    .filter((b) => profiles.has(b.profile_id) && roomMap.has(b.room_id))
    .map((b) => ({
      ...b,
      guest: profiles.get(b.profile_id) as ProfileRow,
      room: roomMap.get(b.room_id) as RoomRow,
    }));
}

export async function getProgrammes(): Promise<ProgrammeView[]> {
  const sb = await client();
  const [{ data: programmes }, { data: items }] = await Promise.all([
    sb.from("meycitadel_programmes").select("*").order("title"),
    sb
      .from("meycitadel_programme_items")
      .select("*")
      .order("day_offset")
      .order("starts_minutes"),
  ]);
  const itemRows = (items ?? []) as ProgrammeItemRow[];
  return ((programmes ?? []) as ProgrammeRow[]).map((p) => ({
    ...p,
    items: itemRows.filter((i) => i.programme_id === p.id),
  }));
}

export async function getMyEnrolments(): Promise<EnrolmentView[]> {
  const me = await myProfile();
  if (!me) return [];
  const sb = await client();
  const [{ data: enrolments }, { data: completions }, programmes] = await Promise.all([
    sb.from("meycitadel_enrolments").select("*").eq("profile_id", me.id),
    sb.from("meycitadel_practice_completions").select("*"),
    getProgrammes(),
  ]);
  const programmeMap = new Map(programmes.map((p) => [p.id, p]));
  const doneByEnrolment = new Map<string, string[]>();
  for (const c of (completions ?? []) as Array<{ enrolment_id: string; item_id: string }>) {
    const list = doneByEnrolment.get(c.enrolment_id) ?? [];
    list.push(c.item_id);
    doneByEnrolment.set(c.enrolment_id, list);
  }
  return ((enrolments ?? []) as EnrolmentRow[])
    .filter((e) => programmeMap.has(e.programme_id))
    .map((e) => {
      const programme = programmeMap.get(e.programme_id) as ProgrammeView;
      const doneItemIds = doneByEnrolment.get(e.id) ?? [];
      return {
        ...e,
        programme,
        doneItemIds,
        doneCount: doneItemIds.length,
        totalCount: programme.items.length,
      };
    });
}

export async function getMyJournal(): Promise<JournalRow[]> {
  const me = await myProfile();
  if (!me) return [];
  const sb = await client();
  const { data } = await sb
    .from("meycitadel_journal_entries")
    .select("*")
    .eq("profile_id", me.id)
    .order("entry_on", { ascending: false })
    .order("created_at", { ascending: false });
  return (data ?? []) as JournalRow[];
}

export async function getAnnouncements(): Promise<AnnouncementView[]> {
  const sb = await client();
  const [{ data }, profiles] = await Promise.all([
    sb
      .from("meycitadel_announcements")
      .select("*")
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false }),
    getProfiles(),
  ]);
  return ((data ?? []) as AnnouncementRow[]).map((a) => ({
    ...a,
    author: a.author_id ? profiles.get(a.author_id) ?? null : null,
  }));
}

export async function getRota(): Promise<RotaView[]> {
  const sb = await client();
  const [{ data }, profiles] = await Promise.all([
    sb.from("meycitadel_rota_shifts").select("*").order("shift_on").order("starts_minutes"),
    getProfiles(),
  ]);
  return ((data ?? []) as RotaRow[])
    .filter((r) => profiles.has(r.profile_id))
    .map((r) => ({ ...r, person: profiles.get(r.profile_id) as ProfileRow }));
}

export async function getTasks(): Promise<TaskView[]> {
  const sb = await client();
  const [{ data }, profiles, rooms] = await Promise.all([
    sb.from("meycitadel_housekeeping_tasks").select("*").order("task_on"),
    getProfiles(),
    getRooms(),
  ]);
  const roomMap = new Map(rooms.map((r) => [r.id, r]));
  return ((data ?? []) as TaskRow[])
    .filter((t) => roomMap.has(t.room_id))
    .map((t) => ({
      ...t,
      room: roomMap.get(t.room_id) as RoomRow,
      assignee: t.assignee_id ? profiles.get(t.assignee_id) ?? null : null,
    }));
}

export async function getMemberships(): Promise<MembershipRow[]> {
  const me = await myProfile();
  const sb = await client();
  let query = sb.from("meycitadel_memberships").select("*").order("nights", { ascending: false });
  if (me && me.kind !== "keeper") query = query.eq("profile_id", me.id);
  const { data } = await query;
  return (data ?? []) as MembershipRow[];
}

export async function getMyMembership(): Promise<MembershipRow | null> {
  const me = await myProfile();
  if (!me) return null;
  const all = await getMemberships();
  return all.find((m) => m.profile_id === me.id) ?? null;
}

export async function getLedger(): Promise<LedgerView[]> {
  const me = await myProfile();
  const sb = await client();
  let query = sb
    .from("meycitadel_ledger_entries")
    .select("*")
    .order("created_at", { ascending: false });
  if (me && me.kind !== "keeper") query = query.eq("profile_id", me.id);
  const [{ data }, profiles] = await Promise.all([query, getProfiles()]);
  return ((data ?? []) as LedgerRow[]).map((l) => ({
    ...l,
    person: l.profile_id ? profiles.get(l.profile_id) ?? null : null,
  }));
}
