export interface Service {
  id: string;
  title: string;
  blurb: string;
  includes: string[];
  timeline: string;
  guide: string;
}

export const SERVICES: Service[] = [
  {
    id: "cupboards",
    title: "Built-in Cupboards & Wardrobes",
    blurb: "Bedroom BICs, sliding or hinged doors, shoe racks, drawer banks and mirrors.",
    includes: ["Site measure", "Melamine / MDF / plywood carcasses", "Soft-close hinges & runners", "Matching skirting & cornices"],
    timeline: "2–3 weeks from sign-off",
    guide: "Guide: R2,500–R5,500 / linear metre",
  },
  {
    id: "kitchens",
    title: "Kitchens",
    blurb: "New carcasses, replacements, refacing, islands and sculleries.",
    includes: ["CAD / 3D mockup", "Countertop install", "Hinge, runner & door repairs", "Plumbing & electrical coordination"],
    timeline: "4–6 weeks from sign-off",
    guide: "Guide: R5,000–R20,000 / linear metre",
  },
  {
    id: "furniture",
    title: "Custom Furniture",
    blurb: "Dining tables, benches, beds, desks, TV units, bookshelves and home-office pieces.",
    includes: ["Solid timber & steel-frame options", "Made-to-measure design", "Oil / lacquer finishes", "Delivery & install"],
    timeline: "2–4 weeks from sign-off",
    guide: "Guide on quote — solid wood ≈ 3–5× board",
  },
  {
    id: "doors",
    title: "Doors, Frames & Trim",
    blurb: "Hang doors, fit frames, locks, skirting, architraves and stair handrails.",
    includes: ["Internal door hanging", "Frame fit & alignment", "Locks & handles", "Skirting & architraves"],
    timeline: "Days, not weeks",
    guide: "Guide: R800–R1,500 / door labour",
  },
  {
    id: "decking",
    title: "Decking & Pergolas",
    blurb: "Pine and hardwood decks, pergolas, balustrades, gates and resealing.",
    includes: ["Treated pine / Balau / Garapa / composite", "Substructure & railings", "Rotten-board repairs", "Oiling & sealing"],
    timeline: "1–2 weeks typical",
    guide: "Guide: R1,700–R3,500 / m² fitted",
  },
  {
    id: "repairs",
    title: "Repairs & Restoration",
    blurb: "Furniture restoration, antique repair, shelving, water-damage and general carpentry.",
    includes: ["Assessment & honest advice", "Structural repairs", "Refinishing", "Small-job handyman carpentry"],
    timeline: "Quoted per job",
    guide: "Day rate on request",
  },
];

export const PROCESS = [
  { step: "01", title: "Enquire", text: "Send photos, rough measurements and your suburb via the form or WhatsApp." },
  { step: "02", title: "Site measure", text: "We confirm dimensions on site across the Northern Suburbs — most initial ranges from photos." },
  { step: "03", title: "Design & fixed quote", text: "Itemised quote with materials, hardware and finishes. Designs stay ours until accepted." },
  { step: "04", title: "Build", text: "Workshop build and/or on-site work. Tidy, dust-controlled, walkthrough at handover." },
  { step: "05", title: "Guarantee", text: "Workmanship guarantee plus manufacturer warranties on hinges, runners and stone." },
];

export const MATERIALS = [
  { name: "SA Pine", use: "Rustic furniture, framing, interior doors", tier: "Budget" },
  { name: "Meranti", use: "Joinery favourite — doors, windows", tier: "Value" },
  { name: "Saligna", use: "Strong, dense — doors, flooring", tier: "Value" },
  { name: "Oak", use: "Premium furniture, flooring, stairs", tier: "Premium" },
  { name: "Kiaat", use: "Feature tables, high-traffic, stairs", tier: "Premium" },
  { name: "Melamine / MDF / Plywood", use: "Kitchen & BIC carcasses, painted finishes", tier: "Budget–Mid" },
  { name: "Balau / Garapa", use: "Exterior decking, weather-resistant", tier: "Premium" },
];

