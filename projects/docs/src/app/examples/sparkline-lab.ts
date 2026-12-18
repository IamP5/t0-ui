import { Component, signal } from '@angular/core';
import { Sparkline } from '@/components/ui/sparkline/sparkline';

@Component({
  selector: 'docs-sparkline-lab',
  imports: [Sparkline],
  template: `
    <div class="flex flex-col items-start gap-6">
      @for (series of all; track series.name) {
        <div class="flex flex-wrap items-center gap-6 text-sm">
          <span class="w-32">{{ series.name }}</span>
          @for (variant of variants; track variant) {
            <span t0Sparkline [variant]="variant" [data]="series.data" [label]="series.name + ' as ' + variant"></span>
          }
        </div>
      }

      <div class="flex flex-wrap items-center gap-6 text-sm">
        <span class="w-32">Own scale</span>
        <span t0Sparkline [data]="[4, 6, 5, 7]" [min]="0" [max]="20"></span>
        <span t0Sparkline variant="area" [data]="[4, 6, 5, 7]" [min]="0" [max]="20"></span>
        <span t0Sparkline variant="bars" [data]="[4, 6, 5, 7]" [max]="20"></span>
      </div>

      <div class="flex flex-wrap items-end gap-6">
        <span t0Sparkline [data]="long" class="size-4"></span>
        <span t0Sparkline [data]="long" class="h-6 w-16"></span>
        <span t0Sparkline variant="area" [data]="long" class="h-16 w-64 text-chart-1"></span>
      </div>

      <p class="text-sm">Load <span t0Sparkline [data]="long" class="h-4 w-12 text-muted-foreground"></span> in a line of text</p>

      <div dir="rtl"><span t0Sparkline variant="area" [data]="long"></span></div>

      @for (variant of variants; track variant) {
        <div class="flex flex-wrap items-center gap-6 text-sm">
          <span class="w-32">Scrub {{ variant }}</span>
          <span t0Sparkline interactive [variant]="variant" [data]="long" [label]="'Scrub ' + variant" class="h-12 w-48"></span>
        </div>
      }
      <div class="flex flex-wrap items-center gap-6 text-sm">
        <span class="w-32">Scrub, controlled</span>
        <span t0Sparkline interactive label="Scrub, controlled" [data]="long" [(activeIndex)]="index" class="h-12 w-48"></span>
        <span class="tabular-nums">{{ index() ?? 'none' }}</span>
      </div>
      <div dir="rtl" class="flex flex-wrap items-center gap-6 text-sm">
        <span class="w-32">Scrub in RTL</span>
        <span t0Sparkline interactive label="Scrub in RTL" [data]="long" class="h-12 w-48"></span>
      </div>
      <div class="flex flex-wrap items-center gap-6 text-sm">
        <span class="w-32">Scrub, one value</span>
        <span t0Sparkline interactive label="Scrub, one value" [data]="[7]" class="h-12 w-48"></span>
      </div>
    </div>
    <span t0Sparkline variant="area" [data]="long" class="mt-6 h-12 w-full"></span>
  `,
})
export class SparklineLab {
  protected readonly variants = ['line', 'area', 'bars'] as const;
  protected readonly index = signal<number | null | undefined>(null);
  protected readonly long = [3, 5, 4, 8, 7, 11, 9, 6, 8, 12, 15, 13, 16, 14, 19];
  protected readonly all = [
    { name: 'Rising', data: this.long },
    { name: 'Above and below zero', data: [4, 2, -3, -5, 1, 6, -2, 3] },
    { name: 'Flat', data: [5, 5, 5, 5] },
    { name: 'One value', data: [7] },
    { name: 'With a gap', data: [2, 6, NaN, 9, 4, 7] },
    { name: 'Empty', data: [] },
  ];
}
