import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
} from '@angular/core';
import { injectHostClasses } from '../../host-classes';
import { cn } from '../../utils';
import { VoltListboxSection } from './listbox-section';
import { injectVoltId } from '../../volt-ids';

@Component({
  selector: 'volt-listbox-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'presentation',
    '[attr.id]': 'resolvedId()',
    '[class]': 'classes()',
  },
  template: `<ng-content />`,
})
export class VoltListboxHeader {
  readonly class = input<string>('');

  protected readonly classes = injectHostClasses(() =>
    cn('px-inset-xs py-item-y text-xs font-medium text-muted-foreground', this.class())
  );

  readonly id = input<string>();

  private readonly generatedId = injectVoltId('volt-listbox-header');
  protected readonly resolvedId = computed(() => this.id() ?? this.generatedId);

  private readonly section = inject(VoltListboxSection, { optional: true });

  constructor() {
    let previous: string | undefined;
    effect(() => {
      const id = this.resolvedId();
      if (previous) this.section?.removeLabelledBy(previous);
      this.section?.setLabelledBy(id);
      previous = id;
    });
    inject(DestroyRef).onDestroy(() => previous && this.section?.removeLabelledBy(previous));
  }
}
