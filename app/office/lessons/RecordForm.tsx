'use client'

import { useState } from 'react'
import ActionForm from '../ActionForm'
import { recordLesson } from './actions'

export type RecordStudent = {
  id: string
  name: string
  absent: boolean
  /** Adelaide local YYYY-MM-DDTHH:mm, or '' */
  noticeLocal: string
}

type Props = {
  lessonId: string
  /** False for group classes: the family can't cancel those, only a student can be absent. */
  allowFamily: boolean
  students: RecordStudent[]
  defaultStatus: 'happened' | 'cancelled'
  defaultCancelledBy: 'family' | 'tutor' | 'tt'
  defaultNoticeLocal: string
  /** Adelaide local "now", used as the default notice time for a new cancellation. */
  nowLocal: string
  recorded: boolean
  /** False before the lesson's start time: it can only be cancelled ahead, not marked happened. */
  started: boolean
}

export default function RecordForm({ lessonId, allowFamily, students, defaultStatus, defaultCancelledBy, defaultNoticeLocal, nowLocal, recorded, started }: Props) {
  const [status, setStatus] = useState<'happened' | 'cancelled'>(started ? defaultStatus : 'cancelled')
  const [absent, setAbsent] = useState<Record<string, boolean>>(Object.fromEntries(students.map((s) => [s.id, s.absent])))
  const [notices, setNotices] = useState<Record<string, string>>(Object.fromEntries(students.map((s) => [s.id, s.noticeLocal])))
  const [noticeAt, setNoticeAt] = useState(defaultNoticeLocal)
  const initialBy = defaultCancelledBy === 'family' && !allowFamily ? 'tutor' : defaultCancelledBy
  const choose = (s: 'happened' | 'cancelled') => {
    setStatus(s)
    if (s === 'cancelled' && !noticeAt) setNoticeAt(nowLocal)
  }

  return (
    <ActionForm action={recordLesson.bind(null, lessonId)} submitLabel={recorded ? 'Save correction' : 'Record lesson'} className="office-form office-record">
      <fieldset>
        <legend>What happened?</legend>
        <label className="office-opt"><input type="radio" name="status" value="happened" checked={status === 'happened'} disabled={!started} onChange={() => choose('happened')} /> Happened</label>
        <label className="office-opt"><input type="radio" name="status" value="cancelled" checked={status === 'cancelled'} onChange={() => choose('cancelled')} /> Cancelled</label>
        {!started && <p className="office-muted">This lesson hasn&apos;t started yet. You can record a cancellation now; mark it happened after it starts.</p>}
      </fieldset>

      {status === 'happened' && (
        <fieldset>
          <legend>Tick anyone who was absent</legend>
          {students.length === 0 && <p className="office-muted">No students on this lesson.</p>}
          {students.map((s) => (
            <div key={s.id}>
              <label className="office-opt">
                <input type="checkbox" name="absent" value={s.id} checked={!!absent[s.id]} onChange={(e) => setAbsent({ ...absent, [s.id]: e.target.checked })} />
                {s.name}
              </label>
              {absent[s.id] && (
                <label className="office-absent-notice">When they told us (optional; blank means no notice)
                  <input type="datetime-local" name={`notice_${s.id}`} value={notices[s.id] ?? ''} onChange={(e) => setNotices({ ...notices, [s.id]: e.target.value })} />
                </label>
              )}
            </div>
          ))}
        </fieldset>
      )}

      {status === 'cancelled' && (
        <>
          <fieldset>
            <legend>Who cancelled?</legend>
            {allowFamily && <label className="office-opt"><input type="radio" name="cancelled_by" value="family" defaultChecked={initialBy === 'family'} /> Family</label>}
            <label className="office-opt"><input type="radio" name="cancelled_by" value="tutor" defaultChecked={initialBy === 'tutor'} /> Tutor</label>
            <label className="office-opt"><input type="radio" name="cancelled_by" value="tt" defaultChecked={initialBy === 'tt'} /> Titanium Tutoring</label>
          </fieldset>
          <label className="office-absent-notice" style={{ marginLeft: 0 }}>When notice was given (Adelaide time)
            <input type="datetime-local" name="notice_at" value={noticeAt} onChange={(e) => setNoticeAt(e.target.value)} />
          </label>
        </>
      )}
    </ActionForm>
  )
}
