import '@angular/compiler';
import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { DialogReopenPrimitivesFixture, DialogReopenQuartzFixture } from './fixture';
import '../styles.css';

/**
 * `/dialog-reopen.html#ng-primitives` or `#quartz`: one engine per page load. It is its own entry,
 * not a hash of `contracts.html`, because it is the only browser contract that imports
 * `@voltui/components/quartz`, and the Angular compatibility check rebuilds `contracts.html` in a
 * project that installs no Quartz packages (scripts/check-angular-compat.mjs).
 */
@Component({
  selector: 'app-dialog-reopen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogReopenPrimitivesFixture, DialogReopenQuartzFixture],
  template: `
    <main class="p-8">
      @if (engine === 'quartz') {
        <app-dialog-reopen-quartz />
      } @else {
        <app-dialog-reopen-primitives />
      }
    </main>
  `,
})
class DialogReopenHost {
  protected readonly engine = location.hash.slice(1);
}

bootstrapApplication(DialogReopenHost, {
  providers: [provideZonelessChangeDetection()],
}).catch(error => console.error(error));
