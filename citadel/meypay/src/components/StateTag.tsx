import { MeyTag } from "@meymatrix/ui";
import { STATE_LABEL, type PaymentState } from "@/lib/types";

/**
 * StateTag — the payment state stamped as a tag. Terminal-bad states
 * take the danger ink; money-in-flight states take the gold default;
 * the rest stay outline.
 */
export default function StateTag({ state }: { state: PaymentState | string }) {
  const bad = state === "failed" || state === "disputed" || state === "capture_failed";
  const good = state === "paid_out" || state === "settled";
  return (
    <MeyTag
      variant={bad ? "outline" : good ? "secondary" : "default"}
      style={bad ? { color: "var(--mey-danger)", borderColor: "var(--mey-danger)" } : undefined}
    >
      {STATE_LABEL[state as PaymentState] ?? state}
    </MeyTag>
  );
}
