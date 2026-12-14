import { NgTemplateOutlet } from '@angular/common';
import { Component, Directive, TemplateRef, afterNextRender, computed, contentChild, inject, input, numberAttribute, signal } from '@angular/core';
import {
  Slider as SliderPrimitive,
  SliderControl as SliderControlPrimitive,
  SliderIndicator as SliderIndicatorPrimitive,
  SliderThumb as SliderThumbPrimitive,
  SliderTrack as SliderTrackPrimitive,
} from '@ui-sdk/angular/slider';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

/** What a `t0SliderTooltip` template gets for the thumb it is drawn over. */
export interface SliderTooltipContext {
  /** The number the thumb is at: `let value`. */
  $implicit: number;
  /** Which thumb it is, from 0: `let index = index`. */
  index: number;
}

/**
 * A bubble over each thumb with what the template draws, such as `<span *t0SliderTooltip="let value">{{ value }}%</span>`.
 * It is inside the thumb, so it follows it, and it stays over the track at both ends. It shows on hover, on keyboard focus and during a drag.
 */
@Directive({ selector: 'ng-template[t0SliderTooltip]', exportAs: 't0SliderTooltip' })
export class SliderTooltip {
  readonly template = inject<TemplateRef<SliderTooltipContext>>(TemplateRef);

  static ngTemplateContextGuard(_: SliderTooltip, context: unknown): context is SliderTooltipContext {
    return true;
  }
}

