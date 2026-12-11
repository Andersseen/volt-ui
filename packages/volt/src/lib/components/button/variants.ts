import { cva, type VariantProps } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 text-center leading-tight border-(length:--volt-control-border-width) border-transparent font-medium transition-all motion-reduce:transition-none focus-visible:outline-hidden focus-visible:ring-(length:--ring-width) focus-visible:ring-ring focus-visible:ring-offset-(length:--ring-offset-width) data-[disabled]:pointer-events-none data-[disabled]:opacity-50 aria-disabled:opacity-50 aria-disabled:cursor-not-allowed cursor-pointer select-none',
  {
    variants: {
      variant: {
        solid:
          'border-(color:--volt-control-solid-border) bg-primary text-primary-foreground shadow-sm data-[hover]:bg-primary-hover data-[press]:scale-(--volt-press-scale) data-[press]:translate-x-(--volt-press-x) data-[press]:translate-y-(--volt-press-y) data-[press]:shadow-none',
        destructive:
          'border-(color:--volt-control-solid-border) bg-destructive text-destructive-foreground shadow-sm data-[hover]:bg-destructive-hover data-[press]:scale-(--volt-press-scale) data-[press]:translate-x-(--volt-press-x) data-[press]:translate-y-(--volt-press-y) data-[press]:shadow-none',
        outline:
          'border-input bg-background shadow-sm data-[hover]:bg-accent data-[hover]:text-accent-foreground data-[press]:scale-(--volt-press-scale) data-[press]:translate-x-(--volt-press-x) data-[press]:translate-y-(--volt-press-y) data-[press]:shadow-none',
        // `bg-transparent` is explicit so the variant does not depend on Tailwind's preflight:
        // without it a native <button> keeps the browser's grey `buttonface` background.
        ghost: 'bg-transparent data-[hover]:bg-accent data-[hover]:text-accent-foreground',
        link: 'bg-transparent text-primary underline-offset-4 data-[hover]:underline',
      },
      size: {
        // A label longer than the space wraps (translations, narrow containers, zoom) instead of
        // overflowing the page. Two tight lines fit the control height in every engine; `min-h-fit`
        // grows the box beyond that where supported (not Firefox). One line is unchanged, and a
        // consumer `h-*` still replaces the height.
        sm: 'h-control-sm min-h-fit rounded-md px-inset-sm text-xs',
        md: 'h-control-md min-h-fit rounded-md px-inset-md text-sm',
        lg: 'h-control-lg min-h-fit rounded-md px-inset-lg text-base',
        icon: 'h-control-dense w-control-dense rounded-md',
      },
    },
    defaultVariants: {
      variant: 'solid',
      size: 'md',
    },
  }
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;
