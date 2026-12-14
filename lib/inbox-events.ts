"use client";

/**
 * Cross-component signal that the review queue changed.
 *
 * The navbar badge refetched its count only when the pathname changed — but
 * approving a message happens *on* /inbox, so the path stays put and the badge
 * kept showing a queue that had already been cleared. Rather than lift the
 * queue into a provider for one number, the page announces the change and the
 * badge listens.
 *
 * A plain DOM event keeps this free of any state library and safe during SSR
 * (both functions no-op when there is no window).
 */
const INBOX_CHANGED = "haser:inbox-changed";

/** Call after anything that approves, discards or adds a queued message. */
export function notifyInboxChanged(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(INBOX_CHANGED));
}

/** Subscribe to queue changes. Returns the unsubscribe function. */
export function onInboxChanged(handler: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(INBOX_CHANGED, handler);
  return () => window.removeEventListener(INBOX_CHANGED, handler);
}
