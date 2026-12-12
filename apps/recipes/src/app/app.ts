import { afterNextRender, ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './components/header';
import { Footer } from './components/footer';
import { RouteFocus } from './lib/route-focus';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, Header, Footer],
  template: `
    <div
      class="relative flex min-h-screen flex-col bg-background font-sans text-foreground transition-colors duration-200 selection:bg-primary/20"
    >
      <app-header />
      <main id="main-content" tabindex="-1" class="flex-grow outline-none">
        <router-outlet />
      </main>
      <app-footer />
    </div>
  `,
})
export class App {
  private readonly routeFocus = inject(RouteFocus);

  constructor() {
    afterNextRender(() => this.routeFocus.start());
  }
}
