import { Directive, computed, input } from '@angular/core';
import { Separator as SeparatorPrimitive } from '@ui-sdk/angular/separator';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { Highlight, HighlightIndicator, provideHighlight } from '@/lib/highlight';
import { cn, override } from '@/lib/utils';

// The class list of `t0Separator`, which keeps its own inside the part. The spec fails when this
// copy drifts from the part it copies.
const SEPARATOR_CLASSES =
  'shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch';

// ui-sdk renders a popup in place, as a child of the group. It has `hidden` and no `popover`
// until its first open, so the joins skip both, or a menu trigger at the end stays square. The text of
// the group reads `group/button-group` in sera, for the border it has beside an outline button.
export const buttonGroupVariants = cva(
  "cn-button-group group/button-group flex w-fit items-stretch *:focus-visible:relative *:focus-visible:z-10 [&>[data-slot=select-trigger]:not([class*='w-'])]:w-fit [&>input]:flex-1",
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

// With a ButtonGroupIndicator the button under the mouse leaves its background to the indicator, and no
// button shrinks under a press, because the indicator behind it would not shrink with it.
const indicatedClasses =
  'data-highlight:relative data-highlight:isolate data-highlight:[&>[data-highlight-target]]:bg-transparent! data-highlight:*:[--motion-press-scale:1]';

@Directive({
  selector: '[t0ButtonGroup]',
  hostDirectives: [Highlight],
  // The buttons and the triggers that look like one are parts of other components. The indicator draws
  // what a ghost button draws under the mouse, so it goes to no button of another variant.
  providers: [provideHighlight({ mode: 'hover', itemSelector: ':scope > [data-variant=ghost]' })],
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
    override(cn(buttonGroupVariants({ orientation: this.orientation() }), indicatedClasses), this.userClass()),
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

// It has no `data-slot`. The group joins its children by that attribute, so with one the button beside
// the indicator would lose its border and its outer corners. Write it before the buttons: the style file
// gives those after it their corners back, because a ghost button has no border to join.
@Directive({
  selector: '[t0ButtonGroupIndicator]',
  exportAs: 't0ButtonGroupIndicator',
  hostDirectives: [{ directive: HighlightIndicator, inputs: ['class'] }],
  host: { '[class]': 'classes()' },
})
export class ButtonGroupIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-button-group-indicator -z-10', this.userClass()));
}
