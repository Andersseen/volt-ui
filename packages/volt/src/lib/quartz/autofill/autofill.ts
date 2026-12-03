import { Directive, inject } from '@angular/core';
import { AutofillDirective } from '@quartz-headless/primitives';
import { addVoltStyle } from '../../volt-styles';

/*
 * Browsers do not announce autofill. Quartz (like the Angular CDK) observes a CSS animation that
 * the `:-webkit-autofill` pseudo-class starts, so the rule has to exist in the document: Quartz
 * leaves it to the application, Volt adds it once, scoped to the `data-volt-autofill` marker below.
 * The detection is best-effort and depends on the browser's autofill implementation.
 */
const AUTOFILL_STYLE = `
@keyframes qz-autofill-start { }
@keyframes qz-autofill-cancel { }
[data-volt-autofill]:-webkit-autofill { animation: qz-autofill-start 0s 1ms; }
[data-volt-autofill]:not(:-webkit-autofill) { animation: qz-autofill-cancel 0s 1ms; }
`;

/**
 * Quartz-entry `voltAutofill`: same selector and `autofillChange` output as the ng-primitives one.
 * `data-autofill` is present while the browser has autofilled the control. Unlike ng-primitives,
 * which also reports the initial `false`, Quartz emits only on a real transition.
 */
@Directive({
  selector: '[voltAutofill]',
  hostDirectives: [
    {
      directive: AutofillDirective,
      outputs: ['autofilledChange: autofillChange'],
    },
  ],
  host: {
    'data-volt-autofill': '',
    '[attr.data-autofill]': 'quartz.autofilled() ? "" : null',
  },
})
export class VoltAutofill {
  protected readonly quartz = inject(AutofillDirective, { self: true });

  constructor() {
    addVoltStyle('volt-autofill-detection', AUTOFILL_STYLE);
  }
}
