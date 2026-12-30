import type { BootstrapContext } from '@angular/platform-browser';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering } from '@angular/platform-server';
import { AdminApp, adminProviders } from './admin-app';

export default (context: BootstrapContext) =>
  bootstrapApplication(
    AdminApp,
    { providers: [adminProviders, provideServerRendering()] },
    context
  );
