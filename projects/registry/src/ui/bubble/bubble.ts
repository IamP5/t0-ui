import { Directive, computed, input } from '@angular/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { cn, override } from '@/lib/utils';

export type BubbleAlign = 'start' | 'end';

@Directive({
  selector: '[t0BubbleGroup]',
  host: { 'data-slot': 'bubble-group', '[class]': 'classes()' },
})
export class BubbleGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-bubble-group flex min-w-0 flex-col', this.userClass()));
}

// Each variant colors the BubbleContent from here, by its `data-slot`, as shadcn does.
export const bubbleVariants = cva(
  'cn-bubble group/bubble relative flex w-fit min-w-0 flex-col',
  {
    variants: {
      variant: {
        default:
          'cn-bubble-variant-default',
        secondary:
          'cn-bubble-variant-secondary',
        muted:
          'cn-bubble-variant-muted',
        tinted:
          'cn-bubble-variant-tinted',
        outline:
          'cn-bubble-variant-outline',
        ghost:
          'cn-bubble-variant-ghost',
        destructive:
          'cn-bubble-variant-destructive',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export type BubbleVariants = VariantProps<typeof bubbleVariants>;
export type BubbleVariant = NonNullable<BubbleVariants['variant']>;

@Directive({
  selector: '[t0Bubble]',
  host: {
    '[attr.align]': 'null',
    'data-slot': 'bubble',
    '[attr.data-variant]': 'variant()',
    '[attr.data-align]': 'align()',
    '[class]': 'classes()',
  },
})
export class Bubble {
  readonly variant = input<BubbleVariant>('default');
  readonly align = input<BubbleAlign>('start');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(bubbleVariants({ variant: this.variant() }), this.userClass()),
  );
}

// A content that is also a ui-sdk Button has `data-slot="button"`, so the Bubble's classes do not
// reach it. The `data-[slot=button]:` classes give that content the colors of its variant.
@Directive({
  selector: '[t0BubbleContent]',
  host: { 'data-slot': 'bubble-content', '[class]': 'classes()' },
})
export class BubbleContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-bubble-content w-fit max-w-full min-w-0 overflow-hidden wrap-break-word [button]:text-start [button,a]:transition-colors [button,a]:duration-motion-effects [button,a]:ease-motion-effects',
        'group-data-[variant=default]/bubble:data-[slot=button]:bg-primary group-data-[variant=default]/bubble:data-[slot=button]:text-primary-foreground group-data-[variant=default]/bubble:data-[slot=button]:hover:bg-primary/80',
        'group-data-[variant=secondary]/bubble:data-[slot=button]:bg-secondary group-data-[variant=secondary]/bubble:data-[slot=button]:text-secondary-foreground group-data-[variant=secondary]/bubble:data-[slot=button]:hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]',
        'group-data-[variant=muted]/bubble:data-[slot=button]:bg-muted group-data-[variant=muted]/bubble:data-[slot=button]:hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)]',
        'group-data-[variant=tinted]/bubble:data-[slot=button]:bg-[oklch(from_var(--primary)_0.93_calc(c*0.4)_h)] group-data-[variant=tinted]/bubble:data-[slot=button]:text-foreground dark:group-data-[variant=tinted]/bubble:data-[slot=button]:bg-[oklch(from_var(--primary)_0.3_calc(c*0.4)_h)] group-data-[variant=tinted]/bubble:data-[slot=button]:hover:bg-[oklch(from_var(--primary)_0.88_calc(c*0.5)_h)] dark:group-data-[variant=tinted]/bubble:data-[slot=button]:hover:bg-[oklch(from_var(--primary)_0.35_calc(c*0.5)_h)]',
        'group-data-[variant=outline]/bubble:data-[slot=button]:border-border group-data-[variant=outline]/bubble:data-[slot=button]:bg-background group-data-[variant=outline]/bubble:data-[slot=button]:hover:bg-muted group-data-[variant=outline]/bubble:data-[slot=button]:hover:text-foreground dark:group-data-[variant=outline]/bubble:data-[slot=button]:hover:bg-input/30',
        'group-data-[variant=ghost]/bubble:data-[slot=button]:rounded-none group-data-[variant=ghost]/bubble:data-[slot=button]:bg-transparent group-data-[variant=ghost]/bubble:data-[slot=button]:p-0 group-data-[variant=ghost]/bubble:data-[slot=button]:hover:bg-muted group-data-[variant=ghost]/bubble:data-[slot=button]:hover:text-foreground dark:group-data-[variant=ghost]/bubble:data-[slot=button]:hover:bg-muted/50',
        'group-data-[variant=destructive]/bubble:data-[slot=button]:bg-destructive/10 group-data-[variant=destructive]/bubble:data-[slot=button]:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] dark:group-data-[variant=destructive]/bubble:data-[slot=button]:bg-destructive/20 group-data-[variant=destructive]/bubble:data-[slot=button]:hover:bg-destructive/20 dark:group-data-[variant=destructive]/bubble:data-[slot=button]:hover:bg-destructive/25',
      ),
      this.userClass(),
    ),
  );
}

export const bubbleReactionsVariants = cva(
  'cn-bubble-reactions absolute z-10 flex w-fit items-center justify-center',
  {
    variants: {
      side: { top: 'cn-bubble-reactions-side-top', bottom: 'cn-bubble-reactions-side-bottom' },
      align: { start: 'cn-bubble-reactions-align-start', end: 'cn-bubble-reactions-align-end' },
    },
    defaultVariants: { side: 'bottom', align: 'end' },
  },
);

export type BubbleReactionsVariants = VariantProps<typeof bubbleReactionsVariants>;
export type BubbleReactionsSide = NonNullable<BubbleReactionsVariants['side']>;

@Directive({
  selector: '[t0BubbleReactions]',
  host: {
    '[attr.align]': 'null',
    'data-slot': 'bubble-reactions',
    '[attr.data-align]': 'align()',
    '[attr.data-side]': 'side()',
    '[class]': 'classes()',
  },
})
export class BubbleReactions {
  readonly side = input<BubbleReactionsSide>('bottom');
  readonly align = input<BubbleAlign>('end');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(bubbleReactionsVariants({ side: this.side(), align: this.align() }), this.userClass()),
  );
}
