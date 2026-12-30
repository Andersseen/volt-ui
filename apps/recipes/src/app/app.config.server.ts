import { DOCUMENT } from '@angular/common';
import { mergeApplicationConfig, ApplicationConfig, inject } from '@angular/core';
import { BEFORE_APP_SERIALIZED, provideServerRendering } from '@angular/platform-server';
import { appConfig } from './app.config';
import { demoteHeadings } from './components/preview-headings';

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(),
    // The server runs no after-render hook, so the HTML it sends gets its headings here.
    {
      provide: BEFORE_APP_SERIALIZED,
      multi: true,
      useFactory: () => {
        const document = inject(DOCUMENT);
        return () => demoteHeadings(document);
      },
    },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
