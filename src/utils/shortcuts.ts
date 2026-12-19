/** A plain key press meant for the page: no modifier, not while typing, no modal window open */
export function isPageShortcut(event: KeyboardEvent): boolean {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return false
  // The About window keeps the focus inside; the page behind it shouldn't react
  if (document.querySelector('dialog[open]')) return false
  const target = event.target
  return !(
    target instanceof HTMLElement &&
    (target.isContentEditable || target.closest('input, textarea, select'))
  )
}
