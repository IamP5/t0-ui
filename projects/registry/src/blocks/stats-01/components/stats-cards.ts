import { Component } from '@angular/core';
import { LucideTrendingDown, LucideTrendingUp } from '@lucide/angular';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { Badge } from '@/components/ui/badge/badge';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Sparkline } from '@/components/ui/sparkline/sparkline';
import { InView } from '@/lib/in-view';

interface Stat {
  readonly label: string;
  readonly value: number;
  readonly format: Intl.NumberFormatOptions;
  readonly change: string;
  readonly up: boolean;
  readonly note: string;
  readonly months: readonly number[];
}

const STATS: readonly Stat[] = [
  {
    label: 'Active teams',
    value: 12_480,
    format: {},
    change: '+18.2%',
    up: true,
    note: 'Teams that signed in last month',
    months: [10_560, 10_720, 10_690, 10_940, 11_120, 11_080, 11_390, 11_570, 11_720, 11_960, 12_210, 12_480],
  },
  {
    label: 'Requests a day',
    value: 48_250_000,
    format: { notation: 'compact', minimumFractionDigits: 1 },
    change: '+31.4%',
    up: true,
    note: 'On average over a week',
    months: [36.7, 37.9, 38.2, 37.6, 39.8, 41.1, 42.7, 42.2, 44.0, 45.9, 47.1, 48.25],
  },
  {
    label: 'Response time',
    value: 84,
    format: { style: 'unit', unit: 'millisecond' },
    change: '-12.5%',
    up: false,
    note: 'Median of all requests',
    months: [96, 97, 94, 95, 92, 93, 90, 89, 90, 87, 85, 84],
  },
  {
    label: 'Uptime',
    value: 0.9998,
    format: { style: 'percent', minimumFractionDigits: 2 },
    change: '+0.03%',
    up: true,
    note: 'All regions together',
    months: [99.95, 99.96, 99.94, 99.97, 99.96, 99.97, 99.98, 99.96, 99.97, 99.98, 99.97, 99.98],
  },
];

@Component({
  selector: 't0-stats-cards',
  host: { class: 'block' },
  imports: [
    AnimatedCounter,
    Badge,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    InView,
    LucideTrendingDown,
    LucideTrendingUp,
    Sparkline,
  ],
  template: `
    <ul role="list" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      @for (stat of stats; track stat.label) {
        <li t0Card>
          <div t0CardHeader>
            <div t0CardDescription>{{ stat.label }}</div>
            <!--
              The number rolls when it is itself on the screen, and not when the first pixels of its card are. One that is
              there at load is final and stays. A style may write titles in capitals, and MS is not ms.
            -->
            <div t0CardTitle t0InView #view="t0InView" class="motion-reveal text-2xl font-semibold normal-case [--motion-reveal-distance:0px]">
              <span t0AnimatedCounter [value]="stat.value" [format]="stat.format" [start]="view.entered()"></span>
            </div>
            <div t0CardAction>
              <span t0Badge variant="outline">
                @if (stat.up) {
                  <svg lucideTrendingUp data-icon="inline-start" />
                } @else {
                  <svg lucideTrendingDown data-icon="inline-start" />
                }
                <span dir="ltr">{{ stat.change }}</span>
              </span>
            </div>
          </div>
          <div t0CardContent class="flex flex-col gap-2">
            <span t0Sparkline variant="area" [data]="stat.months" class="h-12 w-full text-primary"></span>
            <p class="text-xs text-muted-foreground">{{ stat.note }}</p>
          </div>
        </li>
      }
    </ul>
  `,
})
export class StatsCards {
  protected readonly stats = STATS;
}
