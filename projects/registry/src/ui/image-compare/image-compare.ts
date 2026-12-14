import { Component, DestroyRef, Directive, ElementRef, NgZone, afterNextRender, computed, effect, inject, input, untracked } from '@angular/core';
import { LucideChevronsUpDown } from '@lucide/angular';
import {
  Slider as SliderPrimitive,
  SliderControl as SliderControlPrimitive,
  SliderThumb as SliderThumbPrimitive,
  SliderTrack as SliderTrackPrimitive,
  type SliderValueChange,
} from '@ui-sdk/angular/slider';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { animateSpring, springOf, type SpringAnimation } from '@/lib/spring';
import { override } from '@/lib/utils';

/** How far a finger moves, in px, before it is a drag. */
const TOUCH_SLOP = 6;

@Component({
  selector: '[t0ImageCompare]',
  exportAs: 't0ImageCompare',
  imports: [SliderControlPrimitive, SliderTrackPrimitive],
  hostDirectives: [
    {
      directive: SliderPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'min',
        'max',
        'step',
        'largeStep',
        'minStepsBetweenThumbs',
        'orientation',
        'thumbAlignment',
        'disabled',
        'readOnly',
        'required',
        'name',
        'form',
        'format',
        'locale',
        'controller',
        'debug',
      ],
      outputs: ['valueChange', 'beforeValueChange', 'valueCommit'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: {
    '[class]': 'classes()',
    '[style.--image-compare-position.%]': 'percent()',
    '(focusout)': 'touch.emit()',
    '(pointerdown)': 'press($event)',
    '(pointerup)': 'tap($event)',
    '(pointercancel)': 'finger = undefined',
  },
  template: `
    <div uiSliderControl [class]="controlClasses">
      <div uiSliderTrack [class]="trackClasses"><ng-content /></div>
    </div>
  `,
})
export class ImageCompare {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly slider = inject(SliderPrimitive);
  readonly state = this.slider.state;

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  protected readonly touch = inject(FormTouch).touch;

  /** Where the handle is, from the start edge or from the bottom. The server writes it, so the first paint is right. */
  protected readonly percent = computed(() => {
    const value = [this.state().value].flat()[0] ?? 0;
    const min = this.slider.min() ?? 0;
    const size = (this.slider.max() ?? 100) - min;
    return size > 0 ? Math.min(100, Math.max(0, ((value - min) / size) * 100)) : 0;
  });

  protected readonly classes = computed(() =>
    override(
      'cn-image-compare group/image-compare relative isolate block min-h-0 overflow-clip bg-muted select-none [--image-compare-at:calc(var(--image-compare-position)+var(--image-compare-lag,0%))]',
      this.userClass(),
    ),
  );
  protected readonly controlClasses =
    'size-full touch-pan-y! cursor-ew-resize data-disabled:cursor-default data-[orientation=vertical]:touch-pan-x! data-[orientation=vertical]:cursor-ns-resize';
  protected readonly trackClasses = 'relative size-full';

  /** The press of a finger that may still scroll the page, and the value there when it is a new one. */
  protected finger: { readonly press: Event; readonly value?: SliderValueChange['value'] } | undefined;

  /** Whether the next value is a step of a drag, which nothing eases. */
  private dragged = false;

  constructor() {
    this.slider.beforeValueChange.subscribe((change) => this.waitForDrag(change));

    // A press and a key put the value at its new place at once, and a spring takes up the distance.
    // So a drag that starts during the glide follows the pointer, and the glide goes on to its end.
    let last: number | undefined;
    let glide: SpringAnimation | undefined;
    // `ngModel` writes its first value after the first render, and nothing glides to that.
    let settled = false;
    afterNextRender(() => requestAnimationFrame(() => requestAnimationFrame(() => (settled = true))));
    effect(() => {
      const percent = this.percent();
      if (last !== undefined && percent !== last && settled && !this.dragged) {
        const from = last - percent + (glide?.value() ?? 0);
        glide = untracked(() => this.glide(from, glide));
      }
      this.dragged = false;
      last = percent;
    });
    inject(DestroyRef).onDestroy(() => glide?.stop());
  }

  private glide(from: number, before: SpringAnimation | undefined): SpringAnimation {
    before?.stop();
    const lag = (value: number) => this.host.style.setProperty('--image-compare-lag', `${value}%`);
    lag(from);
    return this.zone.runOutsideAngular(() =>
      animateSpring({ from, to: 0, velocity: before?.velocity(), spring: springOf(this.host), onUpdate: lag }),
    );
  }

  // ui-sdk moves the thumb as soon as a finger is down. Here that finger may be scrolling the page,
  // so the change waits until the finger moves along the axis of the handle, or is lifted.
  private waitForDrag(change: SliderValueChange) {
    const event = change.event as PointerEvent | undefined;
    this.dragged = change.reason === 'drag' && !this.finger;
    if (change.reason === 'track-press' && event?.type === 'pointerdown' && event.pointerType === 'touch') {
      this.finger = { press: event, value: change.value };
      change.cancel();
    } else if (this.finger && change.reason === 'drag') {
      const from = this.finger.press as PointerEvent;
      const [x, y] = [Math.abs(event!.clientX - from.clientX), Math.abs(event!.clientY - from.clientY)];
      const [along, across] = this.state().orientation === 'vertical' ? [y, x] : [x, y];
      if (along > TOUCH_SLOP && along > across) this.finger = undefined;
      else change.cancel();
    }
  }

  /** Runs after the press of ui-sdk, which reports no change when the finger is on the split itself. */
  protected press(event: PointerEvent) {
    const onThumb = (event.target as Element).closest('[data-slot="slider-thumb"]');
    if (event.pointerType === 'touch' && event.isPrimary && !onThumb && this.finger?.press !== event) this.finger = { press: event };
  }

  protected tap(event: PointerEvent) {
    const value = this.finger?.value;
    this.finger = undefined;
    if (value !== undefined) this.slider.handle.api.setValue(value, { reason: 'track-press', event });
  }
}

@Directive({
  selector: '[t0ImageCompareBefore]',
  exportAs: 't0ImageCompareBefore',
  host: { 'data-slot': 'image-compare-before', '[class]': 'classes()' },
})
export class ImageCompareBefore {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'pointer-events-none absolute inset-0 z-10 size-full object-cover [clip-path:inset(0_calc(100%-var(--image-compare-at))_0_0)] rtl:[clip-path:inset(0_0_0_calc(100%-var(--image-compare-at)))] group-data-[orientation=vertical]/image-compare:[clip-path:inset(0_0_var(--image-compare-at)_0)]',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0ImageCompareAfter]',
  exportAs: 't0ImageCompareAfter',
  host: { 'data-slot': 'image-compare-after', '[class]': 'classes()' },
})
export class ImageCompareAfter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('pointer-events-none relative block size-full object-cover', this.userClass()),
  );
}

