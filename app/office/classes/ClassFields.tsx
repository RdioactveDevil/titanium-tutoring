import { WEEKDAYS } from '@/lib/office/data/classes'
import type { Class } from '@/lib/office/types'

type Tutor = { id: string; full_name: string; role?: 'admin' | 'tutor' }

/** Shared class detail fields for the create and edit forms. */
export default function ClassFields({ tutors, cls, today }: { tutors: Tutor[]; cls?: Class; today: string }) {
  return (
    <div className="office-form-grid">
      <label>Name<input name="name" defaultValue={cls?.name ?? ''} required maxLength={120} /></label>
      <label>Subject<input name="subject" defaultValue={cls?.subject ?? ''} /></label>
      <label>Type
        <select name="kind" defaultValue={cls?.kind ?? 'group'}>
          <option value="group">Group</option>
          <option value="one_to_one">One-to-one</option>
        </select>
      </label>
      <label>Mode
        <select name="mode" defaultValue={cls?.mode ?? 'online'}>
          <option value="online">Online</option>
          <option value="in_person">In person</option>
        </select>
      </label>
      <label>Tutor
        <select name="tutor_id" defaultValue={cls?.tutor_id ?? ''} required>
          <option value="" disabled>Choose a tutor</option>
          {tutors.map((t) => <option key={t.id} value={t.id}>{t.role === 'admin' ? `${t.full_name} (admin)` : t.full_name}</option>)}
        </select>
      </label>
      <label>Weekday (Adelaide)
        <select name="weekday" defaultValue={cls?.weekday === null || cls?.weekday === undefined ? '' : String(cls.weekday)}>
          <option value="">None (ad hoc)</option>
          {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
        </select>
      </label>
      <label>Start time<input name="start_time" type="time" defaultValue={cls?.start_time?.slice(0, 5) ?? ''} /></label>
      <label>Duration (minutes)<input name="duration_minutes" type="number" inputMode="numeric" min={15} max={300} defaultValue={cls?.duration_minutes ?? 60} required /></label>
      <label>Starts<input name="starts_on" type="date" defaultValue={cls?.starts_on ?? today} required /></label>
      <label>Ends (optional)<input name="ends_on" type="date" defaultValue={cls?.ends_on ?? ''} /></label>
      <label>Location<input name="location" defaultValue={cls?.location ?? ''} /></label>
      <label>Gradefarm link<input name="gradefarm_link" defaultValue={cls?.gradefarm_link ?? ''} /></label>
    </div>
  )
}
