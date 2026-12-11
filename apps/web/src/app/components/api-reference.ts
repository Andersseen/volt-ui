import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { VoltBadge } from 'volt';
import type { ApiDirectiveInfo, ComponentApi } from '../lib/api-reference.generated';
import { injectAppI18n } from '@shared/i18n/i18n';
import { Prose } from '@shared/components/prose';
import { QUARTZ_ENTRY_POINT } from '@shared/lib/backend-support.generated';
import { BackendStore } from '@shared/services/backend-choice';
import { ScrollRegion } from '@shared/components/scroll-region';

/** A row that only one of the two entry points has. */
type Only = 'default' | 'quartz' | null;

interface ApiRow {
  readonly name: string;
  readonly type: string;
  readonly default?: string;
  readonly required?: boolean;
  readonly only: Only;
}

interface ApiTable {
  readonly className: string;
  readonly selector: string | null;
  readonly only: Only;
  readonly inputs: readonly ApiRow[];
  readonly outputs: readonly ApiRow[];
}

const DEFAULT_ENTRY_POINT = '@voltui/components';

const names = (list: readonly { name: string }[] | undefined) =>
  new Set((list ?? []).map(item => item.name));

/**
 * The API tables of a component family, for the headless backend the visitor picked.
 *
 * Both sides are generated from the library source (`pnpm generate:api-reference`): `data` is the
 * default entry point, `data.quartz` the Quartz one. Nothing here is a hand-written list. The
 * table shows the selected entry point's own inputs, types and defaults, marks what only that
 * entry point has, and states next to the tables what the other one lacks, so an ng-primitives
 * only input is never read as a Quartz input.
 */
@Component({
  selector: 'app-api-reference',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ScrollRegion, Prose, VoltBadge],
  host: { '[attr.data-api-backend]': 'shown()' },
  template: `
    <div class="space-y-6">
      <div class="space-y-2 text-sm text-muted-foreground" data-testid="api-backend-note">
        <app-prose [text]="t('ui.api.entryPoint', { entry: entryPoint() })" />
        @if (quartzSelected()) {
          @if (shared()) {
            <p>{{ t('ui.api.sharedNote') }}</p>
          } @else if (!differs()) {
            <p>{{ t('ui.api.sameNote') }}</p>
          }
        }
        @if (missingInQuartz().length > 0) {
          <p data-testid="api-not-in-quartz">
            <span class="font-medium text-foreground">{{ t('ui.api.notInQuartz') }}:</span>
            @for (name of missingInQuartz(); track name; let last = $last) {
              <code class="font-mono text-xs">{{ name }}</code>{{ last ? '' : ', ' }}
            }
          </p>
        }
        @if (onlyInQuartz().length > 0) {
          <p data-testid="api-only-in-quartz">
            <span class="font-medium text-foreground">{{ t('ui.api.onlyInQuartz') }}:</span>
            @for (name of onlyInQuartz(); track name; let last = $last) {
              <code class="font-mono text-xs">{{ name }}</code>{{ last ? '' : ', ' }}
            }
          </p>
        }
      </div>

      @for (directive of tables(); track directive.className) {
        <div class="space-y-3">
          @if (tables().length > 1 || directive.only) {
            <h3 class="flex flex-wrap items-center gap-2 font-mono text-sm text-muted-foreground">
              {{ directive.className }}
              @if (directive.selector) {
                <span class="text-xs">— {{ directive.selector }}</span>
              }
              @if (directive.only; as only) {
                <volt-badge variant="outline" class="font-sans">{{ onlyLabel(only) }}</volt-badge>
              }
            </h3>
          }

          @if (directive.inputs.length > 0) {
            <div
              [appScrollRegion]="directive.className + ' ' + t('ui.api.input')"
              class="rounded-lg border border-border bg-muted/30 overflow-x-auto"
            >
              <table class="w-full text-sm">
                <thead>
                  <tr class="text-left text-muted-foreground border-b border-border">
                    <th class="p-3 font-medium">{{ t('ui.api.input') }}</th>
                    <th class="p-3 font-medium">{{ t('ui.api.type') }}</th>
                    <th class="p-3 font-medium">{{ t('ui.api.default') }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (input of directive.inputs; track input.name) {
                    <tr
                      class="border-b border-border/50 last:border-0"
                      [attr.data-only]="input.only"
                    >
                      <td class="p-3 font-mono text-xs">
                        {{ input.name }}
                        @if (input.required) {
                          <span class="text-destructive">*</span>
                        }
                        @if (!directive.only && input.only; as only) {
                          <volt-badge variant="outline" class="ml-2 font-sans">{{
                            onlyLabel(only)
                          }}</volt-badge>
                        }
                      </td>
                      <td class="p-3 font-mono text-xs text-muted-foreground">{{ input.type }}</td>
                      <td class="p-3 font-mono text-xs text-muted-foreground">
                        {{ input.default ?? '—' }}
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          @if (directive.outputs.length > 0) {
            <div
              [appScrollRegion]="directive.className + ' ' + t('ui.api.output')"
              class="rounded-lg border border-border bg-muted/30 overflow-x-auto"
            >
              <table class="w-full text-sm">
                <thead>
                  <tr class="text-left text-muted-foreground border-b border-border">
                    <th class="p-3 font-medium">{{ t('ui.api.output') }}</th>
                    <th class="p-3 font-medium">{{ t('ui.api.type') }}</th>
                  </tr>
                </thead>
                <tbody>
                  @for (output of directive.outputs; track output.name) {
                    <tr
                      class="border-b border-border/50 last:border-0"
                      [attr.data-only]="output.only"
                    >
                      <td class="p-3 font-mono text-xs">
                        {{ output.name }}
                        @if (!directive.only && output.only; as only) {
                          <volt-badge variant="outline" class="ml-2 font-sans">{{
                            onlyLabel(only)
                          }}</volt-badge>
                        }
                      </td>
                      <td class="p-3 font-mono text-xs text-muted-foreground">{{ output.type }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      @if (data().variants; as variants) {
        <div class="space-y-3">
          <h3 class="font-mono text-sm text-muted-foreground">{{ t('ui.api.variants') }}</h3>
          <div
            [appScrollRegion]="t('ui.api.variants')"
            class="rounded-lg border border-border bg-muted/30 overflow-x-auto"
          >
            <table class="w-full text-sm">
              <thead>
                <tr class="text-left text-muted-foreground border-b border-border">
                  <th class="p-3 font-medium">{{ t('ui.api.prop') }}</th>
                  <th class="p-3 font-medium">{{ t('ui.api.options') }}</th>
                  <th class="p-3 font-medium">{{ t('ui.api.default') }}</th>
                </tr>
              </thead>
              <tbody>
                @for (group of variants; track group.name) {
                  <tr class="border-b border-border/50 last:border-0">
                    <td class="p-3 font-mono text-xs">{{ group.name }}</td>
                    <td class="p-3 font-mono text-xs text-muted-foreground">
                      {{ group.options.join(' | ') }}
                    </td>
                    <td class="p-3 font-mono text-xs text-muted-foreground">
                      {{ group.default ?? '—' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `,
})
export class ApiReference {
  private readonly translations = injectAppI18n();

