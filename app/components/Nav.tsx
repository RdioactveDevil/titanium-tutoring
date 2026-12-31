'use client'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import Icon, { type IconName } from './site/Icon'

type MenuLink = { label: string; href: string; note?: string }
type Column = { title: string; links: MenuLink[]; note?: string; art?: { icon: IconName; tone: string } }
type Menu = { id: string; label: string; section: string[]; columns: Column[]; call?: boolean }

const hs = '/programs/high-school'

const menus: Menu[] = [
  {
    id: 'programs',
    label: 'Programs',
    section: ['/programs'],
    columns: [
      {
        title: 'School tutoring',
        note: 'Weekly classes from primary school to Year 12.',
        art: { icon: 'methods', tone: 'gold' },
        links: [
          { label: 'Primary school', href: '/programs/primary-school' },
          { label: 'Middle school', href: '/programs/middle-school' },
          { label: 'High school', href: hs },
          { label: 'All programs', href: '/programs' },
        ],
      },
      {
        title: 'Selective entry',
        note: 'Scholarships, HAST, IGNITE and NAPLAN.',
        art: { icon: 'english', tone: 'sky' },
        links: [
          { label: 'Selective entry and HAST', href: '/programs/middle-school/hast-exam' },
          { label: 'Scholarships and IGNITE', href: '/programs/middle-school' },
          { label: 'NAPLAN', href: '/programs/naplan' },
          { label: 'Exam strategy', href: '/programs/exam-strategy' },
        ],
      },
      {
        title: 'Medicine',
        note: 'UCAT, interviews and applications.',
        art: { icon: 'stethoscope', tone: 'navy' },
        links: [
          { label: 'Medical admissions', href: '/programs/medical-school-admissions' },
          { label: 'UCAT preparation', href: '/programs/medical-school-admissions/ucat-preparation' },
          { label: 'MedMaxxers, Year 12', href: '/programs/medmaxxers' },
        ],
      },
    ],
  },
  {
    id: 'subjects',
    label: 'Subjects',
    section: [],
    call: true,
    columns: [
      {
        title: 'VCE, Victoria',
        links: [
          { label: 'Maths Methods', href: `${hs}/vce-methods` },
          { label: 'All VCE subjects', href: `${hs}#subjects`, note: 'English, Chemistry, Physics and more' },
        ],
      },
      {
        title: 'SACE, South Australia',
        links: [
          { label: 'Maths Methods', href: `${hs}/sace-methods` },
          { label: 'Chemistry', href: `${hs}/sace-chemistry` },
          { label: 'Physics', href: `${hs}/sace-physics` },
          { label: 'Biology', href: `${hs}/sace-biology` },
          { label: 'English', href: `${hs}/sace-english` },
        ],
      },
      {
        title: 'Years 1 to 9',
        links: [
          { label: 'Primary maths and English', href: '/programs/primary-school#subjects' },
          { label: 'Middle school maths and English', href: '/programs/middle-school#subjects' },
          { label: 'NAPLAN', href: '/programs/naplan' },
        ],
      },
    ],
  },
  {
    id: 'results',
    label: 'Results',
    section: ['/results'],
    call: true,
    columns: [
      {
        title: 'Proof',
        links: [
          { label: 'Student results', href: '/results', note: 'ATARs, selective offers and medicine' },
          { label: 'Parent and student reviews', href: '/results#reviews' },
          { label: 'In the news', href: '/results#news', note: 'Four mastheads, January 2025' },
        ],
      },
    ],
  },
  {
    id: 'about',
    label: 'About',
    section: ['/about', '/blog', '/resources'],
    call: true,
    columns: [
      {
        title: 'About Titanium',
        links: [
          { label: 'Our story', href: '/about' },
          { label: 'How we teach', href: '/#method', note: 'Understand, plan, execute, reflect' },
        ],
      },
      {
        title: 'Free resources',
        links: [
          { label: 'Blog', href: '/blog' },
          { label: 'Selection score decoder', href: '/resources/selection-score-decoder' },
          { label: 'MMI simulator', href: '/resources/mmi-simulator' },
          { label: 'All resources', href: '/resources' },
        ],
      },
    ],
  },
]

// Pages whose dark hero runs up behind the menu bar
const darkHeroPages = ['/programs/medmaxxers']
// Pages whose graph paper runs up behind the menu bar
const paperHeroPages = ['vce-methods', 'sace-methods', 'sace-physics', 'sace-chemistry', 'sace-biology', 'sace-english'].map((s) => `${hs}/${s}`)

const isWide = () => window.matchMedia('(min-width: 1040px)').matches

