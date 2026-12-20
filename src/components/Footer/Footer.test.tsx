import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { en } from '../../locales'
import { Footer } from './Footer'

// jsdom has no showModal / close: toggle the open attribute like a browser would
const { showModal, close } = HTMLDialogElement.prototype
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})
afterAll(() => {
  HTMLDialogElement.prototype.showModal = showModal
  HTMLDialogElement.prototype.close = close
})

describe('Footer', () => {
  it('credits the data sources', () => {
    render(<Footer t={en} />)

    expect(screen.getByRole('link', { name: /^Open-Meteo/ }).getAttribute('href')).toBe(
      'https://open-meteo.com/',
    )
    expect(screen.getByRole('link', { name: /^© OpenStreetMap/ })).toBeTruthy()
  })

  it('opens the about dialog with every feature and closes it', async () => {
    render(<Footer t={en} />)
    expect(screen.queryByRole('dialog')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'About Weatherly' }))
    const dialog = screen.getByRole('dialog', { name: 'About Weatherly' })
    // The feature list is loaded on demand. Its first import is transformed in the middle of the
    // whole run, which on Windows takes longer than the default 1 s
    const features = await within(dialog).findAllByRole('listitem', {}, { timeout: 5000 })
    expect(features).toHaveLength(Object.keys(en.about.features).length)

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('closes on a click on the backdrop, not inside the dialog', () => {
    render(<Footer t={en} />)
    fireEvent.click(screen.getByRole('button', { name: 'About Weatherly' }))
    const dialog = screen.getByRole('dialog')

    fireEvent.click(screen.getByText(en.about.intro))
    expect(dialog.hasAttribute('open')).toBe(true)

    fireEvent.click(dialog)
    expect(dialog.hasAttribute('open')).toBe(false)
  })
})
