import type { Answer, PickerData, Tile } from '@/app/data/programs/types'

export const findAnswer = (picker: PickerData, id: string | null): Answer | null =>
  picker.answers.find((a) => a.id === id) ?? null

/** The answer's own tabs, plus the extra tab for the tapped tile if it has one. */
export function visibleTabs(picker: PickerData, answer: Answer, topic: string | null): string[] {
  const matching = (ids: string[]) => ids.filter((id) => picker.tabs[id].topic === topic)
  return matching(answer.tabs).length ? answer.tabs : [...answer.tabs, ...matching(answer.extras ?? [])]
}

export function currentTab(picker: PickerData, answer: Answer, topic: string | null): string {
  const tabs = visibleTabs(picker, answer, topic)
  return tabs.find((id) => picker.tabs[id].topic === topic) ?? tabs[0]
}

/** False when the tapped tile has nothing for this answer, so we ask again. */
export const answerCovers = (picker: PickerData, answer: Answer, topic: string): boolean =>
  [...answer.tabs, ...(answer.extras ?? [])].some((id) => picker.tabs[id].topic === topic)

export function questionText(picker: PickerData, tiles: Tile[], topic: string | null): string {
  const asked = picker.question.charAt(0).toUpperCase() + picker.question.slice(1)
  const tile = tiles.find((t) => t.topic === topic)
  return tile ? `${tile.name ?? tile.label}, great. ${asked}` : asked
}
