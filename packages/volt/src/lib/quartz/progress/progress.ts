import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
} from '@angular/core';
import {
  ProgressDirective,
  ProgressIndicatorDirective,
  ProgressTrackDirective,
} from '@quartz-headless/primitives';
import { overrideQuartzInput } from '../../quartz-ids';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { injectVoltId } from '../../volt-ids';

const flag = (on: boolean) => (on ? '' : null);

/*
 * Quartz Headless backend for `volt-progress`: same public contract as the ng-primitives one.
 * Quartz's `ProgressDirective` writes `role="progressbar"` and the `aria-value*` attributes (a null
 * or non-finite value is indeterminate: no `aria-valuenow`), its indicator paints the clamped width.
 * Naming the bar after a projected `volt-progress-label` and the `data-progressing` /
 * `data-indeterminate` / `data-complete` styling hooks are Volt's, as Quartz has no label part.
 */
@Component({
  selector: 'volt-progress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [ProgressDirective],
  host: {
    '[class]': 'classes()',
    '[attr.id]': 'hostId',
    '[attr.aria-labelledby]': 'labelId() ?? null',
    '[attr.data-progressing]': 'flags().progressing',
    '[attr.data-indeterminate]': 'flags().indeterminate',
    '[attr.data-complete]': 'flags().complete',
  },
  imports: [ProgressTrackDirective, ProgressIndicatorDirective],
  template: `
    <ng-content select="volt-progress-label" />
    <div
      qzProgressTrack
      [attr.data-progressing]="flags().progressing"
      [attr.data-indeterminate]="flags().indeterminate"
      [attr.data-complete]="flags().complete"
      class="relative col-span-2 row-start-2 block h-track w-full overflow-hidden rounded-pill border-(length:--volt-track-border-width) border-border bg-track"
    >
      <div
        qzProgressIndicator
        class="h-full rounded-pill bg-primary transition-[width] duration-300 ease-in-out motion-reduce:transition-none data-[indeterminate]:mx-auto data-[indeterminate]:w-2/5 motion-safe:data-[indeterminate]:animate-pulse"
      ></div>
    </div>
    <ng-content select="volt-progress-value" />
  `,
})
export class VoltProgress {
  private readonly quartz = inject(ProgressDirective, { self: true });

  readonly class = input<string>('');

  // The label and value share a row above the track, whichever of them is projected.
  protected readonly classes = injectHostClasses(() =>
    cn('grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-inset-sm', this.class())
  );

  readonly value = input<number | null, unknown>(null, {
    transform: (value: unknown) => (value == null ? null : numberAttribute(value)),
  });
  readonly min = input<number, unknown>(0, { transform: numberAttribute });
  readonly max = input<number, unknown>(100, { transform: numberAttribute });
  readonly valueLabel = input<(value: number, max: number, min: number) => string>(
    (value, max, min) => `${max === min ? 0 : Math.round(((value - min) / (max - min)) * 100)}%`
  );

  protected readonly hostId = injectVoltId('volt-progress');

  /** @internal The id of the label that names the bar, registered by `volt-progress-label`. */
  readonly labelId = signal<string | undefined>(undefined);

  /** @internal The progress hooks every part writes, from Quartz's normalized value. */
  readonly flags = computed(() => {
    const value = this.quartz.normalizedValue() as number | null;
    const indeterminate = this.quartz.indeterminate();
    const { min, max } = this.quartz.bounds();
    return {
      indeterminate: flag(indeterminate),
      progressing: flag(!indeterminate && value !== null && value > min && value < max),
      complete: flag(!indeterminate && value !== null && value >= max),
    };
  });

  constructor() {
    overrideQuartzInput(this.quartz, 'value', this.value);
    overrideQuartzInput(this.quartz, 'min', this.min);
    overrideQuartzInput(this.quartz, 'max', this.max);
    overrideQuartzInput(
      this.quartz,
      'ariaValueText',
      computed(() => {
        const value = this.quartz.normalizedValue() as number | null;
        if (value === null) return null;
        const { min, max } = this.quartz.bounds();
        return this.valueLabel()(value, max, min);
      })
    );
  }
}
