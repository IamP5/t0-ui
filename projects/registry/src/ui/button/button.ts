import { Directive, InjectionToken, computed, inject, input } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export const buttonVariants = cva(
  "group/button motion-press inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 data-disabled:pointer-events-none data-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-pending:cursor-progress data-pending:**:data-[show=idle]:hidden not-data-pending:**:data-[show=pending]:hidden [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/80',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground',
        outline:
          'border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50',
        ghost:
          'hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50',
        destructive:
          'bg-destructive/10 text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/25 dark:focus-visible:ring-destructive/40',
        link: 'text-[color:color-mix(in_oklab,var(--primary),var(--foreground)_50%)] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: 'h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2',
        icon: 'size-8',
        'icon-xs':
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        'icon-sm': 'size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg',
        'icon-lg': 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;
export type ButtonVariant = NonNullable<ButtonVariants['variant']>;
export type ButtonSize = NonNullable<ButtonVariants['size']>;

export const BUTTON_DEFAULT_VARIANT = new InjectionToken<ButtonVariant>('BUTTON_DEFAULT_VARIANT');

// Button looks without Button behavior, for triggers and closes that already carry their own
// ui-sdk part: one element can't hold two. With no `variant` and no default, the host stays unstyled.
@Directive({
  host: {
    '[class]': 'classes()',
    '[attr.data-variant]': 'resolvedVariant()',
    '[attr.data-size]': 'resolvedSize()',
  },
})
export class ButtonStyle {
  readonly variant = input<ButtonVariant>();
  readonly size = input<ButtonSize>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #defaultVariant = inject(BUTTON_DEFAULT_VARIANT, { optional: true }) ?? undefined;

  protected readonly resolvedVariant = computed(() => this.variant() ?? this.#defaultVariant);
  protected readonly resolvedSize = computed(() =>
    this.resolvedVariant() ? (this.size() ?? 'default') : undefined,
  );
  protected readonly classes = computed(() => {
    const variant = this.resolvedVariant();
    return override(variant && buttonVariants({ variant, size: this.resolvedSize() }), this.userClass());
  });
}

@Directive({
  selector: 'button[t0Button], a[t0Button]',
  exportAs: 't0Button',
  providers: [{ provide: BUTTON_DEFAULT_VARIANT, useValue: 'default' }],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
})
export class Button {
  readonly state = inject(ButtonPrimitive).state;
}
