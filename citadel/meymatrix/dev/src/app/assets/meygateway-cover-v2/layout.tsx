import type { Metadata } from "next";
import "./v2.css";

export const metadata: Metadata = {
  title: "MeyGateway — Book Cover v2",
  description:
    "MeyGateway book-cover exterior v2: the billion, the gate and the lockup outside-front; MeyAvatar and the tagged gate outside-back. One one-sided A4-landscape sheet with cut boxes, in the ambient site element's voice. Exports through a print PDF, never the print engine.",
};

export default function MeyGatewayCoverV2Layout({ children }: { children: React.ReactNode }) {
  return <div className="gwv-root">{children}</div>;
}
