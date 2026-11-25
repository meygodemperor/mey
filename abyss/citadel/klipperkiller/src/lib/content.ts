/** KlipperKiller — site content. All copy + pricing is data-driven from here.
 *
 * Prices are mid-market Bellville / Northern-Suburbs ranges in ZAR (2026),
 * rounded to typical published local price points.
 */

export interface Service {
  /** The superhero name on the card. */
  hero: string;
  /** The plain-language service name (what people search for). */
  name: string;
  blurb: string;
  /** Base (or lower-bound) price in ZAR. */
  price: number;
  from?: boolean;
  /** Upper bound when the price depends on hair length — renders "R200–R250". */
  to?: number;
  minutes: number;
  /** Card thumbnail. */
  image: { src: string; alt: string };
}

export interface ServiceGroup {
  id: string;
  title: string;
  caption: string;
  items: Service[];
}

export const SERVICES: ServiceGroup[] = [
  {
    id: "cuts",
    title: "Cuts & Fades",
    caption: "Report for duty",
    items: [
      { hero: "The Daily Hero", name: "Clipper / machine cut", blurb: "Clean, fast, always ready for the next mission.", price: 200, minutes: 30, image: { src: "/services/daily-hero.jpg", alt: "Barber trimming a client's hair with clippers" } },
      { hero: "Signature Fade", name: "Skin fade + scissor top", blurb: "Razor-tight gradient, styled on top.", price: 350, minutes: 45, image: { src: "/services/signature-fade.jpg", alt: "Close-up of a razor skin fade" } },
      { hero: "Kryptonite Restyle", name: "Full restyle", blurb: "Consult, restyle and finish — a whole new identity.", price: 400, minutes: 60, image: { src: "/services/kryptonite-restyle.jpg", alt: "Barber restyling a client's hair with a comb" } },
      { hero: "Quick Save", name: "Line-up / edge-up", blurb: "Keep the perimeter sharp between missions.", price: 50, minutes: 15, image: { src: "/services/quick-save.jpg", alt: "Barber tidying a hairline with an open razor" } },
      { hero: "The Origin Story", name: "Kids cut (under 12)", blurb: "First haircut, first cape. Gentle and quick.", price: 100, minutes: 30, image: { src: "/services/origin-story.jpg", alt: "Young boy getting his first haircut in the chair" } },
      { hero: "Cheese", name: "Head shave", blurb: "Smooth, chrome, invincible.", price: 150, minutes: 25, image: { src: "/services/kojak.jpg", alt: "Barber shaving a client's head clean" } },
    ],
  },
  {
    id: "beard",
    title: "Beard & Shave",
    caption: "Suit up",
    items: [
      { hero: "The Beard Gauntlet", name: "Beard trim & shape", blurb: "Sculpted lines and an even length.", price: 200, to: 250, minutes: 25, image: { src: "/services/beard-gauntlet.jpg", alt: "Barber shaping a client's beard with a razor" } },
      { hero: "Hot-Towel Reckoning", name: "Hot-towel straight-razor shave", blurb: "Steam, balm and a blade that knows its job.", price: 250, minutes: 40, image: { src: "/services/hot-towel.jpg", alt: "Straight-razor shave in a barbershop" } },
      { hero: "Blade Battle", name: "Razor line-up", blurb: "A sharp finish along the beard line.", price: 100, to: 120, minutes: 15, image: { src: "/services/blade-battle.jpg", alt: "Barber lining up a beard with a straight razor" } },
    ],
  },
  {
    id: "colour",
    title: "Colour & Style",
    caption: "Power up",
    items: [
      { hero: "Power Colour", name: "Colour / bleach & tone", blurb: "From subtle to full comic-book vivid.", price: 450, from: true, minutes: 90, image: { src: "/services/power-colour.jpg", alt: "Stylist applying hair colour" } },
      { hero: "Cape Cleanse", name: "Wash & style", blurb: "Wash, condition and a proper blow-dry finish.", price: 120, minutes: 25, image: { src: "/services/cape-cleanse.jpg", alt: "Barber washing a client's hair at the sink" } },
      { hero: "The Full Suit", name: "Cut + beard + hot towel", blurb: "The complete transformation, head to chin.", price: 450, minutes: 75, image: { src: "/services/full-suit.jpg", alt: "Barber blow-drying and styling a finished cut" } },
    ],
  },
];

export interface AddOn {
  name: string;
  price: number;
}

export const ADD_ONS: AddOn[] = [
  { name: "Nose / ear wax", price: 70 },
  { name: "Eyebrow clean-up", price: 50 },
  { name: "Beard oil finish", price: 40 },
  { name: "Grey blending", price: 120 },
];

export interface Step {
  step: string;
  title: string;
  text: string;
}

export const PROCESS: Step[] = [
  { step: "01", title: "Call the signal", text: "Book online. Pick your service, your day and your hero, drop your number, and we'll confirm by phone. Same-day slots most days." },
  { step: "02", title: "Power consultation", text: "Five minutes in the chair to talk shape, length and the look you're after. No assumptions." },
  { step: "03", title: "The transformation", text: "Clippers, scissors and razor — precise, unhurried, sanitised tooling for every single client." },
  { step: "04", title: "The reveal", text: "Styled, finished and looking like you could save the city. Photos welcome." },
  { step: "05", title: "Keep your powers", text: "Rebook before you leave, or join the Sidekick Club for priority slots and member pricing." },
];

