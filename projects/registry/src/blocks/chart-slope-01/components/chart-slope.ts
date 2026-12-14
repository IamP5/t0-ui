import { PercentPipe } from '@angular/common';
import { Component } from '@angular/core';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { InView } from '@/lib/in-view';

const CHANNELS = [
  { name: 'Referral', start: 0.061, end: 0.067 },
  { name: 'Email', start: 0.038, end: 0.074, focus: true },
  { name: 'Search', start: 0.052, end: 0.049 },
  { name: 'Social', start: 0.029, end: 0.033 },
  { name: 'Ads', start: 0.032, end: 0.021 },
];

// In rem. The plot has a fixed height, so a label can be placed without measuring it.
const HEIGHT = 18;
const LINE = 1.25;

/** Moves the labels that overlap apart, each by the same way, and keeps them between the top and the bottom of the plot. */
export function spread(places: readonly number[]): number[] {
  const moved = [...places];
  const order = places.map((_, at) => at).sort((a, b) => places[a]! - places[b]!);
  for (let round = 0; round < 50; round++) {
    for (let i = 1; i < order.length; i++) {
      const [above, below] = [order[i - 1]!, order[i]!];
      const overlap = LINE - (moved[below]! - moved[above]!);
      if (overlap <= 0) continue;
      moved[above]! -= overlap / 2;
      moved[below]! += overlap / 2;
    }
  }
  let top = LINE / 2;
  for (const at of order) {
    moved[at] = Math.max(moved[at]!, top);
    top = moved[at]! + LINE;
  }
  let bottom = HEIGHT - LINE / 2;
  for (const at of order.reverse()) {
    moved[at] = Math.min(moved[at]!, bottom);
    bottom = moved[at]! - LINE;
  }
  return moved;
}

@Component({
  selector: 't0-chart-slope',
  host: { class: 'block' },
  imports: [Card, CardContent, CardDescription, CardHeader, CardTitle, InView, PercentPipe],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Sign-up rate by channel</div>
        <div t0CardDescription>Email has the highest rate in Q2, up from third place in Q1.</div>
      </div>
      <div t0CardContent>
        <!-- Time runs from left to right in every language. A long name is cut before the lines are, and the table has all of it. -->
        <div
          t0InView
          #view="t0InView"
          dir="ltr"
          aria-hidden="true"
          class="grid grid-cols-[minmax(0,auto)_minmax(6rem,1fr)_auto] gap-x-3 whitespace-nowrap tabular-nums"
        >
          <span class="pb-2 text-end text-muted-foreground">Q1</span>
          <span></span>
          <span class="pb-2 text-muted-foreground">Q2</span>

          <div class="grid grid-cols-[minmax(0,1fr)]">
            @for (row of rows; track row.name) {
              <span
                data-side="start"
                class="relative col-start-1 row-start-1 -mt-2.5 flex h-5 items-center justify-end gap-2 self-start text-muted-foreground data-focus:font-medium data-focus:text-foreground"
                [attr.data-focus]="row.focus ? '' : null"
                [style.top.rem]="row.startLabel"
              >
                <span dir="auto" class="truncate">{{ row.name }}</span>
                <span class="text-foreground">{{ row.start | percent: '1.1-1' }}</span>
              </span>
            }
          </div>

          <!-- The dot and the number at the end of a line wait for the time its line takes. -->
          <svg class="w-full overflow-visible" [style.height.rem]="height">
            <line x1="0%" x2="0%" y1="0%" y2="100%" class="stroke-border" />
            <line x1="100%" x2="100%" y1="0%" y2="100%" class="stroke-border" />
            @for (row of lines; track row.name) {
              <g class="text-muted-foreground data-focus:text-primary" [attr.data-focus]="row.focus ? '' : null">
                <line
                  x1="0%"
                  x2="100%"
                  [attr.y1]="row.startY + '%'"
                  [attr.y2]="row.endY + '%'"
                  pathLength="1"
                  stroke-linecap="round"
                  class="motion-draw stroke-current stroke-2 [--motion-duration:var(--motion-duration-slower)] [--motion-ease:var(--motion-ease-in-out)]"
                  [attr.data-reveal]="view.pending() ? 'pending' : null"
                  [style.--motion-index]="row.index"
                />
                <circle cx="0%" [attr.cy]="row.startY + '%'" r="4" class="fill-current stroke-card stroke-2" />
                <circle
                  cx="100%"
                  [attr.cy]="row.endY + '%'"
                  r="4"
                  class="motion-reveal [--motion-delay:calc(var(--motion-duration-slower)+var(--motion-index)*var(--motion-stagger))] [--motion-reveal-distance:0px] fill-current stroke-card stroke-2"
                  [attr.data-reveal]="view.pending() ? 'pending' : null"
                  [style.--motion-index]="row.index"
                />
              </g>
            }
          </svg>

          <div class="grid">
            @for (row of rows; track row.name; let i = $index) {
              <span
                data-side="end"
                class="motion-reveal [--motion-delay:calc(var(--motion-duration-slower)+var(--motion-index)*var(--motion-stagger))] [--motion-reveal-distance:0px] relative col-start-1 row-start-1 -mt-2.5 flex h-5 items-center self-start data-focus:font-medium"
                [attr.data-focus]="row.focus ? '' : null"
                [attr.data-reveal]="view.pending() ? 'pending' : null"
                [style.--motion-index]="i"
                [style.top.rem]="row.endLabel"
                >{{ row.end | percent: '1.1-1' }}</span
              >
            }
          </div>
        </div>

        <div class="sr-only">
          <table>
            <caption>
              Sign-up rate by channel
            </caption>
            <thead>
              <tr>
                <th scope="col">Channel</th>
                <th scope="col">Q1</th>
                <th scope="col">Q2</th>
              </tr>
            </thead>
            <tbody>
              @for (row of rows; track row.name) {
                <tr>
                  <th scope="row">{{ row.name }}</th>
                  <td>{{ row.start | percent: '1.1-1' }}</td>
                  <td>{{ row.end | percent: '1.1-1' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class ChartSlope {
  protected readonly height = HEIGHT;
  protected readonly rows = this.#place();
  /** The rows in the order they are drawn. The line in focus is last, so it is on top. */
  protected readonly lines = [...this.rows].sort((a, b) => Number(!!a.focus) - Number(!!b.focus));

  #place() {
    const values = CHANNELS.flatMap(({ start, end }) => [start, end]);
    const [low, high] = [Math.min(...values), Math.max(...values)];
    // A line of room at the top and the bottom, for half a label and for one that had to move.
    const y = (value: number) => LINE + (high > low ? (high - value) / (high - low) : 0.5) * (HEIGHT - 2 * LINE);
    const startLabels = spread(CHANNELS.map(({ start }) => y(start)));
    const endLabels = spread(CHANNELS.map(({ end }) => y(end)));
    return CHANNELS.map((channel, at) => ({
      ...channel,
      index: at,
      startY: (100 * y(channel.start)) / HEIGHT,
      endY: (100 * y(channel.end)) / HEIGHT,
      startLabel: startLabels[at],
      endLabel: endLabels[at],
    }));
  }
}
