import { useEffect, useRef, useState, type ReactNode } from "react";
import Hls from "hls.js";

const STALL_MS = 4000;
const RETRY_MS = 5000;

/**
 * HlsFeed — a muted live feed inside one of the stage's framed panels.
 *
 * MediaMTX serves low-latency HLS on the Pi (`:8890`). The old kiosk page had
 * a stall watchdog; this keeps that behaviour and hardens it: a feed is only
 * "live" once the media clock is actually moving with decoded frames. HLS
 * can happily load a playlist (or an old segment) while the video element is
 * dead, and Chromium then paints its broken-media icon — the stage shows its
 * own fallback instead (the mock's countdown page for the screen, the founder
 * still for the camera).
 */
export function HlsFeed({
  src,
  offline,
  fallback,
}: {
  src: string;
  offline: string;
  fallback?: ReactNode;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [live, setLive] = useState(false);
  const [generation, setGeneration] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let destroyed = false;
    let retryTimer: number | undefined;
    let lastTime = -1;
    let lastProgress = performance.now();

    const retry = () => {
      if (destroyed || retryTimer) return;
      setLive(false);
      retryTimer = window.setTimeout(() => {
        if (!destroyed) setGeneration((g) => g + 1);
      }, RETRY_MS);
    };

    const hls = new Hls({
      lowLatencyMode: true,
      backBufferLength: 20,
      // MediaMTX's target duration is 2 s. Asking for 1 s (below one target)
      // made the player underrun the 2 s segments, trip the stall watchdog
      // and flash the fallbacks constantly. One target duration is the stable
      // floor; the mic is delayed 2 s in capture.sh to match.
      liveSyncDuration: 2.0,
      liveMaxLatencyDuration: 5.0,
      maxBufferLength: 4,
      maxLiveSyncPlaybackRate: 1.1,
    });

    const onError = () => {
      setLive(false);
      retry();
    };

    video.addEventListener("error", onError);
    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      void video.play().catch(() => {});
    });
    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (data.fatal) onError();
    });

    if (Hls.isSupported()) {
      hls.loadSource(src);
      hls.attachMedia(video);
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
      void video.play().catch(() => {});
    } else {
      onError();
    }

    const watchdog = window.setInterval(() => {
      const running =
        video.readyState >= 2 && !video.paused && video.videoWidth > 0;
      if (running && video.currentTime !== lastTime) {
        lastTime = video.currentTime;
        lastProgress = performance.now();
        setLive(true);
      } else if (performance.now() - lastProgress > STALL_MS) {
        setLive(false);
        retry();
      }
    }, 1000);

    return () => {
      destroyed = true;
      window.clearInterval(watchdog);
      if (retryTimer) window.clearTimeout(retryTimer);
      video.removeEventListener("error", onError);
      hls.destroy();
    };
  }, [src, generation]);

  return (
    <>
      <video
        ref={videoRef}
        className="mey-feed-video"
        data-live={live ? "true" : "false"}
        muted
        playsInline
        autoPlay
      />
      {!live &&
        (fallback ? (
          <div className="mey-feed-fallback">{fallback}</div>
        ) : (
          <div className="mey-feed-offline">
            <span className="mey-feed-offline__dot" aria-hidden="true" />
            {offline}
          </div>
        ))}
    </>
  );
}