export interface GalleryItem {
  title: string;
  kind: string;
  src: string;
  alt: string;
  credit: string;
}

/** Work tiles. Free-license photography (Pexels License) — replace with the
 * real portfolio when it lands. */
export const GALLERY: GalleryItem[] = [
  { title: "Razor skin fade", kind: "Fades", src: "/gallery/fade.jpg", alt: "Barber finishing a razor skin fade", credit: "Pexels" },
  { title: "Scissor restyle", kind: "Cuts", src: "/gallery/cut.jpg", alt: "Barber cutting hair with scissors", credit: "Pexels" },
  { title: "Full beard sculpt", kind: "Beards", src: "/gallery/beard.jpg", alt: "Barber trimming and shaping a beard", credit: "Pexels" },
  { title: "Hot-towel shave", kind: "Shaves", src: "/gallery/shave.jpg", alt: "Straight-razor shave in a barbershop", credit: "Pexels" },
  { title: "Kids' first cut", kind: "Kids", src: "/gallery/kids.jpg", alt: "Child getting a haircut in the chair", credit: "Pexels" },
  { title: "Colour & tone", kind: "Colour", src: "/gallery/colour.jpg", alt: "Stylist applying hair colour", credit: "Pexels" },
];

export const PHOTO_CREDIT = "Photography: Pexels (free license)";

/** The stylist portrait (Stylist section). */
export const STYLIST_PORTRAIT = {
  src: "/stylist.jpg",
  alt: "KlipperKiller, the super stylist, standing in the shop",
  credit: "Pexels",
};

export const GALLERY_FILTERS = ["All", "Fades", "Cuts", "Beards", "Shaves", "Kids", "Colour"] as const;

export interface Review {
  quote: string;
  name: string;
  area: string;
}

export const REVIEWS: Review[] = [
  { quote: "Walked in looking average, walked out looking like a lead character. Best fade in Bellville, no contest.", name: "Deon V.", area: "Bellville" },
  { quote: "Took my son for his first proper cut — patient, quick, and the kid thinks he's a superhero now.", name: "Aisha K.", area: "Durbanville" },
  { quote: "The hot-towel shave is a whole event. Booked my next one before I'd left the chair.", name: "Ruan M.", area: "Parow" },
];

export interface Faq {
  q: string;
  a: string;
}

export const FAQS: Faq[] = [
  {
    q: "Do I need to book, or can I just walk in?",
    a: "Both work. Walk-ins are welcome whenever a chair is free, but bookings get priority and most days have same-day slots. The quickest route is the booking form on this page — pick your service, add your name and number, and hit send; it lands straight in our inbox and we reply to confirm, usually within business hours. You can also just tap a card in the Services section to choose exactly what you want before you fill it in.",
  },
  {
    q: "How does pricing work, and how do I pay?",
    a: "Every service shows its price and its chair time up front — no surprises when you sit down. Sidekick add-ons stack onto the base price, and the booking panel totals everything as you pick. Colour and full restyles are quoted as 'from' prices because they depend on hair length and how far we're going from your natural shade, so we confirm the exact figure at the free consult. Payment is card or cash in the chair; longer appointments may ask for a small deposit to hold the slot.",
  },
  {
    q: "Where are you based, and when are you open?",
    a: "KlipperKiller works out of Bellville, Cape Town, and the exact address is confirmed when your booking goes through. We're open Monday to Friday 08:00–18:00, Saturday 08:00–15:00, and Sundays by appointment only. If you're coming from further out, message ahead and we'll fit you into the first slot that works around your travel.",
  },
  {
    q: "Do you cut kids' hair, and can you handle any texture?",
    a: "Absolutely — the Origin Story kids' cut is designed for first-timers and nervous little heroes, and we're famously patient with them. We work with all ages and all hair types and textures: straight, wavy, curly, coily, long or short. If you or your child have a specific need — sensory-friendly, a style from a photo, or a big change — say so when you book and we'll plan the extra time for it.",
  },
  {
    q: "Can you do colour, or style me for an event or shoot?",
    a: "Yes to both. Power Colour covers everything from a subtle tone to full comic-book vivid, and we always confirm the shade and the plan at consult before any bleach touches your hair. Beyond the chair, KlipperKiller does event, costume and shoot styling — think premieres, parties, weddings and content days. Send the brief, the date and a couple of reference images through the booking form and we'll quote it properly.",
  },
];

export interface NavItemDef {
  label: string;
  href: string;
}

export const NAV_ITEMS: NavItemDef[] = [
  { label: "Services", href: "#services" },
  { label: "The Stylist", href: "#stylist" },
  { label: "Reviews", href: "#reviews" },
  { label: "FAQ", href: "#faq" },
];

export const CONTACT = {
  email: "klipperkiller@meygod.com",
  hours: "Mon–Fri 08:00–18:00 · Sat 08:00–15:00 · Sun by appointment",
  base: "Bellville, Cape Town",
};
