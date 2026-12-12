import type { PlainTranslationKey } from '@shared/i18n/i18n';

export type DemoId = 'button' | 'badge' | 'switch';

/** One component the hero shows as code and as the real thing. */
export interface SourceDemo {
  readonly id: DemoId;
  /** The attribute the visitor can change, and its values (first is the default). */
  readonly attribute: string;
  readonly options: readonly string[];
  /** The label rendered inside the component, also echoed in the code. */
  readonly labelKey: PlainTranslationKey;
  /**
   * The template, with `$value` where the chosen option goes and `$label` for the label. Written as
   * the CLI copy (`ui-*`): the card advertises `volt add` and the file it writes, so the markup is
   * what that file declares, not the package's `volt-*` selector.
   */
  readonly template: string;
}

export const SOURCE_DEMOS: readonly SourceDemo[] = [
  {
    id: 'button',
    attribute: 'variant',
    options: ['solid', 'outline', 'ghost', 'link'],
    labelKey: 'landing.hero.save',
    template: '<ui-button variant="$value">\n  $label\n</ui-button>',
  },
  {
    id: 'badge',
    attribute: 'variant',
    options: ['solid', 'secondary', 'outline', 'success'],
    labelKey: 'landing.hero.live',
    template: '<ui-badge variant="$value">\n  $label\n</ui-badge>',
  },
  {
    id: 'switch',
    attribute: 'checked',
    options: ['true', 'false'],
    labelKey: 'landing.hero.autoSync',
    template: '<ui-switch\n  [checked]="$value"\n  aria-label="$label" />',
  },
];

/** The template split around the chosen value, so the value alone can be highlighted. */
export function codeParts(
  demo: SourceDemo,
  value: string,
  label: string
): [string, string, string] {
  const filled = demo.template.replace('$label', label);
  const [before, after] = filled.split('$value');
  return [before, value, after ?? ''];
}
