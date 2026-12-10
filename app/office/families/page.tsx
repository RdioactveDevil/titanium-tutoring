import Link from 'next/link'
import { requireAdmin } from '@/lib/office/auth'
import { listFamilies, STATUS_FILTERS, type FamilyStatusFilter } from '@/lib/office/data/families'

export default async function FamiliesPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; status?: string | string[] }> }) {
  const sp = await searchParams
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
  const q = one(sp.q)
  const rawStatus = one(sp.status)
  const status = (STATUS_FILTERS as string[]).includes(rawStatus) ? (rawStatus as FamilyStatusFilter) : 'active'
  const { supabase } = await requireAdmin()
  const families = await listFamilies(supabase, { q, status })

  return (
    <>
      <h1>Families</h1>
      <form className="office-filter" method="get">
        <label>Search<input name="q" type="search" defaultValue={q} placeholder="Parent, email, phone or student" /></label>
        <label>Status
          <select name="status" defaultValue={status}>
            {STATUS_FILTERS.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
          </select>
        </label>
        <button className="office-btn" type="submit">Search</button>
        <Link className="office-btn office-btn-ghost" href="/office/families/new">New family</Link>
      </form>
      <div className="office-table-wrap">
        <table className="office-table">
          <thead><tr><th>Parent</th><th>Students</th><th>Phone</th><th>Status</th></tr></thead>
          <tbody>
            {families.length === 0 && <tr><td colSpan={4} className="office-muted">No families match.</td></tr>}
            {families.map((f) => (
              <tr key={f.id}>
                <td><Link href={`/office/families/${f.id}`}>{f.parent_name}</Link></td>
                <td>{f.students.map((s) => [s.first_name, s.last_name].filter(Boolean).join(' ')).join(', ') || <span className="office-muted">None</span>}</td>
                <td>{f.phone ?? <span className="office-muted">—</span>}</td>
                <td><span className={`office-badge ${f.status === 'active' ? 'office-badge-ok' : f.status === 'inactive' ? 'office-badge-off' : ''}`}>{f.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
