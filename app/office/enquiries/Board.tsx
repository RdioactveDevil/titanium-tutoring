'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { STAGES, type Stage } from '@/lib/office/types'
import { moveStage } from './actions'

export type BoardCard = {
  id: string
  stage: Stage
  title: string
  sub: string
  days: number
  stale: boolean
}

const FLOW: Partial<Record<Stage, string>> = { trial_booked: 'trial', enrolled: 'enrol', not_proceeding: 'reject' }

export default function Board({ cards }: { cards: BoardCard[] }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [over, setOver] = useState<Stage | null>(null)

  function move(id: string, from: Stage, to: Stage) {
    if (from === to) return
    setError(null)
    const flow = FLOW[to]
    if (flow) { router.push(`/office/enquiries/${id}?flow=${flow}`); return }
    start(async () => {
      const r = await moveStage(id, to)
      if (r.error) setError(r.error)
    })
  }

  return (
    <>
      {error && <p className="office-alert" role="alert">{error}</p>}
      <div className="office-board" aria-busy={pending}>
        {STAGES.map((s) => {
          const col = cards.filter((c) => c.stage === s.value)
          return (
            <section
              key={s.value}
              className={`office-board-col${over === s.value ? ' office-board-over' : ''}`}
              aria-label={s.label}
              onDragOver={(e) => { e.preventDefault(); setOver(s.value) }}
              onDragLeave={() => setOver((o) => (o === s.value ? null : o))}
              onDrop={(e) => {
                e.preventDefault()
                setOver(null)
                const id = e.dataTransfer.getData('text/plain')
                const card = cards.find((c) => c.id === id)
                if (card) move(card.id, card.stage, s.value)
              }}
            >
              <h2 className="office-board-head">{s.label} <span className="office-badge">{col.length}</span></h2>
              {col.length === 0 && <p className="office-muted">Nothing here.</p>}
              {col.map((c) => (
                <article
                  key={c.id}
                  className={`office-board-card${c.stale ? ' office-board-stale' : ''}`}
                  draggable
                  onDragStart={(e) => { e.dataTransfer.setData('text/plain', c.id); e.dataTransfer.effectAllowed = 'move' }}
                >
                  <Link href={`/office/enquiries/${c.id}`} className="office-board-title">{c.title}</Link>
                  {c.sub && <p className="office-muted">{c.sub}</p>}
                  <p className="office-board-days">{`${c.days} day${c.days === 1 ? '' : 's'} since last contact`}</p>
                  <label className="office-board-move">
                    <span className="office-muted">Stage</span>
                    <select value={c.stage} onChange={(e) => move(c.id, c.stage, e.target.value as Stage)} aria-label={`Stage for ${c.title}`}>
                      {STAGES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </label>
                </article>
              ))}
            </section>
          )
        })}
      </div>
    </>
  )
}
