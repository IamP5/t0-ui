import { Component, ElementRef, computed, inject, input, output } from '@angular/core';
import {
  Slider as SliderPrimitive,
  SliderControl as SliderControlPrimitive,
  SliderThumb as SliderThumbPrimitive,
  SliderTrack as SliderTrackPrimitive,
  type SliderValueChange,
} from '@ui-sdk/angular/slider';
import { Area } from '@unovis/ts/components/area';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
import { ChartContainer, type ChartConfig, type ChartFactory } from '@/components/ui/chart/chart';
import { Slider, SliderTooltip } from '@/components/ui/slider/slider';
import { longDate, needsYear, rangeText, shortDate, type Day, type Range } from './days';

/** The shortest range a person can select is a week: six days from its first to its last. */
const LEAST = 6;
/** How far a finger moves, in px, before it is a drag and not the start of a scroll. */
const SLOP = 6;

/** The average of the week around each day. All days of a year in a strip this low would be a dark band. */
const weekly = (days: readonly Day[]): number[] =>
  days.map((_, index) => {
    const week = days.slice(Math.max(0, index - 3), index + 4);
    return week.reduce((sum, day) => sum + day.visitors, 0) / week.length;
  });

/**
 * All days in a strip, with the selected ones in a window. A thumb at each end moves that end, and the window itself
 * moves the whole range. They are two sliders of ui-sdk on one strip: a range with a thumb at each end, and under it a
 * slider whose one thumb is as wide as the window. So each has its keys, and a press beside the window brings it there.
 *
 * The thumbs stand outside the window, so a short one is never under them.
 */
@Component({
  selector: 't0-chart-brush',
  imports: [ChartContainer, Slider, SliderControlPrimitive, SliderPrimitive, SliderThumbPrimitive, SliderTooltip, SliderTrackPrimitive],
  host: {
    class: 'relative block h-16',
    '(pointerdown)': 'press($event)',
    '(pointerup)': 'tap()',
    '(pointercancel)': 'finger = undefined',
  },
  template: `
    <div class="absolute inset-0 overflow-hidden rounded-md bg-muted/50">
      <div t0ChartContainer [config]="config()" [chart]="overview()" class="aspect-auto size-full"></div>
    </div>
    <div
      uiSlider
      [value]="range()[0]"
      (beforeValueChange)="wait($event, 'move')"
      (valueChange)="move($event)"
      [max]="most()"
      [largeStep]="30"
      [disabled]="whole()"
      [format]="windowText()"
      thumbAlignment="edge"
      class="absolute inset-0"
    >
      <div uiSliderControl class="size-full touch-pan-y!">
        <div uiSliderTrack class="size-full">
          <div
            uiSliderThumb
            aria-label="Selected days"
            class="h-full cursor-grab rounded-md outline-ring data-disabled:cursor-default data-dragging:cursor-grabbing has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
            [style.width.%]="(span() / last()) * 100"
          ></div>
        </div>
      </div>
    </div>
    <div
      t0Slider
      [value]="[range()[0], range()[1]]"
      (beforeValueChange)="wait($event, 'resize')"
      (valueChange)="resize($event)"
      [max]="last()"
      [largeStep]="30"
      [minStepsBetweenThumbs]="least()"
      [format]="dayText()"
      aria-label="First and last day"
      [thumbLabels]="['First day', 'Last day']"
      [class]="[sliderClasses, glide() ? '' : '[--slider-glide:0s]', whole() ? '' : 'pointer-events-none']"
    >
      <span *t0SliderTooltip="let day">{{ dateText()(days()[day]) }}</span>
    </div>
  `,
})
export class ChartBrush {
  readonly config = input.required<ChartConfig>();
  /** Two days or more. */
  readonly days = input.required<readonly Day[]>();
  readonly range = input.required<Range>();
  /** Whether the window glides to the next range, as the chart does. */
  readonly glide = input(false);
  readonly rangeChange = output<Range>();

  /** The finger that is down and may still scroll the page, with what a tap of it does. */
  protected finger: { readonly press: Event; readonly tap?: () => void } | undefined;
  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly dateText = computed(() => (needsYear(0, this.last()) ? longDate : shortDate));
  protected readonly last = computed(() => this.days().length - 1);
  protected readonly least = computed(() => Math.min(LEAST, this.last()));

  /** The days from the first to the last one. Moving the window keeps it. */
  protected readonly span = computed(() => this.range()[1] - this.range()[0]);
  protected readonly whole = computed(() => this.span() >= this.last());
  /** The last place the window can start at. */
  protected readonly most = computed(() => Math.max(1, this.last() - this.span()));

  // What a screen reader says in place of the number.
  protected readonly dayText = computed(() => {
    const days = this.days();
    return (day: number) => longDate(days[day]);
  });
  protected readonly windowText = computed(() => {
    const [days, span] = [this.days(), this.span()];
    return (from: number) => rangeText(days, [from, Math.min(days.length - 1, from + span)]);
  });

