import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

export type SwipeStep = 1 | -1

interface SwipeOptions {
  enabled: boolean
  /** The card follows the finger and slides; otherwise the city just changes */
  animate: boolean
  /** Is there a city that way (1 — next, by a swipe to the left) */
  canSwipe: (step: SwipeStep) => boolean
  onSwipe: (step: SwipeStep) => void
}

/** Movement before the gesture is read as horizontal or vertical */
const DECIDE_DISTANCE = 10
/** Share of the width that switches the city on release */
const SWITCH_SHARE = 0.25
/** A flick switches too: this fast (px/ms) and at least this far */
const FLICK_SPEED = 0.5
const FLICK_DISTANCE = 30
/** Past the ends the card moves this much of the finger's way */
const EDGE_RESISTANCE = 0.25
export const SWIPE_DURATION = 200

/**
 * Touch swipes left and right on an element (the vertical page scroll stays with the browser,
 * the element needs `touch-action: pan-y`). Writes the element's transform directly, without renders.
 */
export function useSwipe(ref: RefObject<HTMLElement | null>, options: SwipeOptions) {
  const optionsRef = useRef(options)
  useEffect(() => {
    optionsRef.current = options
  })

  const { enabled } = options

  useEffect(() => {
    const element = ref.current
    if (!element || !enabled) return

    let gesture: {
      id: number
      x: number
      y: number
      time: number
      horizontal: boolean | null
      dx: number
    } | null = null
    const timers: number[] = []

    const setPosition = (x: number, transition: boolean) => {
      element.style.transition = transition ? `transform ${SWIPE_DURATION}ms ease-out` : 'none'
      element.style.transform = x === 0 ? '' : `translateX(${x}px)`
    }

    const later = (callback: () => void, delay: number) => {
      timers.push(window.setTimeout(callback, delay))
    }

    // A swipe across a button must not press it
    const blockNextClick = () => {
      const block = (event: MouseEvent) => {
        event.stopPropagation()
        event.preventDefault()
      }
      element.addEventListener('click', block, { capture: true, once: true })
      later(() => element.removeEventListener('click', block, { capture: true }), 400)
    }

    const handleDown = (event: PointerEvent) => {
      if (event.pointerType !== 'touch' || gesture) return
      gesture = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        time: event.timeStamp,
        horizontal: null,
        dx: 0,
      }
    }

    const handleMove = (event: PointerEvent) => {
      if (!gesture || event.pointerId !== gesture.id) return
      const dx = event.clientX - gesture.x
      const dy = event.clientY - gesture.y

      if (gesture.horizontal === null) {
        if (Math.abs(dx) < DECIDE_DISTANCE && Math.abs(dy) < DECIDE_DISTANCE) return
        gesture.horizontal = Math.abs(dx) > Math.abs(dy)
        if (!gesture.horizontal) {
          gesture = null
          return
        }
        element.setPointerCapture?.(event.pointerId)
      }

      gesture.dx = dx
      const { animate, canSwipe } = optionsRef.current
      if (!animate) return
      const step: SwipeStep = dx < 0 ? 1 : -1
      setPosition(canSwipe(step) ? dx : dx * EDGE_RESISTANCE, false)
    }

    const handleEnd = (event: PointerEvent) => {
      if (!gesture || event.pointerId !== gesture.id) return
      const { dx, time, horizontal } = gesture
      gesture = null
      if (!horizontal) return

      blockNextClick()
      const { animate, canSwipe, onSwipe } = optionsRef.current
      const step: SwipeStep = dx < 0 ? 1 : -1
      const width = element.offsetWidth
      const speed = Math.abs(dx) / Math.max(event.timeStamp - time, 1)
      const far =
        Math.abs(dx) > width * SWITCH_SHARE ||
        (speed > FLICK_SPEED && Math.abs(dx) > FLICK_DISTANCE)
      const switches = event.type === 'pointerup' && far && canSwipe(step)

      if (!switches) {
        if (animate) setPosition(0, true)
        return
      }
      if (!animate) {
        onSwipe(step)
        return
      }

      // Out to its side, then the next city comes in from the other one
      setPosition(-step * width, true)
      later(() => {
        onSwipe(step)
        setPosition(step * width, false)
        // Two frames: the start position has to be painted before the transition
        requestAnimationFrame(() => requestAnimationFrame(() => setPosition(0, true)))
      }, SWIPE_DURATION)
    }

    element.addEventListener('pointerdown', handleDown)
    element.addEventListener('pointermove', handleMove)
    element.addEventListener('pointerup', handleEnd)
    element.addEventListener('pointercancel', handleEnd)
    return () => {
      element.removeEventListener('pointerdown', handleDown)
      element.removeEventListener('pointermove', handleMove)
      element.removeEventListener('pointerup', handleEnd)
      element.removeEventListener('pointercancel', handleEnd)
      timers.forEach((timer) => window.clearTimeout(timer))
      setPosition(0, false)
    }
  }, [ref, enabled])
}
