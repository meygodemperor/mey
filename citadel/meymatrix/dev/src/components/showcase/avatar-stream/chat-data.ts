/**
 * Chat content for the mockup. Import-free on purpose: this module is pulled
 * into the client bundle, so it must not drag `@meymatrix/ui` along with it.
 */
export const VIEWERS = "1,204";

export interface MockChatMessage {
  id: string;
  nick: string;
  text: string;
  /** `HH:MM`, printed beside the nick. Arrivals stamp from the clock. */
  time: string;
  tone?: "hero" | "mod";
}

export const CHAT_SEED: MockChatMessage[] = [
  { id: "s1", time: "12:01", nick: "capewatch", text: "the rays actually read at 1080p" },
  { id: "s2", time: "12:01", nick: "nine_lives", text: "sticker tilt is perfect, don't touch it" },
  { id: "s3", time: "12:02", nick: "MeyVanguard", text: "edge relay is up, HLS about 2s behind", tone: "hero" },
  { id: "s4", time: "12:03", nick: "bellville_local", text: "the kids think the countdown is a movie" },
  { id: "s5", time: "12:04", nick: "gremlin_of_grounds", text: "chat is a mockup, don't panic", tone: "mod" },
  { id: "s6", time: "12:05", nick: "hero_in_training", text: "is the day pass still register-interest?" },
  { id: "s7", time: "12:06", nick: "capewatch", text: "kids under 12 free, says so on the page" },
  { id: "s8", time: "12:07", nick: "sticker_goblin", text: "rotate it one more degree. coward." },
  { id: "s9", time: "12:08", nick: "MeyCult", text: "fire element wants the slot next door", tone: "hero" },
  { id: "s10", time: "12:09", nick: "bellville_local", text: "see you at the athletics stadium" },
  { id: "s11", time: "12:10", nick: "MeyFoundry", text: "grounds map is pinned to the right gate", tone: "hero" },
  { id: "s12", time: "12:11", nick: "capewatch", text: "the eye follows my cursor. unsettling. love it." },
  { id: "s13", time: "12:12", nick: "nine_lives", text: "no notes, ship the strip" },
  { id: "s14", time: "12:13", nick: "gremlin_of_grounds", text: "be nice, it's a mockup", tone: "mod" },
];

/** Cycled into the log one at a time so the panel feels live. */
export const CHAT_ARRIVALS: Array<Omit<MockChatMessage, "time">> = [
  { id: "a1", nick: "sunday_best", text: "that countdown holds on the angel numbers, watch 11:11" },
  { id: "a2", nick: "nine_lives", text: "chat is moving faster than the build" },
  { id: "a3", nick: "capewatch", text: "someone clip the moment the sticker lands" },
  { id: "a4", nick: "MeyEmpire", text: "MeyEmpire approves this strip", tone: "hero" },
  { id: "a5", nick: "bellville_local", text: "30 Jan is going to be enormous" },
  { id: "a6", nick: "sunday_best", text: "pov: you're refreshing the festival page at 09:31" },
  { id: "a7", nick: "capewatch", text: "cape check ✅" },
  { id: "a8", nick: "hero_in_training", text: "the sun emblem hits different at 1080p" },
  { id: "a9", nick: "gremlin_of_grounds", text: "two minutes to the next title card", tone: "mod" },
  { id: "a10", nick: "sticker_goblin", text: "paper grain is doing a lot of work here" },
];
