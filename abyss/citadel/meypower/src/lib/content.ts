/** MeyPower Academy — all site copy and pricing lives here.
 *
 * Two tracks, one brand: superhero life coaching for kids 7–14 and adults
 * 18–45. The entry point is always the paid Hero's Call. Kids' 1:1 sessions
 * require written parent/guardian consent; the site never claims clearances,
 * qualifications or certifications.
 */

export type Track = "kids" | "adults";

export interface Offer {
  id: string;
  track: Track;
  name: string;
  eyebrow: string;
  ages: string;
  format: string;
  price: number;
  deposit: number;
  summary: string;
  includes: string[];
  outcomes: string[];
  href: string;
}

export interface Villain {
  name: string;
  text: string;
}

export interface Step {
  step: string;
  title: string;
  text: string;
}

export interface Change {
  title: string;
  text: string;
}

export interface Testimonial {
  quote: string;
  attribution: string;
  track: Track;
  sample: true;
}

export interface Faq {
  q: string;
  a: string;
}

export interface NavItemDef {
  label: string;
  href: string;
}

export const HERO_CALL = {
  name: "Hero's Call",
  minutes: 30,
  price: 350,
  format: "Online · 1:1",
  summary:
    "A paid, focused conversation to work out what is going on, what you have already tried, and whether coaching is the right fit.",
  credit: "Credited toward a package booked within 7 days.",
  forKids:
    "For kids, this call is with the parent or guardian. Your child can join for the last ten minutes if they want to.",
  forAdults: "For adults, this is a straight conversation with you.",
};

export const ORIGIN_STORY: Offer = {
  id: "origin-story",
  track: "kids",
  name: "The Origin Story",
  eyebrow: "Kids 7–14 · Four sessions",
  ages: "7–14",
  format: "4 × 60 min · in person · Bellville",
  price: 2800,
  deposit: 1400,
  summary:
    "A four-session coaching adventure for a kid who needs a room to find what lights them up — and a way to use it in real life.",
  includes: [
    "30-minute parent intake",
    "Four 60-minute 1:1 sessions",
    "30-minute parent debrief",
    "One-page Hero Map",
    "Parent guide and mission card",
  ],
  outcomes: [
    "Name what lights them up",
    "Turn it into a strength",
    "Use it in a real situation",
    "Tell the story of what they did",
  ],
  href: "/book",
};

export const HERO_JOURNEY: Offer = {
  id: "hero-journey",
  track: "adults",
  name: "The Hero's Journey",
  eyebrow: "Adults 18–45 · Four sessions",
  ages: "18–45",
  format: "4 × 60 min · Bellville or online",
  price: 3200,
  deposit: 1600,
  summary:
    "Four sessions for the adult who is good at getting things done and not sure why it all feels flat. Find a direction you can actually run with.",
  includes: [
    "30-minute intake",
    "Four 60-minute 1:1 sessions",
    "30-day action plan",
    "Working notes and experiments",
    "One-page direction map",
  ],
  outcomes: [
    "Name what is draining you",
    "Find the pattern underneath it",
    "Run one real experiment",
    "Leave with a 30-day plan",
  ],
  href: "/adults",
};

export const OFFERS: Offer[] = [ORIGIN_STORY, HERO_JOURNEY];

export const VILLAINS_KIDS: Villain[] = [
  {
    name: "The Comparison Trap",
    text: "Everyone else looks further ahead, louder, better. The thing they are actually good at gets buried under everyone else's highlight reel.",
  },
  {
    name: "The Screen That Eats the Afternoon",
    text: "Not a moral panic. Just the quiet way an afternoon disappears before they have tried the thing they were curious about.",
  },
  {
    name: "The Group",
    text: "The room decides who is allowed to be weird. Kids learn fast which parts of themselves are safe to bring to the table.",
  },
  {
    name: "The Voice That Says Don't Try",
    text: "The one that arrives before the first attempt: 'I'm not good at this.' It sounds like protection. It behaves like a cage.",
  },
];

export const VILLAINS_ADULTS: Villain[] = [
  {
    name: "The Flat Days",
    text: "You are functioning. You are delivering. You are also quietly wondering when the colour went out of the room.",
  },
  {
    name: "The Shoulds",
    text: "A calendar full of obligations and a head full of other people's definitions of a life that is going well.",
  },
  {
    name: "The Comparison Trap",
    text: "Everyone else seems to have found their thing. You are still opening tabs.",
  },
  {
    name: "The Waiting Room",
    text: "The perfect plan never arrives, so the next version of your life stays in the waiting room with you.",
  },
];