@Component({
  selector: '[t0ImageCompareHandle]',
  exportAs: 't0ImageCompareHandle',
  imports: [LucideChevronsUpDown, SliderThumbPrimitive],
  host: {
    'data-slot': 'image-compare-handle',
    '[class]': 'classes()',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
  },
  template: `
    <div
      uiSliderThumb
      [aria-label]="ariaLabel()"
      [aria-labelledby]="ariaLabelledby()"
      [aria-describedby]="ariaDescribedby()"
      [class]="thumbClasses"
    >
      <ng-content><svg lucideChevronsUpDown class="rotate-90 group-data-[orientation=vertical]/image-compare:rotate-0" /></ng-content>
    </div>
  `,
})
export class ImageCompareHandle {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  // The line is the `before:` of this part, and the thumb is ui-sdk's.
  protected readonly classes = computed(() =>
    override(
      'pointer-events-none absolute inset-0 z-20 before:absolute before:bg-white before:ring-1 before:ring-black/10 group-data-[orientation=horizontal]/image-compare:before:inset-y-0 group-data-[orientation=horizontal]/image-compare:before:start-(--image-compare-at) group-data-[orientation=horizontal]/image-compare:before:-ms-px group-data-[orientation=horizontal]/image-compare:before:w-0.5 group-data-[orientation=vertical]/image-compare:before:inset-x-0 group-data-[orientation=vertical]/image-compare:before:bottom-(--image-compare-at) group-data-[orientation=vertical]/image-compare:before:-mb-px group-data-[orientation=vertical]/image-compare:before:h-0.5',
      this.userClass(),
    ),
  );

  // ui-sdk places the thumb with inline styles, at the value. These place it on the line instead,
  // which glides, and keep it whole at an edge of the frame. So they have to win.
  protected readonly thumbClasses =
    "cn-image-compare-thumb pointer-events-auto flex touch-none items-center justify-center group-data-disabled/image-compare:pointer-events-none group-data-disabled/image-compare:opacity-50 [--image-compare-thumb:clamp(var(--image-compare-inset,--spacing(6)),var(--image-compare-at),100%-var(--image-compare-inset,--spacing(6)))] data-[orientation=horizontal]:mx-auto! data-[orientation=horizontal]:[inset-inline:calc(var(--image-compare-thumb)-50%)_calc(50%-var(--image-compare-thumb))]! data-[orientation=horizontal]:[translate:0_-50%]! data-[orientation=vertical]:bottom-(--image-compare-thumb)! data-[orientation=vertical]:[translate:-50%_50%]! [&_svg]:pointer-events-none [&_svg]:shrink-0";
}
