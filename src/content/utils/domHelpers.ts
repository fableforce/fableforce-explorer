/**
 * Checks whether an element belongs to the FableForce overlay.
 * Walks up the DOM tree checking for our host container.
 */
export function isOverlayElement(el: EventTarget | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return true;
  let node: HTMLElement | null = el;
  while (node) {
    if (node.id === 'fableforce-host') return true;
    node = node.parentElement;
  }
  return false;
}

/**
 * Returns true if the element is visible (has dimensions and is not hidden via CSS).
 */
export function isVisibleElement(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return false;
  const style = window.getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden';
}
