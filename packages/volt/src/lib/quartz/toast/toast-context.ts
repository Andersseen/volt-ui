import { InjectionToken } from '@angular/core';
import type { VoltToastConfig } from '../../components/toast/toast-types';

/** What `volt-toast` and `volt-toast-close` know about the notification they are rendered in. */
export interface VoltToastContext {
  readonly id: string;
  dismiss(): void;
}

export const VOLT_TOAST_CONTEXT = new InjectionToken<VoltToastContext>('VOLT_TOAST_CONTEXT');

/** Same defaults as the ng-primitives backend, so the two entry points look alike unconfigured. */
export const DEFAULT_VOLT_TOAST_CONFIG: VoltToastConfig = {
  placement: 'top-end',
  duration: 3000,
  maxToasts: 3,
  gap: 14,
  offsetTop: 24,
  offsetBottom: 24,
  offsetLeft: 24,
  offsetRight: 24,
  zIndex: 9999999,
};

export const VOLT_TOAST_CONFIG = new InjectionToken<VoltToastConfig>('VOLT_TOAST_CONFIG');
