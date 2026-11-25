import type { Metadata } from "next";
import "./pamphlet.css";

export const metadata: Metadata = {
  title: "MeyGateway — Pamphlet",
  description:
    "MeyGateway tri-fold pamphlet: the gate, the twelve enterprises and the founder. Two A4-landscape faces, in the ambient site element's voice.",
};

export default function MeyGatewayPamphletLayout({ children }: { children: React.ReactNode }) {
  return <div className="gwp-root">{children}</div>;
}
