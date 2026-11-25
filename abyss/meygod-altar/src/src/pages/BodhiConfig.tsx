import { useNavigate } from "react-router";
import { StoneTablet } from "@meygod/core";
import Button from "../components/Button";
import {
  DEFAULT_DURATIONS,
  PATTERN_LABEL,
  chipCls,
  inputCls,
  useBodhiConfig,
  type PatternKey,
} from "../lib/bodhi.tsx";

export default function BodhiConfig() {
  const navigate = useNavigate();
  const cfg = useBodhiConfig();

  return (
    <StoneTablet>
      <div className="flex flex-col items-center gap-6 text-center">
        <header>
          <span
            className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent"
            style={{ textShadow: "0 0 10px rgba(255,6,6,0.6)" }}
          >
            MeyGOD · The App
          </span>
          <h1
            className="mt-3 font-heading text-4xl font-bold uppercase tracking-[0.15em] text-text md:text-5xl"
            style={{
              textShadow:
                "0 0 12px rgba(255,6,6,0.5), 0 0 30px rgba(255,6,6,0.25)",
            }}
          >
            Bodhi
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-text-muted md:text-base">
            Configure the tree of awakening.
          </p>
        </header>

        <div className="flex flex-col items-center gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-text-muted">
            Duration
          </span>
          <div className="flex flex-wrap justify-center gap-2">
            {DEFAULT_DURATIONS.map((m) => (
              <button
                key={m}
                onClick={() => cfg.pickMinutes(m)}
                className={chipCls(cfg.minutes === m)}
              >
                {m}m
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-text-muted">Custom</span>
            <input
              type="number"
              min={0}
              value={cfg.customMinutes}
              onChange={(e) => {
                cfg.setCustomMinutes(e.target.value);
                const n = Number(e.target.value);
                if (Number.isFinite(n) && n > 0) cfg.setMinutes(n);
              }}
              className={inputCls}
            />
            <span className="text-xs text-text-muted">min</span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-text-muted">
            Breath pacer
          </span>
          <div className="flex flex-wrap justify-center gap-2">
            {(Object.keys(PATTERN_LABEL) as PatternKey[]).map((k) => (
              <button
                key={k}
                onClick={() => cfg.setPatternKey(k)}
                className={chipCls(cfg.patternKey === k)}
              >
                {PATTERN_LABEL[k]}
              </button>
            ))}
          </div>
          {cfg.patternKey === "custom" && (
            <div className="flex flex-wrap items-end justify-center gap-3">
              {(
                [
                  ["In", cfg.cIn, cfg.setCIn],
                  ["Hold", cfg.cHold, cfg.setCHold],
                  ["Out", cfg.cOut, cfg.setCOut],
                  ["Hold", cfg.cHold2, cfg.setCHold2],
                ] as const
              ).map(([label, value, setter]) => (
                <label key={label} className="flex flex-col items-center gap-1">
                  <span className="text-[10px] uppercase tracking-widest text-text-muted">
                    {label}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={value}
                    onChange={(e) => setter(Number(e.target.value) || 0)}
                    className={inputCls}
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        <Button onClick={() => navigate("/bodhi")}>Done</Button>
      </div>
    </StoneTablet>
  );
}
