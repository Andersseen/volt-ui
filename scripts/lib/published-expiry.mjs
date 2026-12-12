/**
 * What an entry of `published-exceptions.ts` means now, given what npm serves and what the check saw.
 *
 * An exception is written before a release, while the thing it excuses does not work with the
 * published packages. Publishing turns it obsolete at once, on the very run that redeploys the sites
 * (Release → `refresh-site`), where failing would block the deploy that announces the release. So:
 *
 *   valid    the capability is not published and the subject still fails — nothing to do.
 *   expired  the capability is published and the subject works: remove the entry. Fatal on a pull
 *            request and the weekly run; a warning on runs of main (`--allow-expired`).
 *   wrong    anything else: the entry never described reality, or the release did not deliver what
 *            the capability promises. Always fatal.
 *
 * @param {{ released: boolean, works: boolean }} entry
 * @returns {'valid' | 'expired' | 'wrong'}
 */
export function exceptionState({ released, works }) {
  if (!released && !works) return 'valid';
  if (released && works) return 'expired';
  return 'wrong';
}
