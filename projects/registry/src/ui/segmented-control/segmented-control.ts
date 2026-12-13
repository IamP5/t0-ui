import { Directive, ElementRef, computed, inject, input } from '@angular/core';
import {
  SegmentedControl as SegmentedControlPrimitive,
  SegmentedControlIndicator as SegmentedControlIndicatorPrimitive,
  SegmentedControlItem as SegmentedControlItemPrimitive,
} from '@ui-sdk/angular/segmented-control';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

export const segmentedControlVariants = cva(
  'cn-segmented-control group/segmented-control relative isolate inline-flex w-fit items-center justify-center bg-muted text-muted-foreground aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[orientation=vertical]:flex-col dark:aria-invalid:ring-destructive/40',
  {
    variants: {
      size: {
        default: 'cn-segmented-control-size-default',
        sm: 'cn-segmented-control-size-sm',
        lg: 'cn-segmented-control-size-lg',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);

export const segmentedControlItemVariants = cva(
  'cn-segmented-control-item motion-effects relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center whitespace-nowrap text-foreground/60 group-data-[orientation=vertical]/segmented-control:w-full group-data-[orientation=vertical]/segmented-control:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring data-checked:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground dark:data-checked:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      size: {
        default: 'cn-segmented-control-item-size-default',
        sm: 'cn-segmented-control-item-size-sm',
        lg: 'cn-segmented-control-item-size-lg',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);

export type SegmentedControlVariants = VariantProps<typeof segmentedControlVariants>;
export type SegmentedControlItemVariants = VariantProps<typeof segmentedControlItemVariants>;
export type SegmentedControlSize = NonNullable<SegmentedControlVariants['size']>;

@Directive({
  selector: '[t0SegmentedControl]',
  exportAs: 't0SegmentedControl',
  hostDirectives: [
    {
      directive: SegmentedControlPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'disabled',
        'readOnly',
        'required',
        'name',
        'form',
        'loop',
        'orientation',
        'controller',
        'debug',
      ],
      outputs: ['valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: {
    '[class]': 'classes()',
    '[attr.data-size]': 'size()',
    '(focusout)': 'touchWhenFocusLeaves($event)',
  },
})
export class SegmentedControl {
  readonly size = input<SegmentedControlSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(SegmentedControlPrimitive).state;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly touch = inject(FormTouch).touch;

  protected readonly classes = computed(() =>
    override(segmentedControlVariants({ size: this.size() }), this.userClass()),
  );

  // The control itself never has focus, so FormTouch's blur never fires on it. The field is
  // touched when focus leaves the control, not when it moves from one item to the next.
  protected touchWhenFocusLeaves(event: FocusEvent) {
    if (!(event.relatedTarget instanceof Node && this.host.contains(event.relatedTarget))) this.touch.emit();
  }
}

@Directive({
  selector: 'button[t0SegmentedControlItem]',
  exportAs: 't0SegmentedControlItem',
  hostDirectives: [{ directive: SegmentedControlItemPrimitive, inputs: ['value', 'disabled'] }],
  host: { '[class]': 'classes()' },
})
export class SegmentedControlItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(SegmentedControlItemPrimitive).state;

  private readonly control = inject(SegmentedControl, { optional: true });

  protected readonly classes = computed(() =>
    override(segmentedControlItemVariants({ size: this.control?.size() }), this.userClass()),
  );
}

@Directive({
  selector: '[t0SegmentedControlIndicator]',
  exportAs: 't0SegmentedControlIndicator',
  hostDirectives: [{ directive: SegmentedControlIndicatorPrimitive, inputs: ['followHover'] }],
  host: { '[class]': 'classes()' },
})
export class SegmentedControlIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(SegmentedControlIndicatorPrimitive).state;

  protected readonly classes = computed(() =>
    override('cn-segmented-control-indicator motion-indicator -z-10 has-[~[data-checked][data-disabled]]:opacity-50', this.userClass()),
  );
}
