import { Location } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './components/header';
import { Footer } from './components/footer';
import { isIsolatedPath } from './lib/catalog';
import { RouteFocus } from './lib/route-focus';
import { barePath } from './lib/site';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, Header, Footer],
  template: `
    <div
      class="relative flex min-h-screen flex-col bg-background font-sans text-foreground transition-colors duration-200 selection:bg-primary/20"
    >
      @if (!isolated) {
        <app-header />
      }
      <main id="main-content" tabindex="-1" class="flex-grow outline-none">
        <router-outlet />
      </main>
      @if (!isolated) {
        <app-footer />
      }
    </div>
  `,
})
export class App {
  /** A page that shows one entry alone (`/preview/…`) is opened on its own, never navigated to. */
  protected readonly isolated = isIsolatedPath(
    barePath(inject(Location).path().split(/[?#]/)[0] || '/')
  );
  private readonly routeFocus = inject(RouteFocus);

  constructor() {
    afterNextRender(() => this.routeFocus.start());
  }
}
