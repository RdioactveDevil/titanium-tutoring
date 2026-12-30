import { useCallback, useSyncExternalStore } from 'react'

// Remembers a visitor's answer in their own browser. The in-memory copy keeps
// the page working when storage is blocked.
const memory = new Map<string, string | null>()
const listeners = new Set<() => void>()

function read(key: string): string | null {
  if (!memory.has(key)) {
    let stored: string | null = null
    try { stored = window.localStorage.getItem(key) } catch { /* storage blocked */ }
    memory.set(key, stored)
  }
  return memory.get(key) ?? null
}

function write(key: string, value: string | null) {
  memory.set(key, value)
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch { /* storage blocked */ }
  listeners.forEach((l) => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function useRemembered(name: string) {
  const key = `titanium-${name}`
  const value = useSyncExternalStore(subscribe, () => read(key), () => null)
  const set = useCallback((next: string | null) => write(key, next), [key])
  return [value, set] as const
}
