import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';

/** Where the avatar's image is: none yet, loading, shown, or failed (the fallback shows). */
type VoltAvatarStatus = 'idle' | 'loading' | 'loaded' | 'error';

/*
 * Quartz-entry `volt-avatar`: same contract as the ng-primitives one. Quartz Headless's avatar is a
 * component with its own template (`src` / `fallback` inputs), which cannot host Volt's projected
 * `img[voltAvatarImage]` and `[voltAvatarFallback]`; the behaviour — track the image's load state,
 * show the fallback until it loads — is small and is Volt's own here, with the same `data-status`.
 */
@Component({
  selector: 'volt-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[attr.data-status]': 'status()',
  },
  template: `<ng-content />`,
})
export class VoltAvatar {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full bg-muted', this.class())
  );

  /** Set by `img[voltAvatarImage]`. */
  readonly status = signal<VoltAvatarStatus>('idle');
}
