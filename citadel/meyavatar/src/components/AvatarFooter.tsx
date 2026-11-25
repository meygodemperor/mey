import { MeyGlyphFrieze } from "@meymatrix/ui";
import AvatarMark from "@/components/AvatarMark";
import MeyPwaFooterControls from "@/components/pwa/MeyPwaFooterControls";
import { FESTIVAL, FESTIVAL_DAY } from "@/lib/festival";
import { SITE } from "@/lib/site";

const COLUMNS = [
  {
    title: "Festival",
    links: [
      { label: "30 January 2027", href: "/festival" },
      { label: "What's on", href: "/festival#whats-on" },
      { label: "Cosplay", href: "/festival#cosplay" },
      { label: "Where", href: "/festival#grounds" },
      { label: "Tickets", href: "/festival#tickets" },
    ],
  },
  {
    title: "The site",
    links: [
      { label: "Home", href: "/" },
      { label: "Countdown screen", href: "/festival/countdown" },
      { label: "Before you come", href: "/festival#before" },
      { label: "Questions", href: "/festival#questions" },
      { label: "Log in", href: "/login" },
      { label: SITE.email, href: `mailto:${SITE.email}` },
    ],
  },
  {
    title: "Mey",
    links: [
      { label: "MeyGateway", href: "https://meygateway.meyempire.com", external: true },
      { label: "Mey Empire", href: "https://meyempire.com", external: true },
      { label: "MeyAgency", href: "/festival#whats-on" },
    ],
  },
];

/** Closing panel — the vision, the links, the frieze. */
export default function AvatarFooter() {
  return (
    <footer
      aria-labelledby="av-footer-title"
      className="av-night px-0 pt-[clamp(3rem,6vw,5rem)] pb-8 [&_.av-kicker]:text-av-accent-2"
    >
      <div className="av-container">
        <div className="grid grid-cols-[1.1fr_1.3fr] gap-[clamp(1.6rem,4vw,3.4rem)] max-[900px]:grid-cols-1">
          <div>
            <p className="av-kicker">Vision</p>
            <h2
              id="av-footer-title"
              className="m-0 mb-4 max-w-[24ch] font-heading text-[clamp(1.6rem,3.4vw,2.5rem)] leading-[1.02] font-bold uppercase [&_em]:text-av-accent [&_em]:not-italic"
            >
              Inspire people to become <em>real life super heroes.</em>
            </h2>
            <p className="m-0 text-[0.8rem] tracking-[0.04em] text-[color-mix(in_srgb,var(--color-av-paper)_62%,transparent)]">
              Mission: {FESTIVAL.mission}
            </p>
          </div>

          <nav className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-6" aria-label="Footer">
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <p className="m-0 mb-[0.7rem] font-heading text-[0.7rem] font-bold tracking-[0.18em] uppercase text-[color-mix(in_srgb,var(--color-av-paper)_55%,transparent)]">
                  {column.title}
                </p>
                <ul className="m-0 grid list-none gap-[0.45rem] p-0">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="text-[0.88rem] text-[color-mix(in_srgb,var(--color-av-paper)_88%,transparent)] transition-colors duration-120 hover:text-av-accent-2"
                        {...("external" in link && link.external
                          ? { target: "_blank", rel: "noreferrer noopener" }
                          : {})}
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div
          aria-hidden="true"
          className="my-[clamp(1.8rem,4vw,2.6rem)_1.4rem] overflow-hidden border-y border-[color-mix(in_srgb,var(--color-av-paper)_20%,transparent)] py-[0.8rem]"
        >
          <MeyGlyphFrieze count={13} size={18} color="var(--av-accent)" random />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-[1.6rem] gap-y-[0.9rem]">
          <a href="/" aria-label="MeyAvatar — home" className="text-[1.4rem]">
            <AvatarMark orientation="stacked" size={44} mode="dark" />
          </a>
          <p className="m-0 max-w-[38rem] flex-[1_1_22rem] text-[0.76rem] leading-[1.5] text-[color-mix(in_srgb,var(--color-av-paper)_58%,transparent)]">
            {SITE.enterprise} The festival runs on the last Saturday of every month.
          </p>
          <MeyPwaFooterControls />
          <p className="m-0 basis-full border-t border-[color-mix(in_srgb,var(--color-av-paper)_14%,transparent)] pt-4 text-[0.68rem] tracking-[0.04em] text-[color-mix(in_srgb,var(--color-av-paper)_42%,transparent)]">
            © {new Date().getFullYear()} {SITE.name} · Map data © OpenStreetMap contributors ·{" "}
            <a href="/festival" className="underline underline-offset-2">
              Next festival: {FESTIVAL_DAY.day} {FESTIVAL_DAY.month}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
