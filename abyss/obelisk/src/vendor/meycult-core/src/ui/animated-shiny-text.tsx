import { type ComponentPropsWithoutRef, type CSSProperties, type FC } from "react";

import { cn } from "@meyvoid/core/cn";

export interface AnimatedShinyTextProps extends ComponentPropsWithoutRef<"span"> {
  shimmerWidth?: number;
  gradientFrom?: string;
  gradientVia?: string;
  gradientTo?: string;
}

export const AnimatedShinyText: FC<AnimatedShinyTextProps> = ({
  children,
  className,
  shimmerWidth = 100,
  gradientFrom = "transparent",
  gradientVia = "rgba(255,230,0,0.65)",
  gradientTo = "transparent",
  ...props
}) => {
  return (
    <span
      style={
        {
          "--shiny-width": `${shimmerWidth}px`,
          backgroundImage: `linear-gradient(to right, ${gradientFrom}, ${gradientVia}, ${gradientTo})`,
        } as CSSProperties
      }
      className={cn(
        "mx-auto max-w-md",
        "text-neutral-600/70 dark:text-neutral-400/70",
        "animate-shiny-text bg-clip-text bg-no-repeat",
        "[background-size:var(--shiny-width)_100%]",
        "[transition:background-position_1s_cubic-bezier(.6,.6,0,1)_infinite]",
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
};
