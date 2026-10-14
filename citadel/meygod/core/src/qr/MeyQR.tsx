"use client";

/** MeyQR — dynamic QR with sigil center for the web.
 * Same geometry as qrSvg() (single code path via innerHTML), so the
 * decode gate on the string output covers this component too. */
import { useId, useMemo } from "react";
import { qrSvg, type QrSvgOpts } from "./render";
import type { MeyEyeBrand } from "../eye/brands";

export interface MeyQRProps extends Omit<QrSvgOpts, "idPrefix" | "px"> {
  url: string;
  brand?: MeyEyeBrand;
  /** rendered display size in px (vector — always crisp) */
  size?: number;
  label?: string;
  /**
   * Static mode (default on): fixed `idPrefix`, output memoized on `url`
   * alone — byte-identical SVG across renders with no hydration variance.
   * The sigil emblem is always motion-free vector paths; static mode locks
   * that in as API: no dynamic eye, ever. Set `static={false}` only if you
   * need per-instance gradient/mask ids on a page with many QRs.
   */
  static?: boolean;
}

export function MeyQR({ url, size = 240, label, static: isStatic = true, ...opts }: MeyQRProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const idPrefix = isStatic ? "meyqr-static" : `meyqr-${uid}`;
  const svg = useMemo(() => {
    const raw = qrSvg(url, { ...opts, px: 1200, idPrefix });
    return raw.replace(
      /width="\d+" height="\d+"/,
      'width="100%" height="100%"',
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, idPrefix]);
  return (
    <div
      role="img"
      aria-label={label ?? `QR code for ${url}`}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
