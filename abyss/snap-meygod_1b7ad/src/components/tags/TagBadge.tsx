import Link from "next/link";

interface TagBadgeProps {
  tag: string;
  size?: "sm" | "md";
  active?: boolean;
  count?: number;
  linkable?: boolean;
}

export default function TagBadge({
  tag,
  size = "md",
  active = false,
  count,
  linkable = true,
}: TagBadgeProps) {
  const sizeClasses = size === "sm" ? "text-[10px] px-2 py-0.5" : "text-xs px-3 py-1";

  const isDream = tag === "dream";
  const baseClasses = isDream
    ? "bg-gradient-to-r from-purple-500/15 to-fuchsia-500/10 text-purple-300 border border-purple-500/25 shadow-[0_0_8px_rgba(147,51,234,0.15)] hover:bg-purple-500/25 hover:text-purple-200 hover:border-purple-400/40 hover:shadow-[0_0_14px_rgba(147,51,234,0.3)]"
    : active
    ? "bg-accent/15 text-accent-2 border border-accent/30"
    : "bg-surface/80 text-text-muted border border-line/20 hover:bg-accent/10 hover:text-accent-2 hover:border-accent/30";

  const badge = (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium transition-all duration-200 ${sizeClasses} ${baseClasses}`}
    >
      {isDream && (
        <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M21.044 13.5c-.182-1.02-.536-1.982-1.044-2.844.036-.288.05-.58.05-.872 0-3.728-2.426-6.884-5.788-7.932a3.004 3.004 0 0 0-5.524 0C5.426 2.9 3 6.056 3 9.784c0 .292.014.584.05.872a9.09 9.09 0 0 0-1.044 2.844c-.12.67.116 1.358.622 1.816l1.098.996c.37.336.444.884.18 1.296l-1.408 2.196c-.312.488-.088 1.134.46 1.328l1.904.676c.522.186.776.764.518 1.242l-1.068 1.988c-.262.486.018 1.08.552 1.164l2.714.428c.536.084.878.568.722 1.092l-.504 1.692c-.164.548.374 1.04.908.832l2.41-.936c.496-.192 1.06-.066 1.36.306l1.522 1.898c.378.472 1.086.394 1.354-.156l1.504-3.092c.242-.498.786-.766 1.326-.648l2.654.578c.538.118 1.012-.3.958-.842l-.246-2.444c-.046-.452.214-.876.634-1.026l2.07-.736c.476-.17.658-.744.364-1.148l-1.654-2.272c-.284-.392-.198-.932.214-1.2l1.85-1.206c.43-.28.554-.85.268-1.274l-1.39-2.062c-.264-.394-.204-.92.148-1.23l1.496-1.326c.372-.33.488-.894.284-1.354l-.784-1.77c-.19-.43-.736-.554-1.106-.25l-1.306 1.074c-.37.304-.916.258-1.248-.106l-.994-1.09c-.34-.372-.32-.948.046-1.294l1.044-.99c.506-.458.742-1.146.622-1.816z"/></svg>
      )}
      #{tag}
      {count !== undefined && <span className="text-xs opacity-60">({count})</span>}
    </span>
  );

  if (linkable) {
    return <Link href={`/revelations/tag/${tag}`}>{badge}</Link>;
  }

  return badge;
}
