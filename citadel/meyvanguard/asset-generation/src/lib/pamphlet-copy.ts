/**
 * The MeyVanguard pamphlet — panel copy, three languages.
 *
 * One DL tri-fold, authored for a potential hero (a prospective member), not a
 * voter. It explains the party and the machine — never meetings; events live in
 * the app. Milestones carry years only, no electoral figures.
 *
 * Plain-language rules applied: sentences under 25 words, one idea per line,
 * 5–9 word headings, active voice, no jargon. Brand names stay "MeyVanguard"
 * (full) in strings; the renderer swaps them for the lockup component.
 */

export type PamphletLang = "en" | "af" | "xh";

export interface PamphletItem {
  n: string;
  title: string;
  body: string;
}

export interface PamphletMilestone {
  year: string;
  title: string;
}

export interface PamphletCopy {
  lang: PamphletLang;
  /** Headword used in the panel-corner language chip. */
  langLabel: string;
  /** `<html lang>` value. */
  htmlLang: string;
  cover: {
    eyebrow: string;
    creed: string;
    hook: string;
  };
  flap: {
    headline: string;
    body: string;
    pull: string;
  };
  values: {
    eyebrow: string;
    title: string;
    intro: string;
    items: PamphletItem[];
  };
  machine: {
    eyebrow: string;
    title: string;
    intro: string;
    steps: PamphletItem[];
    note: string;
  };
  join: {
    eyebrow: string;
    title: string;
    intro: string;
    rights: string[];
    milestonesTitle: string;
    milestones: PamphletMilestone[];
    cta: string;
    ctaLine: string;
  };
  back: {
    joinTitle: string;
    joinSteps: string[];
    contactTitle: string;
    web: string;
    email: string;
    imprintPrinter: string;
    imprintPublisher: string;
    abbrev: string;
  };
}

const EN: PamphletCopy = {
  lang: "en",
  langLabel: "English",
  htmlLang: "en-ZA",
  cover: {
    eyebrow: "A movement for decentralised democracy",
    creed: "Awaken. Overcome. Transcend.",
    hook: "Power to the people, by its heroes.",
  },
  flap: {
    headline: "We don't want your vote. We want your voice.",
    body: "MeyVanguard is a registered political party and a non-profit company. We do not collect power — we hand it back. Every authority we win is held in trust for the community it came from, written into the open ledger, and worked until it makes itself unnecessary.",
    pull: "Authority is a loan from the people. It gets paid back.",
  },
  values: {
    eyebrow: "What we believe",
    title: "Nine things we do not compromise",
    intro: "The founding values. They outrank every office.",
    items: [
      { n: "01", title: "Every hero", body: "Awakening before dogma." },
      { n: "02", title: "Power to the lowest", body: "The ward before the province." },
      { n: "03", title: "Authority as trust", body: "Held for the people, never owned." },
      { n: "04", title: "Many agencies, one awakening", body: "Diversity of form, unity of purpose." },
      { n: "05", title: "The open ledger", body: "Nothing hidden, nothing hoarded." },
      { n: "06", title: "The leader who leaves", body: "The duty to make yourself unnecessary." },
      { n: "07", title: "Law, vote and service", body: "The movement never advances by force." },
      { n: "08", title: "Nobody divided", body: "No race, no sex, no creed divides us." },
      { n: "09", title: "Free to leave", body: "To found, to join, to go — always free." },
    ],
  },
  machine: {
    eyebrow: "How the machine works",
    title: "Not a promise — a machine",
    intro: "Four moves, repeated by every hero.",
    steps: [
      { n: "01", title: "Awaken", body: "Join the movement. Membership is free. You arrive as a hero, not a follower." },
      { n: "02", title: "Find your Agency", body: "Join the Agency where you live, or found your own. Any hero, any community, no permission." },
      { n: "03", title: "Vote or delegate", body: "Decide every issue yourself, or lend your voice to a hero you trust — or an AI that votes as you would. Revoke it any time." },
      { n: "04", title: "Absorb and return", body: "Take real authority, record every bit of it in the open, and work to make your own office unnecessary." },
    ],
    note: "There is no permanent leader. Rank is responsibility, never more votes. Every decision lands in the open ledger, and the people may fork the system at any time.",
  },
  join: {
    eyebrow: "What it costs you",
    title: "Nothing. The Legion is free.",
    intro: "With voluntary contribution, never a fee to belong.",
    rights: [
      "Open to any hero 18 and over. Youth heroes, 14 to 17.",
      "No oath. No ritual. Accept the constitution in writing.",
      "Belong to another party? Allowed — and encouraged.",
      "No one is refused for race, sex, creed, disability or belief.",
      "An equal vote in the Party Realm. A weighted vote at home.",
      "Recall any delegate, any time.",
    ],
    milestonesTitle: "Where we are going",
    milestones: [
      { year: "2026", title: "Found and register the party" },
      { year: "2026–28", title: "Build the machine" },
      { year: "2029", title: "Win seats and a national voice" },
      { year: "2034", title: "Win the majority and the mandate" },
      { year: "Beyond", title: "Rewrite the rules" },
    ],
    cta: "Write your name in the book",
    ctaLine: "Free. Eighteen and over. No oath required.",
  },
  back: {
    joinTitle: "Join in three moves",
    joinSteps: [
      "Open meyvanguard.com on your phone.",
      "Find the Agency where you live — or found one.",
      "Accept the constitution. You are a hero.",
    ],
    contactTitle: "Talk to a hero",
    web: "meyvanguard.com",
    email: "info@meyvanguard.com",
    imprintPrinter: "Printed by [PRINTER NAME, FULL ADDRESS]",
    imprintPublisher:
      "Published by MeyVanguard (MEYVANGD) · 1 Nagenoeg, 13 Weltevreden Street, Bellville, Cape Town · info@meyvanguard.com",
    abbrev: "MEYVANGD",
  },
};

