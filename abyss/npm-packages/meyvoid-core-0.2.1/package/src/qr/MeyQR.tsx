"use client";

/** MeyQR — dynamic QR with sigil center for the web.
 * Same geometry as qrSvg() (single code path via innerHTML), so the
 * decode gate on the string output covers this component too. */
import { useId, useMemo } from "react";
import { qrSvg, type QrSvgOpts } from "./render";
import type { EyeVariant } from "../eye/variants";

export interface MeyQRProps extends Omit<QrSvgOpts, "idPrefix" | "px"> {
  url: string;
  brand?: EyeVariant;
  /** rendered display size in px (vector — always crisp) */
  size?: number;
  label?: string;
}

export function MeyQR({ url, size = 240, label, ...opts }: MeyQRProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const svg = useMemo(() => {
    const raw = qrSvg(url, { ...opts, px: 1200, idPrefix: `meyqr-${uid}` });
    return raw.replace(
      /width="\d+" height="\d+"/,
      'width="100%" height="100%"',
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, uid]);
  return (
    <div
      role="img"
      aria-label={label ?? `QR code for ${url}`}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