  protected readonly overview = computed<ChartFactory>(() => {
    const days = this.days();
    const averages = weekly(days);
    return (element) => {
      const rtl = getComputedStyle(element).direction === 'rtl';
      return new XYContainer<Day>(
        element,
        {
          margin: { top: 6, right: 0, bottom: 0, left: 0 },
          autoMargin: false,
          bleed: { top: 0, right: 0, bottom: 0, left: 0 },
          yDomain: [0, Math.max(...averages)],
          components: [
            new Area<Day>({
              x: (_, index) => (rtl ? -index : index),
              y: (_, index) => averages[index],
              color: 'var(--color-visitors)',
              opacity: 0.2,
              curveType: CurveType.MonotoneX,
              line: true,
              lineColor: 'var(--color-visitors)',
              lineWidth: 1,
            }),
          ],
        },
        [...days],
      );
    };
  });

  // The range of the slider is the window. Its shadow covers the days outside it, and it glides with the thumbs. A thumb is
  // a slim grip in the look of the style, and what takes a press is as high as the strip and goes on away from the window.
  protected readonly sliderClasses =
    'absolute inset-0 *:data-[slot=slider-control]:h-full *:data-[slot=slider-control]:touch-pan-y! **:data-[slot=slider-track]:h-full! **:data-[slot=slider-track]:rounded-md! **:data-[slot=slider-track]:bg-transparent! **:data-[slot=slider-indicator]:rounded-md **:data-[slot=slider-indicator]:bg-transparent! **:data-[slot=slider-indicator]:shadow-[0_0_0_100vmax_color-mix(in_oklab,var(--card)_65%,transparent)] **:data-[slot=slider-indicator]:inset-ring **:data-[slot=slider-indicator]:inset-ring-primary/40 **:data-[slot=slider-thumb]:pointer-events-auto **:data-[slot=slider-thumb]:h-6 **:data-[slot=slider-thumb]:w-2 **:data-[slot=slider-thumb]:cursor-ew-resize **:data-[slot=slider-thumb]:after:absolute **:data-[slot=slider-thumb]:after:-inset-y-5 **:data-[index=0]:[transform:translateX(-50%)] rtl:**:data-[index=0]:[transform:translateX(50%)] **:data-[index=0]:after:-start-4 **:data-[index=0]:after:end-0 **:data-[index=1]:[transform:translateX(50%)] rtl:**:data-[index=1]:[transform:translateX(-50%)] **:data-[index=1]:after:start-0 **:data-[index=1]:after:-end-4';

  /** The days the window is around now. Nothing once it is at `range`, so `RangeChart` can follow it there. */
  readonly ends = (): Range | undefined => {
    const frame = this.#host.querySelector('[data-slot=slider-indicator]')!;
    const [strip, box] = [frame.parentElement!.getBoundingClientRect(), frame.getBoundingClientRect()];
    const perDay = strip.width / this.last();
    const from = (getComputedStyle(frame).direction === 'rtl' ? strip.right - box.right : box.left - strip.left) / perDay;
    const now: Range = [from, from + box.width / perDay];
    return now.some((day, end) => Math.abs(day - this.range()[end]!) * perDay > 0.1) ? now : undefined;
  };

  // ui-sdk moves a thumb as soon as a finger is down. Here that finger may be scrolling the page, so the change waits
  // until the finger moves along the strip, or is lifted.
  protected wait(change: SliderValueChange, how: 'move' | 'resize'): void {
    const event = change.event as PointerEvent | undefined;
    if (change.reason === 'track-press' && event?.type === 'pointerdown' && event.pointerType === 'touch') {
      const { value } = change;
      this.finger = { press: event, tap: () => this[how](value) };
      change.cancel();
    } else if (this.finger && change.reason === 'drag') {
      const from = this.finger.press as PointerEvent;
      const [along, across] = [Math.abs(event!.clientX - from.clientX), Math.abs(event!.clientY - from.clientY)];
      if (along > SLOP && along > across) this.finger = undefined;
      else change.cancel();
    }
  }

  /** Runs after the press of ui-sdk, which reports no change when the finger is on a thumb or on the window. */
  protected press(event: PointerEvent): void {
    if (event.pointerType === 'touch' && event.isPrimary && this.finger?.press !== event) this.finger = { press: event };
  }

  protected tap(): void {
    const { finger } = this;
    this.finger = undefined;
    finger?.tap?.();
  }

  protected move(value: number | number[]): void {
    const from = [value].flat()[0]!;
    this.rangeChange.emit([from, from + this.span()]);
  }

  protected resize(value: number | number[]): void {
    const [from, to] = [value].flat();
    this.rangeChange.emit([from!, to!]);
  }
}
