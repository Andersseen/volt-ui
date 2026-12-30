import '@angular/compiler';
import { bootstrapApplication } from '@angular/platform-browser';
import { AdminApp, adminProviders } from './admin-app';

bootstrapApplication(AdminApp, { providers: adminProviders }).catch(e => console.error(e));
