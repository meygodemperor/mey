import { MeyDivider, MeyQR } from "@meymatrix/ui";
import { AssetPage } from "@/components/assets/AssetPage";
import KlipperEye from "@/components/assets/KlipperEye";
import KlipperWordmark from "@/components/assets/KlipperWordmark";
import "./flyer.css";

export const metadata = {
  title: "KlipperKiller — Flyer",
  description: "KlipperKiller Super Stylist — services and prices, Bellville, Cape Town.",
};

interface Item {
  hero: string;
  name: string;
  price: string;
  minutes: string;
}
interface Group {
  id: string;
  title: string;
  caption: string;
  items: Item[];
}

const GROUPS: Group[] = [
  {
    id: "cuts",
    title: "Cuts & Fades",
    caption: "Report for duty",
    items: [
      { hero: "The Daily Hero", name: "Clipper / machine cut", price: "R200", minutes: "30 min" },
      { hero: "Signature Fade", name: "Skin fade + scissor top", price: "R350", minutes: "45 min" },
      { hero: "Kryptonite Restyle", name: "Full restyle", price: "R400", minutes: "60 min" },
      { hero: "Quick Save", name: "Line-up / edge-up", price: "R50", minutes: "15 min" },
      { hero: "The Origin Story", name: "Kids cut (under 12)", price: "R100", minutes: "30 min" },
      { hero: "Cheese", name: "Head shave", price: "R150", minutes: "25 min" },
    ],
  },
  {
    id: "beard",
    title: "Beard & Shave",
    caption: "Suit up",
    items: [
      { hero: "The Beard Gauntlet", name: "Beard trim & shape", price: "R200–R250", minutes: "25 min" },
      { hero: "Hot-Towel Reckoning", name: "Straight-razor shave", price: "R250", minutes: "40 min" },
      { hero: "Blade Battle", name: "Razor line-up", price: "R100–R120", minutes: "15 min" },
    ],
  },
  {
    id: "colour",
    title: "Colour & Style",
    caption: "Power up",
    items: [
      { hero: "Power Colour", name: "Colour / bleach & tone", price: "from R450", minutes: "90 min" },
      { hero: "Cape Cleanse", name: "Wash & style", price: "R120", minutes: "25 min" },
      { hero: "The Full Suit", name: "Cut + beard + hot towel", price: "R450", minutes: "75 min" },
    ],
  },
];

const ADDONS = [
  { name: "Nose / ear wax", price: "R70" },
  { name: "Eyebrow clean-up", price: "R50" },
  { name: "Beard oil finish", price: "R40" },
  { name: "Grey blending", price: "R120" },
];

export default function KlipperFlyerPage() {
  return (
    <AssetPage filename="KlipperKiller - Flyer" label="KlipperKiller flyer" sheetClassName="flyer-sheet--klipper">
      <header className="kfly-hero">
        <span className="kfly-eye">
          <KlipperEye fluid emblem />
        </span>
        <span className="kfly-titlewrap">
          <KlipperWordmark className="kfly-wordmark colorable-fill" />
          <span className="kfly-tag">Super Stylist</span>
        </span>
        <div className="kfly-box colorable">
          <p className="kfly-lede">
            Superhero-grade cuts, fades and beard work in Bellville, Cape Town. Walk-ins welcome —
            same-day slots most days.
          </p>
        </div>
      </header>

      <div className="kfly-rule">
        <MeyDivider element="style" color="#ffc300" />
      </div>

      <section className="kfly-board" aria-label="Services and prices">
        {GROUPS.map((g) => (
          <article key={g.id} className="kfly-card colorable">
            <header className="kfly-card__head">
              <h2 className="kfly-card__title">{g.title}</h2>
              <span className="kfly-card__caption">{g.caption}</span>
            </header>
            <ul className="kfly-list">
              {g.items.map((it) => (
                <li key={it.hero} className="kfly-item">
                  <span className="kfly-item__name">
                    <strong>{it.hero}</strong>
                    <em>{it.name}</em>
                  </span>
                  <span className="kfly-item__price">
                    {it.price}
                    <i>{it.minutes}</i>
                  </span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <section className="kfly-addons colorable" aria-label="Add-ons">
        <span className="kfly-addons__label">Sidekick add-ons</span>
        <ul>
          {ADDONS.map((a) => (
            <li key={a.name}>
              {a.name} <b>{a.price}</b>
            </li>
          ))}
        </ul>
      </section>

      <footer className="kfly-foot">
        <div className="kfly-foot__row">
          <div className="kfly-book">
            <span className="kfly-foot__eyebrow">Book online</span>
            <strong className="kfly-book__url">klipperkiller.meygod.com</strong>
            <span className="kfly-book__hours">
              Mon–Fri 08:00–18:00 · Sat 08:00–15:00 · Sun by appointment
            </span>
            <span className="kfly-book__base">1 Nagenoeg, Bellville, Cape Town, 7530</span>
          </div>
          <div className="kfly-foot__qr">
            <MeyQR
              url="https://klipperkiller.meygod.com"
              element="style"
              fg="#111111"
              size={128}
              eye={<KlipperEye fluid emblem glow={false} />}
              label="Book at klipperkiller.meygod.com"
            />
          </div>
        </div>
        <p className="kfly-foot__email">klipperkiller@meygod.com</p>
      </footer>
    </AssetPage>
  );
}
