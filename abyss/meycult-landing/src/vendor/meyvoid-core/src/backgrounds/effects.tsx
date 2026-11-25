/** Shared ambient background layers. Pure React + canvas + CSS. No motion libs, no framework code.
 *
 * Palette contract: canvas layers take `palette` props (defaults = cult yellow,
 * the first brand built on this core). CSS layers (dial/grid/scan) read
 * `--mey-fx` (rgb triplet) + `--mey-fx-hi` (highlight) from a host wrapper —
 * set them to re-skin without touching this package.
 */
import { useEffect, useRef } from 'react'

/** Canvas accent palette. Defaults preserve the original cult-yellow look. */
export interface FxPalette {
  line: string // strokes / links / pulses
  dot: string // points / nodes
  ember: string // particles
}

export const DEFAULT_FX_PALETTE: FxPalette = {
  line: '#FFE600',
  dot: '#FFF9DB',
  ember: '#FF9D00',
}

export interface FxProps {
  density?: number // 0-100
  speed?: number // 0-2 multiplier
  opacity?: number // 0-1 master
  z?: number // layer order when composed in a stage
  palette?: Partial<FxPalette>
}

function resolvePalette(palette?: Partial<FxPalette>): FxPalette {
  return { ...DEFAULT_FX_PALETTE, ...palette }
}

export function reducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Shared rAF canvas loop: DPR cap, resize, hidden-tab + offscreen pause. */
export function useCanvas(
  ref: React.RefObject<HTMLCanvasElement | null>,
  render: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void,
  active: boolean,
) {
  useEffect(() => {
    if (!active) return
    const canvas = ref.current
    if (!canvas || reducedMotion()) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    let w = 0
    let h = 0
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const rect = canvas.getBoundingClientRect()
      w = Math.max(1, Math.floor(rect.width * dpr))
      h = Math.max(1, Math.floor(rect.height * dpr))
      canvas.width = w
      canvas.height = h
    }
    resize()
    const ro = new ResizeObserver(resize)
    const parent = canvas.parentElement
    if (parent) ro.observe(parent)
    let visible = true
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
    })
    io.observe(canvas)
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop)
      if (!visible || document.hidden) return
      ctx.clearRect(0, 0, w, h)
      render(ctx, w, h, t)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active])
}

interface Ember { x: number; y: number; vx: number; vy: number; life: number; max: number }

export function EmberCanvas({ density = 50, speed = 0.6, opacity = 0.8, palette }: FxProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const mouse = useRef({ x: -9999, y: -9999 })
  const parts = useRef<Ember[]>([])
  const pal = resolvePalette(palette)
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouse.current = { x: e.clientX, y: e.clientY }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])
  useCanvas(
    ref,
    (ctx, w, h) => {
      const target = Math.floor((density / 100) * 90)
      while (parts.current.length < target) {
        parts.current.push({
          x: Math.random() * w,
          y: h * (0.8 + Math.random() * 0.2),
          vx: (Math.random() - 0.5) * 0.4,
          vy: -(0.2 + Math.random() * 0.6),
          life: 0,
          max: 200 + Math.random() * 200,
        })
      }
      if (parts.current.length > target) parts.current.length = target
      const rect = ref.current?.getBoundingClientRect()
      const mx = rect ? mouse.current.x - rect.left : -9999
      const my = rect ? mouse.current.y - rect.top : -9999
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      ctx.globalCompositeOperation = 'lighter'
      for (const p of parts.current) {
        p.life++
        p.vy -= 0.002
        p.vx += Math.sin(p.y * 0.01) * 0.01
        const dx = p.x - mx * dpr
        const dy = p.y - my * dpr
        const dist = Math.hypot(dx, dy)
        if (dist < 150 * dpr && dist > 1) {
          p.vx += (dx / dist) * 0.6
          p.vy += (dy / dist) * 0.6
        }
        p.x += p.vx * (0.4 + speed)
        p.y += p.vy * (0.4 + speed)
        if (p.y < -10 || p.life > p.max) {
          p.x = Math.random() * w
          p.y = h + 10
          p.vx = 0
          p.vy = -(0.2 + Math.random() * 0.6)
          p.life = 0
        }
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.max) * opacity
        ctx.fillStyle = pal.ember
        ctx.beginPath()
        ctx.arc(p.x, p.y, (0.8 + Math.random() * 1.6) * dpr, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    },
    true,
  )
  return <canvas ref={ref} className="mey-bg-canvas" aria-hidden="true" />
}

