import { Directive, computed, inject, input } from '@angular/core';
import { Toggle as TogglePrimitive } from '@ui-sdk/angular/toggle';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export const toggleVariants = cva(
  'cn-toggle group/toggle inline-flex items-center justify-center whitespace-nowrap outline-none hover:bg-muted focus-visible:ring-[3px] data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'cn-toggle-variant-default',
        outline: 'cn-toggle-variant-outline',
      },
      size: {
        default: 'cn-toggle-size-default',
        sm: 'cn-toggle-size-sm',
        lg: 'cn-toggle-size-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export type ToggleVariants = VariantProps<typeof toggleVariants>;
export type ToggleVariant = NonNullable<ToggleVariants['variant']>;
export type ToggleSize = NonNullable<ToggleVariants['size']>;

@Directive({
  selector: 'button[t0Toggle]',
  exportAs: 't0Toggle',
  hostDirectives: [
    {
      directive: TogglePrimitive,
      inputs: ['pressed', 'defaultPressed', 'value', 'disabled', 'focusableWhenDisabled', 'controller', 'debug'],
      outputs: ['pressedChange', 'beforePressedChange'],
    },
  ],
  host: { '[class]': 'classes()' },
})
export class Toggle {
  readonly variant = input<ToggleVariant>('default');
  readonly size = input<ToggleSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TogglePrimitive).state;

  protected readonly classes = computed(() =>
    override(toggleVariants({ variant: this.variant(), size: this.size() }), this.userClass()),
  );
}
