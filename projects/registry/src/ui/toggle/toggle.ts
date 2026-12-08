import { Directive, computed, inject, input } from '@angular/core';
import { Toggle as TogglePrimitive } from '@ui-sdk/angular/toggle';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export const toggleVariants = cva(
  "group/toggle motion-press inline-flex items-center justify-center gap-1 rounded-lg text-sm font-medium whitespace-nowrap outline-none hover:bg-muted hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-disabled:pointer-events-none data-disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-pressed:bg-muted data-pressed:bg-muted [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-transparent',
        outline: 'border border-input bg-transparent hover:bg-muted',
      },
      size: {
        default: 'h-8 min-w-8 px-2.5 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2',
        sm: "h-7 min-w-7 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] has-data-[icon=inline-end]:pe-1.5 has-data-[icon=inline-start]:ps-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: 'h-9 min-w-9 px-2.5 has-data-[icon=inline-end]:pe-2 has-data-[icon=inline-start]:ps-2',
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
