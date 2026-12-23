import { defineEventHandler, getRequestURL, setHeaders } from 'h3';
import { SECURITY_HEADERS } from '../../../../../packages/shared/security-headers';

/** `/preview/blocks/hero`, `/es/preview/blocks/hero`: an entry alone, framed by its own page. */
const ISOLATED_ENTRY = /^\/(?:[a-z]{2}\/)?preview\//;

export default defineEventHandler(event =>
  setHeaders(event, {
    ...SECURITY_HEADERS,
    // Only this site may frame it. Every other page stays unframeable.
    ...(ISOLATED_ENTRY.test(getRequestURL(event).pathname) && { 'X-Frame-Options': 'SAMEORIGIN' }),
  })
);
