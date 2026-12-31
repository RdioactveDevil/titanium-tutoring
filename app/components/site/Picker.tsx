'use client'
import { createContext, useContext, useRef, useState } from 'react'
import Link from 'next/link'
import Icon from './Icon'
import { answerCovers, currentTab, findAnswer, questionText, visibleTabs } from './picker-logic'
import { useRemembered } from './useRemembered'
import type { Answer, PickerData, Tile } from '@/app/data/programs/types'

type PickerState = {
  picker: PickerData
  tiles: Tile[]
  answer: Answer | null
  topic: string | null
  setTopic: (topic: string) => void
  chooseTile: (topic: string) => void
  setAnswer: (id: string | null) => void
}

const PickerContext = createContext<PickerState | null>(null)

function usePicker() {
  const state = useContext(PickerContext)
  if (!state) throw new Error('Picker parts must sit inside PickerProvider')
  return state
}

export function PickerProvider({ picker, tiles, children }: { picker: PickerData; tiles: Tile[]; children: React.ReactNode }) {
  const [topic, setTopic] = useState<string | null>(null)
  const [answerId, setAnswer] = useRemembered(picker.remember)
  const answer = findAnswer(picker, answerId)

  const chooseTile = (next: string) => {
    if (answer && !answerCovers(picker, answer, next)) setAnswer(null)
    setTopic(next)
  }

  return (
    <PickerContext.Provider value={{ picker, tiles, answer, topic, setTopic, chooseTile, setAnswer }}>
      {children}
    </PickerContext.Provider>
  )
}

const tileTones = ['gold', 'sky', 'navy', 'navy', 'gold', 'sky']

export function PickerTiles() {
  const { tiles, chooseTile } = usePicker()
  return (
    <div className="tt-tiles">
      {tiles.map((tile, i) => (
        <a key={tile.topic} href="#subjects" className={`tt-tile tt-tone-${tileTones[i]}`} onClick={() => chooseTile(tile.topic)}>
          <Icon name={tile.icon} />
          <span>{tile.label}</span>
        </a>
      ))}
    </div>
  )
}

const answerTones = ['navy', 'gold', 'blue', 'sky']

export function Picker() {
  const { picker, tiles, answer, topic, setTopic, setAnswer } = usePicker()
  const heading = useRef<HTMLHeadingElement>(null)
  const question = useRef<HTMLHeadingElement>(null)
  const { preview } = picker
  const shown = answer ? visibleTabs(picker, answer, topic) : []
  const current = answer ? currentTab(picker, answer, topic) : null

  // The button that was pressed disappears, so hand focus to what replaced it.
  const answerWith = (id: string | null) => {
    setAnswer(id)
    requestAnimationFrame(() => (id ? heading : question).current?.focus({ preventScroll: true }))
  }

  return (
    <section id="subjects" className="tt-picker">
      <noscript>
        <style>{'.tt .tt-picked[hidden],.tt .tt-topic[hidden]{display:flex!important}.tt .tt-gate{display:none}'}</style>
      </noscript>

      <div className="tt-gate" hidden={!!answer}>
        <div className="tt-ghost" aria-hidden="true">
          <div className="tt-wrap">
            <div className="tt-ghost-heading">{preview.heading}</div>
            <div className="tt-pills">
              {preview.tabs.map((t, i) => <span key={t} className={`tt-pill${i === 0 ? ' is-on' : ''}`}>{t}</span>)}
            </div>
            <div className="tt-ghost-panel">
              <div className="tt-ghost-art tt-tone-gold"><Icon name={preview.icon} /></div>
              <div className="tt-ghost-copy">
                <div className="tt-ghost-title">{preview.title}</div>
                {[92, 78, 86, 60, 81, 70].map((w) => <i key={w} style={{ width: `${w}%` }} />)}
              </div>
            </div>
          </div>
        </div>
        <div className={`tt-ask${picker.answers.length > 2 ? ' tt-ask-wide' : ''}`}>
          <h2 ref={question} tabIndex={-1}>{questionText(picker, tiles, topic)}</h2>
          <div className="tt-answers">
            {picker.answers.map((a, i) => (
              <button key={a.id} type="button" className={`tt-answer tt-tone-${answerTones[i]}`} onClick={() => answerWith(a.id)}>
                <span className="tt-answer-label">{a.label}</span>
                <span>{a.note}</span>
              </button>
            ))}
          </div>
          <p>{picker.otherwise} <Link href="/contact">Ask us</Link></p>
        </div>
      </div>

      <div className="tt-wrap tt-picked" hidden={!answer}>
        <div className="tt-picked-head">
          <h2 ref={heading} tabIndex={-1}>{(answer ?? picker.answers[0]).heading}</h2>
          <button type="button" className="tt-swap" onClick={() => answerWith(answer?.swap?.to ?? null)}>
            {answer?.swap?.label ?? picker.changeLabel}
          </button>
        </div>
        <div className="tt-pills" role="group" aria-label="Choose what to read about">
          {shown.map((id) => (
            <button key={id} type="button" className={`tt-pill${id === current ? ' is-on' : ''}`} aria-pressed={id === current} onClick={() => setTopic(picker.tabs[id].topic)}>
              {picker.tabs[id].label}
            </button>
          ))}
        </div>
        {/* Every panel stays in the page so search engines can read all of them. */}
        <div aria-live="polite">
          {Object.entries(picker.tabs).map(([id, tab]) => (
            <article key={id} className="tt-topic" hidden={id !== current}>
              <div className="tt-topic-art tt-tone-gold"><Icon name={tab.icon} /></div>
              <div className="tt-topic-copy">
                <h3>{tab.title}</h3>
                <p>{tab.desc}</p>
                {tab.points.length > 0 && <ul>{tab.points.map((p) => <li key={p}>{p}</li>)}</ul>}
                <div className="tt-actions">
                  <Link href="/contact" className="tt-btn">Book a free call</Link>
                  {tab.guide && <Link href={tab.guide} className="tt-btn tt-btn-line">Read the full guide</Link>}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
