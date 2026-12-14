import { Component, DestroyRef, Directive, ElementRef, Renderer2, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { LucidePipette } from '@lucide/angular';
import {
  ColorPicker as ColorPickerPrimitive,
  ColorPickerArea as ColorPickerAreaPrimitive,
  ColorPickerAreaCanvas as ColorPickerAreaCanvasPrimitive,
  ColorPickerAreaThumb as ColorPickerAreaThumbPrimitive,
  ColorPickerChannelInput as ColorPickerChannelInputPrimitive,
  ColorPickerEyeDropper as ColorPickerEyeDropperPrimitive,
  ColorPickerInput as ColorPickerInputPrimitive,
  ColorPickerSlider as ColorPickerSliderPrimitive,
  ColorPickerSliderThumb as ColorPickerSliderThumbPrimitive,
  ColorPickerSwatch as ColorPickerSwatchPrimitive,
  ColorPickerSwatches as ColorPickerSwatchesPrimitive,
  ColorPickerSwatchItem as ColorPickerSwatchItemPrimitive,
} from '@ui-sdk/angular/color-picker';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { inputClasses } from '@/components/ui/input/input';
import { InputGroup } from '@/components/ui/input-group/input-group';
import { FormTouch } from '@/lib/form-touch';
import { cn, override } from '@/lib/utils';

// The checkerboard behind a color that lets light through, in the two ends of the page's own colors.
const checkerClasses =
  'forced-color-adjust-none [--color-picker-checker:repeating-conic-gradient(color-mix(in_oklab,var(--foreground)_18%,var(--background))_0_25%,var(--background)_0_50%)_0_0/8px_8px]';

const fillClasses = cn(
  checkerClasses,
  '[background:linear-gradient(var(--color-picker-color),var(--color-picker-color)),var(--color-picker-checker)]',
);

// Two timings, in turn: ui-sdk places the thumb with `inset`, which glides to a color that a key, a preset
// or the app sets. The ring and the size take the effects timing. Neither moves where nothing may.
const thumbClasses = cn(
  fillClasses,
  'cn-color-picker-thumb z-1 block shrink-0 -translate-x-1/2 rtl:translate-x-1/2 [--color-picker-glide:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement))] transition-[inset,box-shadow,scale] [transition-duration:var(--color-picker-glide),calc(var(--motion-duration-effects)*var(--motion-speed))] [transition-timing-function:var(--motion-ease-morph),var(--motion-ease-effects)] select-none group-data-dragging/color-picker-track:[--color-picker-glide:0s] group-data-dragging/color-picker-track:scale-[calc(1+0.2*var(--motion-intensity)*var(--motion-movement))] data-disabled:pointer-events-none',
);

/** Holds the color. Every part inside it, also inside a popover, shows that color and edits it. */
@Directive({
  selector: '[t0ColorPicker]',
  exportAs: 't0ColorPicker',
  hostDirectives: [
    {
      directive: ColorPickerPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'space',
        'format',
        'gamut',
        'disabled',
        'readOnly',
        'required',
        'name',
        'form',
        'controller',
        'debug',
      ],
      outputs: ['valueChange', 'beforeValueChange', 'valueCommit'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()', '(focusout)': 'touchWhenFocusLeaves($event)' },
})
export class ColorPicker {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ColorPickerPrimitive).state;

  /** The area or the slider a pointer drags. No thumb of the picker glides meanwhile, so none lags behind the pointer. */
  readonly dragged = signal<HTMLElement | undefined>(undefined);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly touch = inject(FormTouch).touch;

  protected readonly classes = computed(() => override('flex w-full min-w-0 flex-col gap-3', this.userClass()));

  // The root never has focus, so FormTouch's blur never fires on it.
  protected touchWhenFocusLeaves(event: FocusEvent) {
    if (!(event.relatedTarget instanceof Node && this.host.contains(event.relatedTarget))) this.touch.emit();
  }
}

/**
 * Whether a pointer drags this area or slider, under the conditions ui-sdk starts a drag on. ui-sdk sets no
 * attribute for it. These listeners run before those of ui-sdk and write the attribute at once: a browser
 * starts a transition with the timing the thumb has when ui-sdk moves it, at the press and at the release.
 */
function injectDrag() {
  const picker = inject(ColorPicker);
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const renderer = inject(Renderer2);
  const start = ({ button, isPrimary }: PointerEvent) => {
    const { disabled, readOnly } = picker.state();
    if (button !== 0 || !isPrimary || disabled || readOnly) return;
    picker.dragged.set(host);
    host.setAttribute('data-dragging', '');
  };
  const end = () => {
    if (picker.dragged() !== host) return;
    picker.dragged.set(undefined);
    host.removeAttribute('data-dragging');
  };
  const on = (type: string, run: (event: PointerEvent) => void) => renderer.listen(host, type, run, { capture: true });
  const listening = [on('pointerdown', start), ...['pointerup', 'pointercancel', 'lostpointercapture'].map((type) => on(type, end))];
  inject(DestroyRef).onDestroy(() => {
    for (const stop of listening) stop();
    end();
  });
}

/**
 * How long a thumb takes to a new place: no time until the page has drawn it where it starts, nor while a
 * pointer drags another thumb. The classes hold the thumb that is dragged.
 */
function injectGlide() {
  const picker = inject(ColorPicker);
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const settled = signal(false);
  afterNextRender(() => requestAnimationFrame(() => requestAnimationFrame(() => settled.set(true))));
  return computed(() => {
    const dragged = picker.dragged();
    return settled() && (!dragged || dragged.contains(host)) ? null : '0s';
  });
}

@Directive({
  selector: '[t0ColorPickerArea]',
  exportAs: 't0ColorPickerArea',
  hostDirectives: [{ directive: ColorPickerAreaPrimitive, inputs: ['x', 'y'] }],
  host: { '[class]': 'classes()' },
})
export class ColorPickerArea {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ColorPickerAreaPrimitive).state;

  // The line around it is over a canvas and under the thumb.
  protected readonly classes = computed(() =>
    override(
      'cn-color-picker-area group/color-picker-track isolate h-40 w-full bg-muted [background-image:var(--color-area-background)] forced-color-adjust-none select-none after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:inset-ring-1 after:inset-ring-foreground/10 data-disabled:opacity-50',
      this.userClass(),
    ),
  );

  constructor() {
    injectDrag();
  }
}

@Directive({
  selector: 'canvas[t0ColorPickerAreaCanvas]',
  exportAs: 't0ColorPickerAreaCanvas',
  hostDirectives: [{ directive: ColorPickerAreaCanvasPrimitive, inputs: ['x', 'y'] }],
  host: { '[class]': 'classes()' },
})
export class ColorPickerAreaCanvas {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('rounded-[inherit]', this.userClass()));
}

