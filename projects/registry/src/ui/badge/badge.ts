import { Directive, computed, input } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export const badgeVariants = cva(
  'cn-badge group/badge inline-flex w-fit shrink-0 items-center justify-center overflow-hidden whitespace-nowrap focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none',
  {
    variants: {
      variant: {
        default: 'cn-badge-variant-default',
        secondary: 'cn-badge-variant-secondary',
        destructive:
          'cn-badge-variant-destructive',
        outline:
          'cn-badge-variant-outline',
        ghost: 'cn-badge-variant-ghost',
        link: 'cn-badge-variant-link',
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
