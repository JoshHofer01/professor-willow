import { useSyncExternalStore } from "react"

// Fired on this tab's writes; the `storage` event only covers other tabs.
const LOCAL_CHANGE = "pw:storage"

// Values that couldn't be saved (storage blocked or full), so changes
// still work for the rest of the visit.
const unsaved = new Map<string, string | null>()

/** localStorage.getItem that never throws; falls back to this visit's unsaved value. */
export function safeGetItem(key: string): string | null {
  if (unsaved.has(key)) return unsaved.get(key) ?? null
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

/**
 * Stores `value`, or removes the key for `null`. Returns whether it was
 * saved; if not, the value is kept in memory until the page closes.
 */
export function writeStoredString(key: string, value: string | null): boolean {
  let saved = true
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
    unsaved.delete(key)
  } catch {
    unsaved.set(key, value)
    saved = false
  }
  window.dispatchEvent(new CustomEvent(LOCAL_CHANGE, { detail: key }))
  return saved
}

/** Calls `onChange` when any stored value changes, in this tab or another. */
export function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange)
  window.addEventListener(LOCAL_CHANGE, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(LOCAL_CHANGE, onChange)
  }
}

/**
 * A localStorage value, kept in sync across components and tabs.
 *
 * The raw string is the snapshot: strings compare by value, so React sees
 * no change between reads. Parse it with `useMemo`. `null` on the server
 * and during hydration.
 */
export function useStoredString(key: string): string | null {
  return useSyncExternalStore(
    subscribeToStorage,
    () => safeGetItem(key),
    () => null,
  )
}
