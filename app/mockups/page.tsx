import Link from 'next/link'

const versions = [
  { n: 1, name: 'Constellation', hero: 'The original particle network, centred. Dots drift, link up, and reach out to the cursor.', body: 'Program tiles, a tutors section with photo, three quotes.' },
  { n: 2, name: 'Star chart', hero: 'A night sky where eight gold stars are real students. Point at one to see their name and result.', body: 'A register of results by category, one large quote, a list of programs.' },
  { n: 3, name: 'Formula field', hero: 'Maths and science symbols drift upward and brighten as the cursor passes.', body: 'A worked Pólya example on ruled paper, programs as tabs, two quotes.' },
  { n: 4, name: 'Orbits and finder', hero: 'Orbit rings that tilt with the cursor, and a year-level picker that suggests a program.', body: 'Three things every student gets, a full-width photo with a quote, the press clipping.' },
  { n: 5, name: 'Graph paper', hero: 'A rising curve on graph paper that bends to follow the cursor and reads out its coordinates.', body: 'Before-and-after stories with small charts, a term timeline, programs as a table.' },
]

export default function Mockups() {
  return (
    <div className="mk">
      <section className="mk-section">
        <div className="mk-wrap">
          <h1 style={{ fontSize: 44, fontWeight: 600, color: 'var(--navy)', letterSpacing: '-0.02em' }}>Home page mockups</h1>
          <p className="mk-narrow" style={{ marginTop: 12 }}>Five directions. Each has an interactive hero; move the mouse over it.</p>
          <ol className="m2-programs" style={{ gridTemplateColumns: '1fr', maxWidth: 760, marginTop: 40 }}>
            {versions.map(v => (
              <li key={v.n}>
                <Link href={`/mockups/${v.n}`}>
                  <h3>{v.n}. {v.name}</h3>
                  <p>{v.hero}</p>
                  <p style={{ color: 'var(--ink-3)' }}>{v.body}</p>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  )
}
