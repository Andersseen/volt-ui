import { provideServerContext } from '@analogjs/router/server';
import type { ServerContext } from '@analogjs/router/tokens';
import { renderApplication } from '@angular/platform-server';
import { bootstrapApplication } from '@angular/platform-browser';
import { config } from './app/app.config.server';
import { App } from './app/app';

export default async function (
  url: string,
  document: string,
  serverContext: ServerContext
): Promise<string> {
  return renderApplication(ctx => bootstrapApplication(App, config, ctx), {
    document,
    url,
    // The request and response, which Etyma needs to renew a translation catalog behind the response
    // (Cloudflare cuts off work it was not told about) and to answer 404 and 301.
    platformProviders: [provideServerContext(serverContext)],
  });
}