export const HERO_CODE: Step[] = [
  {
    step: "01",
    title: "Find",
    text: "Name what lights them up. Not what they are already good at — the thing they cannot stop doing when nobody is grading it.",
  },
  {
    step: "02",
    title: "Train",
    text: "Turn it into a strength. Small reps, real practice, a little stretch. The point is evidence, not performance.",
  },
  {
    step: "03",
    title: "Use",
    text: "Take it into a place that matters: school, home, friendships, the thing they usually avoid.",
  },
  {
    step: "04",
    title: "Show",
    text: "Tell the story of what they did. A demo, a paragraph, a poster, a conversation. Proof they can point to.",
  },
];

export const PROCESS_KIDS: Step[] = [
  {
    step: "01",
    title: "Book a Hero's Call",
    text: "Thirty minutes online with you, the parent or guardian. R350, credited toward a package within 7 days.",
  },
  {
    step: "02",
    title: "Parent intake",
    text: "What you are seeing, what you have tried, what you want to be different. Consent and practical details get sorted here.",
  },
  {
    step: "03",
    title: "Four sessions",
    text: "One-to-one, after school, in Bellville. Find, train, use, show. A small mission between sessions.",
  },
  {
    step: "04",
    title: "Parent debrief",
    text: "You get the Hero Map, a parent guide, and a clear next mission. No mystery, no report-card language.",
  },
];

export const PROCESS_ADULTS: Step[] = [
  {
    step: "01",
    title: "Book a Hero's Call",
    text: "Thirty minutes online. R350, credited toward a package within 7 days.",
  },
  {
    step: "02",
    title: "Intake",
    text: "Where you are, what is draining you, and what a useful direction would look like.",
  },
  {
    step: "03",
    title: "Four sessions",
    text: "Find the pattern, run a real experiment, and build a direction you can test.",
  },
  {
    step: "04",
    title: "The 30-day plan",
    text: "Leave with one page, three moves, and a way to tell whether it is working.",
  },
];

export const CHANGES_KIDS: Change[] = [
  {
    title: "They get language for what they bring",
    text: "Not 'I'm shy' or 'I'm not good at anything.' A specific, usable sentence about the thing they are good at and the thing they love.",
  },
  {
    title: "They practise the thing they avoid",
    text: "One small rep at a time, in a room where they are allowed to be bad at it first. Confidence follows evidence, not pep talks.",
  },
  {
    title: "You get a map, not a mystery",
    text: "A one-page Hero Map, a parent guide, and a next mission you can actually support at home.",
  },
];

export const CHANGES_ADULTS: Change[] = [
  {
    title: "A direction, not a personality test",
    text: "No label that puts you in a box. A working hypothesis about what gives you energy and what quietly takes it away.",
  },
  {
    title: "A plan you can actually run",
    text: "One page, three moves, and a 30-day window. Small enough to start, specific enough to learn from.",
  },
  {
    title: "A language for what is draining you",
    text: "You leave able to name the pattern without turning it into a character flaw.",
  },
];

export const TESTIMONIALS: Testimonial[] = [
  {
    quote:
      "He started saying 'I'm the kind of kid who…' instead of 'I'm not good at…'. That sentence change was worth the whole thing.",
    attribution: "Parent of a 9-year-old · Bellville",
    track: "kids",
    sample: true,
  },
  {
    quote:
      "The Hero Map gave us language for what we were already seeing. It made the conversations at home much less abstract.",
    attribution: "Parent of a 12-year-old · Bellville",
    track: "kids",
    sample: true,
  },
  {
    quote:
      "I stopped waiting for the perfect plan and picked one direction for thirty days. It was the first time in a year I felt like I was moving.",
    attribution: "Adult client · 34",
    track: "adults",
    sample: true,
  },
];

