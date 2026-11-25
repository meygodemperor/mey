/**
 * Exercise eye defaults — the starting setup until the config backend lands.
 * The UI reads this; the backend pass will swap it for stored config.
 */
export const EXERCISE_DEFAULTS = {
  targetExercise: "push ups",
  targetAmount: "100",
  exercises: ["push ups", "sit ups", "squats", "run"],
} as const;

/** Units offered everywhere an exercise takes one. `unit` means none. */
export const EXERCISE_UNITS = ["unit", "reps", "km", "m", "kg", "min", "sec"] as const;

export type MeyExerciseUnit = (typeof EXERCISE_UNITS)[number];

/** Starting unit per exercise — everything plain counts, run measures km. */
export const EXERCISE_UNIT_DEFAULTS: Record<string, MeyExerciseUnit> = {
  "push ups": "unit",
  "sit ups": "unit",
  squats: "unit",
  run: "km",
};

/**
 * Display an amount against an exercise — `100 push ups`, `10km run`.
 * The generic `unit` adds nothing.
 */
export function formatExerciseAmount(amount: string, exercise: string, unit: MeyExerciseUnit): string {
  const name = formatExerciseName(exercise);
  return unit === "unit" ? `${amount} ${name}`.trim() : `${amount}${unit} ${name}`.trim();
}

/** Display form — "push ups" → "Push Ups". Values stay raw lowercase. */
export function formatExerciseName(name: string): string {
  return name
    .toLowerCase()
    .split(" ")
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
    .join(" ");
}
