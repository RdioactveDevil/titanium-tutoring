'use client'
import { useState, useRef, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

const yearLevelPrograms = [
  { label: 'Primary School', href: '/programs/primary-school' },
  { label: 'Middle School', href: '/programs/middle-school' },
  { label: 'High School (VCE & SACE)', href: '/programs/high-school' },
  { label: 'Medical School Admissions', href: '/programs/medical-school-admissions' },
  { label: 'MedMaxxers (Year 12)', href: '/programs/medmaxxers' },
]

const specialistPrograms = [
  { label: 'Scholarships', href: '/programs/middle-school' },
  { label: 'Selective Entry', href: '/programs/middle-school/hast-exam' },
  { label: 'HAST Exam', href: '/programs/middle-school/hast-exam' },
  { label: 'IGNITE', href: '/programs/middle-school' },
  { label: 'NAPLAN', href: '/programs/naplan' },
  { label: 'Exam Strategy', href: '/programs/exam-strategy' },
]

// Pages whose dark hero runs up behind the nav
const heroPages = ['/', '/programs/medmaxxers']

export default function Nav() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [progOpen, setProgOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const path = usePathname()
  const leaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const close = () => { setMenuOpen(false); setProgOpen(false) }

  // Lock background scroll while the mobile menu is open so the menu itself
  // scrolls internally (long menus were overflowing off-screen, and a page
  // scroll used to close the menu before you could reach the lower links).
  useEffect(() => {
    if (!menuOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [menuOpen])

  // Solid at the top of the page, frosted once content passes underneath.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    const first = requestAnimationFrame(onScroll) // the page may load already scrolled
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(first)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const navClass = [
    'site-nav',
    heroPages.includes(path) && 'site-nav-over',
    scrolled && 'scrolled',
    menuOpen && 'menu-open',
  ].filter(Boolean).join(' ')

  const active = (href: string) => path === href ? 'active' : ''
  const activePrograms = path === '/programs' || path.startsWith('/programs/') ? 'active' : ''

  const handleEnter = () => {
    if (leaveTimer.current) clearTimeout(leaveTimer.current)
    setProgOpen(true)
  }
  const handleLeave = () => {
    leaveTimer.current = setTimeout(() => setProgOpen(false), 120)
  }

  return (
    <>
      <nav className={navClass}>
        <div className="nav-inner">
          <Link href="/" className="nav-brand" onClick={close}>
            <Image src="/logo-icon.png" alt="Titanium Tutoring" width={40} height={40} style={{ objectFit: 'contain' }} />
            <span className="nav-brand-name">Titanium Tutoring</span>
          </Link>
          <ul className="nav-links">
            <li><Link href="/" className={active('/')}>Home</Link></li>
            <li>
              <div
                className="nav-dropdown-wrap"
                onMouseEnter={handleEnter}
                onMouseLeave={handleLeave}
              >
                <Link href="/programs" className={activePrograms} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  Programs <span style={{ fontSize: 9, opacity: 0.7 }}>▼</span>
                </Link>
                {progOpen && (
                  <div className="nav-dropdown nav-dropdown-mega">
                    <div className="nav-mega-col">
                      <span className="nav-mega-col-head">By Year Level</span>
                      {yearLevelPrograms.map(p => (
                        <Link key={p.href} href={p.href} className={`nav-dropdown-item${path === p.href ? ' active' : ''}`} onClick={close}>{p.label}</Link>
                      ))}
                    </div>
                    <div className="nav-mega-divider" />
                    <div className="nav-mega-col">
                      <span className="nav-mega-col-head">Specialist</span>
                      {specialistPrograms.map(p => (
                        <Link key={p.label} href={p.href} className={`nav-dropdown-item${path === p.href ? ' active' : ''}`} onClick={close}>{p.label}</Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </li>
            <li><Link href="/about" className={active('/about')}>About</Link></li>
            <li><Link href="/results" className={active('/results')}>Results</Link></li>
            <li><Link href="/blog" className={active('/blog')}>Blog</Link></li>
            <li><Link href="/resources" className={active('/resources')}>Resources</Link></li>
            <li><Link href="/contact" className={`nav-cta ${active('/contact')}`}>Book a Call</Link></li>
          </ul>
          <button className={`hamburger${menuOpen ? ' open' : ''}`} onClick={() => setMenuOpen(o => !o)} aria-label="Menu" aria-expanded={menuOpen}>
            <span /><span /><span />
          </button>
        </div>
      </nav>

      <div className={`mobile-menu${menuOpen ? ' open' : ''}`}>
        <Link href="/" className={active('/')} onClick={close}>Home</Link>
        <Link href="/programs" className={activePrograms} onClick={close}>Programs</Link>
        {yearLevelPrograms.map(p => (
          <Link key={p.href} href={p.href} className={`mobile-sub${path === p.href ? ' active' : ''}`} onClick={close}>{p.label}</Link>
        ))}
        <span className="mobile-sub-head">Specialist</span>
        {specialistPrograms.map(p => (
          <Link key={p.label} href={p.href} className={`mobile-sub${path === p.href ? ' active' : ''}`} onClick={close}>{p.label}</Link>
        ))}
        <Link href="/about" className={active('/about')} onClick={close}>About</Link>
        <Link href="/results" className={active('/results')} onClick={close}>Results</Link>
        <Link href="/blog" className={active('/blog')} onClick={close}>Blog</Link>
        <Link href="/resources" className={active('/resources')} onClick={close}>Resources</Link>
        <Link href="/contact" className={`mobile-cta ${active('/contact')}`} onClick={close}>Book a Call</Link>
      </div>
    </>
  )
}
