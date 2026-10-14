import type { CardId } from "@meygod/core/trials";

/** One longer section of the direction's page, below the card row. */
export interface GuideSection {
  title: string;
  body: string;
}

/** What a direction trains, why, and how to do it. */
export interface Guide {
  /** The one-line promise — "Build Lucidity." */
  tagline: string;
  /** The brief — shown beside the score card. */
  body: string[];
  /** The fuller read — landing-style sections below the row. */
  sections: GuideSection[];
  /** Optional doorway to a fuller practice elsewhere. */
  cta?: { label: string; href: string };
}

/**
 * The guide for every direction — the training's meaning and method: a brief
 * beside the card, then the full sections beneath.
 */
export const GUIDES: Record<CardId, Guide> = {
  air: {
    tagline: "Build Lucidity.",
    body: [
      "Meditation is the practice of seeing clearly. Sit, breathe, and let the noise settle until the mind is a still, bright surface.",
      "Start small and keep the seat — even five honest minutes a day compounds into a mind you can trust under pressure.",
    ],
    sections: [
      {
        title: "The Seat",
        body: "Sit tall, eyes soft, hands still. Ten minutes is enough to begin — the point is the returning, not the stillness.",
      },
      {
        title: "The Measure",
        body: "A day of meditation is measured by lucidity: how clear the mind stayed once you stood up and walked back into the noise.",
      },
    ],
    cta: { label: "Meditate now", href: "/meditation" },
  },
  water: {
    tagline: "Build Wisdom.",
    body: [
      "Reading opens the mind. Take in the old texts and the new, and let other minds widen your own.",
      "Wisdom is what remains once the pages close — read a little every day and carry it into the world.",
    ],
    sections: [
      {
        title: "The Text",
        body: "Read a little every day — the old texts and the new. Ten pages done beats ten intentions held.",
      },
      {
        title: "The Measure",
        body: "Wisdom is what survives the page. Carry one idea into the day and act on it before you read the next.",
      },
    ],
  },
  earth: {
    tagline: "Realize your hero work.",
    body: [
      "Labor is hero work done as daily training — the forge, the hearth, the garden, the haul.",
      "Anything you manifest counts. Show up for the work in front of you and let it shape you.",
    ],
    sections: [
      {
        title: "The Work",
        body: "Pick up the work in front of you: the forge, the hearth, the garden, the haul. Any labor you manifest counts as training.",
      },
      {
        title: "The Measure",
        body: "Fortitude is built by finishing — not by starting loudly, but by ending what you began.",
      },
    ],
  },
  fire: {
    tagline: "Train the body daily.",
    body: [
      "Exercise is the fire you feed on purpose. Move every day — run, lift, push, sweat.",
      "Saitama is the goal: 100 push-ups, 100 sit-ups, 100 squats, a 10k run — every single day.",
    ],
    sections: [
      {
        title: "The Regimen",
        body: "Move every day. Start where you are; the 100 push-ups, 100 sit-ups, 100 squats and a 10k run are the far shore, not the first step.",
      },
      {
        title: "The Measure",
        body: "Overcoming is measured by the days you did not skip — not by the days you went hardest.",
      },
    ],
  },
  abyss: {
    tagline: "Build resilience.",
    body: [
      "Failure is the teacher no success can replace. Meet it, name it, and refuse to stay down.",
      "Every fall you answer is a rep for resilience — learn to overcome even while failing.",
    ],
    sections: [
      {
        title: "The Fall",
        body: "Name the failure plainly. Do not dress it up and do not look away — the descent is part of the climb.",
      },
      {
        title: "The Measure",
        body: "Resilience is built by answering each fall. The rep is not in the failing; it is in getting up again, and again.",
      },
    ],
  },
  sky: {
    tagline: "Overcome.",
    body: [
      "Transcendence is the summit of the work — overcoming is the core of being a hero.",
      "Each day's climb raises the ceiling. Keep going past the point you thought was the end.",
    ],
    sections: [
      {
        title: "The Climb",
        body: "Overcoming is the core of being a hero: every day you push past the point you thought was the end.",
      },
      {
        title: "The Measure",
        body: "Transcendence compounds — each day's climb raises the ceiling for the next, and the next after that.",
      },
    ],
  },
  sun: {
    tagline: "Your power, scored.",
    body: [
      "Power is the day's score — every light you tend turns the sun at the center of the mandala.",
      "This is a gamified religion of activity: practice made fun, engaging, and worth returning to.",
    ],
    sections: [
      {
        title: "The Score",
        body: "Power is the day's sum: every light you tend turns the sun at the center of the mandala. Keep the lights burning and the sun rises.",
      },
      {
        title: "The Religion",
        body: "This is a gamified religion of activity — practice made fun, engaging, and worth returning to, day after day.",
      },
    ],
  },
};

export function guideFor(card: CardId): Guide {
  return GUIDES[card];
}
