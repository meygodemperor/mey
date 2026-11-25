import { cn } from '@meyvoid/core/cn'
import type { ReactNode } from 'react'

export type CardVariant = 'glow' | 'clarity' | 'depth' | 'reflect'

export interface CardProps {
  children: ReactNode
  className?: string
  variant?: CardVariant
  onClick?: () => void
}

/** Canonical Cult card — glass shell + hover-variant classes (see theme.css card-*).
 * Replaces the orphan shadcn card (wrong tokens, zero imports). */
export function Card({ children, className, variant, onClick }: CardProps) {
  const variantClass = variant ? `card-${variant}` : ''
  return (
    <div
      onClick={onClick}
      className={cn(
        'glass rounded-2xl p-4',
        variantClass,
        onClick && 'cursor-pointer',
        className,
      )}
    >
      {children}
    </div>
  )
}
