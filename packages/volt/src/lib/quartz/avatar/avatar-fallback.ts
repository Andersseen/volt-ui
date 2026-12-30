import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  signal,
  numberAttribute,
} from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltAvatar } from './avatar';

/* Quartz-entry fallback: shown after `delay` ms while no image has loaded. */
@Component({
  selector: 'volt-avatar-fallback',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'classes()',
    '[style.display]': "visible() ? null : 'none'",
  },
  template: `<ng-content />`,
})
export class VoltAvatarFallback {
  private readonly avatar = inject(VoltAvatar);

  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn(
      'flex h-full w-full items-center justify-center rounded-full bg-muted font-medium text-foreground',
      this.class()
    )
  );

  readonly delay = input<number, unknown>(0, { transform: numberAttribute });

  private readonly elapsed = signal(false);
  protected readonly visible = computed(() => this.elapsed() && this.avatar.status() !== 'loaded');

  constructor() {
    // The delay starts when the fallback is created; it is read once its inputs are set.
    let timer: ReturnType<typeof setTimeout> | undefined;
    let destroyed = false;
    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      clearTimeout(timer);
    });
    queueMicrotask(() => {
      if (!destroyed) timer = setTimeout(() => this.elapsed.set(true), this.delay());
    });
  }
}
