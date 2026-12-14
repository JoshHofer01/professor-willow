import { useCallback, useSyncExternalStore } from "react"
import { safeGetItem, subscribeToStorage, writeStoredString } from "./use-stored-string"

export const HINT_STORAGE_KEY = "pw:dashboard-hint-seen"

/**
 * Whether to show the "customize your dashboard" hint: until the viewer has
 * opened edit mode once. Hidden on the server and during hydration, since
 * only the browser knows, so it never flashes for people who've seen it.
 */
export function useDashboardHint() {
  const state = useSyncExternalStore(
    subscribeToStorage,
    () => (safeGetItem(HINT_STORAGE_KEY) === null ? "unseen" : "seen"),
    () => "unknown",
  )
  const markSeen = useCallback(() => {
    writeStoredString(HINT_STORAGE_KEY, "1")
  }, [])
  return { showHint: state === "unseen", markSeen }
}
