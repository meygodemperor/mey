import type { Metadata } from "next";
import { MeyPageHeader } from "@meymatrix/ui";
import { getAllProfiles, getCatalogue, getMaterials, getOrdersBoard } from "@/lib/server-data";
import { sessionProfile } from "@/lib/session";
import { FactoryTabs } from "@/components/seat/FactoryTabs";
import OrdersBoard from "@/components/factory/OrdersBoard";

export const metadata: Metadata = {
  title: "Workshop",
  description: "The MeyFoundry workshop queue — fabrication orders from design to delivery, with the materials ledger moving underneath.",
  alternates: { canonical: "/orders" },
  robots: { index: false, follow: true },
};

export default async function OrdersPage() {
  const session = await sessionProfile();
  const [orders, materials, profiles, items] = await Promise.all([
    getOrdersBoard(),
    getMaterials(),
    getAllProfiles(),
    getCatalogue(),
  ]);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 pb-14 pt-16 sm:pt-40">
      <FactoryTabs />
      <MeyPageHeader
        eye="fire"
        kicker="fire · workshop queue"
        title="Fabrication Orders"
        description={
          <p>
            Design → materials reserved → in the forge → quality check → delivered. Every flip is
            stamped with who signed it, and the ledger moves in the same transaction — stock
            numbers on this board always derive from the ledger.
          </p>
        }
      />
      <OrdersBoard
        orders={orders}
        materials={materials}
        profiles={profiles}
        items={items}
        myProfileId={session?.profile.id ?? ""}
        myRole={session?.profile.role ?? "hero"}
      />
    </main>
  );
}
