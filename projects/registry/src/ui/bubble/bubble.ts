import { Directive, computed, input } from '@angular/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { cn } from '@/lib/utils';

export type BubbleVariant =
  | 'default'
  | 'secondary'
  | 'muted'
  | 'tinted'
  | 'outline'
  | 'ghost'
  | 'destructive';
export type BubbleAlign = 'start' | 'end';

@Directive({
  selector: '[t0BubbleGroup]',
  host: { 'data-slot': 'bubble-group', '[class]': 'classes()' },
})
export class BubbleGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => cn('flex min-w-0 flex-col gap-2', this.userClass()));
}

@Directive({
  selector: '[t0Bubble]',
  host: {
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
    cn(
      'group/bubble relative flex w-fit max-w-[80%] min-w-0 flex-col gap-1 group-data-[align=end]/message:self-end data-[align=end]:self-end data-[variant=ghost]:max-w-full data-[variant=ghost]:border-none',
      this.userClass(),
    ),
  );
}

// The colors of a variant sit here, keyed on the `data-variant` of the Bubble around the content.
@Directive({
  selector: '[t0BubbleContent]',
  host: { 'data-slot': 'bubble-content', '[class]': 'classes()' },
})
export class BubbleContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    cn(
      'w-fit max-w-full min-w-0 overflow-hidden rounded-xl border border-transparent px-3 py-2 text-sm leading-relaxed wrap-break-word group-data-[align=end]/bubble:self-end [button]:text-left [button,a]:transition-colors [button,a]:duration-motion-effects [button,a]:ease-motion-effects [button,a]:outline-none [button,a]:focus-visible:border-ring [button,a]:focus-visible:ring-3 [button,a]:focus-visible:ring-ring/50',
      'group-data-[variant=default]/bubble:bg-primary group-data-[variant=default]/bubble:text-primary-foreground group-data-[variant=default]/bubble:[button,a]:hover:bg-primary/80',
      'group-data-[variant=secondary]/bubble:bg-secondary group-data-[variant=secondary]/bubble:text-secondary-foreground group-data-[variant=secondary]/bubble:[button,a]:hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)]',
      'group-data-[variant=muted]/bubble:bg-muted group-data-[variant=muted]/bubble:[button,a]:hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)]',
      'group-data-[variant=tinted]/bubble:bg-[color-mix(in_oklab,var(--primary)_12%,var(--background))] group-data-[variant=tinted]/bubble:text-foreground group-data-[variant=tinted]/bubble:[button,a]:hover:bg-[color-mix(in_oklab,var(--primary)_20%,var(--background))] dark:group-data-[variant=tinted]/bubble:bg-[color-mix(in_oklab,var(--primary)_25%,var(--background))] dark:group-data-[variant=tinted]/bubble:[button,a]:hover:bg-[color-mix(in_oklab,var(--primary)_32%,var(--background))]',
      'group-data-[variant=outline]/bubble:border-border group-data-[variant=outline]/bubble:bg-background group-data-[variant=outline]/bubble:[button,a]:hover:bg-muted group-data-[variant=outline]/bubble:[button,a]:hover:text-foreground dark:group-data-[variant=outline]/bubble:[button,a]:hover:bg-input/30',
      'group-data-[variant=ghost]/bubble:rounded-none group-data-[variant=ghost]/bubble:bg-transparent group-data-[variant=ghost]/bubble:p-0 group-data-[variant=ghost]/bubble:[button,a]:hover:bg-muted group-data-[variant=ghost]/bubble:[button,a]:hover:text-foreground dark:group-data-[variant=ghost]/bubble:[button,a]:hover:bg-muted/50',
      'group-data-[variant=destructive]/bubble:bg-destructive/10 group-data-[variant=destructive]/bubble:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] group-data-[variant=destructive]/bubble:[button,a]:hover:bg-destructive/20 dark:group-data-[variant=destructive]/bubble:bg-destructive/20 dark:group-data-[variant=destructive]/bubble:[button,a]:hover:bg-destructive/25',
      this.userClass(),
    ),
  );
}

export const bubbleReactionsVariants = cva(
  'absolute z-10 flex w-fit shrink-0 items-center justify-center gap-1 rounded-full bg-muted px-1.5 py-0.5 text-sm ring-3 ring-card has-[button]:p-0',
  {
    variants: {
      side: { top: 'top-0 -translate-y-3/4', bottom: 'bottom-0 translate-y-3/4' },
      align: { start: 'left-3', end: 'right-3' },
    },
    defaultVariants: { side: 'bottom', align: 'end' },
  },
);

export type BubbleReactionsVariants = VariantProps<typeof bubbleReactionsVariants>;
export type BubbleReactionsSide = NonNullable<BubbleReactionsVariants['side']>;

@Directive({
  selector: '[t0BubbleReactions]',
  host: {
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
    cn(bubbleReactionsVariants({ side: this.side(), align: this.align() }), this.userClass()),
  );
}
