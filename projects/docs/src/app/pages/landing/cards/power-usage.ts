import { Component } from '@angular/core';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../create/generated/ui/card/card';
import { Separator } from '../../../create/generated/ui/separator/separator';

const DATA = [
  { hour: '6a', usage: 1.2 },
  { hour: '8a', usage: 2.8 },
  { hour: '10a', usage: 3.1 },
  { hour: '12p', usage: 2.4 },
  { hour: '2p', usage: 3.4 },
  { hour: '4p', usage: 2.9 },
  { hour: '6p', usage: 3.8 },
  { hour: '8p', usage: 3.2 },
];
const MAX = Math.max(...DATA.map((item) => item.usage));

// Upstream's app/(app)/(root)/cards/power-usage.tsx: eight bars drawn as elements.
@Component({
  selector: 'docs-landing-power-usage',
  imports: [Card, CardContent, CardDescription, CardHeader, CardTitle, Separator],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Power Usage</div>
        <div t0CardDescription>Whole Home</div>
      </div>
      <div t0CardContent class="flex flex-col gap-4">
        <div class="flex h-[140px] w-full items-end gap-2" role="img" aria-label="Power usage by hour">
          @for (item of data; track item.hour) {
            <div class="flex h-full flex-1 flex-col justify-end gap-1.5">
              <div class="min-h-2 rounded-t bg-chart-2" [style.height.%]="item.height"></div>
              <span class="text-center text-xs text-muted-foreground">{{ item.hour }}</span>
            </div>
          }
        </div>
        <div t0Separator></div>
        <div class="grid grid-cols-2 gap-4">
          <div class="flex flex-col gap-0.5">
            <span class="text-sm text-muted-foreground">Currently Using</span>
            <span class="text-lg font-semibold tabular-nums">3.4 kW</span>
          </div>
          <div class="flex flex-col gap-0.5">
            <span class="text-sm text-muted-foreground">Solar Gen</span>
            <span class="text-lg font-semibold tabular-nums">+1.2 kW</span>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class LandingPowerUsage {
  protected readonly data = DATA.map((item) => ({ ...item, height: (item.usage / MAX) * 100 }));
}
