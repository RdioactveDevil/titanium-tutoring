import { requireAdmin } from '@/lib/office/auth'
import type { ExpenseCategory, Settings, Term } from '@/lib/office/types'
import ActionForm from '../ActionForm'
import ConfirmDelete from '../ConfirmDelete'
import { addCategory, deleteTerm, saveSettings, saveTerm } from './actions'

export default async function SettingsPage() {
  const { supabase } = await requireAdmin()
  const [{ data: s }, { data: terms }, { data: cats }] = await Promise.all([
    supabase.from('settings').select('*').eq('id', 1).single(),
    supabase.from('terms').select('*').order('starts_on'),
    supabase.from('expense_categories').select('*').order('name'),
  ])
  const settings = s as Settings

  return (
    <>
      <h1>Settings</h1>

      <h2 className="office-h2">Business rules</h2>
      <ActionForm action={saveSettings} submitLabel="Save settings">
        <div className="office-form-grid">
          <label>Cancellation notice (hours)<input name="notice_hours" type="number" min={0} max={168} step={1} defaultValue={settings.notice_hours} required /></label>
          <label>Low hours threshold<input name="low_hours_threshold" type="number" min={0} step="0.25" defaultValue={settings.low_hours_threshold} required /></label>
          <label>Stale enquiry (days)<input name="stale_enquiry_days" type="number" min={1} max={90} step={1} defaultValue={settings.stale_enquiry_days} required /></label>
          <label className="office-check"><input name="gst_registered" type="checkbox" defaultChecked={settings.gst_registered} /> GST registered</label>
        </div>
      </ActionForm>

      <h2 className="office-h2">Terms</h2>
      <p className="office-muted">Per-term fees are charged from each term&apos;s start date. A term that has started, or has fee overrides, can be edited but not deleted.</p>
      {((terms ?? []) as Term[]).length === 0 && <p className="office-muted">No terms yet.</p>}
      {((terms ?? []) as Term[]).map((t) => (
        <div className="office-subcard" key={t.id}>
          <ActionForm action={saveTerm} submitLabel="Save term">
            <input type="hidden" name="id" value={t.id} />
            <div className="office-form-grid">
              <label>Name<input name="name" defaultValue={t.name} required /></label>
              <label>Starts<input name="starts_on" type="date" defaultValue={t.starts_on ?? ''} required /></label>
              <label>Ends<input name="ends_on" type="date" defaultValue={t.ends_on ?? ''} required /></label>
            </div>
          </ActionForm>
          <ConfirmDelete action={deleteTerm.bind(null, t.id)} label="Delete term" confirmLabel="Delete term?" />
        </div>
      ))}
      <h3 className="office-h2">Add a term</h3>
      <ActionForm action={saveTerm} submitLabel="Add term">
        <div className="office-form-grid">
          <label>Name<input name="name" placeholder="Term 1 2027" required /></label>
          <label>Starts<input name="starts_on" type="date" required /></label>
          <label>Ends<input name="ends_on" type="date" required /></label>
        </div>
      </ActionForm>

      <h2 className="office-h2">Expense categories</h2>
      <ul className="office-list">
        {((cats ?? []) as ExpenseCategory[]).map((c) => <li key={c.id}>{c.name}</li>)}
      </ul>
      <ActionForm action={addCategory} submitLabel="Add category">
        <div className="office-form-grid">
          <label>Name<input name="name" required /></label>
        </div>
      </ActionForm>
    </>
  )
}
