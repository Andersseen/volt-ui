/**
 * What every HTML response carries: set by each app's `src/server/middleware/security.ts` on what the
 * worker renders, and written to Cloudflare's `_headers` for the pages it serves as files
 * (scripts/prepare-cloudflare-pages-output.mjs).
 */
export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
} as const;
