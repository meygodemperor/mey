'use client'

/** MeyCult Unveil background effects — 4 canvas + 6 CSS layers. */
import { useEffect, useRef } from 'react'
import { useCanvas, reducedMotion, type FxProps } from '@meyvoid/core/backgrounds'

/**
 * Old-Egypt / illuminati glyph ascension — all cult yellow. Authentic
 * hieroglyphs via self-hosted 'Noto Sans Egyptian Hieroglyphs' (same
 * pattern as New Rocker); serif fallback covers ☥/△/◉ everywhere.
 */
const GLYPH_FONT = `'"Noto Sans Egyptian Hieroglyphs", serif'`
const GLYPHS = [
  '𓂀', '𓂀', // Eye of Horus
  '☥', '☥', // ankh — life
  '△', // pyramid
  '𓆣', // scarab
  '𓅓', // owl
  '𓇳', // sun
  '𓊵', // djed pillar
  '𓆙', // cobra
  '𓆄', // feather
  '◉', // the eye
]

interface RunePart {
  x: number
  y: number
  vy: number
  tw: number
  size: number
  glyph: string
}

/** Glyph budget scales with viewport area: 150 particles at 1080p. */
const RUNE_REF_AREA = 1920 * 1080
const RUNE_REF_COUNT = 150

function makeRuneParts(n: number): RunePart[] {
  return Array.from({ length: n }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    vy: 0.0002 + Math.random() * 0.0006,
    tw: Math.random() * Math.PI * 2,
    size: 10 + Math.random() * 12,
    glyph: GLYPHS[i % GLYPHS.length],
  }))
}

export function RuneCanvas({ density = 50, speed = 0.6, opacity = 0.8, z = 3 }: FxProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const parts = useRef<RunePart[]>([])
  const sized = useRef({ w: 0, h: 0 })
  useEffect(() => {
    // ensure the hieroglyph webfont is ready before first glyphs drift in
    try {
      void document.fonts?.load(`64px ${GLYPH_FONT}`)
    } catch {
      /* serif fallback covers the safe subset */
    }
  }, [])
  useCanvas(
    ref,
    (ctx, w, h, t) => {
      // rebuild the pool when the viewport bucket changes (CSS px, so DPR
      // never inflates the count) — cheap compare, layout read only on resize
      if (w !== sized.current.w || h !== sized.current.h) {
        sized.current = { w, h }
        const cw = ref.current?.clientWidth || w
        const ch = ref.current?.clientHeight || h
        const want = Math.max(
          40,
          Math.min(300, Math.round((RUNE_REF_COUNT * cw * ch) / RUNE_REF_AREA)),
        )
        if (Math.abs(want - parts.current.length) > 8) {
          parts.current = makeRuneParts(want)
        }
      }
      const n = Math.floor((density / 100) * parts.current.length)
      for (let i = 0; i < n; i++) {
        const p = parts.current[i]
        p.y -= p.vy * (0.4 + speed)
        p.tw += 0.02 * (0.4 + speed)
        if (p.y < -0.05) {
          p.y = 1.05
          p.x = Math.random()
        }
        const x = (p.x + Math.sin(p.tw) * 0.008) * w
        const y = p.y * h
        // mini stone rect: the glyph rides a tiny carved block, same
        // treatment as the wall at glyph scale
        const rw = p.size * 1.15
        const rh = p.size * 1.15
        const rx = x - rw / 2
        const ry = y - rh / 2 - p.size * 0.08
        ctx.globalAlpha = (0.5 + 0.5 * Math.abs(Math.sin(p.tw))) * opacity
        ctx.fillStyle = '#141003'
        ctx.fillRect(rx, ry, rw, rh)
        ctx.fillStyle = 'rgba(255,230,0,0.10)'
        ctx.fillRect(rx, ry, rw, 1)
        ctx.fillStyle = 'rgba(0,0,0,0.6)'
        ctx.fillRect(rx, ry + rh - 1, rw, 1)
        ctx.strokeStyle = 'rgba(0,0,0,0.7)'
        ctx.lineWidth = 1
        ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1)
        ctx.globalAlpha = (0.15 + 0.5 * Math.abs(Math.sin(p.tw))) * opacity
        ctx.font = `${p.size}px ${GLYPH_FONT}`
        ctx.fillStyle = '#FFE600'
        ctx.fillText(p.glyph, x, y)
      }
      void t
      ctx.globalAlpha = 1
    },
    true,
  )
  return <canvas ref={ref} className="mey-bg-canvas" style={{ zIndex: z }} aria-hidden="true" />
}

export function AshCanvas({ density = 50, speed = 0.5, opacity = 0.8, z = 2 }: FxProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const parts = useRef(
    Array.from({ length: 220 }, () => ({
      x: Math.random(),
      y: Math.random(),
      life: 100 + Math.random() * 200,
    })),
  )
  useCanvas(
    ref,
    (ctx, w, h, t) => {
      // fade previous frame (destination-out keeps canvas transparent)
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = 'rgba(0,0,0,0.08)'
      ctx.fillRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'source-over'
      const n = Math.floor((density / 100) * parts.current.length)
      const z = t * 0.0001 * (0.3 + speed)
      for (let i = 0; i < n; i++) {
        const p = parts.current[i]
        const px = p.x * w
        const py = p.y * h
        const ang =
          (Math.sin(px * 0.002 + z * 7) + Math.cos(py * 0.002 - z * 5)) * Math.PI
        const nx = px + Math.cos(ang) * 2
        const ny = py + Math.sin(ang) * 2
        ctx.globalAlpha = 0.25 * opacity
        ctx.strokeStyle = '#FFE600'
        ctx.beginPath()
        ctx.moveTo(px, py)
        ctx.lineTo(nx, ny)
        ctx.stroke()
        p.x = (nx / w + 1) % 1
        p.y = (ny / h + 1) % 1
        if (--p.life <= 0) {
          p.x = Math.random()
          p.y = Math.random()
          p.life = 200
        }
      }
      ctx.globalAlpha = 1
    },
    true,
  )
  return <canvas ref={ref} className="mey-bg-canvas" style={{ zIndex: z }} aria-hidden="true" />
}

