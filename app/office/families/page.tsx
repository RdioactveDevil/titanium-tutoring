import Link from 'next/link'
import { requireAdmin } from '@/lib/office/auth'
import { loadMoneyInput } from '@/lib/office/data/money'
import { formatCents } from '@/lib/office/format'
import { familyLedger } from '@/lib/office/money'
import { listFamilies, STATUS_FILTERS, type FamilyStatusFilter } from '@/lib/office/data/families'

export default async function FamiliesPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; status?: string | string[]; sort?: string | string[] }> }) {
  const sp = await searchParams
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ''
  const q = one(sp.q)
  const rawStatus = one(sp.status)
  const status = (STATUS_FILTERS as string[]).includes(rawStatus) ? (rawStatus as FamilyStatusFilter) : 'active'
  const sortOwing = one(sp.sort) === 'owing'
  const { supabase } = await requireAdmin()
  const listed = await listFamilies(supabase, { q, status })
  let owing: Map<string, number> | null = null
  try {
    const input = await loadMoneyInput(supabase)
    owing = new Map(listed.map((f) => [f.id, familyLedger(input, f.id).owingCents]))
  } catch (e) {
    console.error('families owing load failed', e)
  }
  const families = sortOwing && owing ? [...listed].sort((a, b) => owing.get(b.id)! - owing.get(a.id)!) : listed
  const sortHref = new URLSearchParams()
  if (q) sortHref.set('q', q)
  sortHref.set('status', status)
  if (!sortOwing) sortHref.set('sort', 'owing')

  return (
    <>
      <h1>Families</h1>
      <form className="office-filter" method="get">
        {sortOwing && <input type="hidden" name="sort" value="owing" />}
        <label>Search<input name="q" type="search" defaultValue={q} placeholder="Parent, email, phone or student" /></label>
        <label>Status
          <select name="status" defaultValue={status}>
            {STATUS_FILTERS.map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
          </select>
        </label>
        <button className="office-btn" type="submit">Search</button>
        <Link className="office-btn office-btn-ghost" href="/office/families/new">New family</Link>
      </form>
      {!owing && <p className="office-alert" role="alert">Could not load what each family owes, so the Owing column is blank. Reload to try again.</p>}
      <div className="office-table-wrap">
        <table className="office-table">
          <thead><tr><th>Parent</th><th>Students</th><th>Phone</th><th>Status</th><th className="office-num">Owing {owing && <Link href={`/office/families?${sortHref}`}>{sortOwing ? '(sorted: highest first; clear)' : '(sort: highest first)'}</Link>}</th></tr></thead>
          <tbody>
            {families.length === 0 && <tr><td colSpan={5} className="office-muted">No families match.</td></tr>}
            {families.map((f) => (
              <tr key={f.id}>
                <td><Link href={`/office/families/${f.id}`}>{f.parent_name}</Link></td>
                <td>{f.students.map((s) => [s.first_name, s.last_name].filter(Boolean).join(' ')).join(', ') || <span className="office-muted">None</span>}</td>
                <td>{f.phone ?? <span className="office-muted">—</span>}</td>
                <td><span className={`office-badge ${f.status === 'active' ? 'office-badge-ok' : f.status === 'inactive' ? 'office-badge-off' : ''}`}>{f.status}</span></td>
                <td className={`office-num ${owing && owing.get(f.id)! < 0 ? 'office-neg' : ''}`}>{owing ? (owing.get(f.id)! < 0 ? `In credit ${formatCents(-owing.get(f.id)!)}` : formatCents(owing.get(f.id)!)) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
