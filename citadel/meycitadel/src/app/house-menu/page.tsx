import { MeyPageHeader } from "@meymatrix/ui";
import SeatTabs from "@/components/SeatTabs";
import HouseMenuGate from "@/components/HouseMenuGate";

export const metadata = {
  title: "House menu — members information",
  description:
    "Information for adult members about what the Cape Town sanctuary houses. Nothing is sold or supplied through MeyCitadel in v1.",
  alternates: { canonical: "/house-menu" },
};

export const dynamic = "force-dynamic";

const SECTION = "relative z-10 mx-auto max-w-[1200px] px-6 pb-16 pt-32";

export default function HouseMenuPage() {
  return (
    <section className={SECTION}>
      <SeatTabs />
      <MeyPageHeader
        align="left"
        kicker="Members area — 18+ information"
        title="In the house, stated plainly"
        description={
          <p>
            The founding copy says it in one line — cannabis is in the house. This page says the
            rest carefully: what that means, what it does not, and the house rules around it.
          </p>
        }
      />
      <div className="mt-10 max-w-4xl">
        <HouseMenuGate />
      </div>
    </section>
  );
}
