import { Directive, computed, input } from '@angular/core';
import { Separator as SeparatorPrimitive } from '@ui-sdk/angular/separator';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { cn, override } from '@/lib/utils';

// The class list of `t0Separator`, which keeps its own inside the part. The spec fails when this
// copy drifts from the part it copies.
const SEPARATOR_CLASSES =
  'shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch';

// ui-sdk renders a popup in place, as a child of the group. It has `hidden` and no `popover`
// until its first open, so the joins skip both, or a menu trigger at the end stays square.
export const buttonGroupVariants = cva(
  "cn-button-group flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
  {
    variants: {
      orientation: {
        horizontal:
          'cn-button-group-orientation-horizontal cn-button-group-orientation-horizontal-ui-sdk [&>[data-slot]:not([popover]):not([hidden])]:rounded-e-none [&>[data-slot]~[data-slot]:not([popover]):not([hidden])]:rounded-s-none [&>[data-slot]~[data-slot]:not([popover]):not([hidden])]:border-s-0',
        vertical:
          'cn-button-group-orientation-vertical cn-button-group-orientation-vertical-ui-sdk flex-col [&>[data-slot]:not([popover]):not([hidden])]:rounded-b-none [&>[data-slot]~[data-slot]:not([popover]):not([hidden])]:rounded-t-none [&>[data-slot]~[data-slot]:not([popover]):not([hidden])]:border-t-0',
      },
    },
    defaultVariants: { orientation: 'horizontal' },
  },
);

export type ButtonGroupVariants = VariantProps<typeof buttonGroupVariants>;
export type ButtonGroupOrientation = NonNullable<ButtonGroupVariants['orientation']>;

@Directive({
  selector: '[t0ButtonGroup]',
  host: {
    role: 'group',
    'data-slot': 'button-group',
    '[attr.data-orientation]': 'orientation()',
    '[class]': 'classes()',
  },
})
export class ButtonGroup {
  readonly orientation = input<ButtonGroupOrientation>('horizontal');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(buttonGroupVariants({ orientation: this.orientation() }), this.userClass()),
  );
}

@Directive({
  selector: '[t0ButtonGroupText]',
  host: {
    'data-slot': 'button-group-text',
    '[class]': 'classes()',
  },
})
export class ButtonGroupText {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-button-group-text flex items-center [&_svg]:pointer-events-none',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ButtonGroupSeparator]',
  hostDirectives: [{ directive: SeparatorPrimitive, inputs: ['orientation', 'decorative', 'debug'] }],
  host: { '[class]': 'classes()' },
})
export class ButtonGroupSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        SEPARATOR_CLASSES,
        'cn-button-group-separator relative self-stretch data-[orientation=horizontal]:mx-px data-[orientation=horizontal]:w-auto data-[orientation=vertical]:my-px data-[orientation=vertical]:h-auto',
      ),
      this.userClass(),
    ),
  );
}
