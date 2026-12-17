/**
 * @meymatrix/gov AI-proxy decisions (PLAN §8.3): rule-based, never guesses.
 * The proxy casts only when the owner has a recorded position matching one
 * of the matter's topics — the first matching topic in matter-topic order
 * wins. Otherwise it abstains with a plain-language explanation.
 */
import type { Choice } from "./types.ts";

export interface ProxyVoteInput {
  /** Owner's recorded positions by topic. */
  positions: Record<string, Choice>;
  /** The matter's topics, in priority order. */
  matterTopics: string[];
  /** Optional human labels for topics, used in the rationale. */
  topicLabels?: Record<string, string>;
}

export interface ProxyDecision {
  choice: Choice | null;
  rationale: string;
}

export function decideProxyVote(input: ProxyVoteInput): ProxyDecision {
  for (const topic of input.matterTopics) {
    if (!Object.hasOwn(input.positions, topic)) continue;
    const choice = input.positions[topic];
    const label = input.topicLabels?.[topic] ?? topic;
    return {
      choice,
      rationale: `Your position on ${label} is ${choice}. This matter concerns ${label}, so your proxy votes ${choice}.`,
    };
  }
  const topics = input.matterTopics.length > 0 ? input.matterTopics.join(", ") : "none";
  return {
    choice: null,
    rationale: `No recorded position matches this matter's topics (${topics}). Your proxy abstains rather than guess.`,
  };
}
