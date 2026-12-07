import { Component } from '@angular/core';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card/card';
import { ItemActions, ItemContent, ItemGroup, ItemLink, ItemMedia, ItemTitle } from '@/components/ui/item/item';

const CIRCUMFERENCE = 2 * Math.PI * 42.5;

const dashes = (percentage: number) =>
  `${(Math.min(Math.max(percentage, 0), 100) / 100) * CIRCUMFERENCE} ${CIRCUMFERENCE}`;

@Component({
  selector: 't0-usage-card',
  imports: [Card, CardContent, CardHeader, CardTitle, ItemActions, ItemContent, ItemGroup, ItemLink, ItemMedia, ItemTitle],
  template: `
    <div t0Card class="w-full max-w-sm gap-4">
      <div t0CardHeader>
        <div t0CardTitle class="px-1 text-sm">5 days remaining in cycle</div>
      </div>
      <div t0CardContent>
        <div t0ItemGroup class="gap-0">
          @for (item of items; track item.name) {
            <a t0ItemLink size="xs" class="px-0 group-hover/item-group:bg-transparent [a]:hover:bg-transparent" href="#">
              <div t0ItemMedia variant="icon" class="text-primary">
                <svg
                  aria-hidden="true"
                  fill="none"
                  height="16"
                  width="16"
                  stroke-width="2"
                  viewBox="0 0 100 100"
                  class="-rotate-90"
                >
                  <circle
                    cx="50"
                    cy="50"
                    r="42.5"
                    stroke-width="12"
                    stroke-dashoffset="0"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    class="opacity-20"
                    stroke="currentColor"
                    [style.stroke-dasharray]="track"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42.5"
                    stroke-width="12"
                    stroke-dashoffset="0"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke="currentColor"
                    class="transition-all duration-300"
                    [style.stroke-dasharray]="item.dashes"
                  />
                </svg>
              </div>
              <div t0ItemContent class="inline-block truncate">
                <div t0ItemTitle class="inline">{{ item.name }}</div>
              </div>
              <div t0ItemActions>
                <span class="font-mono text-xs font-medium text-muted-foreground tabular-nums">{{ item.value }}</span>
              </div>
            </a>
          }
        </div>
      </div>
    </div>
  `,
})
export class UsageCard {
  protected readonly track = dashes(100);
  protected readonly items = [
    { name: 'Edge Requests', value: '$1.83K', percentage: 67.34 },
    { name: 'Fast Data Transfer', percentage: 52.18, value: '$952.51' },
    { name: 'Monitoring data points', percentage: 89.42, value: '$901.20' },
    { name: 'Web Analytics Events', percentage: 45.67, value: '$603.71' },
    { name: 'ISR Writes', percentage: 26.23, value: '524.52K / 2M' },
    { name: 'Function Duration', percentage: 5.11, value: '5.11 GB Hrs / 1K GB Hrs' },
  ].map((item) => ({ ...item, dashes: dashes(item.percentage) }));
}
