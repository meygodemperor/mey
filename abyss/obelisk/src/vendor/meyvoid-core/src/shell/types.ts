import type { ComponentType, AnchorHTMLAttributes } from 'react'

export interface NavLink {
  label: string
  href: string
  external?: boolean
  branded?: boolean
}

/** Injectable link — host passes next/link (Next) or react-router Link (Vite). Defaults to <a>. */
export type LinkComponent = ComponentType<
  AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }
>
