import Link from 'next/link'
import { DAY_HOURS, layoutDay } from '@/lib/office/calendar-layout'
import type { CalendarLesson } from '@/lib/office/data/lessons'
import { formatAdelaide } from '@/lib/office/format'
import { adelaideDate } from '@/lib/office/time'

const START_HOUR = 7
const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

type Props = {
  days: string[]
  lessons: CalendarLesson[]
  /** lesson id -> student first names (no money data). */
  names: Record<string, string[]>
  /** tutor id -> colour */
  colours: Record<string, string>
  today: string
}

const dayLabel = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return `${DOW[(dt.getUTCDay() + 6) % 7]} ${d}/${m}`
}

function title(l: CalendarLesson) {
  return l.class_name ?? (l.is_trial ? 'Trial' : 'One-off')
}

function Block({ l, names, colour }: { l: CalendarLesson; names: string[]; colour: string }) {
  return (
    <>
      <span className="office-cal-time">{formatAdelaide(l.starts_at, 'h:mmaaa')}</span>{' '}
      <span className="office-cal-title">{title(l)}</span>
      {names.length > 0 && <span className="office-cal-names">{names.join(', ')}</span>}
      <span className="office-cal-dot" style={{ background: colour }} aria-hidden />
    </>
  )
}

export default function WeekGrid({ days, lessons, names, colours, today }: Props) {
  const byDay = new Map<string, CalendarLesson[]>(days.map((d) => [d, []]))
  for (const l of lessons) byDay.get(adelaideDate(l.starts_at))?.push(l)
  const hours = Array.from({ length: DAY_HOURS }, (_, i) => START_HOUR + i)
  // The phone list starts today; for weeks wholly in the past (or a single chosen day) show every day.
  const upcoming = days.filter((d) => d >= today)
  const listDays = days.length === 1 || upcoming.length === 0 ? days : upcoming

  return (
    <>
      <div className="office-cal-grid" role="grid" aria-label="Week calendar" style={{ ['--days' as string]: days.length }}>
        <div className="office-cal-head office-cal-corner" />
        {days.map((d) => (
          <div key={d} className={`office-cal-head${d === today ? ' office-cal-today' : ''}`}>{dayLabel(d)}</div>
        ))}
        <div className="office-cal-gutter">
          {hours.map((h) => <div key={h} className="office-cal-hour">{h > 12 ? h - 12 : h}{h >= 12 ? 'pm' : 'am'}</div>)}
        </div>
        {days.map((d) => {
          const dl = byDay.get(d) ?? []
          const laid = layoutDay(dl.map((l) => ({ id: l.id, startsAt: l.starts_at, durationMinutes: l.duration_minutes })), START_HOUR)
          const byId = new Map(dl.map((l) => [l.id, l]))
          return (
            <div key={d} className={`office-cal-col${d === today ? ' office-cal-today' : ''}`}>
              {laid.map((p) => {
                const l = byId.get(p.id)!
                const colour = colours[l.tutor_id] ?? '#1b2a49'
                return (
                  <Link
                    key={l.id}
                    href={`/office/lessons/${l.id}`}
                    className={`office-cal-lesson${l.status === 'cancelled' ? ' office-cal-cancelled' : ''}${l.status === 'happened' ? ' office-cal-done' : ''}`}
                    style={{
                      top: `calc(var(--slot) * ${p.top})`,
                      height: `calc(var(--slot) * ${p.height} - 2px)`,
                      left: `${(p.column / p.columns) * 100}%`,
                      width: `calc(${100 / p.columns}% - 2px)`,
                      borderLeftColor: colour,
                    }}
                  >
                    <Block l={l} names={names[l.id] ?? []} colour={colour} />
                  </Link>
                )
              })}
            </div>
          )
        })}
      </div>

      <div className="office-cal-list">
        {listDays.map((d) => {
          const dl = byDay.get(d) ?? []
          return (
            <section key={d} className="office-cal-listday">
              <h2 className={d === today ? 'office-cal-today' : undefined}>{dayLabel(d)}{d === today ? ' (today)' : ''}</h2>
              {dl.length === 0 && <p className="office-muted">No lessons</p>}
              {dl.map((l) => {
                const colour = colours[l.tutor_id] ?? '#1b2a49'
                return (
                  <Link
                    key={l.id}
                    href={`/office/lessons/${l.id}`}
                    className={`office-cal-item${l.status === 'cancelled' ? ' office-cal-cancelled' : ''}`}
                    style={{ borderLeftColor: colour }}
                  >
                    <Block l={l} names={names[l.id] ?? []} colour={colour} />
                  </Link>
                )
              })}
            </section>
          )
        })}
      </div>
    </>
  )
}
