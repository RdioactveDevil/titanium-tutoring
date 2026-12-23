'use client'
import { useEffect, useRef } from 'react'

/** A dark desk with a lamp that follows the pointer, and drifts on its own until then. */
export default function Hero() {
  const hero = useRef<HTMLElement>(null)
  const lamp = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const h = hero.current, l = lamp.current
    if (!h || !l) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let x = 0.78, y = 0.4, toX = x, toY = y, touched = false, frame = 0

    const paint = () => {
      l.style.setProperty('--x', `${x * 100}%`)
      l.style.setProperty('--y', `${y * 100}%`)
    }
    const onMove = (e: PointerEvent) => {
      const b = h.getBoundingClientRect()
      toX = (e.clientX - b.left) / b.width
      toY = (e.clientY - b.top) / b.height
      touched = true
      if (still) { x = toX; y = toY; paint() }
    }
    const tick = (t: number) => {
      if (!touched) {
        toX = 0.55 + 0.33 * Math.cos(t / 3400)
        toY = 0.42 + 0.2 * Math.sin(t / 2300)
      }
      x += (toX - x) * 0.09
      y += (toY - y) * 0.09
      paint()
      frame = requestAnimationFrame(tick)
    }

    h.addEventListener('pointermove', onMove)
    // Only animate while the hero is on screen.
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting && !still) frame = requestAnimationFrame(tick)
    })
    seen.observe(h)
    return () => {
      h.removeEventListener('pointermove', onMove)
      seen.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <header className="mm-hero" ref={hero}>
      <div className="mm-desk" />
      <div className="mm-desk mm-lit" ref={lamp} />
      <div className="mm-hero-text">
        <h1 aria-label="MedMaxxers"><b>Med</b><i>Maxxers</i></h1>
        <p className="mm-tag">Your future colleagues <span>are in <mark>THIS</mark> room.</span></p>
        <p className="mm-sub">The Year 12 medicine pathway for South Australian students. Mathematical Methods, Chemistry and UCAT, in one program that runs all year.</p>
        <div className="mm-cta">
          <a className="mm-btn mm-gold" href="#apply">Apply for 2027</a>
          <a className="mm-btn mm-ghost" href="#classes">See what you get</a>
        </div>
        <p className="mm-by">Founded by <a href="#founder">Dr Adhyayan Verma, MD</a></p>
      </div>
      <p className="mm-note">Move the light around the desk.</p>
    </header>
  )
}
