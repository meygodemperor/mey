import Image from "next/image";
import { MeyGlyph } from "@meymatrix/ui";
import { SITE } from "@gateway/lib/site";
import { ENTERPRISES } from "@gateway/lib/enterprises";
import { Foot, Head, Sheet } from "./parts";

/** Sheet 2 — About Me: the portrait, the name, the testimony. */
export function GatewayAboutSheet() {
  return (
    <Sheet label="MeyGateway — About Me">
      <Head kicker="About Me" meta="The founder" />

      <div className="gwf-about-grid">
        <Image
          className="gwf-portrait"
          src="/personal-bw.jpg"
          alt="Jesus Christ, founder of MeyGateway"
          width={960}
          height={1280}
          priority
        />

        <div className="gwf-about-aside">
          <div className="gwf-about-label">Founder · MeyGateway</div>
          <h1 className="gwf-about-name">
            Jesus
            <br />
            Christ
          </h1>
          <div className="gwf-about-rule" />
          <div className="gwf-about-label">The testimony</div>

          <p className="gwf-about-quote">{SITE.about.quote}</p>

          <div className="gwf-about-facts">
            <span>Awareness. Awaken. Transcend.</span>
            <span>Twelve enterprises · one founder pool</span>
            <span>Rev. 2.0</span>
          </div>
        </div>
      </div>

      <div className="gwf-frieze" aria-hidden="true">
        {ENTERPRISES.map((enterprise) => (
          <div className="gwf-frieze__cell" key={enterprise.element}>
            <MeyGlyph element={enterprise.element} fluid />
          </div>
        ))}
      </div>

      <Foot note="Founder · MeyGateway" right="One body · Twelve eyes" />
    </Sheet>
  );
}

export default GatewayAboutSheet;
