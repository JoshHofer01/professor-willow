import { useCallback, useMemo } from "react"
import {
  DashboardLayout,
  LAYOUT_STORAGE_KEY,
  isDefaultLayout,
  parseLayout,
  serializeLayout,
} from "@/utils/dashboardLayout"
import { useStoredString, writeStoredString } from "./use-stored-string"

/**
 * The viewer's dashboard layout, saved in this browser.
 *
 * `raw` is the stored string this render used: `null` (the default) on the
 * server and during hydration, even when a custom layout is saved.
 */
export function useDashboardLayout() {
  const raw = useStoredString(LAYOUT_STORAGE_KEY)
  const layout = useMemo(() => parseLayout(raw), [raw])

  const setLayout = useCallback((next: DashboardLayout) => {
    // The default isn't stored, so visitors with it never see the loading skeleton.
    writeStoredString(LAYOUT_STORAGE_KEY, isDefaultLayout(next) ? null : serializeLayout(next))
  }, [])

  const resetLayout = useCallback(() => writeStoredString(LAYOUT_STORAGE_KEY, null), [])

  return { layout, raw, setLayout, resetLayout }
}
