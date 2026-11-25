import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "MeyGateway — Wordmark Print",
  description: "The MeyGateway lockup across two A4 sheets, true size, with registration marks.",
};

export default function MeyGatewayWordmarkLayout({ children }: { children: React.ReactNode }) {
  return children;
}
