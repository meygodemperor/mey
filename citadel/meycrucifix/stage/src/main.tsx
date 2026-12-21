import { createRoot } from "react-dom/client";
import "./fonts.css";
import "./stage.css";
import { Stage } from "./stage";
import { HlsFeed } from "./feeds";
import { OfflineGateway, useTranscendToday } from "./offline-gateway";
import "./offline-gateway.css";
import { StreamChat } from "./stream-chat";
import { useLiveChat } from "./chat";
import { DemoScreen, useDemoChat } from "./demo";
import { DebugPane } from "./debug";

function LiveStage({ media }: { media: string }) {
  const { messages, viewers, state, hydrated, pin, done: liveDone, doneAt, abyssAuto: liveAbyssAuto } = useLiveChat();
  const { done: pollDone, at: pollAt, abyssAuto: pollAbyssAuto } = useTranscendToday();
  // Both paths carry the same server board; take whichever landed LAST.
  // Preferring SSE outright (`liveDone ?? pollDone`) froze the board on a
  // boot-time empty SSE set whenever the server's periodic stats stopped
  // (no Twitch creds → no stats_loop broadcasts, dead realtime), because an
  // empty Set is not nullish and shadowed every later poll result forever.
  const done = liveDone === undefined || pollAt >= doneAt ? pollDone : liveDone;
  const abyssAuto = liveDone === undefined || pollAt >= doneAt ? pollAbyssAuto : liveAbyssAuto;
  // The slate is the program when the push is genuinely off. While a broadcast
  // is coming up (CONNECTING) or running, the real feeds are the program;
  // their own fallback only covers a feed that is technically unavailable.
  const slate = !hydrated || state === "offline";

  return (
    <Stage
      screen={
        slate ? (
          <OfflineGateway done={done} abyssAuto={abyssAuto} />
        ) : (
          <HlsFeed
            src={`${media}/screen/index.m3u8`}
            offline="Awaiting signal"
            fallback={<DemoScreen />}
          />
        )
      }
      camera={
        slate ? (
          <img className="mey-stream-media" src="./camera-offline.jpg" alt="" />
        ) : (
          <HlsFeed
            src={`${media}/cam/index.m3u8`}
            offline="Cam offline"
            fallback={<img className="mey-stream-media" src="./camera-offline.jpg" alt="" />}
          />
        )
      }
      chat={<StreamChat messages={messages} viewers={viewers} state={state} pin={pin} />}
    />
  );
}

function DemoStage() {
  const { messages, viewers } = useDemoChat();

  return (
    <Stage
      screen={<DemoScreen />}
      camera={<img className="mey-stream-media" src="./camera-offline.jpg" alt="" />}
      chat={<StreamChat messages={messages} viewers={viewers} state="live" />}
    />
  );
}

const params = new URLSearchParams(window.location.search);
const media = params.get("media") ?? "http://127.0.0.1:8890";

createRoot(document.getElementById("stage")!).render(
  <>
    {params.has("debug") && <DebugPane />}
    {params.has("demo") ? <DemoStage /> : <LiveStage media={media} />}
  </>,
);
