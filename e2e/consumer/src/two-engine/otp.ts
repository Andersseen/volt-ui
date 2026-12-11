import { ChangeDetectionStrategy, Component, type Type } from '@angular/core';
import * as primitives from '@voltui/components';
import * as quartz from '@voltui/components/quartz';

/**
 * Every way a consumer names a `volt-input-otp`: the attribute, the `ariaLabel` input, both at
 * once, `aria-labelledby`, a `<label for>` reaching the forwarded `id`, and nothing. The browser's
 * accessibility tree must show one text field per OTP with the expected name, and the host must
 * not keep a copy of the naming attributes (the audit finding of Plan 14).
 */
const TEMPLATE = `
  <section class="grid gap-6">
    <div data-testid="otp-attr"><volt-input-otp aria-label="Code" [length]="4" /></div>
    <div data-testid="otp-input"><volt-input-otp ariaLabel="Verification code" [length]="4" /></div>
    <div data-testid="otp-both"><volt-input-otp ariaLabel="First" aria-label="Second" [length]="4" /></div>
    <div data-testid="otp-labelledby">
      <span id="otp-heading">Sign-in code</span>
      <volt-input-otp aria-label="Ignored" aria-labelledby="otp-heading" [length]="4" />
    </div>
    <div data-testid="otp-for">
      <label for="otp-field">Recovery code</label>
      <volt-input-otp id="otp-field" [length]="4" />
    </div>
    <div data-testid="otp-default"><volt-input-otp [length]="4" /></div>
  </section>
`;

function fixture(selector: string, otp: Type<unknown>): Type<unknown> {
  @Component({
    selector,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [otp],
    template: TEMPLATE,
  })
  class Fixture {}
  return Fixture;
}

export const OtpPrimitives = fixture('app-otp-primitives', primitives.VoltInputOtp);
export const OtpQuartz = fixture('app-otp-quartz', quartz.VoltInputOtp);
