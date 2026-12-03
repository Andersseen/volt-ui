#!/usr/bin/env node
/**
 * Read-only: compares npm `latest` of the three packages with what the deployed MCP server
 * (`get_project_info`) says is published, and writes `refresh=true|false` for the Release workflow.
 * An unreadable registry or site is an error, never a reason to deploy.
 *
 *   node scripts/check-site-freshness.mjs
 *
 * Env: SITE_URL, PUBLISHED (this run published), TRIGGERING_EVENT, GITHUB_OUTPUT.
 */
import { appendFileSync } from 'node:fs';
import { PACKAGES, shouldRefresh, stalePackages } from './lib/site-freshness.mjs';

const site = process.env.SITE_URL ?? 'https://voltui.dev';

async function json(url, init) {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${url} answered HTTP ${response.status}`);
  return response.json();
}

async function advertisedVersions() {
  const answer = await json(`${site}/api/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'get_project_info', arguments: {} },
    }),
  });
  return JSON.parse(answer.result.content[0].text).versions.publishedOnNpm;
}

const published = process.env.PUBLISHED === 'true';
let stale = [];
if (!published) {
  const latest = {};
  for (const name of PACKAGES) {
    latest[name] = (await json(`https://registry.npmjs.org/${name}/latest`)).version;
  }
  stale = stalePackages(latest, await advertisedVersions());
}
const { refresh, reason } = shouldRefresh({
  published,
  stale,
  triggeringEvent: process.env.TRIGGERING_EVENT ?? '',
});
console.log(`refresh=${refresh}: ${reason}`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `refresh=${refresh}\n`);