@Directive({
  selector: '[t0ColorPickerAreaThumb]',
  exportAs: 't0ColorPickerAreaThumb',
  hostDirectives: [{ directive: ColorPickerAreaThumbPrimitive, inputs: ['x', 'y'] }],
  host: { '[class]': 'classes()', '[style.--color-picker-glide]': 'glide()' },
})
export class ColorPickerAreaThumb {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ColorPickerAreaThumbPrimitive).state;
  protected readonly glide = injectGlide();

  protected readonly classes = computed(() => override(cn(thumbClasses, '-translate-y-1/2'), this.userClass()));
}

@Directive({
  selector: '[t0ColorPickerSlider]',
  exportAs: 't0ColorPickerSlider',
  hostDirectives: [{ directive: ColorPickerSliderPrimitive, inputs: ['channel', 'orientation'] }],
  host: { '[class]': 'classes()', '[attr.data-hues]': "hues() ? '' : null" },
})
export class ColorPickerSlider {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ColorPickerSliderPrimitive).state;

  // ui-sdk draws each channel with the other channels as they are, so on black, white and gray the hue
  // slider has one color from end to end. In HSV and HSL this one shows the hues themselves.
  protected readonly hues = computed(() => this.state().channel === 'hue' && this.state().space !== 'oklch');

  // `before:` takes the presses that land beside a thin track. It is under the thumb.
  protected readonly classes = computed(() =>
    override(
      cn(
        checkerClasses,
        'cn-color-picker-track group/color-picker-track shrink-0 [background:var(--color-picker-hues,var(--color-slider-background)),var(--color-picker-checker)] data-hues:[--color-picker-hues:linear-gradient(var(--color-picker-toward)_in_hsl_longer_hue,red,red)] [--color-picker-toward:to_right] rtl:[--color-picker-toward:to_left] data-[orientation=vertical]:[--color-picker-toward:to_top] inset-ring-1 inset-ring-foreground/10 select-none before:absolute before:-inset-2 data-disabled:opacity-50 data-[orientation=vertical]:min-h-40',
      ),
      this.userClass(),
    ),
  );

  constructor() {
    injectDrag();
  }
}

@Directive({
  selector: '[t0ColorPickerSliderThumb]',
  exportAs: 't0ColorPickerSliderThumb',
  hostDirectives: [{ directive: ColorPickerSliderThumbPrimitive, inputs: ['channel', 'orientation'] }],
  host: { '[class]': 'classes()', '[style.--color-picker-glide]': 'glide()' },
})
export class ColorPickerSliderThumb {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ColorPickerSliderThumbPrimitive).state;
  protected readonly glide = injectGlide();

  protected readonly classes = computed(() =>
    override(
      cn(
        thumbClasses,
        'data-[orientation=horizontal]:top-1/2 data-[orientation=horizontal]:-translate-y-1/2 data-[orientation=vertical]:start-1/2 data-[orientation=vertical]:translate-y-1/2',
      ),
      this.userClass(),
    ),
  );
}

// Inside an input group the group draws the box, as it does for any input.
const groupedInputClasses = cn(inputClasses, 'cn-input-group-input flex-1');

