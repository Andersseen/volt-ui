import { defineEventHandler } from 'h3';
import snapshot from '#volt/i18n-snapshot';
import {
  catalogsForPath,
  createCatalogCache,
} from '../../../../../packages/shared/i18n/catalog-cache';

const cache = snapshot && createCatalogCache({ snapshot });

/** Gives the page its translations before it renders, without waiting for Glossa. */
export default defineEventHandler(async event => {
  if (!snapshot || !cache) return;
  const locales = catalogsForPath(event.path, snapshot);
  if (locales.length) await cache.prepare(locales, promise => event.waitUntil(promise));
});
