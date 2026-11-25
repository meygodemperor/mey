import {
  CardGrid,
  FestivalDivider,
  FestivalPanel,
  HypeRow,
} from "@meygod/core";
import { COOKIE_BACK } from "./cookie";

/**
 * CookieBack — mirrors FestivalClient's panel stack:
 * ledger (WhereWhen right-column typography) + CardGrid 2×2 + HypeRow.
 * Same components as /festival, only the copy is cookie info.
 */
export default function CookieBack() {
  return (
    <FestivalPanel>
      <div className="text-center sm:text-right sm:border-l sm:border-dashed sm:pl-12 justify-self-end w-full">
        <h2 className="section-title" style={{ fontSize: "1.875rem", letterSpacing: "0.08em" }}>
          {COOKIE_BACK.ledgerTitle}
        </h2>
        <div
          className="mt-4 text-sm sm:text-base tracking-[0.2em]"
          style={{
            fontFamily: "var(--font-heading)",
            color: "var(--color-accent)",
            textShadow: "0 0 16px rgba(255,6,6,0.4)",
          }}
        >
          66MG CBD PER COOKIE
        </div>
        <div className="mt-1 text-base sm:text-lg text-text font-medium">
          ~120G NET
        </div>
        <div className="text-sm text-text-muted">Batch ___ · Baked ___</div>
        <div className="mt-4 text-[10px] uppercase tracking-[0.35em] text-text-muted">
          Best within
        </div>
        <div
          className="mt-0.5 text-4xl sm:text-5xl font-bold leading-none"
          style={{
            fontFamily: "var(--font-heading)",
            color: "var(--color-text)",
            textShadow: "0 0 20px rgba(255,6,6,0.6), 0 0 50px rgba(255,6,6,0.3)",
          }}
        >
          30 DAYS
        </div>
        <p className="mt-4 text-xs sm:text-sm text-text-muted italic leading-relaxed">
          Sealed. Store in a cool dry place.
        </p>
      </div>

      <FestivalDivider />

      <div>
        <h2 className="section-title text-center">What&apos;s inside</h2>
        <p className="section-subtitle">
          Ingredients, allergens, how to enjoy, warning.
        </p>
        <CardGrid cards={[...COOKIE_BACK.grid]} cols={2} />
      </div>

      <FestivalDivider />

      <HypeRow
        title={<>What is MeyGOD?</>}
        body={<p className="text-text-muted text-sm sm:text-base leading-relaxed">{COOKIE_BACK.hypeBody}</p>}
        buttons={[
          { label: "Read the Creed", href: "https://meygod.com/creed" },
          { label: "meygod.com", href: "https://meygod.com" },
        ]}
      />
    </FestivalPanel>
  );
}
