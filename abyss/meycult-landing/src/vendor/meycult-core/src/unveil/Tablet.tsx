/**
 * TabletPanel — yellow engraved tablet enclosing Unveil details.
 * Dark bronze body, gold border, engraved hieroglyph frieze top + bottom
 * (letterpress technique: darker-than-surface glyphs, light up-left edge).
 */
import type { ReactNode } from 'react'

const FRIEZE =
  '𓂀 𓆣 𓅓 𓇳 𓊵 𓆙 𓆄 ☥ △ ◉ 𓂀 𓆣 𓅓 𓇳 𓊵 𓆙 𓆄 ☥ △ ◉ 𓂀 𓆣 𓅓 𓇳 𓊵 𓆙 𓆄 ☥ △ ◉'

export function TabletPanel({ children }: { children: ReactNode }) {
  return (
    <div className="tablet-panel">
      <div className="tablet-frieze tablet-frieze--top" aria-hidden="true">
        {FRIEZE}
      </div>
      {children}
      <div className="tablet-frieze tablet-frieze--bottom" aria-hidden="true">
        {FRIEZE}
      </div>
    </div>
  )
}
