import { MeyButton, MeyEye } from "@meymatrix/ui";
import { SITE } from "@/lib/site";
import { PlateLabel } from "@/components/Plate";

export default function Home() {
  return (
    <div className="mm-page">
      <section className="mm-plate mm-ruled" style={{ textAlign: "center", paddingTop: "2.5rem", paddingBottom: "2.5rem" }}>
        <div style={{ display: "flex", justifyContent: "center" }}>
          <MeyEye element="orbit" size={210} emblem crop />
        </div>
        <p className="mm-plate-label" style={{ justifyContent: "center", marginTop: "1.25rem" }}>
          <span>Plate I · The Instrument</span>
        </p>
        <h1 className="mm-seat-title" style={{ fontSize: "clamp(2.2rem, 7vw, 4rem)" }}>{SITE.name}</h1>
        <p className="mm-name" style={{ fontSize: "clamp(1.15rem, 3vw, 1.6rem)", margin: "0.8rem auto 0", maxWidth: "38rem" }}>
          {SITE.tagline} Your powers, your calendar, your bible — plotted on one brass-ruled chart.
        </p>
        <p className="mm-muted" style={{ maxWidth: "42rem", margin: "0.9rem auto 0" }}>
          Build a hero in the studio and buy ranks from a power menu you wrote yourself.
          File everyone and everything in one bible, keep it honest with the Council checker,
          then print finished heroes as engraved orbital cards.
        </p>
        <div className="mm-actions" style={{ justifyContent: "center", marginTop: "1.4rem" }}>
          <MeyButton href="/login">Sign in</MeyButton>
          <MeyButton variant="outline" href="/signup">Name my workspace</MeyButton>
        </div>
        <p className="mm-muted" style={{ marginTop: "1rem", fontSize: "0.92rem" }}>
          First look? Sign in as <strong>The Keeper (demo)</strong> on the login page — the Starter Chart
          workspace is populated so every seat renders alive. It is the demo seat&rsquo;s own chart:
          rename it or delete it.
        </p>
      </section>

      <section className="mm-plate">
        <PlateLabel folio="Plate II">The loop</PlateLabel>
        <div className="mm-form-grid cols-3">
          <div>
            <h3 className="mm-name" style={{ margin: "0 0 .35rem" }}>Plot</h3>
            <p className="mm-muted" style={{ margin: 0 }}>
              In the Hero seat, give a hero a points pool once. In the Academy you write the power
              menu — every tier, every cost. Buying a tier spends from the pool; the totals work
              themselves out, and overspending is stopped with the exact overage.
            </p>
          </div>
          <div>
            <h3 className="mm-name" style={{ margin: "0 0 .35rem" }}>File</h3>
            <p className="mm-muted" style={{ margin: 0 }}>
              Heroes, places, factions, artefacts and events land in one bible — relationships
              drawn between them, dates on a calendar of eras and months you define yourself.
            </p>
          </div>
          <div>
            <h3 className="mm-name" style={{ margin: "0 0 .35rem" }}>Check, then print</h3>
            <p className="mm-muted" style={{ margin: 0 }}>
              The Council checker reads your bible and only reports: overdrawn heroes, the dead
              appearing later, duplicate names, events out of order. Fix the rows, re-run, and the
              list empties. Finished heroes become orbital cards and issuable PDFs in the Sword seat.
            </p>
          </div>
        </div>
      </section>

      <section className="mm-plate">
        <PlateLabel folio="Plate III">Offline, plainly</PlateLabel>
        <p style={{ margin: 0 }}>
          MeyMultiverse works offline from your phone: what you write saves on the device first and
          syncs when you are back. If two people edit the same entry, the edit that syncs last wins
          for that row — there is no field-by-field merge.
        </p>
        <p className="mm-muted" style={{ marginBottom: 0 }}>
          Sign in with email or Google. Nothing in your workspace is visible to anyone outside it:
          owners edit everything, editors create, viewers read and export.
        </p>
      </section>
    </div>
  );
}
