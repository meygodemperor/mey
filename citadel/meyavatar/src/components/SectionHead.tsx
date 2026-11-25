import type { ReactNode } from "react";

export interface SectionHeadProps {
  kicker: string;
  title: ReactNode;
  lede?: ReactNode;
  id?: string;
  className?: string;
}

/** The section masthead: kicker, headline, lede. Same rhythm on every page. */
export default function SectionHead({ kicker, title, lede, id, className }: SectionHeadProps) {
  return (
    <header
      className={[
        "mb-[clamp(1.6rem,4vw,2.6rem)] flex flex-wrap items-end justify-between gap-x-8 gap-y-4",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="max-w-[52rem]">
        <p className="av-kicker">{kicker}</p>
        <h2 id={id} className="av-h2">
          {title}
        </h2>
        {lede && <p className="av-lede">{lede}</p>}
      </div>
    </header>
  );
}
