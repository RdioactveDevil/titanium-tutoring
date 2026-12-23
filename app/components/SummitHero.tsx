'use client'
import { useEffect, useRef } from 'react'
import Link from 'next/link'

type RGB = readonly [number, number, number]
type Layer = { heights: number[]; baseY: number; parallax: number; color: string; rim: number }

const TAU = Math.PI * 2
const STEP = 4 // px between ridge samples
const MARGIN = 100 // ridge overdraw each side, so parallax never exposes an edge

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const css = (c: RGB) => `rgb(${c.join(',')})`
const mix = (a: RGB, b: RGB, k: number): RGB => [
  Math.round(a[0] + (b[0] - a[0]) * k),
  Math.round(a[1] + (b[1] - a[1]) * k),
  Math.round(a[2] + (b[2] - a[2]) * k),
]

// Seeded, so the range and stars look the same on every visit.
const rnd = (s: number) => {
  const x = Math.sin(s * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
const ridgeNoise = (x: number, seed: number) => {
  let y = 0, amp = 1, freq = 1
  for (let o = 0; o < 5; o++) {
    const v = x * freq + seed * 19.7 + o * 7.3
    const i = Math.floor(v), f = v - i
    y += (rnd(i + seed * 50) * (1 - f) + rnd(i + 1 + seed * 50) * f) * amp
    amp *= 0.46
    freq *= 2.1
  }
  return y / 1.85
}

const STARS = Array.from({ length: 170 }, (_, i) => ({
  x: rnd(i), y: rnd(i + 500), r: 0.5 + rnd(i + 900) * 1.3, depth: 0.3 + rnd(i + 1300) * 0.7,
}))

function mountSummit(hero: HTMLElement, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return () => {}

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let W = 1, H = 1, frame = 0, last = 0
  let layers: Layer[] = []
  // Pointer target (x, y) and the star that follows it (sx, sy).
  const p = { x: 0, y: 0, sx: 0, sy: 0, active: false, moved: false, leftAt: 0 }

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    W = hero.clientWidth
    H = hero.clientHeight
    canvas.width = W * dpr
    canvas.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    layers = [0, 1, 2, 3].map(i => {
      const height = H * (0.25 - 0.03 * i)
      const scale = ((2.6 + i * 0.9) * W) / 1280
      const heights: number[] = []
      for (let x = -MARGIN; x <= W + MARGIN; x += STEP) heights.push(ridgeNoise(((x + 400) / W) * scale, i + 3) * height)
      return { heights, baseY: H * (0.79 + i * 0.075), parallax: 24 + i * 46, color: '', rim: i }
    })
    if (!p.moved) {
      p.x = p.sx = W * 0.86
      p.y = p.sy = W < 700 ? 34 : H * 0.3
    }
    if (calm || !frame) draw(0)
  }

  const draw = (t: number) => {
    const mx = p.sx / W - 0.5
    const dawn = clamp(1.15 - p.sy / H, 0, 1) // 0 = night, 1 = daybreak

    const sky = ctx.createLinearGradient(0, 0, 0, H * 0.95)
    sky.addColorStop(0, css(mix([4, 13, 52], [8, 30, 109], dawn)))
    sky.addColorStop(0.5, css(mix([6, 20, 78], [24, 50, 140], dawn)))
    sky.addColorStop(0.74, css(mix([10, 30, 104], [150, 100, 112], dawn)))
    sky.addColorStop(0.88, css(mix([14, 38, 122], [243, 190, 67], dawn)))
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, W, H)

    ctx.fillStyle = '#fff'
    for (const s of STARS) {
      ctx.globalAlpha = s.depth * (1 - dawn * 0.7) * (1 - s.y * 0.72)
      ctx.beginPath()
      ctx.arc(s.x * W - mx * 16 * s.depth, s.y * H * 0.72, s.r, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    const sx = p.sx, sy = Math.min(p.sy, H * 0.84)
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, W * 0.3 + 120)
    glow.addColorStop(0, 'rgba(255,226,150,0.55)')
    glow.addColorStop(0.18, 'rgba(243,190,67,0.24)')
    glow.addColorStop(1, 'rgba(243,190,67,0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, W, H)

    const r = 24 + (calm ? 0 : Math.sin(t * 2) * 2)
    ctx.fillStyle = '#ffe9b0'
    ctx.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8 - TAU / 4, q = i % 2 ? r * 0.3 : r
      ctx.lineTo(sx + Math.cos(a) * q, sy + Math.sin(a) * q)
    }
    ctx.closePath()
    ctx.fill()

    const far = mix([22, 46, 132], [132, 92, 122], dawn)
    const reach = W * 0.26 + 90
    layers.forEach((l, i) => {
      const x0 = -MARGIN - mx * l.parallax
      ctx.fillStyle = css(mix(far, [4, 13, 50], Math.pow(i / 3, 0.6)))
      ctx.beginPath()
      ctx.moveTo(x0, H)
      l.heights.forEach((h, j) => ctx.lineTo(x0 + j * STEP, l.baseY - h))
      ctx.lineTo(x0 + (l.heights.length - 1) * STEP, H)
      ctx.closePath()
      ctx.fill()

      // Light the ridgeline nearest the star.
      ctx.lineWidth = 2.4 - i * 0.3
      const from = Math.max(1, Math.floor((sx - reach - x0) / STEP))
      const to = Math.min(l.heights.length - 1, Math.ceil((sx + reach - x0) / STEP))
      for (let j = from; j <= to; j++) {
        const x = x0 + j * STEP, y = l.baseY - l.heights[j]
        const lit = 1 - Math.hypot(x - sx, (y - sy) * 0.8) / reach
        if (lit <= 0) continue
        ctx.strokeStyle = `rgba(255,220,140,${lit * (0.95 - i * 0.12)})`
        ctx.beginPath()
        ctx.moveTo(x - STEP, l.baseY - l.heights[j - 1])
        ctx.lineTo(x, y)
        ctx.stroke()
      }
    })
  }

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    const t = now / 1000
    // Until someone moves the pointer (or after they leave), the star drifts on its own.
    if (!p.active && (!p.moved || now - p.leftAt > 2500)) {
      // Keep clear of the text: beside it on wide screens, above it on phones.
      const narrow = W < 700
      p.x = W * (narrow ? 0.5 + 0.38 * Math.cos(t * 0.3) : 0.86 + 0.06 * Math.cos(t * 0.3))
      p.y = narrow ? 34 + 8 * Math.sin(t * 0.5) : H * (0.3 + 0.16 * Math.sin(t * 0.5))
    }
    const k = 1 - Math.pow(p.active ? 0.86 : 0.96, dt * 60)
    p.sx += (p.x - p.sx) * k
    p.sy += (p.y - p.sy) * k
    draw(t)
    frame = requestAnimationFrame(tick)
  }

  const start = () => {
    if (calm || frame) return
    last = performance.now()
    frame = requestAnimationFrame(tick)
  }
  const stop = () => {
    cancelAnimationFrame(frame)
    frame = 0
  }
  const onMove = (e: PointerEvent) => {
    const box = hero.getBoundingClientRect()
    p.x = e.clientX - box.left
    p.y = e.clientY - box.top
    p.active = p.moved = true
  }
  const onLeave = () => {
    p.active = false
    p.leftAt = performance.now()
  }

  const resizeObs = new ResizeObserver(resize)
  resizeObs.observe(hero)
  const viewObs = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()))
  viewObs.observe(hero)
  // Reduced motion gets a still scene: no drifting and no pointer tracking.
  if (!calm) {
    hero.addEventListener('pointermove', onMove)
    hero.addEventListener('pointerdown', onMove)
    hero.addEventListener('pointerleave', onLeave)
  }

  return () => {
    stop()
    resizeObs.disconnect()
    viewObs.disconnect()
    hero.removeEventListener('pointermove', onMove)
    hero.removeEventListener('pointerdown', onMove)
    hero.removeEventListener('pointerleave', onLeave)
  }
}

export default function SummitHero() {
  const heroRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (heroRef.current && canvasRef.current) return mountSummit(heroRef.current, canvasRef.current)
  }, [])

  return (
    <section className="hero" id="home" ref={heroRef}>
      <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />
      <div className="hero-inner">
        <h1>
          Through<br />hardships,<br />
          <span className="hero-accent">to the stars.</span>
        </h1>
        <p className="hero-attr">Expert VCE, SACE &amp; NAPLAN tutoring in Adelaide and Melbourne.</p>
        <p className="hero-lead">
          Personalised tutoring — strategy‑first, results‑driven — for students who refuse to settle.
        </p>
        <div className="hero-actions">
          <Link href="/contact" className="hero-cta">
            Book a strategy call
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
              <path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" />
            </svg>
          </Link>
          <Link href="/programs" className="hero-cta hero-cta-alt">Find your program</Link>
        </div>
      </div>
    </section>
  )
}
