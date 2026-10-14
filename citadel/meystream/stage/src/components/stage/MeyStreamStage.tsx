import { MeyBackgroundStage, MeyBrandName, MeyEye } from "@meygod/core";
import { MeyStreamCountdown } from "./MeyStreamCountdown";
import { MeyStreamDetails } from "./MeyStreamDetails";
import { MeyStreamPlayer, type PlayerSources } from "./MeyStreamPlayer";
import { getPlaybackConfig, type MeyStreamState } from "@/lib/stream-state";

export interface StageOverride {
  /** Force live rendering (kiosk hatch until presence is wired end-to-end). */
  forceLive?: boolean;
  player?: Partial<PlayerSources>;
}

/**
 * MeyStreamStage — the live compositor. Live presence → tiered player plus
 * the Canon title card; anything else → countdown plus the title card.
 * Layout deliberately kiosk-first: player full-bleed, furniture beneath.
 */
export function MeyStreamStage({ state, override }: { state: MeyStreamState; override?: StageOverride }) {
  const cfg = getPlaybackConfig();
  const live = override?.forceLive ?? state.presence.live;
  const sources: PlayerSources = {
    lanWhep: cfg.lanWhep,
    edgeWhep: cfg.edgeWhep,
    edgeHls: cfg.edgeHls,
    twitchChannel: cfg.twitchChannel,
    twitchParents: cfg.twitchParents,
    ...override?.player,
  };
  return (
    <>
      <MeyBackgroundStage />
      <main className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col items-center gap-6 px-4 py-8">
        <div className="flex items-center gap-4">
          <MeyEye brand="god" />
          <MeyBrandName />
        </div>
        {live ? (
          <MeyStreamPlayer
            sources={{
              lanWhep: cfg.lanWhep,
              edgeWhep: cfg.edgeWhep,
              edgeHls: cfg.edgeHls,
              twitchChannel: cfg.twitchChannel,
              twitchParents: cfg.twitchParents,
            }}
          />
        ) : null}
        <div className="grid w-full gap-6 md:grid-cols-2">
          <MeyStreamDetails details={state.details} />
          <MeyStreamCountdown />
        </div>
      </main>
    </>
  );
}
