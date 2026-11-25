import { PRODUCT } from '../product'

/** Pyramid wordmark — the game product. Pair with BrandName (MeyCult) above it. */
export default function PyramidName({ className }: { className?: string }) {
  return (
    <span className={`brand-pyramid ${className ?? ''}`}>
      {PRODUCT.name}
    </span>
  )
}