export default function Nav() {
  const path = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  // The last menu shown stays in place while everything fades out
  const [last, setLast] = useState<string | null>(null)
  if (open && open !== last) setLast(open)
  const [scrolled, setScrolled] = useState(false)
  const header = useRef<HTMLElement>(null)
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const openedByHover = useRef(false)

  const close = () => { setMenuOpen(false); setOpen(null) }
  const stayOpen = () => { if (hoverTimer.current) clearTimeout(hoverTimer.current) }

  // Lock background scroll while the mobile menu is open so the menu itself
  // scrolls when it is taller than the screen.
  useEffect(() => {
    if (!menuOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onResize = () => { if (isWide()) setMenuOpen(false) }
    window.addEventListener('resize', onResize)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('resize', onResize)
    }
  }, [menuOpen])

  useEffect(() => {
    if (!open && !menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const back = isWide()
        ? header.current?.querySelector<HTMLElement>('.tt-nav-top[aria-expanded="true"]')
        : header.current?.querySelector<HTMLElement>('.tt-nav-toggle')
      setMenuOpen(false)
      setOpen(null)
      back?.focus()
    }
    const onPress = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) { setMenuOpen(false); setOpen(null) }
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPress)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPress)
    }
  }, [open, menuOpen])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    const first = requestAnimationFrame(onScroll) // the page may load already scrolled
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(first)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  const hover = (id: string) => (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !isWide()) return
    stayOpen()
    if (open === id) return
    const show = () => { openedByHover.current = true; setOpen(id) }
    // A short wait, so a mouse just passing over the bar does not flash the menu
    if (open) show()
    else hoverTimer.current = setTimeout(show, 90)
  }

  const press = (id: string) => () => {
    stayOpen()
    // A mouse has already opened the menu by hovering, so its click keeps it open.
    if (open === id && openedByHover.current) { openedByHover.current = false; return }
    openedByHover.current = false
    setOpen(open === id ? null : id)
  }

  const leave = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !isWide()) return
    stayOpen()
    hoverTimer.current = setTimeout(() => setOpen(null), 220)
  }

  const isActive = (m: Menu) => m.section.some((s) => path === s || path.startsWith(`${s}/`))

  const className = [
    'tt tt-nav',
    darkHeroPages.includes(path) && 'tt-nav-dark',
    paperHeroPages.includes(path) && 'tt-nav-paper',
    scrolled && 'is-scrolled',
    menuOpen && 'is-menu-open',
    open && 'has-open-panel',
  ].filter(Boolean).join(' ')

  return (
    <>
    <header ref={header} className={className} onPointerLeave={leave} onPointerEnter={stayOpen}>
      <div className="tt-wrap tt-nav-bar">
        <Link href="/" className="tt-nav-brand" onClick={close} aria-label="Titanium Tutoring, home">
          <i className="tt-lion" />
          <span>Titanium Tutoring</span>
        </Link>
        <nav aria-label="Main" id="main-menu" className="tt-nav-menu">
          <ul>
            {menus.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  className={`tt-nav-top${isActive(m) ? ' is-active' : ''}`}
                  aria-expanded={open === m.id}
                  aria-controls={`menu-${m.id}`}
                  onPointerEnter={hover(m.id)}
                  onClick={press(m.id)}
                >
                  {m.label}
                </button>
                <div id={`menu-${m.id}`} className={`tt-nav-panel${last === m.id ? ' is-last' : ''}`} hidden={open !== m.id}>
                  <div className="tt-nav-sheet">
                    {m.columns.map((c) => (
                      <div key={c.title} className="tt-nav-col">
                        {c.art && <div className={`tt-nav-art tt-tone-${c.art.tone}`}><Icon name={c.art.icon} /></div>}
                        <p className={c.art ? 'tt-nav-door' : 'tt-nav-title'}>{c.title}</p>
                        {c.note && <p className="tt-nav-note">{c.note}</p>}
                        {c.links.map((l) => (
                          <Link key={l.label} href={l.href} onClick={close} aria-current={path === l.href ? 'page' : undefined}>
                            {l.label}
                            {l.note && <span>{l.note}</span>}
                          </Link>
                        ))}
                      </div>
                    ))}
                    {m.call && (
                      <div className="tt-nav-call">
                        <p className="tt-nav-door">Not sure where to start?</p>
                        <p className="tt-nav-note">Tell us the year level and the goal. We will point you to the right program.</p>
                        <Link href="/contact" className="tt-btn" onClick={close}>Book a free call</Link>
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="tt-nav-mobile-call">
            <a href="tel:+61456753747" className="tt-btn tt-btn-line">Call 0456 753 747</a>
            <Link href="/contact" className="tt-btn" onClick={close}>Book a free call</Link>
          </div>
        </nav>
        <Link href="/contact" className="tt-btn tt-nav-cta" onClick={close}>Book a free call</Link>
        <button type="button" className="tt-btn tt-nav-toggle" aria-expanded={menuOpen} aria-controls="main-menu" aria-label={menuOpen ? 'Close menu' : 'Menu'} onClick={() => { setMenuOpen(!menuOpen); setOpen(null) }}>
          {menuOpen
            ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 4l16 16M20 4 4 20" /></svg>
            : 'Menu'}
        </button>
      </div>
    </header>
    {/* Puts the page out of focus while a menu is open. A press on it closes the menu. */}
    <div className={`tt-nav-dim${open || menuOpen ? ' is-on' : ''}`} aria-hidden="true" />
    </>
  )
}
