import { cn } from "@/lib/cn";

export function StoneButton({
  children,
  href,
  variant = "rainbow",
  className,
  ...props
}: {
  children: React.ReactNode;
  href?: string;
  variant?: "rainbow" | "ghost";
  className?: string;
} & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const cls = cn(variant === "rainbow" ? "stone-btn" : "stone-btn stone-btn--ghost", className);
  if (href) {
    return (
      <a href={href} className={cls} {...props}>
        {children}
      </a>
    );
  }
  return (
    <button className={cls} {...(props as React.ButtonHTMLAttributes<HTMLButtonElement>)}>
      {children}
    </button>
  );
}
