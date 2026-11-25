import type { ButtonHTMLAttributes } from "react";
import { cn } from "@meygod/core";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  className?: string;
}

/** The app's default button — a dark glass pill with a red glow on hover. */
export default function Button({ className, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "rounded-full border border-line bg-black/40 px-8 py-2.5 font-heading text-sm uppercase tracking-[0.3em] text-text backdrop-blur transition-colors",
        "hover:border-accent/50 hover:shadow-[0_0_20px_rgba(255,6,6,0.3)]",
        "disabled:cursor-not-allowed disabled:opacity-40",
        className
      )}
    />
  );
}