  protected readonly t = this.translations.t;

  readonly data = input.required<ComponentApi>();

  private readonly backend = inject(BackendStore).backend;
  protected readonly quartzSelected = computed(() => this.backend() === 'quartz');

  /** The Quartz implementation's own directives, when the family has one. */
  private readonly quartzDirectives = computed<readonly ApiDirectiveInfo[] | null>(() => {
    const quartz = this.data().quartz;
    return quartz?.source === 'own' ? quartz.directives : null;
  });

  protected readonly shared = computed(() => this.data().quartz?.source === 'shared');

  /** Which entry point's tables are on screen. A shared family has one API for both. */
  protected readonly shown = computed<'ng-primitives' | 'quartz' | 'shared'>(() => {
    if (this.shared()) return 'shared';
    return this.quartzSelected() && this.quartzDirectives() ? 'quartz' : 'ng-primitives';
  });

  protected readonly entryPoint = computed(() =>
    this.quartzSelected() ? QUARTZ_ENTRY_POINT : DEFAULT_ENTRY_POINT
  );

  protected readonly tables = computed<readonly ApiTable[]>(() => {
    const base = this.data().directives;
    const quartz = this.quartzDirectives();
    if (!quartz) return base.map(directive => this.table(directive, undefined, null));
    const [mine, other, only] =
      this.shown() === 'quartz'
        ? ([quartz, base, 'quartz'] as const)
        : ([base, quartz, 'default'] as const);
    const others = new Map(other.map(directive => [directive.className, directive]));
    return mine.map(directive => this.table(directive, others.get(directive.className), only));
  });

  /** Public names the Quartz entry point does not export, and inputs it does not have. */
  protected readonly missingInQuartz = computed(() => this.difference('default'));
  /** The reverse: what only the Quartz entry point has. */
  protected readonly onlyInQuartz = computed(() => this.difference('quartz'));

  protected readonly differs = computed(
    () => this.missingInQuartz().length > 0 || this.onlyInQuartz().length > 0
  );

  protected onlyLabel(only: Exclude<Only, null>): string {
    return only === 'quartz' ? this.t('ui.api.quartzOnly') : this.t('ui.api.defaultOnly');
  }

  private table(
    directive: ApiDirectiveInfo,
    counterpart: ApiDirectiveInfo | undefined,
    side: Only
  ): ApiTable {
    const compare = side !== null;
    const otherInputs = names(counterpart?.inputs);
    const otherOutputs = names(counterpart?.outputs);
    const missing = compare && !counterpart;
    return {
      className: directive.className,
      selector: directive.selector,
      only: missing ? side : null,
      inputs: directive.inputs.map(row => ({
        ...row,
        only: compare && !missing && !otherInputs.has(row.name) ? side : null,
      })),
      outputs: directive.outputs.map(row => ({
        ...row,
        only: compare && !missing && !otherOutputs.has(row.name) ? side : null,
      })),
    };
  }

  /** `Class`, `selector [input]`, `selector (output)` and exported names one side lacks. */
  private difference(side: 'default' | 'quartz'): string[] {
    const api = this.data();
    const quartz = api.quartz;
    if (quartz?.source !== 'own') return [];
    const [mine, other, exported] =
      side === 'default'
        ? [api.directives, quartz.directives, quartz.omittedExports]
        : [quartz.directives, api.directives, quartz.addedExports];
    const others = new Map(other.map(directive => [directive.className, directive]));
    const found = new Set<string>();
    for (const directive of mine) {
      const counterpart = others.get(directive.className);
      if (!counterpart) {
        found.add(directive.className);
        continue;
      }
      const label = directive.selector ?? directive.className;
      const inputs = names(counterpart.inputs);
      const outputs = names(counterpart.outputs);
      for (const row of directive.inputs) {
        if (!inputs.has(row.name)) found.add(`${label} [${row.name}]`);
      }
      for (const row of directive.outputs) {
        if (!outputs.has(row.name)) found.add(`${label} (${row.name})`);
      }
    }
    for (const name of exported) found.add(name);
    return [...found];
  }
}
