import { computed, Directive, ElementRef, inject, input } from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltAvatar } from './avatar';

/*
 * Quartz-entry avatar image: reports load / error to the avatar and stays visually hidden (still in
 * the accessibility tree, as with the ng-primitives backend) until it has loaded.
 */
@Directive({
  selector: 'img[voltAvatarImage]',
  host: {
    '[class]': 'classes()',
    '[style.aspect-ratio]': "loaded() ? '1 / 1' : null",
    '[style.object-fit]': "loaded() ? 'cover' : null",
    '[style.height]': "loaded() ? '100%' : '1px'",
    '[style.width]': "loaded() ? '100%' : '1px'",
    '[style.position]': "loaded() ? null : 'absolute'",
    '[style.margin]': "loaded() ? null : '-1px'",
    '[style.padding]': "loaded() ? null : '0'",
    '[style.overflow]': "loaded() ? null : 'hidden'",
    '[style.clip]': "loaded() ? null : 'rect(0, 0, 0, 0)'",
    '[style.white-space]': "loaded() ? null : 'nowrap'",
    '[style.border]': "loaded() ? null : '0'",
    '(load)': "avatar.status.set('loaded')",
    '(error)': "avatar.status.set('error')",
  },
})
export class VoltAvatarImage {
  protected readonly avatar = inject(VoltAvatar);

  readonly class = input<string>('');

  protected readonly loaded = computed(() => this.avatar.status() === 'loaded');

  protected readonly classes = injectHostClasses(() =>
    cn('aspect-square h-full w-full object-cover', this.class())
  );

  constructor() {
    const image = inject<ElementRef<HTMLImageElement>>(ElementRef).nativeElement;
    // No `src`: nothing will load. Already decoded (from cache): loaded now, no event will come.
    this.avatar.status.set(
      !image.getAttribute('src')
        ? 'error'
        : image.complete && image.naturalWidth > 0
          ? 'loaded'
          : 'loading'
    );
  }
}
