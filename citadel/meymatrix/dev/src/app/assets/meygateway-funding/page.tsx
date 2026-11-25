"use client";

import { useState } from "react";
import { ENTERPRISES } from "@gateway/lib/enterprises";
import { AssetBook } from "@/components/assets/AssetBook";
import {
  GatewayAboutSheet,
  GatewayCoverSheet,
  GatewayDeedSheet,
  GatewayDetailSheet,
  GatewayFundSheet,
  GatewayRecordSheet,
  GatewayTwelveSheet,
} from "@/components/assets/gateway-funding";
import {
  PRINT_DEFAULTS,
  PrintMenu,
  printSheetCount,
  type PrintSelection,
} from "@/components/assets/gateway-funding/PrintMenu";

/** The six detail sheets, two enterprises each, in canonical order. */
const DETAIL_PAIRS = [
  [ENTERPRISES[0], ENTERPRISES[1]],
  [ENTERPRISES[2], ENTERPRISES[3]],
  [ENTERPRISES[4], ENTERPRISES[5]],
  [ENTERPRISES[6], ENTERPRISES[7]],
  [ENTERPRISES[8], ENTERPRISES[9]],
  [ENTERPRISES[10], ENTERPRISES[11]],
] as const;

/** `0, 1, 2 …` — stable keys for repeated form copies. */
function copies(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index);
}

/**
 * MeyGateway founding pack — twelve A4 sheets, black and white.
 *
 * gate → founder → the twelve → six detail sheets → the fund → the record →
 * the deed. The print menu chooses which runs print and how many copies of the
 * two forms; the stage is the preview, so what you see is what prints.
 */
export default function MeyGatewayFundingPage() {
  const [selection, setSelection] = useState<PrintSelection>(PRINT_DEFAULTS);
  const sheets = printSheetCount(selection);

  return (
    <AssetBook
      filename="MeyGateway - Founding Fund"
      label={`MeyGateway · Founding Fund · ${sheets} × A4`}
      controls={<PrintMenu value={selection} onChange={setSelection} pdfFilename="MeyGateway - Founding Fund" />}
    >
      {selection.main ? (
        <>
          <GatewayCoverSheet />
          <GatewayAboutSheet />
          <GatewayTwelveSheet />

          {DETAIL_PAIRS.map((pair, index) => (
            <GatewayDetailSheet key={index} enterprises={pair} index={index + 1} />
          ))}

          <GatewayFundSheet />
        </>
      ) : null}

      {selection.record
        ? copies(selection.recordCopies).map((copy) => (
            <GatewayRecordSheet key={`record-${copy}`} />
          ))
        : null}

      {selection.deed
        ? copies(selection.deedCopies).map((copy) => (
            <GatewayDeedSheet key={`deed-${copy}`} />
          ))
        : null}
    </AssetBook>
  );
}
