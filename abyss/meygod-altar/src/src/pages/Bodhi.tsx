import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { motion } from "motion/react";
import { PortalRing, cn } from "@meygod/core";
import Button from "../components/Button";
import { useMeditationSession } from "../lib/useMeditationSession";
import { useMeditating } from "../lib/MeditationContext";
import {
  buildPattern,
  DEFAULT_DURATIONS,
  ELEMENTS_LEFT,
  ELEMENTS_RIGHT,
  TIME_ANGLES,
  useBodhiConfig,
} from "../lib/bodhi.tsx";

function fmt(sec: number) {
  if (!Number.isFinite(sec)) return "∞";
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

const EASE = [0.22, 1, 0.36, 1] as const;

export default function Bodhi() {
  const navigate = useNavigate();
  const { setMeditating } = useMeditating();
  const cfg = useBodhiConfig();
  const { minutes, patternKey } = cfg;

  const pattern = buildPattern(
    patternKey,
    cfg.cIn,
    cfg.cHold,
    cfg.cOut,
    cfg.cHold2
  );

  const session = useMeditationSession(pattern, minutes === null ? null : minutes * 60);
  const running = session.status === "running";
  const done = session.status === "done";

  useEffect(() => {
    setMeditating(running);
  }, [running, setMeditating]);

  useEffect(() => {
    return () => setMeditating(false);
  }, [setMeditating]);

  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const check = () => setNarrow(window.innerWidth < 640);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const phaseProgress =
    session.phaseSeconds > 0 && session.phaseRemaining > 0
      ? (session.phaseSeconds - session.phaseRemaining) / session.phaseSeconds
      : 0;

  // ---- orbital stage geometry (ring stays centered as it grows) ----
  const portalSize = running ? (narrow ? 320 : 360) : narrow ? 240 : 300;
  const orbitR = portalSize / 2 + 30;
  const sideR = portalSize / 2 + 24;
  const sideOffset = narrow ? 32 : 42;
  const stageW = Math.max(portalSize + 8, 2 * sideR + 28 * 2 + 16);
  const stageH = 2 * orbitR + 48;
  const portalCenterY = orbitR + 20 + 8;
  const portalTop = portalCenterY - portalSize / 2;

  const word = done ? "Awakened" : running ? session.phaseLabel : "Begin";
  const timeText = done
    ? fmt(session.elapsed)
    : running
      ? minutes === null
        ? fmt(session.elapsed)
        : fmt(session.remaining)
      : minutes === null
        ? "Open"
        : fmt(minutes * 60);

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-center gap-10">
      <div className="relative" style={{ width: stageW, height: stageH }}>
        <div
          className="absolute"
          style={{ left: stageW / 2 - portalSize / 2, top: portalTop }}
        >
          <PortalRing
            size={portalSize}
            active={running}
            phase={running ? session.phase : "idle"}
            progress={phaseProgress}
            done={done}
            onToggle={session.toggle}
          >
            <span
              className="font-heading text-lg uppercase tracking-[0.25em] text-text"
              style={{ textShadow: "0 0 12px rgba(255,6,6,0.6)" }}
            >
              {word}
            </span>
            <span className="mt-1 font-mono text-3xl tabular-nums text-text">
              {timeText}
            </span>
          </PortalRing>
        </div>

        {/* orbit anchor — fades with the gadgets while meditating */}
        <motion.div
          className="absolute"
          style={{ left: stageW / 2, top: portalCenterY }}
          animate={{ opacity: running ? 0 : 1, scale: running ? 0.85 : 1 }}
          transition={{ duration: 0.4, ease: EASE }}
        >
          {DEFAULT_DURATIONS.map((m, i) => {
            const selected = minutes === m;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={selected}
                onClick={() => cfg.pickMinutes(m)}
                className={cn(
                  "absolute flex h-10 w-10 items-center justify-center rounded-full border text-[11px] font-medium uppercase tracking-wide transition-all",
                  selected
                    ? "border-accent bg-accent/10 text-text shadow-[0_0_16px_rgba(255,6,6,0.5)]"
                    : "border-line text-text-muted hover:border-accent/50 hover:text-text"
                )}
                style={{
                  transform: `translate(-50%, -50%) rotate(${TIME_ANGLES[i]}deg) translate(0, -${orbitR}px) rotate(${-TIME_ANGLES[i]}deg)`,
                }}
              >
                {m}m
              </button>
            );
          })}

          {ELEMENTS_LEFT.map((name, i) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              className="absolute flex h-14 w-14 items-center justify-center rounded-full border-2 border-line text-[11px] font-bold uppercase tracking-widest text-text-muted transition-all hover:border-accent/60 hover:text-text hover:shadow-[0_0_20px_rgba(255,6,6,0.35)]"
              style={{
                transform: `translate(-50%, -50%) translate(${-sideR}px, ${i === 0 ? -sideOffset : sideOffset}px)`,
              }}
            >
              {name}
            </button>
          ))}
          {ELEMENTS_RIGHT.map((name, i) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              className="absolute flex h-14 w-14 items-center justify-center rounded-full border-2 border-line text-[11px] font-bold uppercase tracking-widest text-text-muted transition-all hover:border-accent/60 hover:text-text hover:shadow-[0_0_20px_rgba(255,6,6,0.35)]"
              style={{
                transform: `translate(-50%, -50%) translate(${sideR}px, ${i === 0 ? -sideOffset : sideOffset}px)`,
              }}
            >
              {name}
            </button>
          ))}
        </motion.div>
      </div>

      {/* Bodhi — opens the config page */}
      <motion.div
        animate={{ opacity: running ? 0 : 1, y: running ? 8 : 0 }}
        transition={{ duration: 0.4, ease: EASE }}
      >
        <Button onClick={() => navigate("/bodhi/config")}>Bodhi</Button>
      </motion.div>
    </div>
  );
}
