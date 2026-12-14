import { useCallback, useEffect, useRef } from "react"
import type React from "react"

interface LongPressOptions {
  /** How long the finger must stay down, in ms. */
  delay?: number
  /** How far the finger may drift, in px, before it counts as a scroll. */
  moveTolerance?: number
  enabled?: boolean
}

/** How long after release the click that follows a long-press is still swallowed. */
const SWALLOW_MS = 400

/**
 * iOS-style press-and-hold for touch screens. Mouse and pen are ignored.
 *
 * After a long-press, the click the release produces is swallowed so links
 * and popouts under the finger don't open, and the browser's long-press
 * menu is suppressed.
 */
export function useLongPress(
  onLongPress: () => void,
  { delay = 500, moveTolerance = 10, enabled = true }: LongPressOptions = {},
) {
  const callback = useRef(onLongPress)
  useEffect(() => {
    callback.current = onLongPress
  }, [onLongPress])

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const swallowTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const origin = useRef<{ x: number; y: number } | null>(null)
  const fired = useRef(false)

  const cancel = useCallback(() => {
    clearTimeout(timer.current)
    origin.current = null
  }, [])

  const fire = useCallback(() => {
    cancel()
    fired.current = true
    callback.current()
  }, [cancel])

  useEffect(
    () => () => {
      clearTimeout(timer.current)
      clearTimeout(swallowTimer.current)
    },
    [],
  )

  // Disabling mid-press (e.g. the long-press opened edit mode, which swaps
  // these handlers out) means pointerup never reaches us: start clean.
  useEffect(() => {
    clearTimeout(timer.current)
    clearTimeout(swallowTimer.current)
    origin.current = null
    fired.current = false
  }, [enabled])

  const onPointerDown = useCallback(
    (event: React.PointerEvent) => {
      // A new press always starts clean, even if a swallow is still armed.
      clearTimeout(swallowTimer.current)
      fired.current = false
      if (!enabled || event.pointerType !== "touch") return
      origin.current = { x: event.clientX, y: event.clientY }
      clearTimeout(timer.current)
      timer.current = setTimeout(fire, delay)
    },
    [enabled, delay, fire],
  )

  const onPointerMove = useCallback(
    (event: React.PointerEvent) => {
      if (!origin.current) return
      const dx = event.clientX - origin.current.x
      const dy = event.clientY - origin.current.y
      if (Math.hypot(dx, dy) > moveTolerance) cancel()
    },
    [moveTolerance, cancel],
  )

  const onPointerUp = useCallback(() => {
    cancel()
    if (fired.current) {
      // The click may never come (e.g. the element went inert), so don't
      // leave the swallow armed for the next real tap.
      clearTimeout(swallowTimer.current)
      swallowTimer.current = setTimeout(() => {
        fired.current = false
      }, SWALLOW_MS)
    }
  }, [cancel])

  const onClickCapture = useCallback((event: React.MouseEvent) => {
    if (!fired.current) return
    fired.current = false
    event.preventDefault()
    event.stopPropagation()
  }, [])

  const onContextMenu = useCallback(
    (event: React.MouseEvent) => {
      if (!enabled) return
      // Android can open its menu before our delay; treat that as the long-press.
      if (origin.current) fire()
      if (fired.current) event.preventDefault()
    },
    [enabled, fire],
  )

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onClickCapture,
    onContextMenu,
  }
}
