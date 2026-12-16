'use client'
import { useEffect, useRef, useState } from 'react'

export type Mode = 'network' | 'stars' | 'symbols' | 'graph' | 'orbits'
export type NamedStar = { name: string; result: string; x: number; y: number }

const GOLD = '243,190,67'
const SYMBOLS = [
  'π', '∑', '√x', '∫', 'Δ', 'θ', 'x²', 'dy/dx', 'sin θ', 'H₂O', 'F = ma', 'λ', '∞',
  'a² + b² = c²', '∂', 'μ', 'n!', 'log x', 'CO₂', '⅔', '∠ABC', 'φ', 'v = u + at', 'pH', 'f(x)',
]

/**
 * The interactive background for every mockup hero. It listens to pointer
 * movement on its parent element, so text and buttons laid over it stay
 * clickable. With reduced motion it draws a still frame that still answers
 * the pointer.
 */
const NO_STARS: NamedStar[] = []

export default function HeroCanvas({ mode, stars = NO_STARS }: { mode: Mode; stars?: NamedStar[] }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [label, setLabel] = useState<{ i: number; x: number; y: number; flip: boolean } | null>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const host = canvas.parentElement as HTMLElement
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const serif = getComputedStyle(document.documentElement).getPropertyValue('--font-cormorant').trim() || 'Georgia, serif'
    const sans = getComputedStyle(document.documentElement).getPropertyValue('--font-source-sans').trim() || 'sans-serif'

    let W = 0
    let H = 0
    let raf = 0
    let t = 0
    let running = false
    let hovered = -1
    const mouse = { x: -1e4, y: -1e4 }
    const sm = { x: -1e4, y: -1e4 }
    const hasMouse = () => sm.x > -1000

    type P = { x: number; y: number; vx: number; vy: number; r: number; o: number; tw: number; s: string; size: number }
    let pts: P[] = []
    const rand = (a: number, b: number) => a + Math.random() * (b - a)
    const make = (n: number, f: () => Partial<P>) =>
      Array.from({ length: n }, () => ({ x: rand(0, W), y: rand(0, H), vx: 0, vy: 0, r: 1, o: 0.3, tw: rand(0, 6.28), s: '', size: 16, ...f() }))

    const init = () => {
      const area = W * H
      if (mode === 'network') pts = make(Math.round(Math.min(110, area / 13000)), () => ({ vx: rand(-0.25, 0.25), vy: rand(-0.18, 0.18), r: rand(0.8, 2.2), o: rand(0.4, 0.8) }))
      else if (mode === 'stars' || mode === 'orbits') pts = make(Math.round(Math.min(170, area / 8000)), () => ({ r: rand(0.3, 1.3), o: rand(0.15, 0.55) }))
      else if (mode === 'symbols') pts = make(Math.round(Math.min(48, area / 24000)), () => ({ vx: rand(-0.08, 0.08), vy: rand(-0.22, -0.06), o: rand(0.1, 0.22), s: SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)], size: rand(15, 34) }))
      else pts = []
    }

    const glowAt = (x: number, y: number, r: number, a: number) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, `rgba(${GOLD},${a})`)
      g.addColorStop(1, `rgba(${GOLD},0)`)
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }

    const twinkleField = () => {
      const px = hasMouse() ? (sm.x - W / 2) / W : 0
      const py = hasMouse() ? (sm.y - H / 2) / H : 0
      for (const p of pts) {
        const a = p.o * (0.65 + 0.35 * Math.sin(t * 0.03 + p.tw))
        ctx.beginPath()
        ctx.arc(p.x + px * p.r * 10, p.y + py * p.r * 8, p.r, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255,248,230,${a})`
        ctx.fill()
      }
    }

    const drawNetwork = () => {
      if (hasMouse()) glowAt(sm.x, sm.y, 380, 0.12)
      for (const p of pts) {
        if (hasMouse()) {
          const dx = p.x - sm.x
          const dy = p.y - sm.y
          const d = Math.hypot(dx, dy) || 1
          if (d < 130) {
            p.x += (dx / d) * (130 - d) * 0.015
            p.y += (dy / d) * (130 - d) * 0.015
          }
        }
        if (!reduce) {
          p.x += p.vx
          p.y += p.vy
        }
        if (p.x < 0) p.x += W
        if (p.x > W) p.x -= W
        if (p.y < 0) p.y += H
        if (p.y > H) p.y -= H
      }
      ctx.lineWidth = 0.8
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)
          if (d < 120) {
            ctx.strokeStyle = `rgba(${GOLD},${0.24 * (1 - d / 120)})`
            ctx.beginPath()
            ctx.moveTo(pts[i].x, pts[i].y)
            ctx.lineTo(pts[j].x, pts[j].y)
            ctx.stroke()
          }
        }
      }
      for (const p of pts) {
        const d = hasMouse() ? Math.hypot(p.x - sm.x, p.y - sm.y) : 1e4
        const near = Math.max(0, 1 - d / 190)
        if (near > 0) {
          ctx.strokeStyle = `rgba(${GOLD},${0.65 * near})`
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(sm.x, sm.y)
          ctx.stroke()
        }
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r + near * 1.6, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(${GOLD},${Math.min(1, p.o + near * 0.5)})`
        ctx.fill()
      }
    }

    const starPos = (s: NamedStar) => ({ x: s.x * W, y: s.y * H })
    const drawStars = () => {
      twinkleField()
      const sp = stars.map(starPos)
      // Constellation lines brighten as the pointer comes near them.
      for (let i = 0; i < sp.length - 1; i++) {
        if (i === 3) continue // two constellations: left four, right four
        const a = sp[i]
        const b = sp[i + 1]
        const mx = (a.x + b.x) / 2
        const my = (a.y + b.y) / 2
        const d = hasMouse() ? Math.hypot(mx - sm.x, my - sm.y) : 1e4
        ctx.strokeStyle = `rgba(${GOLD},${0.12 + 0.4 * Math.max(0, 1 - d / 260)})`
        ctx.lineWidth = 1
        ctx.setLineDash([3, 5])
        ctx.beginPath()
        ctx.moveTo(a.x, a.y)
        ctx.lineTo(b.x, b.y)
        ctx.stroke()
      }
      ctx.setLineDash([])
      sp.forEach((p, i) => {
        const pulse = 0.75 + 0.25 * Math.sin(t * 0.04 + i)
        glowAt(p.x, p.y, i === hovered ? 30 : 18, (i === hovered ? 0.55 : 0.32) * pulse)
        ctx.beginPath()
        ctx.arc(p.x, p.y, i === hovered ? 4 : 2.8, 0, Math.PI * 2)
        ctx.fillStyle = `rgb(${GOLD})`
        ctx.fill()
        if (i === hovered) {
          ctx.strokeStyle = `rgba(${GOLD},0.7)`
          ctx.beginPath()
          ctx.arc(p.x, p.y, 11, 0, Math.PI * 2)
          ctx.stroke()
        }
      })
    }

    const drawSymbols = () => {
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (const p of pts) {
        if (!reduce) {
          p.x += p.vx
          p.y += p.vy
        }
        if (p.y < -40) {
          p.y = H + 30
          p.x = rand(0, W)
        }
        if (p.x < -60) p.x = W + 40
        if (p.x > W + 60) p.x = -40
        const d = hasMouse() ? Math.hypot(p.x - sm.x, p.y - sm.y) : 1e4
        const near = Math.max(0, 1 - d / 170)
        const size = p.size * (1 + near * 0.35)
        // Keep the middle, where the headline sits, quieter.
        const cx = (p.x - W / 2) / (W * 0.34)
        const cy = (p.y - H / 2) / (H * 0.3)
        const edge = Math.min(1, Math.hypot(cx, cy))
        ctx.font = `italic ${size}px ${serif}`
        ctx.fillStyle = `rgba(${GOLD},${Math.min(0.95, p.o * (0.15 + 0.85 * edge) + near * 0.75 * edge)})`
        ctx.fillText(p.s, p.x, p.y)
      }
    }

    const drawGraph = () => {
      const minor = 28
      const major = minor * 5
      const x0 = Math.round(W * 0.06 / minor) * minor
      const y0 = Math.round(H * 0.86 / minor) * minor
      ctx.lineWidth = 1
      for (let x = x0 % minor; x < W; x += minor) {
        ctx.strokeStyle = (x - x0) % major === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.035)'
        ctx.beginPath()
        ctx.moveTo(x + 0.5, 0)
        ctx.lineTo(x + 0.5, H)
        ctx.stroke()
      }
      for (let y = y0 % minor; y < H; y += minor) {
        ctx.strokeStyle = (y - y0) % major === 0 ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.035)'
        ctx.beginPath()
        ctx.moveTo(0, y + 0.5)
        ctx.lineTo(W, y + 0.5)
        ctx.stroke()
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'
      ctx.beginPath()
      ctx.moveTo(0, y0 + 0.5)
      ctx.lineTo(W, y0 + 0.5)
      ctx.moveTo(x0 + 0.5, 0)
      ctx.lineTo(x0 + 0.5, H)
      ctx.stroke()

      const base = (x: number) => y0 - Math.pow(Math.max(0, x - x0) / W, 1.6) * H * 0.75 - 14 * Math.sin(x / 95 + t * 0.012)
      const bump = hasMouse() && sm.x > x0 ? sm.y - base(sm.x) : 0
      const f = (x: number) => base(x) + bump * Math.exp(-Math.pow((x - sm.x) / 170, 2))
      ctx.beginPath()
      ctx.moveTo(x0, f(x0))
      for (let x = x0; x <= W; x += 4) ctx.lineTo(x, f(x))
      ctx.lineTo(W, y0)
      ctx.lineTo(x0, y0)
      ctx.closePath()
      ctx.fillStyle = `rgba(${GOLD},0.05)`
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(x0, f(x0))
      for (let x = x0; x <= W; x += 4) ctx.lineTo(x, f(x))
      ctx.strokeStyle = `rgba(${GOLD},0.75)`
      ctx.lineWidth = 2
      ctx.stroke()
      for (let x = x0 + major; x < W; x += major) {
        ctx.beginPath()
        ctx.arc(x, f(x), 3, 0, Math.PI * 2)
        ctx.fillStyle = `rgb(${GOLD})`
        ctx.fill()
      }
      if (hasMouse() && sm.x > x0) {
        const y = f(sm.x)
        ctx.setLineDash([3, 4])
        ctx.strokeStyle = `rgba(${GOLD},0.35)`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(sm.x, y)
        ctx.lineTo(sm.x, y0)
        ctx.moveTo(sm.x, y)
        ctx.lineTo(x0, y)
        ctx.stroke()
        ctx.setLineDash([])
        glowAt(sm.x, y, 22, 0.45)
        ctx.beginPath()
        ctx.arc(sm.x, y, 4.5, 0, Math.PI * 2)
        ctx.fillStyle = `rgb(${GOLD})`
        ctx.fill()
        ctx.font = `600 13px ${sans}`
        ctx.textAlign = 'left'
        ctx.textBaseline = 'bottom'
        ctx.fillStyle = `rgba(${GOLD},0.9)`
        ctx.fillText(`(${((sm.x - x0) / major).toFixed(1)}, ${((y0 - y) / major).toFixed(1)})`, sm.x + 10, y - 8)
      }
    }

    const drawOrbits = () => {
      twinkleField()
      const cx = W / 2
      const cy = H / 2
      const tiltX = hasMouse() ? (sm.x - cx) / W : 0
      const tiltY = hasMouse() ? (sm.y - cy) / H : 0
      const R = Math.min(W * 0.46, 620)
      const rings = [
        { k: 1, speed: 0.0021, a: 0.2 },
        { k: 0.76, speed: -0.0034, a: 0.27 },
        { k: 0.54, speed: 0.0052, a: 0.34 },
      ]
      rings.forEach((ring, i) => {
        const rx = R * ring.k
        const ry = rx * (0.3 + tiltY * 0.25)
        const rot = -0.16 + tiltX * 0.35 + i * 0.05
        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(rot)
        ctx.strokeStyle = `rgba(${GOLD},${ring.a})`
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.ellipse(0, 0, rx, Math.abs(ry), 0, 0, Math.PI * 2)
        ctx.stroke()
        const ang = t * ring.speed * 6 + i * 2.1
        const px = Math.cos(ang) * rx
        const py = Math.sin(ang) * Math.abs(ry)
        glowAt(px, py, 16, 0.4)
        ctx.beginPath()
        ctx.arc(px, py, 4 - i, 0, Math.PI * 2)
        ctx.fillStyle = `rgb(${GOLD})`
        ctx.fill()
        ctx.restore()
      })
    }

    const draw = () => {
      if (mouse.x < -1000) {
        sm.x = mouse.x
        sm.y = mouse.y
      } else if (sm.x < -1000 || reduce) {
        sm.x = mouse.x
        sm.y = mouse.y
      } else {
        sm.x += (mouse.x - sm.x) * 0.09
        sm.y += (mouse.y - sm.y) * 0.09
      }
      ctx.clearRect(0, 0, W, H)
      if (mode === 'network') drawNetwork()
      else if (mode === 'stars') drawStars()
      else if (mode === 'symbols') drawSymbols()
      else if (mode === 'graph') drawGraph()
      else drawOrbits()
    }

    const loop = () => {
      t++
      draw()
      raf = requestAnimationFrame(loop)
    }
    const start = () => {
      if (running || reduce) return
      running = true
      raf = requestAnimationFrame(loop)
    }
    const stop = () => {
      running = false
      cancelAnimationFrame(raf)
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      W = canvas.clientWidth
      H = canvas.clientHeight
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      init()
      draw()
    }

    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect()
      mouse.x = e.clientX - r.left
      mouse.y = e.clientY - r.top
      if (mode === 'stars') {
        let best = -1
        let bestD = 26
        stars.forEach((s, i) => {
          const d = Math.hypot(s.x * W - mouse.x, s.y * H - mouse.y)
          if (d < bestD) {
            best = i
            bestD = d
          }
        })
        if (best !== hovered) {
          hovered = best
          setLabel(best < 0 ? null : { i: best, x: stars[best].x * W, y: stars[best].y * H, flip: stars[best].x > 0.6 })
          host.style.cursor = best < 0 ? '' : 'pointer'
        }
      }
      if (reduce) draw()
    }
    const onLeave = () => {
      mouse.x = -1e4
      mouse.y = -1e4
      if (reduce) draw()
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()))
    io.observe(canvas)
    host.addEventListener('pointermove', onMove)
    host.addEventListener('pointerdown', onMove)
    host.addEventListener('pointerleave', onLeave)
    return () => {
      stop()
      ro.disconnect()
      io.disconnect()
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerdown', onMove)
      host.removeEventListener('pointerleave', onLeave)
    }
  }, [mode, stars])

  const active = label ? stars[label.i] : null
  return (
    <>
      <canvas ref={ref} className="mk-canvas" aria-hidden="true" />
      {active && label && (
        <div
          className={`mk-star-label${label.flip ? ' is-left' : ''}`}
          style={{ left: label.x, top: label.y }}
          aria-hidden="true"
        >
          <strong>{active.name}</strong>
          <span>{active.result}</span>
        </div>
      )}
    </>
  )
}
