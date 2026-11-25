export interface TokenIconProps {
  size?: number
  /** Asset base — host's public dir mount. Defaults to '/products'. */
  basePath?: string
  className?: string
  /** Render icon only (no wordmark) — app ergonomics. */
  icon?: boolean
}

export function InfluenceIcon({ size = 14, basePath = '/products', className }: TokenIconProps) {
  return (
    <img
      src={`${basePath}/influence.png`}
      alt=""
      className={className ? `inline-block align-middle ${className}` : 'inline-block align-middle'}
      style={{ width: size, height: size }}
    />
  )
}

export function FateIcon({ size = 14, basePath = '/products', className }: TokenIconProps) {
  return (
    <img
      src={`${basePath}/fate.png`}
      alt=""
      className={className ? `inline-block align-middle ${className}` : 'inline-block align-middle'}
      style={{ width: size, height: size }}
    />
  )
}

export function InfluenceText({ size = 13, basePath = '/products', icon = true, className }: TokenIconProps) {
  return (
    <span style={{ fontFamily: 'var(--font-logo)', fontWeight: 700, whiteSpace: 'nowrap' }} className={className}>
      {icon && <><InfluenceIcon size={size} basePath={basePath} />{' '}</>}
      <span className="brand-mey">Mey</span>
      <span style={{ color: 'var(--color-accent)' }}>Influence</span>
    </span>
  )
}

export function FateText({ size = 13, basePath = '/products', icon = true, className }: TokenIconProps) {
  return (
    <span style={{ fontFamily: 'var(--font-logo)', fontWeight: 700, whiteSpace: 'nowrap' }} className={className}>
      {icon && <><FateIcon size={size} basePath={basePath} />{' '}</>}
      <span className="brand-mey">Mey</span>
      <span style={{ color: 'var(--color-accent)' }}>Fate</span>
    </span>
  )
}

/** App-ergonomic aliases. */
export const MeyInfluence = InfluenceText
export const MeyFate = FateText
