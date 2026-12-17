import { MeyCard, MeyTag } from "@meymatrix/ui";
import { formatDateShort } from "@/lib/format";
import { loadCitadel, SeatPage } from "@/components/SeatPlate";
import { AnnouncementForm, LinkForm } from "@/components/SeatForms";

export const dynamic = "force-dynamic";

/** Superium seat — the directory of other citadels, link requests
 * between homes, and the shared announcement board. Directory rows
 * are seeded demo citadels; links are requested, never assumed. */
export default async function SuperiumPage() {
  const data = await loadCitadel();

  return (
    <SeatPage
      data={data}
      eye="air"
      kicker="Superium directory"
      title="Other citadels, linked homes"
      description="Paradise Citadel does not stand alone: the Superium is the society of citadel homes. Request a link to a fellow citadel and share announcements on the common board."
    >
      <div className="grid gap-4 md:grid-cols-3">
        {data.citadels.map((c) => (
          <MeyCard key={c.id}>
            <p className="font-mono text-[0.7rem] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--mey-accent)" }}>
              {c.city}, {c.country}
            </p>
            <p className="mt-1 text-lg font-bold">{c.name}</p>
            <p className="text-sm opacity-70">Keeper: {c.keeperName}</p>
            <p className="mt-2 text-sm">{c.blurb}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <MeyTag variant={c.status === "linked" ? "default" : "secondary"}>
                {c.status === "linked" ? "linked home" : "directory listing"}
              </MeyTag>
              {c.myLinkStatus ? <MeyTag variant="outline">my link: {c.myLinkStatus}</MeyTag> : null}
            </div>
            <div className="mt-3">
              <LinkForm citadel={c} />
            </div>
          </MeyCard>
        ))}
        {data.citadels.length === 0 ? (
          <MeyCard>
            <p className="text-sm opacity-70">The directory is empty — no fellow citadels listed yet.</p>
          </MeyCard>
        ) : null}
      </div>

      <MeyCard>
        <h2 className="mb-3 text-lg font-bold">Share with the Superium</h2>
        <AnnouncementForm />
      </MeyCard>

      <MeyCard>
        <h2 className="mb-3 text-lg font-bold">Announcements board</h2>
        <ul className="flex flex-col gap-4">
          {data.announcements.map((a) => (
            <li key={a.id} className="border-b pb-3 last:border-b-0" style={{ borderColor: "var(--mey-line)" }}>
              <p className="font-bold">{a.title}</p>
              <p className="text-xs opacity-70">
                {a.sourceName} · {formatDateShort(a.createdAt)}
              </p>
              {a.body ? <p className="mt-1 text-sm">{a.body}</p> : null}
            </li>
          ))}
          {data.announcements.length === 0 ? <li className="text-sm opacity-70">No announcements yet.</li> : null}
        </ul>
      </MeyCard>
    </SeatPage>
  );
}