export const FAQS = [
  { q: "How much will it cost? Do you give free quotes?", a: "Yes — free site measure and itemised quote. As a guide: built-ins R2,500–R5,500/linear metre, kitchens R5,000–R20,000/linear metre depending on material, decking R1,700–R3,500/m². We publish ranges, never fixed prices, because size, material and hardware move the number." },
  { q: "How long does it take?", a: "Small pieces and single wardrobes 2–3 weeks from sign-off; standard kitchens 4–6 weeks; full renovations longer. Install itself is days to a few weeks. We confirm the current queue at quoting time." },
  { q: "How does the process work?", a: "Enquiry with photos and measurements → site measure → design/mockup and fixed quote → sign-off and deposit → workshop build / on-site fit → cleanup, walkthrough and guarantee." },
  { q: "Can you customise dimensions, wood, finish and hardware?", a: "Yes — everything is made to order. Choose dimensions, species or board, stain or paint, handles, hinges and soft-close upgrades." },
  { q: "What materials do you use?", a: "SA pine, meranti, saligna, oak, kiaat and exterior decking timbers, plus melamine, MDF/Supawood, plywood and veneer for kitchens and built-ins. Finishes: oil, lacquer, Duco spray and sealants for outdoor work." },
  { q: "Do you build in your workshop or on site?", a: "Both. Cabinetry is largely workshop-built then scribed and fitted on site; decking, doors and repairs happen on site. We control dust, protect floors and hand over tidy." },
  { q: "Can you match existing woodwork or work from a photo or plans?", a: "Yes — send photos, dimensions or architect plans. We confirm with a site check and a finish sample before committing." },
  { q: "Do you guarantee your work?", a: "Yes — workmanship guarantee plus manufacturer warranties on hardware and stone. Solid timber moves seasonally; we advise on care and come back for genuine defects." },
  { q: "What do you need from me for an accurate quote?", a: "Photos of the space, rough width × height × depth, your suburb, timeframe and — if you have one — budget range. The more you send, the faster the quote." },
  { q: "Which areas do you serve?", a: "Based in Bellville. Core: Bellville, Durbanville, Parow, Brackenfell, Kuils River, Goodwood, Kraaifontein. Wider: Milnerton, Table View, Stellenbosch, Somerset West and greater Cape Town by arrangement." },
];

export const AREAS_PRIMARY = ["Bellville Central", "Bellville South", "Stikland", "Boston", "Oakdale", "Eversdal", "Chrismar", "Groenvallei", "Loevenstein", "Stellenridge", "Plattekloof"];
export const AREAS_SECONDARY = ["Durbanville", "Parow", "Brackenfell", "Kuils River", "Goodwood", "Kraaifontein", "Panorama", "Monte Vista", "Edgemead", "Bothasig", "Milnerton", "Table View", "Stellenbosch", "Somerset West"];

export interface GalleryItem {
  title: string;
  meta: string;
  kind: string;
  src: string;
  alt: string;
  credit: string;
}

/**
 * Stand-in photography (Unsplash License, free to use) until the owner
 * supplies real project photos. Swap `src` for local project shots.
 */
export const GALLERY_PLACEHOLDERS: GalleryItem[] = [
  { title: "Timber cabinet", meta: "Hardwood · Built-ins", kind: "Built-ins", src: "/gallery/cabinet.jpg", alt: "Brown and white wooden cabinet", credit: "Unsplash" },
  { title: "Bookshelf wall", meta: "Painted timber · Built-ins", kind: "Built-ins", src: "/gallery/bookshelf.jpg", alt: "White wooden bookshelf near a window", credit: "Unsplash" },
  { title: "Walnut table", meta: "Solid timber · Furniture", kind: "Furniture", src: "/gallery/table.jpg", alt: "Handcrafted walnut wooden table", credit: "Unsplash / holzstangl" },
  { title: "Timber kitchen", meta: "Wood cabinets · Kitchens", kind: "Kitchens", src: "/gallery/kitchen.jpg", alt: "Kitchen with wooden cabinets and white countertops", credit: "Unsplash / Lisa Anna" },
  { title: "Wooden patio", meta: "Outdoor timber · Decking", kind: "Decking", src: "/gallery/patio.jpg", alt: "Plant-filled wooden patio with relaxed timber furniture", credit: "Unsplash" },
  { title: "Panel door", meta: "Stained hardwood · Doors", kind: "Doors", src: "/gallery/door.jpg", alt: "Brown wooden panel door in a home interior", credit: "Unsplash" },
];

export const NAV_ITEMS = [
  { label: "Services", href: "#services" },
  { label: "Process", href: "#process" },
  { label: "Work", href: "#work" },
  { label: "Materials", href: "#materials" },
  { label: "FAQ", href: "#faq" },
  { label: "Enquire", href: "#enquire" },
  { label: "Contact", href: "#contact" },
];