/** A text field that reads any CSS color on Enter, or when focus leaves it. */
@Directive({
  selector: 'input[t0ColorPickerInput]',
  exportAs: 't0ColorPickerInput',
  hostDirectives: [ColorPickerInputPrimitive],
  host: { '[class]': 'grouped ? groupedClasses() : classes()' },
})
export class ColorPickerInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ColorPickerInputPrimitive).state;
  protected readonly grouped = !!inject(InputGroup, { optional: true });

  protected readonly classes = computed(() => override(inputClasses, this.userClass()));
  protected readonly groupedClasses = computed(() => override(groupedInputClasses, this.userClass()));
}

// The arrows of the browser are hidden, because they cover a number in a narrow field. The arrow keys step it.
const numberClasses = 'tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none';

/** A number field for one channel, in the units people read it in. */
@Directive({
  selector: 'input[t0ColorPickerChannelInput]',
  exportAs: 't0ColorPickerChannelInput',
  hostDirectives: [{ directive: ColorPickerChannelInputPrimitive, inputs: ['channel'] }],
  host: { '[class]': 'grouped ? groupedClasses() : classes()' },
})
export class ColorPickerChannelInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ColorPickerChannelInputPrimitive).state;
  protected readonly grouped = !!inject(InputGroup, { optional: true });

  protected readonly classes = computed(() => override(cn(inputClasses, numberClasses), this.userClass()));
  protected readonly groupedClasses = computed(() =>
    override(cn(groupedInputClasses, numberClasses), this.userClass()),
  );
}

export const colorPickerSwatchVariants = cva('block shrink-0 inset-ring-1 inset-ring-foreground/10 data-disabled:opacity-50', {
  variants: {
    size: {
      default: 'cn-color-picker-swatch-size-default',
      sm: 'cn-color-picker-swatch-size-sm',
    },
  },
  defaultVariants: { size: 'default' },
});

export type ColorPickerSwatchVariants = VariantProps<typeof colorPickerSwatchVariants>;
export type ColorPickerSwatchSize = NonNullable<ColorPickerSwatchVariants['size']>;

/** The color itself. `size="sm"` fits a button or an input group. */
@Directive({
  selector: '[t0ColorPickerSwatch]',
  exportAs: 't0ColorPickerSwatch',
  hostDirectives: [ColorPickerSwatchPrimitive],
  host: { '[class]': 'classes()', '[attr.data-size]': 'size()' },
})
export class ColorPickerSwatch {
  readonly size = input<ColorPickerSwatchSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ColorPickerSwatchPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(fillClasses, colorPickerSwatchVariants({ size: this.size() })), this.userClass()),
  );
}

@Directive({
  selector: '[t0ColorPickerSwatches]',
  exportAs: 't0ColorPickerSwatches',
  hostDirectives: [ColorPickerSwatchesPrimitive],
  host: { '[class]': 'classes()' },
})
export class ColorPickerSwatches {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ColorPickerSwatchesPrimitive).state;

  // The gap has room for the line around the chosen preset.
  protected readonly classes = computed(() =>
    override('flex flex-wrap gap-2 data-disabled:opacity-50', this.userClass()),
  );
}

@Directive({
  selector: 'button[t0ColorPickerSwatchItem]',
  exportAs: 't0ColorPickerSwatchItem',
  hostDirectives: [{ directive: ColorPickerSwatchItemPrimitive, inputs: ['value'] }],
  host: { '[class]': 'classes()' },
})
export class ColorPickerSwatchItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ColorPickerSwatchItemPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        fillClasses,
        'cn-color-picker-swatch-item motion-press shrink-0 outline-none inset-ring-1 inset-ring-foreground/10 data-disabled:pointer-events-none data-selected:outline-2 data-selected:outline-solid data-selected:outline-offset-2 data-selected:outline-foreground',
      ),
      this.userClass(),
    ),
  );
}

/**
 * A button that picks a color from the screen. It is hidden until the browser is known to have the
 * EyeDropper API, so a page never shows a button that can do nothing.
 */
@Component({
  selector: 'button[t0ColorPickerEyeDropper]',
  exportAs: 't0ColorPickerEyeDropper',
  imports: [LucidePipette],
  hostDirectives: [ColorPickerEyeDropperPrimitive],
  host: {
    'aria-label': 'Pick a color from the screen',
    '[class]': 'classes()',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.hidden]': "supported() ? null : ''",
  },
  template: `<ng-content><svg lucidePipette /></ng-content>`,
})
export class ColorPickerEyeDropper {
  readonly variant = input<ButtonVariant>('outline');
  readonly size = input<ButtonSize>('icon');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ColorPickerEyeDropperPrimitive).state;

  /** Whether the browser can pick a color from the screen. False on the server. */
  readonly supported = signal(false);

  protected readonly classes = computed(() =>
    override(buttonVariants({ variant: this.variant(), size: this.size() }), this.userClass()),
  );

  constructor() {
    afterNextRender(() => this.supported.set('EyeDropper' in window));
  }
}
