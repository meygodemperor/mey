/** Generic brand slot. Concrete brands extend this, never duplicate it. */
export interface Brand {
  name: string;
  tagline: string;
  domain?: string;
  /** Mey-wide wordmark split (Mey+Cult, Mey+God, …) — optional, brands opt in. */
  first?: string;
  second?: string;
  description?: string;
}