/**
 * Pyramid wall — baked dark-stone texture. Static: rendered once per resize
 * to an offscreen canvas, then blitted. Running-bond courses, top-lit
 * bevels, per-block tonal jitter, speckle noise, baked vignette.
 */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function WallCanvas({ opacity = 0.9, z = 0 }: FxProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || reducedMotion()) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const bake = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      const rect = canvas.getBoundingClientRect()
      const w = Math.max(1, Math.floor(rect.width * dpr))
      const h = Math.max(1, Math.floor(rect.height * dpr))
      canvas.width = w
      canvas.height = h
      const off = document.createElement('canvas')
      off.width = w
      off.height = h
      const c = off.getContext('2d')
      if (!c) return
      const rand = mulberry32((w * 73856093) ^ (h * 19349663))
      // base: near-black warm basalt
      c.fillStyle = '#0e0b06'
      c.fillRect(0, 0, w, h)
      // courses of small blocks, running bond — fixed 88 CSS px course
      // height (not viewport- or page-derived), so bricks read the same
      // size on every display. Block width capped at course height:
      // more blocks on wide screens, never slabs.
      const bh = 88 * dpr
      const rowCount = Math.ceil(h / bh)
      const MAX_BLOCK_RATIO = 1.0
      for (let r = 0; r < rowCount; r++) {
        const y = r * bh
        const rawBlocks = 5 + ((r * 7) % 4)
        const bw = Math.min(w / rawBlocks, bh * MAX_BLOCK_RATIO)
        const span = bw * Math.ceil(w / bw)
        const x0 = (w - span) / 2
        const bond = r % 2 === 0 ? 0 : -bw / 2
        for (let x = x0 + bond; x < w; x += bw) {
          const tone = (rand() - 0.5) * 14
          const base = 14 + tone
          // block body: subtle vertical falloff, lighter crown
          const g = c.createLinearGradient(0, y, 0, y + bh)
          g.addColorStop(0, `rgb(${base + 9},${base + 1},${Math.max(0, base - 9)})`)
          g.addColorStop(0.12, `rgb(${base + 4},${base - 2},${Math.max(0, base - 10)})`)
          g.addColorStop(1, `rgb(${Math.max(0, base - 6)},${Math.max(0, base - 9)},${Math.max(0, base - 13)})`)
          c.fillStyle = g
          c.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3)
          // top bevel catches the cult light
          c.fillStyle = 'rgba(255,230,0,0.055)'
          c.fillRect(x + 1.5, y + 1.5, bw - 3, Math.max(1, dpr))
          c.fillStyle = 'rgba(255,255,255,0.03)'
          c.fillRect(x + 1.5, y + 1.5 + dpr, bw - 3, Math.max(1, dpr * 0.5))
          // foot shadow
          c.fillStyle = 'rgba(0,0,0,0.55)'
          c.fillRect(x + 1.5, y + bh - 1.5 - dpr * 1.5, bw - 3, dpr * 1.5)
          // occasional stained block
          if (rand() < 0.18) {
            c.fillStyle = `rgba(0,0,0,${0.12 + rand() * 0.18})`
            c.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3)
          }
        }
      }
      // mortar shadow grid
      c.fillStyle = 'rgba(0,0,0,0.8)'
      for (let r = 0; r <= rowCount; r++) c.fillRect(0, r * bh - 1, w, 2)
      // speckle noise
      const specks = Math.floor((w * h) / 900)
      for (let i = 0; i < specks; i++) {
        const sx = rand() * w
        const sy = rand() * h
        c.fillStyle = rand() < 0.12 ? 'rgba(255,230,0,0.05)' : 'rgba(0,0,0,0.35)'
        c.fillRect(sx, sy, dpr, dpr)
      }
      // baked vignette
      const v = c.createRadialGradient(
        w / 2, h / 2, Math.min(w, h) * 0.35,
        w / 2, h / 2, Math.max(w, h) * 0.75,
      )
      v.addColorStop(0, 'rgba(0,0,0,0)')
      v.addColorStop(1, 'rgba(0,0,0,0.55)')
      c.fillStyle = v
      c.fillRect(0, 0, w, h)
      ctx.clearRect(0, 0, w, h)
      ctx.drawImage(off, 0, 0)
    }
    bake()
    const ro = new ResizeObserver(bake)
    if (canvas.parentElement) ro.observe(canvas.parentElement)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <canvas
      ref={ref}
      className="mey-bg-canvas"
      style={{ opacity, zIndex: z }}
      aria-hidden="true"
    />
  )
}

export function VeilFog({ opacity = 0.7, z = 1 }: FxProps) {
  return (
    <div className="mey-veil" style={{ opacity, zIndex: z }} aria-hidden="true">
      <i />
      <i />
    </div>
  )
}


export function BreathVignette({ z = 4 }: FxProps) {
  return <div className="mey-breath" style={{ zIndex: z }} aria-hidden="true" />
}
