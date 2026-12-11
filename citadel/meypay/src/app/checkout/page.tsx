import { MeyPageHeader } from "@meymatrix/ui";
import { getMerchants } from "@/lib/data";
import CheckoutForm from "@/components/CheckoutForm";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const merchants = await getMerchants();
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 pb-20 sm:px-6">
      <MeyPageHeader
        kicker="Simulator"
        title="Checkout simulator"
        description={
          <p>
            Pick a scripted test card, watch the idempotency key, then retry with the same key — MeyPay returns
            the same payment and never charges twice. That replay banner is the whole point.
          </p>
        }
        eye="coin"
      />
      <CheckoutForm merchants={merchants} />
    </div>
  );
}
