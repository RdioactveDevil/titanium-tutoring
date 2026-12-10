'use client'

import { useState } from 'react'
import ActionForm from '../ActionForm'
import { enrol } from './actions'

export default function EnrolForm({ classId, classes, students, today, defaultStudentId = '' }: {
  classId?: string; classes?: { id: string; name: string }[]; students: { id: string; label: string }[]; today: string; defaultStudentId?: string
}) {
  const [pricing, setPricing] = useState('per_lesson')
  return (
    <ActionForm action={enrol} submitLabel="Enrol student">
      {classId && <input type="hidden" name="class_id" value={classId} />}
      <div className="office-form-grid">
        {!classId && (
          <label>Class
            <select name="class_id" defaultValue="" required>
              <option value="" disabled>Choose a class</option>
              {(classes ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        )}
        <label>Student
          <select name="student_id" defaultValue={defaultStudentId} required>
            <option value="" disabled>Choose a student</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
        <label>Starts<input name="starts_on" type="date" defaultValue={today} required /></label>
        <label>Pricing
          <select name="pricing" value={pricing} onChange={(e) => setPricing(e.target.value)}>
            <option value="per_lesson">Per lesson</option>
            <option value="per_term">Per term</option>
            <option value="hour_pack">Hour pack</option>
          </select>
        </label>
        {pricing !== 'hour_pack' && (
          <label>{pricing === 'per_lesson' ? 'Rate per lesson ($)' : 'Fee per term ($)'}
            <input key={pricing} name="dollars" inputMode="decimal" placeholder={pricing === 'per_lesson' ? '70' : '650'} required />
          </label>
        )}
      </div>
    </ActionForm>
  )
}
