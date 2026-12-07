import { Directive, computed, input } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export const badgeVariants = cva(
  'group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-colors duration-motion-effects ease-motion-effects focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground [a]:hover:bg-primary/80',
        secondary: 'bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80',
        destructive:
          'bg-destructive/10 text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20',
        outline:
          'border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground',
        ghost: 'hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50',
        link: 'text-[color:color-mix(in_oklab,var(--primary),var(--foreground)_50%)] underline-offset-4 hover:underline',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export type BadgeVariants = VariantProps<typeof badgeVariants>;
export type BadgeVariant = NonNullable<BadgeVariants['variant']>;

@Directive({
  selector: 'span[t0Badge]',
  host: { 'data-slot': 'badge', '[attr.data-variant]': 'variant()', '[class]': 'classes()' },
})
export class Badge {
  readonly variant = input<BadgeVariant>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(badgeVariants({ variant: this.variant() }), this.userClass()),
  );
}

// A badge that links somewhere is a ui-sdk Button, so an agent can find and press it. ui-sdk sets
// `data-slot="button"` on its element, and that wins over a slot written here.
@Directive({
  selector: 'a[t0BadgeLink]',
  host: { '[attr.data-variant]': 'variant()', '[class]': 'classes()' },
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
})
export class BadgeLink {
  readonly variant = input<BadgeVariant>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(badgeVariants({ variant: this.variant() }), this.userClass()),
  );
}
