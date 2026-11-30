import type { Metadata } from "next";
import "./cover.css";

export const metadata: Metadata = {
  title: "MeyGateway — Book Cover",
  description:
    "MeyGateway book-cover paste-ups: the billion, the gate and the lockup outside; the tagged gate outside-back; the twelve inside. Two one-sided A4-landscape sheets with cut boxes, in the ambient site element's voice.",
};

export default function MeyGatewayCoverLayout({ children }: { children: React.ReactNode }) {
  return <div className="gwc-root">{children}</div>;
}