const AF: PamphletCopy = {
  lang: "af",
  langLabel: "Afrikaans",
  htmlLang: "af-ZA",
  cover: {
    eyebrow: "'n Beweging vir gedesentraliseerde demokrasie",
    creed: "Ontwaak. Oorkom. Styg.",
    hook: "Mag aan die mense, deur hul helde.",
  },
  flap: {
    headline: "Ons vra nie jou stem vir mag nie. Ons wil jou stem laat hoor.",
    body: "MeyVanguard is 'n geregistreerde politieke party en 'n nie-winsgewende maatskappy. Ons versamel nie mag nie — ons gee dit terug. Elke gesag wat ons wen, word in trust vir die gemeenskap gehou, in die oop grootboek geskryf, en daar word gewerk tot dit oorbodig raak.",
    pull: "Gesag is 'n lening van die mense. Dit word terugbetaal.",
  },
  values: {
    eyebrow: "Wat ons glo",
    title: "Nege dinge waaroor ons nie kompromie maak nie",
    intro: "Die grondliggende waardes. Hulle staan bo elke amp.",
    items: [
      { n: "01", title: "Elke held", body: "Ontwaking voor dogma." },
      { n: "02", title: "Mag na die onderste", body: "Die wyk voor die provinsie." },
      { n: "03", title: "Gesag as trust", body: "Gehou vir die mense, nooit besit nie." },
      { n: "04", title: "Baie agentskappe, een ontwaking", body: "Verskeidenheid van vorm, eenheid van doel." },
      { n: "05", title: "Die oop grootboek", body: "Niks weggesteek, niks opgegaar nie." },
      { n: "06", title: "Die leier wat vertrek", body: "Die plig om jouself oorbodig te maak." },
      { n: "07", title: "Reg, stem en diens", body: "Die beweging vorder nooit met geweld nie." },
      { n: "08", title: "Niemand verdeel nie", body: "Geen ras, geslag of geloof verdeel ons nie." },
      { n: "09", title: "Vry om te gaan", body: "Om te stig, aan te sluit, te verlaat — altyd vry." },
    ],
  },
  machine: {
    eyebrow: "Hoe die masjien werk",
    title: "Nie 'n belofte nie — 'n masjien",
    intro: "Vier bewegings, herhaal deur elke held.",
    steps: [
      { n: "01", title: "Ontwaak", body: "Sluit aan by die beweging. Lidmaatskap is gratis. Jy kom as 'n held, nie 'n volgeling nie." },
      { n: "02", title: "Vind jou Agentskap", body: "Sluit aan by die Agentskap waar jy woon, of stig jou eie. Enige held, enige gemeenskap, geen toestemming." },
      { n: "03", title: "Stem of delegeer", body: "Besluit elke kwessie self, of leen jou stem aan 'n held wat jy vertrou — of aan 'n KI wat stem soos jy. Herroep dit enige tyd." },
      { n: "04", title: "Absorbeer en gee terug", body: "Neem werklike gesag, teken elke stuk daarvan in die ope grootboek op, en werk om jou eie amp oorbodig te maak." },
    ],
    note: "Daar is geen permanente leier nie. Rang is verantwoordelikheid, nooit meer stemme nie. Elke besluit beland in die oop grootboek, en die mense mag die stelsel enige tyd vurk.",
  },
  join: {
    eyebrow: "Wat dit jou kos",
    title: "Niks. Die Legioen is gratis.",
    intro: "Met vrywillige bydrae, nooit 'n fooi om te behoort nie.",
    rights: [
      "Oop vir enige held van 18 en ouer. Jeughelde, 14 tot 17.",
      "Geen eed. Geen ritueel. Aanvaar die grondwet skriftelik.",
      "Hoort jy aan 'n ander party? Toegelaat — en aangemoedig.",
      "Niemand word geweier weens ras, geslag, geloof, gestremdheid of oortuiging nie.",
      "'n Gelyke stem in die Party-ryk. 'n Geweegde stem waar jy woon.",
      "Herroep enige afgevaardigde, enige tyd.",
    ],
    milestonesTitle: "Waarheen ons op pad is",
    milestones: [
      { year: "2026", title: "Stig en registreer die party" },
      { year: "2026–28", title: "Bou die masjien" },
      { year: "2029", title: "Wen setels en 'n nasionale stem" },
      { year: "2034", title: "Wen die meerderheid en die mandaat" },
      { year: "Daarna", title: "Skryf die reëls oor" },
    ],
    cta: "Skryf jou naam in die boek",
    ctaLine: "Gratis. Agtien en ouer. Geen eed nodig nie.",
  },
  back: {
    joinTitle: "Sluit in drie bewegings aan",
    joinSteps: [
      "Maak meyvanguard.com oop op jou foon.",
      "Vind die Agentskap waar jy woon — of stig een.",
      "Aanvaar die grondwet. Jy is 'n held.",
    ],
    contactTitle: "Praat met 'n held",
    web: "meyvanguard.com",
    email: "info@meyvanguard.com",
    imprintPrinter: "Gedruk deur [DRUKKERNAAM, VOLLE ADRES]",
    imprintPublisher:
      "Uitgegee deur MeyVanguard (MEYVANGD) · 1 Nagenoeg, 13 Weltevreden Street, Bellville, Kaapstad · info@meyvanguard.com",
    abbrev: "MEYVANGD",
  },
};

