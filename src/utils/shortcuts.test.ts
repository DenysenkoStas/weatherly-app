import { afterEach, describe, expect, it } from 'vitest'
import { isPageShortcut } from './shortcuts'

function press(target: EventTarget, init: KeyboardEventInit = {}) {
  let result: boolean | undefined
  const listener = (event: Event) => (result = isPageShortcut(event as KeyboardEvent))
  document.addEventListener('keydown', listener)
  target.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true, ...init }))
  document.removeEventListener('keydown', listener)
  return result
}

describe('isPageShortcut', () => {
  afterEach(() => document.body.replaceChildren())

  it('takes a plain key on the page', () => {
    expect(press(document.body)).toBe(true)
  })

  it('ignores keys with a modifier', () => {
    expect(press(document.body, { ctrlKey: true })).toBe(false)
    expect(press(document.body, { metaKey: true })).toBe(false)
    expect(press(document.body, { altKey: true })).toBe(false)
  })

  it('ignores typing in a field', () => {
    const input = document.body.appendChild(document.createElement('input'))
    expect(press(input)).toBe(false)
  })

  it('ignores the page behind an open dialog', () => {
    const dialog = document.body.appendChild(document.createElement('dialog'))
    dialog.setAttribute('open', '')
    expect(press(document.body)).toBe(false)
  })
})
