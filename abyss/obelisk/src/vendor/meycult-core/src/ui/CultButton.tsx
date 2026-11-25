import { cn } from '@meyvoid/core/cn'
import type { ReactNode } from 'react'

export type CultButtonVariant = 'accent' | 'premium' | 'ghost' | 'danger'
export type CultButtonSize = 'xs' | 'sm' | 'md' | 'lg'

export interface CultButtonProps {
  children: ReactNode
  variant?: CultButtonVariant
  size?: CultButtonSize
  className?: string
  onClick?: () => void
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
}

/** Cult-themed button. (The generic void Button stays minimal/white;
 * this is the themed superset — do NOT merge them.) */
export function CultButton({
  children,
  variant = 'accent',
  size = 'md',
  className,
  onClick,
  disabled,
  type = 'button',
}: CultButtonProps) {
  const variants: Record<CultButtonVariant, string> = {
    accent: 'bg-accent hover:bg-accent/80 text-bg border-accent/50',
    premium: 'bg-premium-500/20 hover:bg-premium-500/30 text-premium-400 border-premium-500/40',
    ghost: 'bg-transparent hover:bg-surface/50 text-text-muted border-line/20',
    danger: 'bg-red-900/30 hover:bg-red-900/50 text-red-400 border-red-700/40',
  }
  const sizes: Record<CultButtonSize, string> = {
    xs: 'px-2 py-1 text-[10px]',
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  }
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'rounded-lg border font-medium transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {children}
    </button>
  )
}
