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
  "flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 has-[>[data-slot=button-group]]:gap-2 has-[select[aria-hidden=true]:last-child]:[&>[data-slot=select-trigger]:last-of-type]:rounded-r-lg [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
  {
    variants: {
      orientation: {
        horizontal:
          '[&>[data-slot]:not(:has(~[data-slot]))]:rounded-r-lg! [&>[data-slot]:not([popover]):not([hidden])]:rounded-r-none [&>[data-slot]:not([popover]):not([hidden]):not(:has(~[data-slot]:not([popover]):not([hidden])))]:rounded-r-lg! [&>[data-slot]~[data-slot]:not([popover]):not([hidden])]:rounded-l-none [&>[data-slot]~[data-slot]:not([popover]):not([hidden])]:border-l-0',
        vertical:
          'flex-col [&>[data-slot]:not(:has(~[data-slot]))]:rounded-b-lg! [&>[data-slot]:not([popover]):not([hidden])]:rounded-b-none [&>[data-slot]:not([popover]):not([hidden]):not(:has(~[data-slot]:not([popover]):not([hidden])))]:rounded-b-lg! [&>[data-slot]~[data-slot]:not([popover]):not([hidden])]:rounded-t-none [&>[data-slot]~[data-slot]:not([popover]):not([hidden])]:border-t-0',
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
      "flex items-center gap-2 rounded-lg border bg-muted px-2.5 text-sm font-medium [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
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
        'relative self-stretch bg-input data-[orientation=horizontal]:mx-px data-[orientation=horizontal]:w-auto data-[orientation=vertical]:my-px data-[orientation=vertical]:h-auto',
      ),
      this.userClass(),
    ),
  );
}
