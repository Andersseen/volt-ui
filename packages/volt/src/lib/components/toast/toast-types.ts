/*
 * The engine-free surface of the toast service: option and result types the ng-primitives and the
 * Quartz backends share, so a consumer's code compiles unchanged against either entry point.
 */

export type VoltToastVariant = 'default' | 'success' | 'error' | 'warning' | 'info';

export type VoltToastPlacement =
  'top-start' | 'top-center' | 'top-end' | 'bottom-start' | 'bottom-center' | 'bottom-end';

export interface VoltToastOptions {
  title?: string;
  description?: string;
  /** `error` is announced with `role="alert"`; every other variant through the container's polite `role="status"` live region. */
  variant?: VoltToastVariant;
  /** Milliseconds before the toast hides itself. Defaults to the configured duration. */
  duration?: number;
  placement?: VoltToastPlacement;
  /** Shows the close button (and, with the ng-primitives backend, allows swipe-to-dismiss). Defaults to `true`. */
  dismissible?: boolean;
  /** Classes for the toast, merged over the variant with `cn()`. */
  class?: string;
}

/** Options for a toast whose content you render yourself with `showTemplate()`. */
export type VoltToastTemplateOptions = Pick<VoltToastOptions, 'duration' | 'placement'>;

export interface VoltToastRef {
  dismiss(): Promise<void>;
}

export interface VoltToastConfig {
  placement: VoltToastPlacement;
  duration: number;
  /** How many toasts are visible at once per placement. */
  maxToasts: number;
  gap: number;
  offsetTop: number;
  offsetBottom: number;
  offsetLeft: number;
  offsetRight: number;
  zIndex: number;
}
