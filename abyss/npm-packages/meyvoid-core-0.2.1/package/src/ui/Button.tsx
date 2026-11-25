import type { ButtonHTMLAttributes } from "react";
import { cn } from "../cn";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "ghost";
}

export function Button({ variant = "default", className, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors",
        variant === "default" && "bg-white text-black hover:bg-white/90",
        variant === "ghost" && "border border-white/10 bg-transparent hover:bg-white/5",
        className,
      )}
      {...props}
    />
  );
}
