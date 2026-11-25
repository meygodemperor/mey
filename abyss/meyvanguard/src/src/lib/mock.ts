export type Member = {
  id: string;
  name: string;
  handle: string;
  ward: string;
  acts: number;
  endorsements: number;
  streak: number;
  level: number;
  badges: string[];
  corps: string;
};

export type Action = {
  id: number;
  memberId: string;
  title: string;
  pts: number;
  endorsements: number;
  quorum: number;
  verified: boolean;
  tags: string[];
  time: string;
  loc: string;
};

export const members: Member[] = [
  { id: "nomsa", name: "Nomsa D.", handle: "@nomsa_builds", ward: "Kayamandi", acts: 47, endorsements: 1240, streak: 12, level: 7, badges: ["First Vigil", "Borehole X", "12 Vigils Kept"], corps: "Utility" },
  { id: "jan", name: "Jan v.R.", handle: "@jan_keeps", ward: "Technopark", acts: 52, endorsements: 1180, streak: 21, level: 7, badges: ["21 Vigils Kept", "Grid Keeper"], corps: "Utility" },
  { id: "ayanda", name: "Ayanda K.", handle: "@ayanda_feeds", ward: "Cloetesville", acts: 31, endorsements: 960, streak: 8, level: 5, badges: ["Kitchen XX"], corps: "Care" },
  { id: "pieter", name: "Pieter L.", handle: "@pieter_plants", ward: "Ida's Valley", acts: 28, endorsements: 890, streak: 5, level: 5, badges: ["Green Belt"], corps: "Land" },
  { id: "sara", name: "Sara A.", handle: "@sara_teaches", ward: "Stellenbosch Central", acts: 35, endorsements: 845, streak: 15, level: 6, badges: ["Mentor", "15 Vigils"], corps: "Mind" },
  { id: "sipho", name: "Sipho N.", handle: "@sipho_repairs", ward: "Mountain View", acts: 22, endorsements: 720, streak: 3, level: 4, badges: ["Fixer"], corps: "Utility" },
  { id: "zara", name: "Zara M.", handle: "@zara_watches", ward: "Jamestown", acts: 19, endorsements: 690, streak: 9, level: 4, badges: ["Night Watch V"], corps: "Safety" },
  { id: "you", name: "You", handle: "@you", ward: "Your street", acts: 11, endorsements: 410, streak: 4, level: 3, badges: ["Oath Sealed"], corps: "Utility" },
];

export const actions: Action[] = [
  { id: 1, memberId: "nomsa", title: "Fixed 3 ablution blocks in Kayamandi", pts: 45, endorsements: 12, quorum: 10, verified: true, tags: ["Water", "Dignity"], time: "2h", loc: "Kayamandi" },
  { id: 2, memberId: "jan", title: "Drafted micro-grid charter for Technopark", pts: 80, endorsements: 18, quorum: 15, verified: true, tags: ["Energy", "Charter"], time: "4h", loc: "Technopark" },
  { id: 3, memberId: "ayanda", title: "Ran 20-plate community kitchen", pts: 60, endorsements: 8, quorum: 10, verified: false, tags: ["Food", "Care"], time: "6h", loc: "Cloetesville" },
  { id: 4, memberId: "pieter", title: "Planted 10 oaks on Eerste River", pts: 50, endorsements: 11, quorum: 10, verified: true, tags: ["Land", "Trees"], time: "8h", loc: "Ida's Valley" },
  { id: 5, memberId: "sara", title: "Tutored matric maths — 15 learners", pts: 40, endorsements: 6, quorum: 8, verified: false, tags: ["Mind"], time: "1d", loc: "Stellenbosch Central" },
  { id: 6, memberId: "sipho", title: "Repaired borehole pump, Mountain View", pts: 70, endorsements: 9, quorum: 10, verified: false, tags: ["Water", "Repair"], time: "1d", loc: "Mountain View" },
  { id: 7, memberId: "zara", title: "Night patrol roster — Jamestown", pts: 100, endorsements: 22, quorum: 15, verified: true, tags: ["Safety"], time: "2d", loc: "Jamestown" },
  { id: 8, memberId: "nomsa", title: "Ledger duty: published ward spend", pts: 35, endorsements: 5, quorum: 8, verified: false, tags: ["Ledger"], time: "2d", loc: "Kayamandi" },
  { id: 9, memberId: "jan", title: "Open-budget dashboard v0.1", pts: 30, endorsements: 7, quorum: 8, verified: false, tags: ["Ledger", "Tools"], time: "3d", loc: "Stellenbosch" },
  { id: 10, memberId: "pieter", title: "E-waste drop: 12kg diverted", pts: 55, endorsements: 10, quorum: 10, verified: true, tags: ["Land"], time: "3d", loc: "Klapmuts" },
];

export const memberById = (id: string): Member => members.find((h) => h.id === id) ?? members[0];

export const corps = [
  { name: "Utility", icon: "⚡", desc: "Own the pipes and wires. Micro-grids, boreholes, repairs.", bonus: "Mandate: Energy & Water" },
  { name: "Safety", icon: "🛡️", desc: "Walk the street at night. Patrols, lighting, rapid response.", bonus: "Mandate: Safety" },
  { name: "Care", icon: "🍲", desc: "Feed, heal, uplift. Kitchens, clinics, night shelter.", bonus: "Mandate: Food & Health" },
  { name: "Mind", icon: "📚", desc: "Teach and record. Tutoring, chronicles, open ledger.", bonus: "Mandate: Teach & Ledger" },
  { name: "Land", icon: "🌳", desc: "Hold the commons. Trees, soil, river, waste.", bonus: "Mandate: Land & Trees" },
];

export const wards = [
  { name: "Kayamandi", acts: 312, members: 148, trend: "+24" },
  { name: "Cloetesville", acts: 288, members: 131, trend: "+31" },
  { name: "Stellenbosch Central", acts: 241, members: 122, trend: "+12" },
  { name: "Technopark", acts: 198, members: 96, trend: "+18" },
  { name: "Ida's Valley", acts: 176, members: 88, trend: "+9" },
  { name: "Jamestown", acts: 154, members: 74, trend: "+15" },
];

export const faqs = [
  { q: "Is this another party that wants to rule us?", a: "No. We are the last politicians you will ever need to elect. Every seat we win is converted into open budgets, delegable votes, and recallable mandates — power that flows back to your street." },
  { q: "How does liquid democracy work here?", a: "Vote directly on ward budgets and charters, or delegate per topic to someone you trust — an engineer for energy, a nurse for clinics. Revoke anytime. Delegates hold no office, only your temporary trust." },
  { q: "What counts as a vanguard act?", a: "Anything that built the republic: repairs, kitchens, patrols, tutoring, ledger duty, trees. Witnessed and endorsed by neighbours — never bought, never farmed." },
  { q: "Is it free?", a: "Yes — this page is a frontend-only manifesto prototype. Join the muster roll and we'll call your ward when the Vigil opens near you." },
  { q: "When do we start?", a: "The muster is now. The ballot test is the municipal election — Stellenbosch first, then every ward that wants the model." },
];
