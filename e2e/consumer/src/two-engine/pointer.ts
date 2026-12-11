import { ChangeDetectionStrategy, Component, signal, type Type } from '@angular/core';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

/**
 * Pointer cancellation (WCAG 2.5.2) on the selection controls: a press that slides off before release
 * must not commit anything. Every control counts its change events into `data-*` on `#pointer-state`,
 * so a test can assert exact numbers, not just the final value.
 *
 * Tabs appear three times: automatic activation (the default), manual activation, and a tabset nested
 * in a panel of another, which must stay independent.
 */
const TEMPLATE = `
  <div id="pointer-state"
    [attr.data-tabs]="tabs()" [attr.data-tabs-changes]="tabsChanges()"
    [attr.data-manual]="manual()" [attr.data-manual-changes]="manualChanges()"
    [attr.data-inner]="inner()" [attr.data-inner-changes]="innerChanges()"
    [attr.data-group]="group().join(',')" [attr.data-group-changes]="groupChanges()"
    [attr.data-radio]="radio()" [attr.data-radio-changes]="radioChanges()"
    [attr.data-check]="check()" [attr.data-check-changes]="checkChanges()"
    [attr.data-switch]="toggle()" [attr.data-switch-changes]="switchChanges()"
    [attr.data-button-clicks]="clicks()"></div>

  <section class="grid gap-6">
    <volt-tabs data-testid="auto" [value]="tabs()" (valueChange)="tabs.set($event!); tabsChanges.set(tabsChanges() + 1)">
      <volt-tabs-list aria-label="Automatic">
        <volt-tabs-trigger value="one">One</volt-tabs-trigger>
        <volt-tabs-trigger value="two">Two</volt-tabs-trigger>
        <volt-tabs-trigger value="three">Three</volt-tabs-trigger>
      </volt-tabs-list>
      <volt-tabs-content value="one">
        Panel one
        <volt-tabs data-testid="inner" [value]="inner()" (valueChange)="inner.set($event!); innerChanges.set(innerChanges() + 1)">
          <volt-tabs-list aria-label="Nested">
            <volt-tabs-trigger value="a">Inner A</volt-tabs-trigger>
            <volt-tabs-trigger value="b">Inner B</volt-tabs-trigger>
          </volt-tabs-list>
          <volt-tabs-content value="a">Inner panel A</volt-tabs-content>
          <volt-tabs-content value="b">Inner panel B</volt-tabs-content>
        </volt-tabs>
      </volt-tabs-content>
      <volt-tabs-content value="two">Panel two</volt-tabs-content>
      <volt-tabs-content value="three">Panel three</volt-tabs-content>
    </volt-tabs>

    <volt-tabs data-testid="manual" [activateOnFocus]="false" [value]="manual()" (valueChange)="manual.set($event!); manualChanges.set(manualChanges() + 1)">
      <volt-tabs-list aria-label="Manual">
        <volt-tabs-trigger value="x">Manual X</volt-tabs-trigger>
        <volt-tabs-trigger value="y">Manual Y</volt-tabs-trigger>
      </volt-tabs-list>
      <volt-tabs-content value="x">Manual panel X</volt-tabs-content>
      <volt-tabs-content value="y">Manual panel Y</volt-tabs-content>
    </volt-tabs>

    <volt-toggle-group type="single" aria-label="Align" [value]="group()" (valueChange)="group.set($event); groupChanges.set(groupChanges() + 1)">
      <volt-toggle-group-item value="left">Left</volt-toggle-group-item>
      <volt-toggle-group-item value="right">Right</volt-toggle-group-item>
    </volt-toggle-group>

    <volt-radio-group aria-label="Plan" orientation="horizontal" [value]="radio()" (valueChange)="radio.set($event); radioChanges.set(radioChanges() + 1)">
      <volt-radio-item value="free">Free</volt-radio-item>
      <volt-radio-item value="pro">Pro</volt-radio-item>
    </volt-radio-group>

    <div class="flex gap-6">
      <volt-checkbox aria-label="Agree" [checked]="check()" (checkedChange)="check.set($event); checkChanges.set(checkChanges() + 1)" />
      <volt-switch aria-label="Wi-Fi" [checked]="toggle()" (checkedChange)="toggle.set($event); switchChanges.set(switchChanges() + 1)" />
      <button voltButton type="button" (click)="clicks.set(clicks() + 1)">Count</button>
    </div>
    <p data-testid="away" class="p-8">Somewhere else</p>
  </section>
`;

type Engine = Pick<
  typeof primitives,
  | 'VoltTabs'
  | 'VoltTabsList'
  | 'VoltTabsTrigger'
  | 'VoltTabsContent'
  | 'VoltToggleGroup'
  | 'VoltToggleGroupItem'
  | 'VoltRadioGroup'
  | 'VoltRadioItem'
  | 'VoltCheckbox'
  | 'VoltSwitch'
  | 'VoltNativeButton'
>;

function fixture(selector: string, engine: Engine): Type<unknown> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
      engine.VoltTabs,
      engine.VoltTabsList,
      engine.VoltTabsTrigger,
      engine.VoltTabsContent,
      engine.VoltToggleGroup,
      engine.VoltToggleGroupItem,
      engine.VoltRadioGroup,
      engine.VoltRadioItem,
      engine.VoltCheckbox,
      engine.VoltSwitch,
      engine.VoltNativeButton,
    ],
    template: TEMPLATE,
  })
  class Fixture {
    protected readonly tabs = signal('one');
    protected readonly tabsChanges = signal(0);
    protected readonly manual = signal('x');
    protected readonly manualChanges = signal(0);
    protected readonly inner = signal('a');
    protected readonly innerChanges = signal(0);
    protected readonly group = signal<string[]>(['left']);
    protected readonly groupChanges = signal(0);
    protected readonly radio = signal<string | null>('free');
    protected readonly radioChanges = signal(0);
    protected readonly check = signal(false);
    protected readonly checkChanges = signal(0);
    protected readonly toggle = signal(false);
    protected readonly switchChanges = signal(0);
    protected readonly clicks = signal(0);
  }
  return Fixture;
}

export const PointerPrimitives = fixture('app-pointer-primitives', primitives);
export const PointerQuartz = fixture('app-pointer-quartz', quartz as unknown as Engine);
