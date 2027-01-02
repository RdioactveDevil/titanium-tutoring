export type Gap = { topic: string; explanation: string; severity: 'high' | 'medium' | 'low'; fixTime: string }
export type Result = {
  overallScore: number
  summary: string
  gaps: Gap[]
  strengths: { area: string; score: number }[]
  weekPlan: { day: string; task: string }[]
  resources: { title: string; url: string; description: string }[]
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const list = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is Record<string, unknown> => !!x && typeof x === 'object') : [])
const score = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0, v))) : null)

/** Checks an analysis is complete before a parent sees it. Null means show an error instead. */
export function readResult(data: unknown): Result | null {
  if (!data || typeof data !== 'object') return null
  const d = data as Record<string, unknown>
  const overallScore = score(d.overallScore)
  const summary = str(d.summary)
  const gaps = list(d.gaps).map((g): Gap => ({
    topic: str(g.topic),
    explanation: str(g.explanation),
    severity: g.severity === 'high' || g.severity === 'low' ? g.severity : 'medium',
    fixTime: str(g.fixTime),
  })).filter((g) => g.topic && g.explanation)
  if (overallScore === null || !summary || gaps.length === 0) return null
  return {
    overallScore,
    summary,
    gaps,
    strengths: list(d.strengths).flatMap((s) => { const n = score(s.score); return str(s.area) && n !== null ? [{ area: str(s.area), score: n }] : [] }),
    weekPlan: list(d.weekPlan).map((p) => ({ day: str(p.day), task: str(p.task) })).filter((p) => p.day && p.task),
    resources: list(d.resources).map((r) => ({ title: str(r.title), url: str(r.url), description: str(r.description) })).filter((r) => r.title && r.url.startsWith('https://')),
  }
}

/** A short code for why the AI service refused a report. Says nothing about the report or the key. */
export function failureCode(status: number, message: unknown): string {
  if (typeof message === 'string' && /credit|billing/i.test(message)) return 'credit'
  if (status === 401 || status === 403) return 'key'
  if (status === 404) return 'model'
  if (status === 429 || status >= 500) return 'busy'
  return `ai-${status}`
}
