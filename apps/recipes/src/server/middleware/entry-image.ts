import { defineEventHandler, getRequestURL, sendRedirect } from 'h3';

/**
 * An entry's social card, in a build that did not generate them (`pnpm generate:entry-images`): the
 * site's own card answers instead. Where they exist, Cloudflare serves them and never asks the worker.
 */
export default defineEventHandler(event => {
  return getRequestURL(event).pathname.startsWith('/og/')
    ? sendRedirect(event, '/og.png', 302)
    : undefined;
});
