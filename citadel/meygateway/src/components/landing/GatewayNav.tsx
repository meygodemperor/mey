import { MeyButton, MeyNav, MeyWordmark } from "@meymatrix/ui";
import { SITE } from "@/lib/site";

/** The gateway rail — the ordinary nav in the `way` theme. */
export default function GatewayNav() {
  return (
    <MeyNav
      element="way"
      shape="bar"
      label="MeyGateway"
      items={[...SITE.nav]}
      logo={
        <a href="/" aria-label="MeyGateway — home" className="flex items-center no-underline">
          <MeyWordmark element="way" className="text-[clamp(1rem,1.5vw,1.18rem)]" />
        </a>
      }
      rightSlot={
        <MeyButton
          element="way"
          href="/deck"
          size="sm"
          variant="outline"
          className="rounded-none font-label text-[0.6rem] tracking-[0.16em] uppercase [&_span]:ml-[0.2rem]"
        >
          Pitch deck <span aria-hidden="true">→</span>
        </MeyButton>
      }
    />
  );
}
