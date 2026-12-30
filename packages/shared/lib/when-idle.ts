/**
 * Runs `work` once the page has nothing more urgent to do, or after `timeout`. For decoration that a still
 * version already stands in for. Returns what cancels it. Safari has no `requestIdleCallback`: a plain delay.
 */
export function whenIdle(view: Window, work: () => void, timeout = 3000): () => void {
  if (typeof view.requestIdleCallback === 'function') {
    const id = view.requestIdleCallback(work, { timeout });
    return () => view.cancelIdleCallback(id);
  }
  const id = view.setTimeout(work, timeout / 2);
  return () => view.clearTimeout(id);
}
