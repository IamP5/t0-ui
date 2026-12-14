import { DecimalPipe, PercentPipe } from '@angular/common';
import { Component } from '@angular/core';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { InView } from '@/lib/in-view';

const CELLS = 100;

// Neighbors are far apart in lightness, because a waffle has no labels of its own.
const PARTS = [
  { label: 'Video', value: 860, color: 'var(--chart-3)' },
  { label: 'Images', value: 480, color: 'var(--chart-1)' },
  { label: 'Documents', value: 260, color: 'var(--chart-2)' },
  { label: 'Free', value: 400, color: 'var(--muted)' },
];

/** Whole cells for each value. They always add up to 100, because the largest remainders take the cells that are left. */
function cellsOf(values: readonly number[]): number[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  const exact = values.map((value) => (total ? (value / total) * CELLS : 0));
  const cells = exact.map(Math.floor);
  const left = total ? CELLS - cells.reduce((sum, count) => sum + count, 0) : 0;
  const byRemainder = exact.map((_, at) => at).sort((a, b) => exact[b]! - cells[b]! - (exact[a]! - cells[a]!));
  for (const at of byRemainder.slice(0, left)) cells[at]!++;
  return cells;
}

@Component({
  selector: 't0-chart-waffle',
  host: { class: 'block' },
  imports: [Card, CardContent, CardDescription, CardHeader, CardTitle, DecimalPipe, InView, PercentPipe],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Storage</div>
        <div t0CardDescription>2,000 GB in this workspace. Each square is 1%.</div>
      </div>
      <div t0CardContent>
        <!-- Not on the content itself, which is a column in some styles. -->
        <div class="grid items-center gap-6 sm:grid-cols-2 sm:gap-8">
          <div t0InView #view="t0InView" aria-hidden="true" class="mx-auto grid w-full max-w-80 grid-cols-10 gap-1">
            @for (color of cells; track $index) {
              <span
                class="motion-reveal aspect-square rounded-[2px] ring-1 ring-foreground/10 ring-inset [--motion-reveal-distance:var(--motion-distance-md)]"
                [style.background-color]="color"
                [attr.data-reveal]="view.pending() ? 'pending' : null"
                [style.--motion-index]="$index / 10"
              ></span>
            }
          </div>
          <table class="w-full">
            <caption class="sr-only">
              Storage by type of file
            </caption>
            <thead class="sr-only">
              <tr>
                <th scope="col">Type</th>
                <th scope="col">Size</th>
                <th scope="col">Share</th>
              </tr>
            </thead>
            <tbody>
              @for (part of parts; track part.label) {
                <tr class="border-b last:border-0">
                  <th scope="row" class="py-2 text-start font-normal">
                    <span class="flex items-baseline gap-2">
                      <span aria-hidden="true" class="size-2.5 shrink-0 rounded-[2px] ring-1 ring-foreground/10 ring-inset" [style.background-color]="part.color"></span>
                      {{ part.label }}
                    </span>
                  </th>
                  <td class="py-2 ps-3 text-end whitespace-nowrap text-muted-foreground tabular-nums"><span dir="ltr">{{ part.value | number }} GB</span></td>
                  <td class="w-14 py-2 text-end font-medium tabular-nums">{{ part.cells / 100 | percent }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class ChartWaffle {
  readonly #counts = cellsOf(PARTS.map(({ value }) => value));
  protected readonly parts = PARTS.map((part, at) => ({ ...part, cells: this.#counts[at]! }));
  /** The color of each square, from the first row to the last. */
  protected readonly cells = this.parts.flatMap(({ color, cells }) => Array.from({ length: cells }, () => color));
}
