import { MeyGateway, MeyQR, MeyWordmark, type MeyCoreElement } from "@meymatrix/ui";
import { SITE } from "@gateway/lib/site";
import { FUND_TOTAL } from "@gateway/lib/enterprises";
import { Foot, Head, QrEye, Sheet, money } from "./parts";

/** The campaign's PayPal destination — same account as the site, but Rand.
 * Kept short (no `item_name`) so the code stays at 53 modules and scans
 * cleanly at 34 mm. */
const PAYPAL_URL =
  "https://www.paypal.com/cgi-bin/webscr?cmd=_donations&business=willmeyburgh%40gmail.com&currency_code=ZAR";

function CoverQr({
  url,
  element,
  caption,
}: {
  url: string;
  element: MeyCoreElement;
  caption: string;
}) {
  return (
    <div className="gwf-qr">
      <div className="gwf-qr-frame">
        <MeyQR
          url={url}
          element={element}
          eye={<QrEye element={element} />}
          fg="#111111"
          bg="#ffffff"
          plaque={null}
          sigilModules={15}
          style="standard"
          size={124}
        />
      </div>
      <span className="gwf-qr-caption">{caption}</span>
    </div>
  );
}

/** Sheet 1 — The Gate: mandala, lockup, the hero lede, three QRs. */
export function GatewayCoverSheet() {
  return (
    <Sheet label="MeyGateway — The Gate" className="gwf-cover">
      <Head kicker="The Gate" meta="Rev. 2.0" />

      <div className="gwf-mandala">
        <MeyGateway emblem fluid label="MeyGateway mandala — twelve seated eyes" />
      </div>

      <div className="gwf-cover-lockup">
        <MeyWordmark element="way" />
      </div>

      <div className="gwf-cover-caption">One body · Twelve eyes</div>

      <p className="gwf-cover-lede">{SITE.hero.lede}</p>

      <div className="gwf-qrs">
        <CoverQr url={SITE.url} element="wheel" caption="meygateway.meygod.com" />
        <CoverQr url={SITE.discordUrl} element="tree" caption="Join the Discord" />
        <CoverQr url={PAYPAL_URL} element="sun" caption="Scan to pay · PayPal" />
      </div>

      <Foot
        note={SITE.tagline}
        right={`${money(FUND_TOTAL)} founding target · 12 enterprises · one founder pool`}
      />
    </Sheet>
  );
}

export default GatewayCoverSheet;
