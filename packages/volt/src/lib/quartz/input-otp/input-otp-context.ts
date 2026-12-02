import { InjectionToken, type Signal } from '@angular/core';

/**
 * What `volt-input-otp` shows its slots. The slots read it instead of taking inputs, so
 * `volt-input-otp-slot` keeps the public inputs of the default entry (`class`) and registers by
 * render order, as the ng-primitives slot does.
 */
export interface VoltInputOtpContext {
  readonly value: Signal<string>;
  readonly length: Signal<number>;
  readonly placeholder: Signal<string>;
  readonly focused: Signal<boolean>;
  readonly activeSlot: Signal<number>;
  readonly isDisabled: Signal<boolean>;
  register(slot: object): void;
  unregister(slot: object): void;
  indexOf(slot: object): number;
  focusAt(position: number): void;
}

export const VOLT_INPUT_OTP_CONTEXT = new InjectionToken<VoltInputOtpContext>(
  'VOLT_INPUT_OTP_CONTEXT'
);
