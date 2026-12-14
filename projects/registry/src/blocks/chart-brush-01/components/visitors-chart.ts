import { Component, computed, input, linkedSignal } from '@angular/core';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { type ChartConfig } from '@/components/ui/chart/chart';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';
import { ChartBrush } from './chart-brush';
import { longDate, rangeText, type Day, type Range } from './days';
import { RangeChart } from './range-chart';

const config = { visitors: { label: 'Visitors', color: 'var(--primary)' } } satisfies ChartConfig;

const PRESETS = [30, 90, 180];
/** How many days the chart opens on. */
const OPEN = 90;

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

const latest = (days: readonly Day[], count: number): Range => {
  const last = Math.max(0, days.length - 1);
  return [Math.max(0, last - count + 1), last];
};

@Component({
  selector: 't0-visitors-chart',
  imports: [Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle, ChartBrush, RangeChart, ToggleGroup, ToggleGroupItem],
  host: { class: 'block' },
  template: `
    <div t0Card>
      <div t0CardHeader>
        <h2 t0CardTitle>Visitors</h2>
        <div t0CardDescription class="col-start-1 @max-lg/card-header:col-span-2"><span dir="auto">{{ text() }}</span></div>
        <!-- In a narrow card the buttons have a row of their own and fill it. -->
        <div
          t0CardAction
          class="@max-lg/card-header:col-span-2 @max-lg/card-header:col-start-1 @max-lg/card-header:row-start-3 @max-lg/card-header:mt-2 @max-lg/card-header:justify-self-stretch"
        >
          <div
            t0ToggleGroup
            aria-label="Latest days"
            variant="outline"
            size="sm"
            [spacing]="0"
            [deselectable]="false"
            [value]="preset()"
            (valueChange)="choose($event)"
            class="@max-lg/card-header:w-full"
          >
            @for (each of presets(); track each.label) {
              <button t0ToggleGroupItem [value]="each.label" class="@max-lg/card-header:flex-auto @max-lg/card-header:px-1.5"><span dir="auto">{{ each.label }}</span></button>
            }
          </div>
        </div>
      </div>
      <div t0CardContent class="flex flex-col gap-6">
        @if (days().length < 2) {
          <p class="py-16 text-center text-muted-foreground">There are no visitors to show yet.</p>
        } @else {
          <!-- The columns do not follow the numbers, so nothing moves under a hand on the brush when one gets longer. -->
          <div class="@container">
            <dl class="grid grid-cols-2 gap-x-4 gap-y-3 @lg:grid-cols-[repeat(3,9rem)]">
              @for (fact of facts(); track fact.name) {
                <div class="flex flex-col gap-1">
                  <dt class="text-xs text-muted-foreground">{{ fact.name }}</dt>
                  <dd class="text-lg font-medium tabular-nums">{{ fact.value }}</dd>
                </div>
              }
            </dl>
          </div>
          <!-- The gap has room for the date over a thumb, under the dates of the chart. -->
          <div class="flex flex-col gap-4">
            <t0-range-chart class="h-64" [config]="config" [days]="days()" [range]="range()" [glide]="glide() ? brush.ends : undefined" />
            <!-- The strip is as wide as the plot above it, which keeps the same room on both sides. -->
            <div class="ps-10 pe-3">
              <t0-chart-brush #brush [config]="config" [days]="days()" [range]="range()" [glide]="glide()" (rangeChange)="select($event)" />
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class VisitorsChart {
  /** One row for each day, the oldest first and no day left out. */
  readonly days = input.required<readonly Day[]>();

  protected readonly config = config;

  /** New rows keep the selected days, or the latest ones when those were selected. Other days start again. */
  protected readonly range = linkedSignal<readonly Day[], Range>({
    source: this.days,
    computation: (days, previous) => {
      const before = previous?.source ?? [];
      if (!previous || before.length < 2) return latest(days, OPEN);
      const [from, to] = previous.value;
      const at = (place: number) => days.findIndex((day) => day.date === before[place]!.date);
      const [first, last] = [at(from), at(to)];
      if (last > 0 && to === before.length - 1) return latest(days, from === 0 ? days.length : to - from + 1);
      return first >= 0 && last > first ? [first, last] : latest(days, OPEN);
    },
  });
  /** A button takes the chart to a range far away, so the way there is shown. A hand, a key and new rows do not. */
  protected readonly glide = linkedSignal({ source: this.days, computation: () => false });

  protected readonly presets = computed(() => {
    const all = this.days().length;
    return [...PRESETS.filter((count) => count < all).map((count) => ({ label: `${count} days`, count })), { label: 'All', count: all }];
  });

  protected readonly preset = computed(() => {
    const [from, to] = this.range();
    return this.presets()
      .filter(({ count }) => to === this.days().length - 1 && to - from + 1 === count)
      .map(({ label }) => label);
  });

  protected readonly text = computed(() => {
    const [from, to] = this.range();
    return this.days().length < 2 ? 'No days' : `${rangeText(this.days(), [from, to])} (${to - from + 1} days)`;
  });

  protected readonly facts = computed(() => {
    const [from, to] = this.range();
    const shown = this.days().slice(from, to + 1);
    const total = shown.reduce((sum, day) => sum + day.visitors, 0);
    const busiest = shown.reduce<Day | undefined>((best, day) => (best && best.visitors >= day.visitors ? best : day), undefined);
    return [
      { name: 'Total', value: number.format(total) },
      { name: 'Average per day', value: number.format(total / Math.max(1, shown.length)) },
      { name: 'Busiest day', value: longDate(busiest) },
    ];
  });

  protected select(range: Range): void {
    this.glide.set(false);
    this.range.set(range);
  }

  protected choose(value: readonly unknown[]): void {
    const preset = this.presets().find(({ label }) => label === value[0]);
    if (!preset) return;
    this.glide.set(true);
    this.range.set(latest(this.days(), preset.count));
  }
}
