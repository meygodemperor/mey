import { useEffect, useState } from "react";
import type { ChatMessage } from "./chat";
import { FESTIVAL, FESTIVAL_TARGET } from "./festival";
import { FestivalLockup } from "./festival-lockup";
import { FestivalCountdown } from "./vendored/countdown";
import { AvatarEye } from "./vendored/eye";

/**
 * The ?demo=1 stage: the mock's own content — the countdown page inside the
 * stream frame and a simulated chat — so the appliance can be checked (and
 * styled) without the laptop publishing or Twitch being live.
 */
export function DemoScreen() {
  return (
    <div className="mey-screen">
      <div className="mey-screen-page">
        <div className="mey-screen-eye">
          <AvatarEye living />
        </div>
        <FestivalLockup className="mey-screen-lockup" />
        <FestivalCountdown
          target={FESTIVAL_TARGET}
          label={`the ${FESTIVAL.name}`}
          doneLabel="GATES OPEN"
          className="mey-screen-clock"
        />
      </div>
    </div>
  );
}

const SEED: ChatMessage[] = [
  { id: "d1", time: "12:01", nick: "capewatch", text: "the rays actually read at 720p" },
  { id: "d2", time: "12:01", nick: "nine_lives", text: "sticker tilt is perfect, don't touch it" },
  { id: "d3", time: "12:02", nick: "MeyVanguard", text: "edge relay is up, HLS about 2s behind", tone: "hero" },
  { id: "d4", time: "12:03", nick: "bellville_local", text: "the kids think the countdown is a movie" },
  { id: "d5", time: "12:04", nick: "gremlin_of_grounds", text: "this is the stage, not a website", tone: "mod" },
  { id: "d6", time: "12:05", nick: "hero_in_training", text: "is the day pass still register-interest?" },
  { id: "d7", time: "12:06", nick: "capewatch", text: "kids under 12 free, says so on the page" },
  { id: "d8", time: "12:07", nick: "sticker_goblin", text: "rotate it one more degree. coward." },
];

const ARRIVALS: Array<Omit<ChatMessage, "id" | "time">> = [
  { nick: "sunday_best", text: "that countdown holds on the angel numbers, watch 11:11" },
  { nick: "nine_lives", text: "chat is moving faster than the build" },
  { nick: "capewatch", text: "someone clip the moment the sticker lands" },
  { nick: "MeyParadise", text: "MeyParadise approves this strip", tone: "hero" },
  { nick: "bellville_local", text: "30 Jan is going to be enormous" },
  { nick: "sticker_goblin", text: "paper grain is doing a lot of work here" },
];

const ARRIVAL_MS = 7000;
const MAX_LINES = 10;

function clockNow(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

export function useDemoChat() {
  const [messages, setMessages] = useState<ChatMessage[]>(SEED);

  useEffect(() => {
    let cursor = 0;
    let seq = 0;
    const id = window.setInterval(() => {
      const template = ARRIVALS[cursor % ARRIVALS.length];
      cursor += 1;
      seq += 1;
      setMessages((prev) =>
        [...prev, { ...template, id: `${template.nick}-${seq}`, time: clockNow() }].slice(-MAX_LINES),
      );
    }, ARRIVAL_MS);
    return () => window.clearInterval(id);
  }, []);

  return { messages, viewers: "1,204" };
}
