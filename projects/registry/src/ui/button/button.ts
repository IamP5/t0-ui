import { Directive, InjectionToken, computed, inject, input } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export const buttonVariants = cva(
  'cn-button group/button motion-press inline-flex shrink-0 items-center justify-center whitespace-nowrap outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-pending:cursor-progress data-pending:**:data-[show=idle]:not-[.motion-swap>*]:hidden data-pending:**:data-[show=idle]:motion-swap-out not-data-pending:**:data-[show=pending]:not-[.motion-swap>*]:hidden not-data-pending:**:data-[show=pending]:motion-swap-out [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'cn-button-variant-default',
        secondary:
          'cn-button-variant-secondary',
        outline:
          'cn-button-variant-outline',
        ghost:
          'cn-button-variant-ghost',
        destructive:
          'cn-button-variant-destructive',
        link: 'cn-button-variant-link',
      },
      size: {
        default: 'cn-button-size-default',
        xs: 'cn-button-size-xs',
        sm: 'cn-button-size-sm',
        lg: 'cn-button-size-lg',
        icon: 'cn-button-size-icon',
        'icon-xs':
          'cn-button-size-icon-xs',
        'icon-sm': 'cn-button-size-icon-sm',
        'icon-lg': 'cn-button-size-icon-lg',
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
