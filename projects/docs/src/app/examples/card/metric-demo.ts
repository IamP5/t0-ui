import { Component } from '@angular/core';
import { LucideTrendingDown, LucideTrendingUp } from '@lucide/angular';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { Badge } from '@/components/ui/badge/badge';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Sparkline } from '@/components/ui/sparkline/sparkline';
import { InView } from '@/lib/in-view';

interface Metric {
  readonly label: string;
  readonly value: number;
  readonly format: Intl.NumberFormatOptions;
  readonly change: string;
  readonly up: boolean;
  readonly weeks: readonly number[];
}

@Component({
  selector: 'docs-card-metric-demo',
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
    <div t0InView margin="0px" #view="t0InView" class="grid w-full max-w-xl gap-4 sm:grid-cols-2">
      @for (metric of metrics; track metric.label) {
        <div t0Card>
          <div t0CardHeader>
            <div t0CardDescription>{{ metric.label }}</div>
            <div t0CardTitle class="text-2xl font-semibold">
              <span t0AnimatedCounter [value]="metric.value" [format]="metric.format" [start]="view.entered()"></span>
            </div>
            <div t0CardAction>
              <span t0Badge variant="outline">
                @if (metric.up) {
                  <svg lucideTrendingUp data-icon="inline-start" />
                } @else {
                  <svg lucideTrendingDown data-icon="inline-start" />
                }
                {{ metric.change }}
              </span>
            </div>
          </div>
          <div t0CardContent class="flex flex-col gap-2">
            <span t0Sparkline variant="area" [data]="metric.weeks" class="h-12 w-full"></span>
            <p class="text-xs text-muted-foreground">Last 12 weeks</p>
          </div>
        </div>
      }
    </div>
  `,
})
export class CardMetricDemo {
  protected readonly metrics: readonly Metric[] = [
    {
      label: 'Weekly revenue',
      value: 48_290,
      format: { style: 'currency', currency: 'USD', maximumFractionDigits: 0 },
      change: '+12.5%',
      up: true,
      weeks: [42_920, 43_410, 42_600, 43_950, 44_530, 43_780, 45_240, 45_810, 45_130, 46_620, 47_350, 48_290],
    },
    {
      label: 'Weekly sign-ups',
      value: 1_284,
      format: {},
      change: '-4.2%',
      up: false,
      weeks: [1_340, 1_352, 1_331, 1_346, 1_322, 1_334, 1_310, 1_325, 1_301, 1_312, 1_290, 1_284],
    },
  ];
}
