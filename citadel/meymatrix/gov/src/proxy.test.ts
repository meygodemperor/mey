/**
 * Gov AI-proxy tests — run: `node --test src/*.test.ts`
 * First-topic match wins; no match abstains, never guesses (PLAN §8.3).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { decideProxyVote } from "./proxy.ts";

test("proxy: first matching topic in matter-topic order wins", () => {
  const d = decideProxyVote({
    positions: { housing: "for", transport: "against" },
    matterTopics: ["transport", "housing"],
    topicLabels: { transport: "Transport" },
  });
  assert.equal(d.choice, "against");
  assert.match(d.rationale, /Your position on Transport is against/);
});

test("proxy: an abstain is itself a recorded position and matches", () => {
  const d = decideProxyVote({
    positions: { parks: "abstain" },
    matterTopics: ["parks"],
  });
  assert.equal(d.choice, "abstain");
  assert.match(d.rationale, /Your position on parks is abstain/);
});

test("proxy: topic label falls back to the raw topic string", () => {
  const d = decideProxyVote({
    positions: { roads: "for" },
    matterTopics: ["roads"],
  });
  assert.equal(d.choice, "for");
  assert.match(d.rationale, /Your position on roads is for/);
});

test("proxy: no matching position abstains and says why", () => {
  const d = decideProxyVote({
    positions: { housing: "for" },
    matterTopics: ["water", "roads"],
  });
  assert.equal(d.choice, null);
  assert.match(d.rationale, /abstains rather than guess/);
  assert.match(d.rationale, /water, roads/);
});

test("proxy: a matter with no topics cannot match anything", () => {
  const d = decideProxyVote({ positions: { housing: "for" }, matterTopics: [] });
  assert.equal(d.choice, null);
  assert.match(d.rationale, /abstains rather than guess/);
});
