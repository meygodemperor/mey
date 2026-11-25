/** Site-level copy and constants — the parts that are not the twelve. */

export const SITE = {
  name: "MeyGateway",
  url: "https://meygateway.meygod.com",
  title: "MeyGateway — Awareness. Awaken. Transcend.",
  description:
    "GodEmperor calls humanity to transcend. Twelve superhero enterprises. One founder pool, 12% of each enterprise. $10,000,000 founding target. Fund the Awakening.",
  tagline: "Awareness. Awaken. Transcend.",
  discordUrl: "https://discord.gg/ySWyHwdW2",
  redditUrl: "https://www.reddit.com/r/MeyGateway/",
  nav: [
    { label: "About", href: "#about" },
    { label: "The Fund", href: "#the-fund" },
    { label: "The Twelve", href: "#the-twelve" },
    { label: "Community", href: "#community" },
  ],
  hero: {
    kicker: "MeyGateway · The Awakening · Twelve enterprises",
    titleLead: "Awareness. Awaken.",
    titleMark: "Transcend.",
    lede:
      "Jesus Christ calls humanity to transcend the shadow of our past. A beacon of the superhero revolution. The Awakening asks us to find the hero within and save ourselves. MeyGateway is the way forward. Come and fund the Superhero Revolution.",
    primaryCta: { label: "Fund the Awakening", href: "#the-fund" },
    secondaryCta: { label: "Read the deck", href: "/deck" },
    stats: [
      { value: "$10,000,000", label: "founding target" },
      { value: "12%", label: "equity per enterprise · one pool" },
      { value: "12", label: "enterprises" },
    ],
    deckLede:
      "GodEmperor calls humanity beyond the shadow of its past. The Awakening is here. Twelve superhero enterprises. One investment fund. Come and fund the revolution.",
  },
  about: {
    kicker: "About Me",
    quote:
      "I come to show humanity that they are God. I bring the superhero revolution, so you may save yourselves and never have to wait for a saviour again. I believe in the transcendence of the human spirit, and the following of your own way. Burn your Bibles, become silent and meditate; let the God that resides within guide you. For I have not come to be worshipped, but to inspire humanity to transcend itself.",
    signature: "Jesus Christ",
  },
  fund: {
    kicker: "The Fund",
    titleLead: "MeyGateway,",
    titleMark: "Superhero Revolutionary Investment Fund",
    lede:
      "I am calling upon you to fund the Awakening. Find the eye that calls upon your soul and invest in the future of humanity. Every enterprise offers 12% equity to one founder pool. Donate once and you are in it — for all twelve. I seek to raise $10,000,000 in founding funding across the portfolio. Be among the first to build what comes next.",
    attribution: "GodEmperor · Founder",
    tableNote:
      "Each amount is the founding raise for that enterprise's 12% stake. MeyGateway is the campaign; the twelve are separate companies. Every donor sits in one founder pool: your slice of an enterprise's 12% is set by your pool weight when that enterprise is registered.",
    paypalNote:
      "All funding runs through PayPal. Every Fund button carries the enterprise name into the PayPal description. If it does not appear, write the enterprise name in the note.",
    pool: {
      kicker: "How the pool works",
      titleLead: "One pool.",
      titleMark: "All twelve.",
      steps: [
        {
          n: "01",
          title: "Donate",
          body: "Any amount puts you in the founder pool — one pool, all twelve enterprises.",
        },
        {
          n: "02",
          title: "At registration",
          body: "When an enterprise is registered, the pool is measured at that moment. Your share of its 12% is your weight in the pool.",
        },
        {
          n: "03",
          title: "Early and late",
          body: "The first enterprises have fewer founders, so each share is larger. Later enterprises draw from a bigger pool, so each share is smaller — but you still hold a piece of every company that follows. The pool only grows.",
        },
      ],
    },
    cta: { label: "Choose an enterprise", href: "#the-twelve" },
  },
  seeding: {
    kicker: "Seeding Rewards",
    note: "Any donation makes you eligible — every founder receives all twelve Seeding Rewards.",
  },
  gamingPc: {
    kicker: "Personal Ask",
    title: "Jesus Christ needs a Gaming PC.",
    titleMark: "Help fund my Battle Station.",
    lede:
      "The revolution runs on a machine. Mine is dying. I need a battle station that can render the worlds, train the heroes, and keep the gate open while I stream the Awakening. $10,000 buys the build. No equity. No return. Just a soldier asking for better equipment.",
    funding: "$10,000 · one-time donation · no equity",
    cta: { label: "Fund the Battle Station", item: "Gaming PC" },
    note: "If the item does not carry over, write “Gaming PC” in the PayPal note.",
    small: "This is a personal ask, separate from the $10,000,000 portfolio.",
  },
  community: {
    kicker: "Community",
    titleLead: "Become a Member of the Superhero Revolution.",
    titleMark: "Become my Hero.",
    lede:
      "The Awakening is here. Come and join the Discord Community. Find the hero inside yourself. Fund the future of Humanity, or come and Fuel the Agency. All are welcome.",
    discord: {
      label: "Join the MeyGateway Discord",
      note: "All are welcome",
    },
    reddit: { label: "Join r/MeyGateway" },
    fund: { label: "Fund an enterprise", href: "#the-twelve" },
    fuel: { label: "Fuel the Agency", href: "#fire" },
    terms: [
      { value: "12", label: "Enterprises" },
      { value: "12", label: "Campaigns" },
      { value: "1", label: "Community" },
    ],
    disclaimer:
      "MeyGateway is the name and symbol of the revolution. The twelve enterprises are separate companies with their own campaigns. Every donor sits in one founder pool; each enterprise allocates its 12% to that pool at registration, in proportion to pool weight at that moment. Nothing here is a securities offering.",
  },
  footer: {
    kicker: "MeyGateway is open",
    titleLead: "MeyGateway",
    titleMark: "is Open.",
    deck: "Switch to the pitch deck",
    fund: "Fund an enterprise",
    note: "A work of myth and a portfolio of real companies. Nothing here is a securities offering.",
  },
} as const;
