import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-[12px] text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-orange)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--brand-orange)] text-white hover:bg-[var(--brand-orange-strong)] shadow-[var(--shadow-sm)]',
        secondary:
          'bg-[var(--brand-orange-soft)] text-[var(--brand-orange-text)] hover:bg-[#FFE6D2] dark:hover:bg-[rgba(255,122,26,0.22)]',
        outline:
          'border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-muted)]',
        ghost:
          'text-[var(--text)] hover:bg-[var(--brand-orange-soft)] hover:text-[var(--brand-orange-text)]',
        destructive:
          'bg-[#DC2626] text-white hover:bg-[#B91C1C]',
      },
      size: {
        default: 'min-h-[42px] px-5 py-2.5',
        sm: 'min-h-[36px] px-3.5 py-1.5 text-xs',
        lg: 'min-h-[48px] px-7 py-3 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
