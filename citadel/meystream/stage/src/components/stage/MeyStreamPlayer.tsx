"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type PlayerTier = "lan" | "edge" | "hls" | "twitch" | "offline";

export interface PlayerSources {
  lanWhep: string;
  /** Optional second WHEP feed rendered as PiP (the raw cam). */
  camWhep?: string;
  edgeWhep: string;
  edgeHls: string;
  twitchChannel: string;
  twitchParents: string[];
  /** Per-render WHEP credential (kiosk query hatch); falls back to public env. */
  whepUser?: string;
  whepPass?: string;
}

/** Magic defaults use angel numbers; externally-defined values never do. */
const TIER_TIMEOUT_MS = 7770;
/**
 * Playback credential (read/playback-only `viewer` user). Public-embed scope
 * by design: MediaMTX WHEP authenticates with HTTP Basic, so the browser must
 * send it. Publish and API tokens never ship to the client.
 */
const WHEP_USER = process.env.NEXT_PUBLIC_WHEP_USER;
const WHEP_PASS = process.env.NEXT_PUBLIC_WHEP_PASS;

/**
 * Minimal WHEP client against a MediaMTX `/whep` endpoint: POST offer SDP,
 * apply answer SDP, attach the remote track to <video>. Resolves with the
 * RTCPeerConnection (caller closes it on unmount / tier switch).
 */
async function playWhep(video: HTMLVideoElement, url: string, user?: string, pass?: string): Promise<RTCPeerConnection> {
  const pc = new RTCPeerConnection();
  const trackReady = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("whep track timeout")), TIER_TIMEOUT_MS);
    pc.ontrack = (ev) => {
      clearTimeout(timer);
      video.srcObject = ev.streams[0];
      void video.play().catch(() => {});
      resolve();
    };
  });
  pc.addTransceiver("video", { direction: "recvonly" });
  pc.addTransceiver("audio", { direction: "recvonly" });
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/sdp",
      ...((user ?? WHEP_USER) && (pass ?? WHEP_PASS)
        ? { Authorization: `Basic ${btoa(`${user ?? WHEP_USER}:${pass ?? WHEP_PASS}`)}` }
        : {}),
    },
    body: offer.sdp ?? "",
  });
  if (!res.ok) {
    pc.close();
    throw new Error(`whep rejected (${res.status})`);
  }
  await pc.setRemoteDescription({ type: "answer", sdp: await res.text() });
  await trackReady;
  return pc;
}

async function playHls(video: HTMLVideoElement, url: string): Promise<void> {
  if (video.canPlayType("application/vnd.apple.mpegurl")) {
    video.src = url;
    await video.play().catch(() => {});
    return;
  }
  const { default: Hls } = await import("hls.js");
  if (!Hls.isSupported()) throw new Error("hls unsupported");
  await new Promise<void>((resolve, reject) => {
    const hls = new Hls();
    const timer = setTimeout(() => {
      hls.destroy();
      reject(new Error("hls manifest timeout"));
    }, TIER_TIMEOUT_MS);
    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      clearTimeout(timer);
      resolve();
    });
    hls.on(Hls.Events.ERROR, (_ev, data) => {
      if (data.fatal) {
        clearTimeout(timer);
        hls.destroy();
        reject(new Error("hls fatal"));
      }
    });
    hls.loadSource(url);
    hls.attachMedia(video);
  });
  await video.play().catch(() => {});
}

/**
 * MeyStreamPlayer — tiered playback. Tries LAN WHEP (Pi TV, sub-second raw)
 * → edge WHEP (public, sub-second) → edge LL-HLS (public, ~seconds) →
 * Twitch embed (public, most compatible) → offline. The first tier with a
 * configured URL that actually plays wins; failures cascade silently.
 * An optional second WHEP feed (the raw cam) rides along as PiP.
 */
export function MeyStreamPlayer({ sources }: { sources: PlayerSources }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const camRef = useRef<HTMLVideoElement>(null);
  const [tier, setTier] = useState<PlayerTier>("offline");
  const [camOn, setCamOn] = useState(false);

  const start = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    const cleanups: Array<() => void> = [];
    // Cam PiP connects independently — it never blocks the main tier.
    if (sources.camWhep && camRef.current) {
      playWhep(camRef.current, sources.camWhep, sources.whepUser, sources.whepPass).then(
        (pc) => {
          setCamOn(true);
          cleanups.push(() => pc.close());
        },
        () => {},
      );
    }
    // Tier 1: LAN WHEP (the Pi on the same network).
    if (sources.lanWhep) {
      try {
        const pc = await playWhep(video, sources.lanWhep, sources.whepUser, sources.whepPass);
        setTier("lan");
        return () => {
          pc.close();
          cleanups.forEach((fn) => fn());
        };
      } catch {
        /* cascade */
      }
    }
    // Tier 2: edge WHEP (public raw feed).
    if (sources.edgeWhep) {
      try {
        const pc = await playWhep(video, sources.edgeWhep, sources.whepUser, sources.whepPass);
        setTier("edge");
        return () => {
          pc.close();
          cleanups.forEach((fn) => fn());
        };
      } catch {
        /* cascade */
      }
    }
    // Tier 3: edge LL-HLS.
    if (sources.edgeHls) {
      try {
        await playHls(video, sources.edgeHls);
        setTier("hls");
        return () => cleanups.forEach((fn) => fn());
      } catch {
        /* cascade */
      }
    }
    // Tier 4: Twitch embed.
    if (sources.twitchChannel) setTier("twitch");
    else setTier("offline");
  }, [sources]);

  // Keyed on values, not object identity: the server-rendered parent builds a
  // fresh object per render, which must not restart a playing tier.
  const sourceKey = JSON.stringify([
    sources.lanWhep,
    sources.camWhep ?? "",
    sources.edgeWhep,
    sources.edgeHls,
    sources.twitchChannel,
    sources.twitchParents,
    sources.whepUser ?? "",
    sources.whepPass ? "set" : "",
  ]);

  useEffect(() => {
    let cleanup: (() => void) | void;
    let cancelled = false;
    void (async () => {
      const c = await start();
      if (cancelled) c?.();
      else cleanup = c ?? undefined;
    })();
    return () => {
      cancelled = true;
      cleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceKey]);

  if (tier === "twitch") {
    const parents = Array.from(
      new Set([
        ...(typeof window === "undefined" ? [] : [window.location.hostname]),
        ...sources.twitchParents,
      ]),
    );
    const src =
      `https://player.twitch.tv/?channel=${encodeURIComponent(sources.twitchChannel)}` +
      `&muted=true&autoplay=true${parents.map((p) => `&parent=${encodeURIComponent(p)}`).join("")}`;
    return (
      <div className="meystream-frame" data-tier="twitch">
        <iframe src={src} allowFullScreen title="Live stream" />
      </div>
    );
  }

  return (
    <div className="meystream-frame" data-tier={tier} data-cam={camOn ? "on" : "off"}>
      <video ref={videoRef} muted playsInline controls={tier === "offline"} />
      {sources.camWhep ? (
        <video ref={camRef} muted playsInline className="meystream-pip" data-testid="cam-pip" />
      ) : null}
      {tier === "offline" ? (
        <p className="absolute inset-0 flex items-center justify-center font-mono text-[11px] uppercase tracking-[0.25em] opacity-60">
          Awaiting signal
        </p>
      ) : null}
    </div>
  );
}