export const KIDS_FAQS: Faq[] = [
  {
    q: "What ages do you coach?",
    a: "The kids' track is for ages 7–14. The adult track is for 18–45. If your child is 15–17, email me and we will work out whether a tailored package makes sense.",
  },
  {
    q: "Is this therapy?",
    a: "No. Coaching is not therapy, diagnosis or medical treatment. We work on strengths, direction and action. If your child needs clinical support, coaching is not a substitute for it.",
  },
  {
    q: "What happens in a session?",
    a: "A conversation, a small piece of practice, and one mission for the week. Sessions are 60 minutes. The point is not to perform; it is to notice what is true and try something with it.",
  },
  {
    q: "Do I stay for the session?",
    a: "A parent or guardian must complete the booking and sign the consent form before the first session. You sign your child in and out at the door, and you are welcome to stay for the first session. We do not provide transport.",
  },
  {
    q: "Where is the studio?",
    a: "The studio is in Bellville, Cape Town. The exact address is shared when your session is confirmed. Sessions are one-to-one and by appointment.",
  },
  {
    q: "How does the Hero's Call work?",
    a: "It is a 30-minute online call with you, the parent or guardian. It costs R350 and is credited toward a package if you book within 7 days. Your child can join for the last ten minutes if they want to.",
  },
  {
    q: "How much is the kids' package?",
    a: "The Origin Story is R2,800 for four 60-minute sessions, a parent intake, a parent debrief and the Hero Map. A 50% deposit of R1,400 holds the place; the balance is due before the first session.",
  },
  {
    q: "What if my child is shy?",
    a: "Quiet kids are welcome. There is no pressure to perform or share more than they want to. You know your child best, so the parent intake is part of the process.",
  },
  {
    q: "What if we need to reschedule?",
    a: "Give at least 48 hours' notice and we will find another slot. Packages are valid for eight weeks from the first session. Missed sessions without notice are not refunded.",
  },
  {
    q: "Do you take groups or schools?",
    a: "Not yet. The first focus is one-to-one coaching. If you want to be first in line for a group or school workshop, email meypower@meyempire.com.",
  },
  {
    q: "What about photos?",
    a: "No photos of your child are used on this site without a separate, specific consent. The initial consent form is about coaching, not marketing.",
  },
  {
    q: "Is coaching confidential?",
    a: "What your child shares stays between us, except where we need to keep them safe. We agree the boundaries with you before the first session.",
  },
];

export const ADULT_FAQS: Faq[] = [
  {
    q: "Who is the adult track for?",
    a: "Adults 18–45 who feel flat, stuck, over-committed or pointed in the wrong direction. Burnout, purpose, confidence and the next step are the usual themes.",
  },
  {
    q: "Is this therapy?",
    a: "No. Coaching is not therapy, diagnosis or medical treatment. We work on direction, patterns and action. If you need clinical support, coaching is not a substitute for it.",
  },
  {
    q: "What happens in a session?",
    a: "A structured conversation, a pattern to test, and one experiment for the week. Sessions are 60 minutes. You leave with something to run, not just something to think about.",
  },
  {
    q: "Where do sessions happen?",
    a: "In Bellville or online. The Hero's Call is always online. We agree the format before the package starts.",
  },
  {
    q: "How does the Hero's Call work?",
    a: "Thirty minutes online, R350, credited toward a package booked within 7 days. It is a real conversation, not a sales script.",
  },
  {
    q: "How much is the adult package?",
    a: "The Hero's Journey is R3,200 for four 60-minute sessions, an intake and a 30-day plan. A 50% deposit of R1,600 holds the place; the balance is due before the first session.",
  },
  {
    q: "What if I am outside 18–45?",
    a: "Email meypower@meyempire.com and tell me what you are looking for. I would rather have an honest conversation than squeeze you into the wrong package.",
  },
  {
    q: "What if I need to reschedule?",
    a: "Give at least 48 hours' notice and we will find another slot. Packages are valid for eight weeks from the first session.",
  },
  {
    q: "Is it confidential?",
    a: "Yes, within the limits we agree upfront. What you share stays between us unless there is a safety or legal reason to do otherwise.",
  },
];

export const NAV_ITEMS: NavItemDef[] = [
  { label: "Young Heroes", href: "/#young-heroes" },
  { label: "How it works", href: "/#how" },
  { label: "Pricing", href: "/#pricing" },
  { label: "Adults", href: "/adults" },
  { label: "FAQ", href: "/#faq" },
];

export const CONTACT = {
  email: "meypower@meyempire.com",
  area: "Bellville, Cape Town",
  /** The exact street address is shared when a session is confirmed. */
  street: "Bellville, Cape Town",
  addressNote: "The exact address is shared when your session is confirmed.",
  hours: "By appointment · after school and early evening",
  response: "within one working day",
};

export const FOUNDER = {
  /** TODO: add your name, a short story and a portrait when you are ready. */
  name: "",
  role: "Founder & coach",
  bio: "MeyPower Academy is a small coaching practice in Bellville. The idea is simple: too many kids get told to pick a safe subject before they have had a chance to find the thing they cannot stop doing. This is the room where they get to find it, practise it, and use it.",
  photo: "",
  photoAlt: "MeyPower Academy bolt emblem",
};

export function formatRand(value: number): string {
  return `R${value.toLocaleString("en-US")}`;
}