const XH: PamphletCopy = {
  lang: "xh",
  langLabel: "isiXhosa",
  htmlLang: "xh-ZA",
  cover: {
    eyebrow: "Umbutho wentando yesininzi esasazwe ezithilini",
    creed: "Vuka. Yoyisa. Dlula.",
    hook: "Amandla ebantwini, ngamagorha abo.",
  },
  flap: {
    headline: "Asiyifuni ivoti yakho. Sifuna ilizwi lakho.",
    body: "I-MeyVanguard liqela lezopolitiko elibhalisiweyo, ikwayinkampani engenzi nzuzo. Asiqokeleli mandla — siwabuyisela ebantwini. Lonke igunya esilifumeneyo ligcinelwa uluntu olwaluvela kulo, libhalwe kwincwadi evulekileyo, kwaye sisebenza de lingabi safuneka.",
    pull: "Igunya yimali-mboleko evela ebantwini. Iyabuyiselwa.",
  },
  values: {
    eyebrow: "Into esiyikholelwayo",
    title: "Izinto ezilithoba esingaguquki kuzo",
    intro: "Iinqobo ezisisiseko. Zingaphezulu kwaso nasiphi na isikhundla.",
    items: [
      { n: "01", title: "Igorha ngalinye", body: "Ukuvuka ngaphambi kwenkolo." },
      { n: "02", title: "Amandla aya ezantsi", body: "Iwadi ngaphambi kwephondo." },
      { n: "03", title: "Igunya njengokuthembeka", body: "Ligcinelwa abantu, alinini." },
      { n: "04", title: "Iiarhente ezininzi, ukuvuka kube kunye", body: "Ukuhluka kwendlela, umanyano ngenjongo." },
      { n: "05", title: "Incwadi evulekileyo", body: "Akukho nto ifihliweyo okanye egciniweyo." },
      { n: "06", title: "Inkokeli eya kude", body: "Umsebenzi wokuba ungabi safuneka." },
      { n: "07", title: "Umthetho, ivoti nenkonzo", body: "Umbutho awuqhubeli ngamandla." },
      { n: "08", title: "Akukho mntu wahlulwayo", body: "Akukho buhlanga, isini okanye inkolo esahlulayo." },
      { n: "09", title: "Ukhululekile ukuhamba", body: "Ukuseka, ukujoyina, ukushiya — kukhululekile." },
    ],
  },
  machine: {
    eyebrow: "Indlela umatshini osebenza ngayo",
    title: "Asisosithembiso — ngumatshini",
    intro: "Amanyathelo amane, aphindwa ligorha ngalinye.",
    steps: [
      { n: "01", title: "Vuka", body: "Joyina umbutho. Ubulungu simahla. Ungena njengegorha, hayi umlandeli." },
      { n: "02", title: "Fumana iArhente yakho", body: "Joyina iArhente apho uhlala khona, okanye yeka eyakho. Naliphi igorha, naluphi uluntu, ngaphandle kwemvume." },
      { n: "03", title: "Vota okanye uthumele", body: "Gqiba umba ngamnye ngokwakho, okanye uboleke ilizwi lakho kwigorha olithembayo — okanye kwi-AI evota njengawe. Yirhoxise nanini na." },
      { n: "04", title: "Fumana amandla, uwabuyisele", body: "Thatha igunya lokwenyani, ubhale yonke into kwincwadi evulekileyo, usebenzele ukuba isikhundla sakho singabi safuneka." },
    ],
    note: "Akukho nkokeli isisigxina. Izinga luxanduva, hayi iivoti ezininzi. Isigqibo ngasinye sifakwa kwincwadi evulekileyo, kwaye abantu banokuwuguqula umcimbi nanini na.",
  },
  join: {
    eyebrow: "Kubiza ntoni kuwe",
    title: "Akukho nto. Umkhosi simahla.",
    intro: "Ngomnikelo wokuzithandela, hayi imali yokuba lilungu.",
    rights: [
      "Kuvulelekile kuyo yonke igorha elineminyaka eyi-18 nangaphezulu. Amagorha oLutsha, 14 ukuya 17.",
      "Akukho sifungo. Akukho siko. Yamkela umgaqo-siseko ngokubhala.",
      "Uvela kwelinye iqela? Kuvunyelwe — kwaye kuyakhuthazwa.",
      "Akukho mntu owalwe ngenxa yobuhlanga, isini, inkolo, ukukhubazeka okanye inkolelo.",
      "Ivoti elilinganayo kwiNdawo yeQela. Ivoti enesisindo ekhaya.",
      "Rhoxisa nawuphi umthunywa, nanini na.",
    ],
    milestonesTitle: "Apho siya khona",
    milestones: [
      { year: "2026", title: "Siseka kwaye sibhalise iqela" },
      { year: "2026–28", title: "Sakha umatshini" },
      { year: "2029", title: "Siphumelela izihlalo nelizwi likazwelonke" },
      { year: "2034", title: "Siphumelela isininzi negunya" },
      { year: "Emva koko", title: "Bhala kwakhona imithetho" },
    ],
    cta: "Bhala igama lakho kwincwadi",
    ctaLine: "Simahla. Ishumi elinesibhozo nangaphezulu. Akukho sifungo.",
  },
  back: {
    joinTitle: "Joyina ngamanyathelo amathathu",
    joinSteps: [
      "Vula meyvanguard.com kwifowuni yakho.",
      "Fumana iArhente apho uhlala khona — okanye yeka enye.",
      "Yamkela umgaqo-siseko. Uligorha.",
    ],
    contactTitle: "Thetha negorha",
    web: "meyvanguard.com",
    email: "info@meyvanguard.com",
    imprintPrinter: "Iprintwe ngu [IGAMA LOMPRINTI, IDILESI EPHELELEYO]",
    imprintPublisher:
      "Ephakanyiswe yi-MeyVanguard (MEYVANGD) · 1 Nagenoeg, 13 Weltevreden Street, Bellville, Cape Town · info@meyvanguard.com",
    abbrev: "MEYVANGD",
  },
};

export const PAMPHLET_COPY: Record<PamphletLang, PamphletCopy> = { en: EN, af: AF, xh: XH };

export const PAMPHLET_LANGS: PamphletLang[] = ["en", "af", "xh"];
