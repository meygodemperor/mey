/** Amount bands offered on the interest signup — stored verbatim in
 * `meygateway_interest_signups.amount_band` (DB CHECK mirrors these). */
export const AMOUNT_BANDS = [
  { value: "under_100", label: "Under $100" },
  { value: "100_1000", label: "$100 – $1,000" },
  { value: "1000_10000", label: "$1,000 – $10,000" },
  { value: "10000_100000", label: "$10,000 – $100,000" },
  { value: "over_100000", label: "Over $100,000" },
] as const;

export type AmountBand = (typeof AMOUNT_BANDS)[number]["value"];
