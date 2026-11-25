"use client";

import { useId, useMemo, type CSSProperties, type ReactNode } from "react";
import { isMeyCoreElement, type MeyCoreElement } from "../elements";
import { resolveMeyElement, useMeyElement } from "../provider/MeyProvider";
import { resolveMeyComponent } from "../brand/registry";
import { useMeyElementTheme } from "../brand/MeyMode";
import { MeyEye } from "../eye/MeyEye";
import { emblemSpec } from "../emblems";
import { qrPlaqueFraction } from "./layout";
import { qrSvg } from "./render";

export interface MeyQRProps {
  /** The payload to encode. */
  url: string;
  /** Rendered edge length in px (vector — always crisp). */
  size?: number;
  /** Element for the default centre eye (falls back to MeyProvider). */
  element?: MeyCoreElement;
  /** Override the centre eye entirely (e.g. a brand-locked lockup). */
  eye?: ReactNode;
  /** Module color. */
  fg?: string;
  /** Background fill. `null` = transparent. Defaults to a solid white plate
   * so modules keep scan-safe contrast everywhere. */
  bg?: string | null;
  /** Centre plaque fill (behind the eye). Default `null` — no extra plate;
   * the eye sits in the module keep-out. */
  plaque?: string | null;
  /** Uniform eye-scale multiplier. Default 1 (untouched). Tunes a loud eye
   * down (or a quiet one up) without touching layout or scannability math. */
  eyeScale?: number;
  /** Centre keep-out side in modules (0 = no plaque/eye hole). */
  sigilModules?: number;
  /** Rounded (styled) vs. square modules. */
  style?: "standard" | "styled";
  label?: string;
  className?: string;
  /** Frame styles (the QR surface itself owns `style`). */
  containerStyle?: CSSProperties;
}

export interface MeyQRImplProps extends MeyQRProps {
  element: MeyCoreElement;
}

/**
 * MeyQR — a QR code with a **living eye** enthroned at its centre. The eye is
 * the shared `MeyEye`, so the pupil follows the pointer (and wanders when idle)
 * right on the code. Any geometry element can ride it; pass `eye` to substitute a
 * brand-locked eye. Modules stay near-black on a solid plate; the element
 * accent lives on the eye and optional plaque, never on the scan surface.
 *
 * Scale contract: a custom `eye` is caller-framed (`MeyEye crop` in every
 * usage), so the overlay adopts the resolved element's tight aspect with
 * equal ink area for every emblem — a wheel, tree and sun eye read at one
 * size. The default living eye keeps its legacy square box untouched.
 */
export function MeyQR(props: MeyQRProps) {
  const resolved = resolveMeyElement(props.element, useMeyElement(), "MeyQR");
  if (!isMeyCoreElement(resolved)) {
    throw new Error(`MeyQR: "${resolved}" is a wordmark-only element — no QR eye geometry.`);
  }
  const Impl = resolveMeyComponent<MeyQRImplProps>(resolved, "MeyQR", MeyQRFallback);
  return <Impl {...props} element={resolved} />;
}

function MeyQRFallback({
  url,
  size = 240,
  element,
  eye,
  fg = "#111111",
  bg = "#ffffff",
  plaque = null,
  sigilModules = 11,
  eyeScale = 1,
  style,
  label,
  className,
  containerStyle,
}: MeyQRImplProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const theme = useMeyElementTheme(element);

  const svg = useMemo(() => {
    const raw = qrSvg(url, { fg, bg, plaque, sigilModules, style, px: 1200, idPrefix: `meyqr-${uid}` });
    return raw.replace(/width="\d+" height="\d+"/, 'width="100%" height="100%"');
  }, [url, fg, bg, plaque, sigilModules, style, uid]);

  const eyeSize = qrPlaqueFraction(url, sigilModules) * size * 1.1;

  // Equal-area overlay for caller-framed eyes: w·h stays eyeSize² whatever
  // the tight aspect, so emblems of different shapes carry the same visual
  // weight. The symmetric clamp keeps the worst axis inside the keep-out's
  // error budget; square emblems (fit = 1) render exactly as before.
  const [, , tbw, tbh] = emblemSpec(element).tightViewBox.split(" ").map(Number);
  const fit = eye
    ? Math.min(1.15, Math.max(1 / 1.15, Math.sqrt(tbw / tbh)))
    : 1;

  return (
    <div
      role="img"
      aria-label={label ?? `QR code for ${url}`}
      className={className}
      style={{ ...theme.vars, position: "relative", width: size, height: size, ...containerStyle }}
      data-mey-qr
      data-element={element}
    >
      <div
        aria-hidden="true"
        style={{ width: size, height: size }}
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: eyeSize * fit * eyeScale,
          height: (eyeSize / fit) * eyeScale,
          transform: "translate(-50%, -50%)",
          display: "grid",
          placeItems: "center",
          pointerEvents: "none",
        }}
      >
        {eye ?? <MeyEye element={element} fluid />}
      </div>
    </div>
  );
}