interface LeyNode { x: number; y: number; vx: number; vy: number; ph: number }

export function LeyCanvas({ density = 50, opacity = 0.8, palette }: FxProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const pal = resolvePalette(palette)
  const nodes = useRef<LeyNode[]>(
    Array.from({ length: 80 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.0006,
      vy: (Math.random() - 0.5) * 0.0006,
      ph: Math.random() * Math.PI * 2,
    })),
  )
  const pulse = useRef<{ x: number; y: number; r: number } | null>(null)
  useEffect(() => {
    const onClick = (e: PointerEvent) => {
      const rect = ref.current?.getBoundingClientRect()
      if (!rect) return
      pulse.current = {
        x: (e.clientX - rect.left) / rect.width,
        y: (e.clientY - rect.top) / rect.height,
        r: 0,
      }
    }
    window.addEventListener('pointerdown', onClick, { passive: true })
    return () => window.removeEventListener('pointerdown', onClick)
  }, [])
  useCanvas(
    ref,
    (ctx, w, h, t) => {
      const n = Math.floor((density / 100) * nodes.current.length)
      const pts = nodes.current.slice(0, n)
      for (const p of pts) {
        p.x = (p.x + p.vx + 1) % 1
        p.y = (p.y + p.vy + 1) % 1
      }
      const link = 0.11
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = (pts[i].x - pts[j].x) * w
          const dy = (pts[i].y - pts[j].y) * h
          const d = Math.hypot(dx, dy) / Math.max(w, h)
          if (d < link) {
            ctx.globalAlpha = (1 - d / link) * 0.35 * opacity
            ctx.strokeStyle = pal.line
            ctx.beginPath()
            ctx.moveTo(pts[i].x * w, pts[i].y * h)
            ctx.lineTo(pts[j].x * w, pts[j].y * h)
            ctx.stroke()
          }
        }
      }
      for (const p of pts) {
        ctx.globalAlpha = (0.4 + 0.3 * Math.sin(t / 900 + p.ph)) * opacity
        ctx.fillStyle = pal.dot
        ctx.beginPath()
        ctx.arc(p.x * w, p.y * h, 1.4, 0, Math.PI * 2)
        ctx.fill()
      }
      const pu = pulse.current
      if (pu) {
        pu.r += 0.008
        if (pu.r > 0.7) pulse.current = null
        else {
          ctx.globalAlpha = Math.max(0, 0.6 - pu.r) * opacity
          ctx.strokeStyle = pal.line
          ctx.beginPath()
          ctx.arc(pu.x * w, pu.y * h, pu.r * Math.max(w, h), 0, Math.PI * 2)
          ctx.stroke()
        }
      }
      ctx.globalAlpha = 1
    },
    true,
  )
  return <canvas ref={ref} className="mey-bg-canvas" aria-hidden="true" />
}

export function LanternVeil() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (reducedMotion()) return
    const el = ref.current
    if (!el) return
    const onMove = (e: PointerEvent) => {
      el.style.setProperty('--mx', `${(e.clientX / window.innerWidth) * 100}%`)
      el.style.setProperty('--my', `${(e.clientY / window.innerHeight) * 100}%`)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [])
  return (
    <div ref={ref} className="absolute inset-0" aria-hidden="true">
      <div className="mey-lantern-veil" />
    </div>
  )
}

export function RitualDial() {
  return <div className="mey-dial" aria-hidden="true" />
}

export function StencilGrid() {
  return (
    <div aria-hidden="true">
      <div className="mey-stencil-grid" />
      <div className="mey-scan" />
    </div>
  )
}

export function GrainVeil() {
  return <div className="mey-grain" aria-hidden="true" />
}
