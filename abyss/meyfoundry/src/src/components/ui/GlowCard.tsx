import { cn } from "@/lib/cn";

export function GlowCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("foundry-card p-6", className)}>{children}</div>;
}
