import '@angular/compiler';
import { NgComponentOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  provideZonelessChangeDetection,
  type Type,
} from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AnchorPrimitives, AnchorQuartz } from './anchor';
import { ArrowPrimitives, ArrowQuartz } from './arrow';
import { ComboboxAnchorPrimitives, ComboboxAnchorQuartz } from './combobox-anchor';
import { DrawerFormPrimitives, DrawerFormQuartz } from './drawer-form';
import { DropdownPrimitives, DropdownQuartz } from './dropdown';
import { HardeningPrimitives, HardeningQuartz } from './hardening';
import { OtpPrimitives, OtpQuartz } from './otp';
import { OverlayOptionsPrimitives, OverlayOptionsQuartz } from './overlay-options';
import { PointerPrimitives, PointerQuartz } from './pointer';
import { SchedulingPrimitives, SchedulingQuartz } from './scheduling';
import { SelectEdgesPrimitives, SelectEdgesQuartz } from './select-edges';
import { ToastPrimitives, ToastQuartz } from './toast';
import { TooltipA11yPrimitives, TooltipA11yQuartz } from './tooltip-a11y';
import '../styles.css';

/**
 * `/two-engine.html#<engine>/<scenario>`: one scenario, one engine per page load, each compiled
 * from one template against `@voltui/components` and `@voltui/components/quartz` (the built
 * package, not library source). Its own entry for the same reason as `dialog-reopen.html`: the
 * Angular compatibility project installs no Quartz packages.
 */
const SCENARIOS: Record<string, Record<'ng-primitives' | 'quartz', Type<unknown>>> = {
  anchor: { 'ng-primitives': AnchorPrimitives, quartz: AnchorQuartz },
  arrow: { 'ng-primitives': ArrowPrimitives, quartz: ArrowQuartz },
  'combobox-anchor': { 'ng-primitives': ComboboxAnchorPrimitives, quartz: ComboboxAnchorQuartz },
  'drawer-form': { 'ng-primitives': DrawerFormPrimitives, quartz: DrawerFormQuartz },
  dropdown: { 'ng-primitives': DropdownPrimitives, quartz: DropdownQuartz },
  hardening: { 'ng-primitives': HardeningPrimitives, quartz: HardeningQuartz },
  otp: { 'ng-primitives': OtpPrimitives, quartz: OtpQuartz },
  'overlay-options': { 'ng-primitives': OverlayOptionsPrimitives, quartz: OverlayOptionsQuartz },
  pointer: { 'ng-primitives': PointerPrimitives, quartz: PointerQuartz },
  scheduling: { 'ng-primitives': SchedulingPrimitives, quartz: SchedulingQuartz },
  'select-edges': { 'ng-primitives': SelectEdgesPrimitives, quartz: SelectEdgesQuartz },
  toast: { 'ng-primitives': ToastPrimitives, quartz: ToastQuartz },
  'tooltip-a11y': { 'ng-primitives': TooltipA11yPrimitives, quartz: TooltipA11yQuartz },
};

@Component({
  selector: 'app-two-engine',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgComponentOutlet],
  template: `
    <main class="p-8" [attr.data-engine]="engine">
      @if (fixture) {
        <ng-container [ngComponentOutlet]="fixture" />
      } @else {
        <p>Unknown scenario {{ scenario }}</p>
      }
    </main>
  `,
})
class TwoEngineHost {
  protected readonly engine = location.hash.slice(1).split('/')[0] as 'ng-primitives' | 'quartz';
  // `?…` after the scenario carries per-scenario options (see drawer-form.ts).
  protected readonly scenario = (location.hash.slice(1).split('/')[1] ?? '').split('?')[0];
  protected readonly fixture = SCENARIOS[this.scenario]?.[this.engine] ?? null;
}

bootstrapApplication(TwoEngineHost, {
  providers: [provideZonelessChangeDetection()],
}).catch(error => console.error(error));
