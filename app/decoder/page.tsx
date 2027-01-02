'use client'
import Link from 'next/link'
import { useState } from 'react'
import { sendEnquiry } from '../components/sendEnquiry'
import ToolPage from '../components/site/ToolPage'
import { useScreenTop } from '../components/site/useScreenTop'
import { readReport, type ReportFile } from './readFile'
import { readResult, type Gap, type Result } from './result'

const years = ['Kindergarten', ...Array.from({ length: 12 }, (_, i) => `Year ${i + 1}`)]
const severity: Record<Gap['severity'], { label: string; tone: string }> = {
  high: { label: 'Fix first', tone: 'tl-bad' },
  medium: { label: 'Fix next', tone: '' },
  low: { label: 'Minor', tone: 'tl-good' },
}

type Screen = 'form' | 'loading' | 'results'
type Sent = 'no' | 'sending' | 'yes' | 'failed'

function Decoder() {
  const [screen, setScreen] = useState<Screen>('form')
  const [mode, setMode] = useState<'upload' | 'paste'>('upload')
  const [file, setFile] = useState<ReportFile | null>(null)
  const [comments, setComments] = useState('')
  const [child, setChild] = useState({ name: '', year: '' })
  const [over, setOver] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const [sent, setSent] = useState<Sent>('no')
  const box = useScreenTop(screen)

  async function choose(chosen?: File) {
    setOver(false)
    if (!chosen) return
    setError('')
    try {
      setFile(await readReport(chosen))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'We couldn’t open that file.')
    }
  }

  async function decode(e: React.FormEvent) {
    e.preventDefault()
    if (mode === 'upload' && !file) return setError('Choose a report card first, or paste the comments.')
    if (mode === 'paste' && comments.trim().length < 20) return setError('Paste a little more of the teacher’s comments.')
    setError('')
    setSent('no')
    setScreen('loading')
    let code = 'connection'
    try {
      const res = await fetch('/api/decode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...child, ...(mode === 'upload' ? { fileData: file!.data, fileType: file!.type } : { comments }) }),
      })
      code = `server-${res.status}`
      const data = await res.json()
      if (!res.ok && typeof data?.code === 'string') code = data.code
      const analysis = res.ok ? readResult(data) : null
      if (!analysis) throw new Error()
      setResult(analysis)
      setScreen('results')
    } catch {
      setError(`We couldn’t read the report this time. Nothing is wrong with your child’s report. Please try again later, or book a free call and we will go through it with you. (Code: ${code})`)
      setScreen('form')
    }
  }

  async function unlock(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!result || sent === 'sending') return
    const data = new FormData(e.currentTarget)
    data.delete('consent')
    data.set('student_first_name', child.name)
    data.set('year', child.year)
    data.set('subject', 'Report card decoder')
    data.set('message', `Main gap: ${result.gaps[0].topic}. All gaps: ${result.gaps.map((g) => g.topic).join(', ')}.`)
    setSent('sending')
    setSent((await sendEnquiry(data)) ? 'yes' : 'failed')
  }

  if (screen === 'loading') {
    return (
      <div className="tl rc" ref={box} tabIndex={-1}>
        <div className="tl-screen" role="status">
          <h1>Reading {child.name}’s report</h1>
          <p className="tt-lead">This usually takes less than a minute. Please keep this page open.</p>
          <div className="rc-wait" aria-hidden="true"><i /></div>
        </div>
      </div>
    )
  }

  if (screen === 'results' && result) {
    const open = sent === 'yes' || sent === 'failed'
    return (
      <div className="rc rc-grid" ref={box} tabIndex={-1} style={{ outline: 'none', scrollMarginTop: 'calc(var(--nav-h) + 16px)' }}>
        <div>
          <div className="rc-panel tl-wide">
            <div className="rc-top">
              <h1>{child.name}’s report</h1>
              <p className="rc-score"><b>{result.overallScore}</b>out of 100, our AI’s estimate</p>
            </div>
            <p className="tt-lead">{result.summary}</p>
          </div>

          <div className="rc-panel">
            <h2 className="tt-h2">What to work on</h2>
            <ul className="rc-rows">
              {result.gaps.map((g) => (
                <li key={g.topic}>
                  <div><b>{g.topic}</b><span className={`tl-tag ${severity[g.severity].tone}`}>{severity[g.severity].label}</span></div>
                  {open && <p>{g.explanation}{g.fixTime && <> <strong>Time needed: {g.fixTime}</strong></>}</p>}
                </li>
              ))}
            </ul>
          </div>

          {open && (
            <>
              {result.weekPlan.length > 0 && (
                <div className="rc-panel">
                  <h2 className="tt-h2">This week</h2>
                  <ul className="rc-rows">{result.weekPlan.map((d) => <li key={d.day}><b>{d.day}</b>{d.task}</li>)}</ul>
                </div>
              )}
              {result.strengths.length > 0 && (
                <div className="rc-panel">
                  <h2 className="tt-h2">What’s going well</h2>
                  <ul className="rc-rows">
                    {result.strengths.map((s) => (
                      <li key={s.area}><div><b>{s.area}</b><span>{s.score}</span></div><div className="sd-bar" style={{ height: 12 }}><i style={{ width: `${s.score}%`, background: 'var(--gold)' }} /></div></li>
                    ))}
                  </ul>
                </div>
              )}
              {result.resources.length > 0 && (
                <div className="rc-panel">
                  <h2 className="tt-h2">Free practice</h2>
                  <ul className="rc-rows">{result.resources.map((r) => <li key={r.url + r.title}><a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a>{r.description}</li>)}</ul>
                </div>
              )}
            </>
          )}
          <div><button type="button" className="tl-link" onClick={() => { setFile(null); setComments(''); setChild({ name: '', year: '' }); setResult(null); setSent('no'); setScreen('form') }}>Decode another report</button></div>
        </div>

        <div className="rc-panel rc-ask">
          {sent === 'yes' && <><h2 className="tt-h2">Here’s the full plan</h2><p role="status">It’s all on this page now. We’ll call to talk it through.</p></>}
          {sent === 'failed' && <><h2 className="tt-h2">Here’s the full plan</h2><p role="status">It’s all on this page now, but your details didn’t reach us. If you’d like a call, please <Link href="/contact">book one here</Link>.</p></>}
          {!open && (
            <form className="tt-form" method="post" onSubmit={unlock}>
              <h2 className="tt-h2">See the full plan</h2>
              <p className="tt-form-wide">What each gap means, a plan for this week, and free practice to match.</p>
              <label className="tt-form-wide">Your name<input type="text" name="name" autoComplete="name" required /></label>
              <label className="tt-form-wide">Email<input type="email" name="email" autoComplete="email" required /></label>
              <label className="tt-form-wide">Phone<input type="tel" name="phone" autoComplete="tel" minLength={8} required /></label>
              <input className="tt-form-trap" type="text" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <label className="tt-form-wide rc-consent"><input type="checkbox" name="consent" required /><span>I’d like a free call from Titanium about this report. You can see these details and the gaps listed here. <Link href="/privacy">Privacy policy</Link></span></label>
              <div className="tt-form-wide"><button type="submit" className="tt-btn" disabled={sent === 'sending'}>{sent === 'sending' ? 'Sending…' : 'Show me the plan'}</button></div>
            </form>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="tl rc" ref={box} tabIndex={-1}>
      <form className="tl-screen" method="post" onSubmit={decode}>
        <h1>What is this report card really saying?</h1>
        <p className="tt-lead">Share the report. Get it back in plain English, with what to work on first.</p>
        {error && <p className="tt-form-error" role="alert">{error} {screen === 'form' && error.startsWith('We couldn’t read') && <Link href="/contact">Book a free call</Link>}</p>}

        <div className="rc-tabs" role="group" aria-label="How would you like to share it?">
          <button type="button" aria-pressed={mode === 'upload'} className={`tt-pill${mode === 'upload' ? ' is-on' : ''}`} onClick={() => { setMode('upload'); setError('') }}>Upload a file</button>
          <button type="button" aria-pressed={mode === 'paste'} className={`tt-pill${mode === 'paste' ? ' is-on' : ''}`} onClick={() => { setMode('paste'); setError('') }}>Paste the comments</button>
        </div>

        {mode === 'upload' && !file && (
          <label className={`rc-drop${over ? ' is-over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); choose(e.dataTransfer.files[0]) }}>
            <b>Choose the report card</b>
            A photo, a screenshot or a PDF up to 3 MB
            <input className="tt-sr" type="file" accept="application/pdf,image/*" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = '' }} />
          </label>
        )}
        {mode === 'upload' && file && (
          <div className="rc-file">
            {/* eslint-disable-next-line @next/next/no-img-element -- a preview of the visitor's own file, which never leaves the page as an image */}
            {file.preview && <img src={file.preview} alt="The report you chose" />}
            {file.name}
            <button type="button" className="tl-link" onClick={() => setFile(null)}>Change</button>
          </div>
        )}

        <div className="tt-form">
          {mode === 'paste' && <label className="tt-form-wide">Teacher’s comments<textarea rows={7} value={comments} onChange={(e) => setComments(e.target.value)} /></label>}
          <label>Child’s first name<input type="text" value={child.name} maxLength={60} autoComplete="off" required onChange={(e) => setChild((c) => ({ ...c, name: e.target.value }))} /></label>
          <label>Year level
            <select value={child.year} required onChange={(e) => setChild((c) => ({ ...c, year: e.target.value }))}><option value="">Choose a year</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
          </label>
        </div>

        <button type="submit" className="tt-btn">Decode the report</button>
        <p className="tl-small">The report is read by an AI service, Claude by Anthropic, and we don’t keep a copy. AI can make mistakes, so check anything important with the teacher. Cover the surname and school if you like. <Link href="/privacy">Privacy policy</Link></p>
      </form>
    </div>
  )
}

export default function DecoderPage() {
  return (
    <ToolPage path="/decoder" name="Report card decoder" closing={{ heading: 'Rather talk it through?', body: 'Send us the report on a free call. We will tell you what we would work on first.' }}>
      <Decoder />
    </ToolPage>
  )
}