@Component({
  selector: '[t0Slider]',
  exportAs: 't0Slider',
  imports: [NgTemplateOutlet, SliderControlPrimitive, SliderIndicatorPrimitive, SliderThumbPrimitive, SliderTrackPrimitive],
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
  // Focus is on the range input inside a thumb, and `blur` does not bubble to the host.
  host: {
    '[class]': 'classes()',
    '[style.--slider-glide]': "settled() ? null : '0s'",
    '[attr.aria-label]': 'groupLabel()',
    '(focusout)': 'touch.emit()',
  },
  template: `
    <ng-content select="[t0SliderHistogram]" />
    <div uiSliderControl [class]="controlClasses" [style.container-type]="measured() ? 'inline-size' : null">
      <div uiSliderTrack [class]="trackClasses">
        <div uiSliderIndicator [class]="indicatorClasses"></div>
      </div>
      @for (thumb of thumbs(); track thumb.index) {
        <div uiSliderThumb [index]="thumb.index" [aria-label]="thumb.label" [class]="thumbClasses">
          @if (tooltip(); as tooltip) {
            <div aria-hidden="true" [class]="tooltipPlaceClasses" [style.--slider-tooltip-at]="thumb.at">
              <div data-slot="slider-tooltip" [class]="tooltipClasses">
                <ng-container *ngTemplateOutlet="tooltip.template; context: { $implicit: thumb.value, index: thumb.index }" />
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class Slider {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly thumbLabels = input<readonly string[]>([]);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly slider = inject(SliderPrimitive);
  readonly state = this.slider.state;
  protected readonly touch = inject(FormTouch).touch;

  protected readonly tooltip = contentChild(SliderTooltip);

  /** The bubbles read the width of a horizontal control. A vertical one is as wide as its content, which a container is not. */
  protected readonly measured = computed(() => !!this.tooltip() && this.state().orientation !== 'vertical');

  private readonly values = computed(() => [this.state().value].flat());
  private readonly count = computed(() => this.values().length);

  // The slider's `aria-label` names the one thumb, or the group when there are several thumbs.
  protected readonly groupLabel = computed(() => (this.count() > 1 ? (this.ariaLabel() ?? null) : null));

  protected readonly thumbs = computed(() =>
    this.values().map((value, index) => ({
      index,
      value,
      at: this.place(value),
      label: this.thumbLabels()[index] ?? (this.count() > 1 ? undefined : this.ariaLabel()),
    })),
  );

  /** Where a value is on the scale, from 0 to 1. */
  private place(value: number): number {
    const min = this.slider.min() ?? 0;
    const size = (this.slider.max() ?? 100) - min;
    return size > 0 ? Math.min(1, Math.max(0, (value - min) / size)) : 0;
  }

  /** False until the page has drawn the slider. `ngModel` writes its first value after the first render, and nothing glides to that. */
  protected readonly settled = signal(false);

  constructor() {
    afterNextRender(() => requestAnimationFrame(() => requestAnimationFrame(() => this.settled.set(true))));
  }

  // `--slider-glide` is how long the thumbs, the range and the lit bars take to reach a value that a key,
  // a form or the app sets. All three read it, so they arrive together. It is 0 during a drag, where they
  // are under the pointer, at level none, and under reduced motion.
  protected readonly classes = computed(() =>
    override(
      'data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full [--slider-glide:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement))] data-dragging:[--slider-glide:0s]',
      this.userClass(),
    ),
  );

  protected readonly controlClasses =
    'cn-slider relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col';

  protected readonly trackClasses =
    'cn-slider-track relative grow overflow-hidden select-none';

  protected readonly indicatorClasses =
    'cn-slider-range select-none data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full transition-[inset,width,height] [transition-duration:var(--slider-glide)] ease-motion-morph';

  // Two timings, in turn: ui-sdk places the thumb with `inset` and `translate`, which glide. The ring and
  // the size take the effects timing. The growth is 0 where nothing moves, as it is in `motion-press`.
  protected readonly thumbClasses =
    'cn-slider-thumb group/slider-thumb block shrink-0 transition-[inset,box-shadow,translate,scale] [transition-duration:var(--slider-glide),calc(var(--motion-duration-effects)*var(--motion-speed))] [transition-timing-function:var(--motion-ease-morph),var(--motion-ease-effects)] select-none data-dragging:scale-[calc(1+0.1*var(--motion-intensity)*var(--motion-movement))] has-[:focus-visible]:ring-3 data-disabled:pointer-events-none';

  // The bubble is over the middle of its thumb, and at an end of the track it moves aside, so it goes no
  // more than 4px past the track and the page never scrolls to it. `cqw` is the width of the control.
  // While the thumb is dragged and larger, this is smaller by as much, around the middle of the thumb.
  protected readonly tooltipPlaceClasses =
    'pointer-events-none absolute bottom-full start-1/2 mb-2 flex w-max [--slider-tooltip-x:clamp(calc(var(--slider-tooltip-at)*-100cqw-(--spacing(1))),-50%,calc((1-var(--slider-tooltip-at))*100cqw-100%+(--spacing(1))))] [translate:var(--slider-tooltip-x)] rtl:[translate:calc(-1*var(--slider-tooltip-x))] origin-[calc(-1*var(--slider-tooltip-x))_100%] rtl:origin-[calc(100%+var(--slider-tooltip-x))_100%] transition-[translate,scale] [transition-duration:var(--slider-glide),calc(var(--motion-duration-effects)*var(--motion-speed))] [transition-timing-function:var(--motion-ease-morph),var(--motion-ease-effects)] group-data-dragging/slider-thumb:scale-[calc(1/(1+0.1*var(--motion-intensity)*var(--motion-movement)))] group-data-[orientation=vertical]/slider-thumb:start-full group-data-[orientation=vertical]/slider-thumb:bottom-1/2 group-data-[orientation=vertical]/slider-thumb:ms-2 group-data-[orientation=vertical]/slider-thumb:mb-0 group-data-[orientation=vertical]/slider-thumb:[translate:0_50%] group-data-[orientation=vertical]/slider-thumb:origin-[0_50%] rtl:group-data-[orientation=vertical]/slider-thumb:origin-[100%_50%]';

  protected readonly tooltipClasses =
    'cn-tooltip-content bg-foreground text-background tabular-nums opacity-0 group-hover/slider-thumb:opacity-100 group-has-[:focus-visible]/slider-thumb:opacity-100 group-data-dragging/slider-thumb:opacity-100';
}

/**
 * Bars over a horizontal slider that count how many of `values` are at each place of its scale. The bars
 * between the thumbs, or up to a single thumb, are lit, cut at the thumb and not at the next bar. It is a
 * second control, so a press on the bars moves the nearest thumb. Screen readers skip it.
 */
@Component({
  selector: '[t0SliderHistogram]',
  exportAs: 't0SliderHistogram',
  imports: [SliderControlPrimitive, SliderIndicatorPrimitive],
  host: { 'data-slot': 'slider-histogram', 'aria-hidden': 'true', '[class]': 'classes()' },
  template: `
    <div uiSliderControl [class]="controlClasses">
      <div [class]="barsClasses">
        @for (height of heights(); track $index) {
          <span [class]="barClasses" [style.height.%]="height"></span>
        }
      </div>
      <div uiSliderIndicator [class]="litClasses">
        @for (height of heights(); track $index) {
          <span [class]="litBarClasses" [style.height.%]="height"></span>
        }
      </div>
    </div>
  `,
})
export class SliderHistogram {
  /** The numbers to count, such as the price of each listing. One outside `min` and `max` is left out. */
  readonly values = input<readonly number[]>([]);
  /** How many bars the scale is cut into. */
  readonly bins = input(24, { transform: numberAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly slider = inject(SliderPrimitive);

  /** The height of each bar in percent of the tallest one. A bar with one value is at least 4% high, so it can be seen. */
  protected readonly heights = computed(() => {
    const min = this.slider.min() ?? 0;
    const max = this.slider.max() ?? 100;
    const counts = Array.from({ length: Math.max(1, Math.floor(this.bins()) || 1) }, () => 0);
    for (const value of this.values()) {
      if (!(value >= min && value <= max)) continue;
      // `max` itself is in the last bar.
      counts[Math.min(counts.length - 1, Math.floor(((value - min) / (max - min || 1)) * counts.length))]++;
    }
    const tallest = Math.max(...counts, 1);
    return counts.map((count) => (count ? Math.max(4, (count / tallest) * 100) : 0));
  });

  protected readonly classes = computed(() => override('h-16 w-full', this.userClass()));

  protected readonly controlClasses = 'relative size-full select-none data-disabled:opacity-50';

  protected readonly barsClasses = 'flex size-full items-end gap-px';
  protected readonly barClasses = 'cn-slider-histogram-bar min-w-0 flex-1 bg-muted-foreground/20';

  // ui-sdk places the indicator with inline styles. Here it covers the whole chart, and the two numbers
  // ui-sdk writes beside them cut it at the thumbs.
  protected readonly litClasses =
    'inset-0! flex w-auto! items-end gap-px transition-[clip-path] [transition-duration:var(--slider-glide)] ease-motion-morph [clip-path:inset(0_calc(100%-var(--slider-indicator-start)-var(--slider-indicator-size))_0_var(--slider-indicator-start))] rtl:[clip-path:inset(0_var(--slider-indicator-start)_0_calc(100%-var(--slider-indicator-start)-var(--slider-indicator-size)))]';
  protected readonly litBarClasses = 'cn-slider-histogram-bar cn-slider-range min-w-0 flex-1';
}
