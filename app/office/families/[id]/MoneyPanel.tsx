import { formatCents } from '@/lib/office/format'
import { ADJUSTMENT_KIND_LABEL, PAYMENT_METHOD_LABEL, type LedgerEntry } from '@/lib/office/money'
import ActionForm from '../../ActionForm'
import { addOpeningBalance } from '../actions'
import { addAdjustment, deleteAdjustment, deleteHourPack, deletePayment, recordPayment, sellHourPack } from '../money-actions'
import ConfirmDelete from '../../ConfirmDelete'

export type MoneyStudent = { id: string; name: string; active: boolean; hoursLeft: number; showHours: boolean }
export type MoneyPack = { id: string; studentId: string; soldOn: string; hours: number; priceCents: number; carryOver: boolean; note: string | null }

const METHODS = Object.entries(PAYMENT_METHOD_LABEL)
const KIND_LABEL: Record<LedgerEntry['kind'], string> = { lesson: 'Lesson', term_fee: 'Term fee', hour_pack: 'Hour pack', adjustment: 'Adjustment', payment: 'Payment' }

export default function MoneyPanel({ familyId, ledger, students, packs, lowHours, hasOpening, today }: {
  familyId: string
  ledger: { entries: LedgerEntry[]; chargedCents: number; paidCents: number; owingCents: number }
  students: MoneyStudent[]
  packs: MoneyPack[]
  lowHours: number
  hasOpening: boolean
  today: string
}) {
  const { owingCents } = ledger
  const entries = [...ledger.entries].reverse() // engine sorts oldest first; show newest first
  const hourStudents = students.filter((s) => s.showHours)
  const activeStudents = students.filter((s) => s.active)
  const studentName = new Map(students.map((s) => [s.id, s.name]))

  return (
    <>
      <h2 className="office-h2">Money</h2>
      <div className="office-subcard">
        <p className={`office-owing ${owingCents < 0 ? 'office-owing-credit' : owingCents > 0 ? 'office-owing-due' : ''}`} data-testid="owing">
          {owingCents < 0 ? `In credit ${formatCents(-owingCents)}` : formatCents(owingCents)}
        </p>
        <p className="office-muted">{owingCents < 0 ? 'The family has paid more than has been charged.' : 'Owing now'} Charged {formatCents(ledger.chargedCents)}, paid {formatCents(ledger.paidCents)}.</p>
      </div>

      {hourStudents.length > 0 && (
        <>
          <h3 className="office-h2">Hours left</h3>
          <ul className="office-list">
            {hourStudents.map((s) => (
              <li key={s.id} data-testid="hours-left">
                {s.name}:{' '}
                <span className={s.hoursLeft <= lowHours ? 'office-low' : ''}>{s.hoursLeft}h</span>
                {s.hoursLeft < 0 ? <span className="office-badge office-badge-off"> Overdrawn</span> : s.hoursLeft <= lowHours ? <span className="office-badge"> Low</span> : null}
              </li>
            ))}
          </ul>
        </>
      )}

      {packs.length > 0 && (
        <>
          <h3 className="office-h2">Hour packs</h3>
          <p className="office-muted">Deleting a pack revalues lessons already taken from it. Carried-over packs are not in the ledger (the opening balance covers them).</p>
          <div className="office-table-wrap">
            <table className="office-table">
              <thead><tr><th>Student</th><th>Sold</th><th className="office-num">Hours</th><th className="office-num">Price</th><th></th></tr></thead>
              <tbody>
                {packs.map((p) => (
                  <tr key={p.id}>
                    <td>{studentName.get(p.studentId) ?? 'Unknown'}{p.carryOver && <> <span className="office-badge">Carried over</span></>}{p.note && <span className="office-muted"> · {p.note}</span>}</td>
                    <td>{p.soldOn}</td>
                    <td className="office-num">{p.hours}h</td>
                    <td className="office-num">{formatCents(p.priceCents)}</td>
                    <td><ConfirmDelete action={deleteHourPack.bind(null, p.id)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <h3 className="office-h2">Ledger</h3>
      <p className="office-muted">Charges add to what is owed; payments and credits reduce it. Newest first.</p>
      <div className="office-table-wrap">
        <table className="office-table">
          <thead><tr><th>Date</th><th>Type</th><th>Detail</th><th className="office-num">Balance effect</th><th></th></tr></thead>
          <tbody>
            {entries.length === 0 && <tr><td colSpan={5} className="office-muted">Nothing yet.</td></tr>}
            {entries.map((e) => {
              const effect = e.kind === 'payment' ? -e.amountCents : e.amountCents
              return (
                <tr key={`${e.kind}-${e.refId}`}>
                  <td>{e.date}</td>
                  <td>{e.adjustmentKind ? ADJUSTMENT_KIND_LABEL[e.adjustmentKind] : KIND_LABEL[e.kind]}</td>
                  <td>{e.label}</td>
                  <td className={`office-num ${effect < 0 ? 'office-neg' : ''}`}>{effect < 0 ? `−${formatCents(-effect)}` : formatCents(effect)}</td>
                  <td>
                    {e.kind === 'payment' && <ConfirmDelete action={deletePayment.bind(null, e.refId)} />}
                    {e.kind === 'adjustment' && <ConfirmDelete action={deleteAdjustment.bind(null, e.refId)} />}
                    {e.kind === 'hour_pack' && <ConfirmDelete action={deleteHourPack.bind(null, e.refId)} />}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <h3 className="office-h2">Record a payment</h3>
      <ActionForm action={recordPayment.bind(null, familyId)} submitLabel="Record payment" keepValues>
        <div className="office-form-grid">
          <label>Date received<input name="received_on" type="date" defaultValue={today} required /></label>
          <label>Amount ($)<input name="dollars" inputMode="decimal" placeholder="100.00" required /></label>
          <label>Method
            <select name="method" defaultValue="bank_transfer">{METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          <label>Reference<input name="reference" /></label>
          <label className="office-wide">Note<input name="note" /></label>
        </div>
      </ActionForm>

      <h3 className="office-h2">Sell an hour pack</h3>
      {activeStudents.length === 0 ? <p className="office-muted">No active students.</p> : activeStudents.map((s) => (
        <div className="office-subcard" key={s.id}>
          <h3>{s.name}</h3>
          <ActionForm action={sellHourPack.bind(null, s.id)} submitLabel="Save hour pack" keepValues>
            <div className="office-form-grid">
              <label>Date sold<input name="sold_on" type="date" defaultValue={today} required /></label>
              <label>Hours<input name="hours" inputMode="decimal" placeholder="10" required /></label>
              <label>Price ($)<input name="dollars" inputMode="decimal" placeholder="600.00" required /></label></div>
            <p className="office-muted">Price is used to value lessons taken from the pack, so enter it even for a carried-over pack (it may be $0).</p>
            <div className="office-form-grid">
              <label className="office-check"><input name="is_carry_over" type="checkbox" /> Carried over from before go-live</label>
              <label className="office-wide">Note<input name="note" /></label>
            </div>
          </ActionForm>
        </div>
      ))}

      <h3 className="office-h2">Add a charge or credit</h3>
      <ActionForm action={addAdjustment.bind(null, familyId)} submitLabel="Add adjustment" keepValues>
        <div className="office-form-grid">
          <label>Date<input name="on_date" type="date" defaultValue={today} required /></label>
          <label>Type
            <select name="kind" defaultValue="charge"><option value="charge">Charge (family owes more)</option><option value="credit">Credit (family owes less)</option></select>
          </label>
          <label>Amount ($)<input name="dollars" inputMode="decimal" placeholder="25.00" required /></label>
          <label className="office-wide">Note (required)<input name="note" required /></label>
        </div>
      </ActionForm>

      <h3 className="office-h2">Opening balance</h3>
      <p className="office-muted">{hasOpening ? 'This family already has an opening balance. To correct it, delete it from the ledger and add it again.' : 'Amount owed at go-live, in dollars. Use a negative amount if the family is in credit. Can only be set once.'}</p>
      {!hasOpening && (
        <ActionForm action={addOpeningBalance.bind(null, familyId)} submitLabel="Add opening balance">
          <div className="office-form-grid">
            <label>Amount ($)<input name="amount" inputMode="decimal" placeholder="150.00" required /></label>
            <label>Note<input name="note" /></label>
          </div>
        </ActionForm>
      )}
    </>
  )
}
