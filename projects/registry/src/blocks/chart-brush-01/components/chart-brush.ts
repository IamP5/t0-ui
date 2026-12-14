import { Component, computed, input, output } from '@angular/core';
import {
  Slider as SliderPrimitive,
  SliderControl as SliderControlPrimitive,
  SliderThumb as SliderThumbPrimitive,
  SliderTrack as SliderTrackPrimitive,
} from '@ui-sdk/angular/slider';
import { Area } from '@unovis/ts/components/area';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
import { ChartContainer, type ChartConfig, type ChartFactory } from '@/components/ui/chart/chart';
import { Slider, SliderTooltip } from '@/components/ui/slider/slider';
import { longDate, rangeText, shortDate, type Day, type Range } from './days';

/** The shortest range a person can select is a week: six days from its first to its last. */
const LEAST = 6;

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
 */
@Component({
  selector: 't0-chart-brush',
  imports: [ChartContainer, Slider, SliderControlPrimitive, SliderPrimitive, SliderThumbPrimitive, SliderTooltip, SliderTrackPrimitive],
  host: { class: 'relative block h-16' },
  template: `
    <div class="absolute inset-0 overflow-hidden rounded-md bg-muted/50">
      <div t0ChartContainer [config]="config()" [chart]="overview()" class="aspect-auto size-full"></div>
    </div>
    <div
      uiSlider
      [value]="range()[0]"
      (valueChange)="move($event)"
      [max]="most()"
      [largeStep]="30"
      [disabled]="whole()"
      [format]="windowText()"
      thumbAlignment="edge"
      class="absolute inset-0"
    >
      <div uiSliderControl class="size-full">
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
      (valueChange)="resize($event)"
      [max]="last()"
      [largeStep]="30"
      [minStepsBetweenThumbs]="least()"
      [format]="dayText()"
      aria-label="First and last day"
      [thumbLabels]="['First day', 'Last day']"
      [class]="[sliderClasses, glide() ? '' : '[--slider-glide:0s]', whole() ? '' : 'pointer-events-none']"
    >
      <span *t0SliderTooltip="let day">{{ shortDate(days()[day]) }}</span>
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

  protected readonly shortDate = shortDate;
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

  // The range of the slider is the window. Its shadow covers the days outside it, and it glides with the thumbs.
  protected readonly sliderClasses =
    'absolute inset-0 *:data-[slot=slider-control]:h-full **:data-[slot=slider-track]:h-full! **:data-[slot=slider-track]:rounded-md! **:data-[slot=slider-track]:bg-transparent! **:data-[slot=slider-indicator]:rounded-md **:data-[slot=slider-indicator]:bg-transparent! **:data-[slot=slider-indicator]:shadow-[0_0_0_100vmax_color-mix(in_oklab,var(--card)_65%,transparent)] **:data-[slot=slider-indicator]:inset-ring **:data-[slot=slider-indicator]:inset-ring-primary/40 **:data-[slot=slider-thumb]:pointer-events-auto';

  protected move(value: number | number[]): void {
    const from = [value].flat()[0]!;
    this.rangeChange.emit([from, from + this.span()]);
  }

  protected resize(value: number | number[]): void {
    const [from, to] = [value].flat();
    this.rangeChange.emit([from!, to!]);
  }
}
