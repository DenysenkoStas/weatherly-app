import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { SWIPE_DURATION, useSwipe } from './useSwipe'
import type { SwipeStep } from './useSwipe'

const anyWay = () => true

function setup({ animate = false, canSwipe = anyWay as (step: SwipeStep) => boolean } = {}) {
  const element = document.createElement('div')
  Object.defineProperty(element, 'offsetWidth', { value: 300 })
  const button = document.createElement('button')
  element.append(button)
  document.body.append(element)
  const onSwipe = vi.fn()
  const onClick = vi.fn()
  button.addEventListener('click', onClick)
  renderHook(() => useSwipe({ current: element }, { enabled: true, animate, canSwipe, onSwipe }))
  return { element, button, onSwipe, onClick }
}

// jsdom has no PointerEvent: a MouseEvent with the pointer fields is enough for the listeners
function pointer(target: Element, type: string, x: number, y = 100, pointerType = 'touch') {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y })
  Object.assign(event, { pointerId: 1, pointerType })
  target.dispatchEvent(event)
}

function drag(target: Element, dx: number, dy = 0, pointerType = 'touch') {
  pointer(target, 'pointerdown', 200, 100, pointerType)
  for (let i = 1; i <= 5; i++)
    pointer(target, 'pointermove', 200 + (dx * i) / 5, 100 + (dy * i) / 5)
  pointer(target, 'pointerup', 200 + dx, 100 + dy)
}

describe('useSwipe', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  it('a swipe to the left goes to the next city, to the right — to the previous one', () => {
    const { element, onSwipe } = setup()
    drag(element, -100)
    drag(element, 100)
    expect(onSwipe.mock.calls).toEqual([[1], [-1]])
  })

  it('a short move or a vertical one switches nothing', () => {
    const { element, onSwipe } = setup()
    drag(element, -20)
    drag(element, -60, -200)
    expect(onSwipe).not.toHaveBeenCalled()
  })

  it('ignores the mouse', () => {
    const { element, onSwipe } = setup()
    drag(element, -150, 0, 'mouse')
    expect(onSwipe).not.toHaveBeenCalled()
  })

  it('does not switch past the end and puts the card back', () => {
    const { element, onSwipe } = setup({ animate: true, canSwipe: (step) => step === -1 })
    pointer(element, 'pointerdown', 200)
    pointer(element, 'pointermove', 100)
    // Past the end the card moves a quarter of the finger's way
    expect(element.style.transform).toBe('translateX(-25px)')
    pointer(element, 'pointerup', 100)
    expect(onSwipe).not.toHaveBeenCalled()
    expect(element.style.transform).toBe('')
  })

  it('slides the card out before the city changes', () => {
    vi.useFakeTimers()
    const { element, onSwipe } = setup({ animate: true })
    drag(element, -150)
    expect(element.style.transform).toBe('translateX(-300px)')
    expect(onSwipe).not.toHaveBeenCalled()
    vi.advanceTimersByTime(SWIPE_DURATION)
    expect(onSwipe).toHaveBeenCalledWith(1)
    // The next city comes in from the other side
    expect(element.style.transform).toBe('translateX(300px)')
  })

  it('a swipe across a button does not press it', () => {
    const { button, onClick } = setup()
    drag(button, -100)
    button.click()
    expect(onClick).not.toHaveBeenCalled()
    button.click()
    expect(onClick).toHaveBeenCalledTimes(1)
  })
})
