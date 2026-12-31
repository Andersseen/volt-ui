import { cva, type VariantProps } from 'class-variance-authority';

export const toastVariants = cva(
  'pointer-events-auto relative flex w-full max-w-sm items-center justify-between gap-panel overflow-hidden rounded-md border-(length:--border-width) p-panel shadow-lg',
  {
    variants: {
      // The tint lies on an opaque background: a toast floats over the page, whose text must not show through.
      variant: {
        default: 'border-input bg-background text-foreground',
        success:
          'border-success/40 bg-background bg-linear-to-r from-success/10 to-success/10 text-foreground',
        error:
          'border-error/40 bg-background bg-linear-to-r from-error/10 to-error/10 text-foreground',
        warning:
          'border-warning/40 bg-background bg-linear-to-r from-warning/10 to-warning/10 text-foreground',
        info: 'border-info/40 bg-background bg-linear-to-r from-info/10 to-info/10 text-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export type ToastVariants = VariantProps<typeof toastVariants>;
