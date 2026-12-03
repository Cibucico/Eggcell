/**
 * The chat and the theme picker both float over the page. Only one may be
 * open at a time, or on a phone one covers the other and cannot be used.
 */
const EVENT = "floating-panel-open";

/** Tells the other floating panels that this one has opened. */
export function announcePanelOpen(id: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));
}

/** Calls `close` whenever a different floating panel opens. Returns an unsubscribe function. */
export function onOtherPanelOpen(id: string, close: () => void) {
  const listener = (event: Event) => {
    if ((event as CustomEvent<string>).detail !== id) close();
  };
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}
