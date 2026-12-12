import type { ReactNode } from "react";

export interface SectionHeadProps {
  kicker: string;
  title: ReactNode;
  lede?: ReactNode;
  id?: string;
  align?: "center" | "left";
  className?: string;
}

/**
 * The section masthead: kicker, headline, lede. Centred by default —
 * the marketing sections read as centred plates over full-width
 * content (owner alignment pass); `align="left"` keeps genuinely
 * editorial columns (games intro, FAQ rail) left-set.
 */
export default function SectionHead({ kicker, title, lede, id, align = "center", className }: SectionHeadProps) {
  const centred = align === "center";
  return (
    <header
      className={[
        "mb-[clamp(1.6rem,4vw,2.6rem)]",
        centred ? "flex flex-col items-center text-center" : "flex flex-wrap items-end justify-between gap-x-8 gap-y-4",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className={centred ? "mx-auto max-w-[52rem]" : "max-w-[52rem]"}>
        <p className="av-kicker">{kicker}</p>
        <h2 id={id} className="av-h2">
          {title}
        </h2>
        {lede && <p className="av-lede">{lede}</p>}
      </div>
    </header>
  );
}
