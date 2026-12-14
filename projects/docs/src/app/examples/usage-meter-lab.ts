import { Component } from '@angular/core';
import { Meter as MeterPrimitive } from '@ui-sdk/angular/meter';
import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from '@/components/ui/usage-meter/usage-meter';

@Component({
  selector: 'docs-usage-meter-lab',
  imports: [Meter, MeterIndicator, MeterLabel, MeterPrimitive, MeterTrack, MeterValue],
  template: `
    <div class="flex max-w-sm flex-col gap-6">
      <div t0Meter [value]="0">
        <span t0MeterLabel>Empty</span>
        <span t0MeterValue></span>
      </div>
      <div t0Meter [value]="100">
        <span t0MeterLabel>Full, with no levels</span>
        <span t0MeterValue></span>
      </div>
      @for (value of [40, 80, 95]; track value) {
        <div t0Meter [value]="value" [low]="75" [high]="90" [optimum]="0">
          <span t0MeterLabel>Less is better, {{ value }}</span>
          <span t0MeterValue></span>
        </div>
      }
      @for (value of [5, 20, 80]; track value) {
        <div t0Meter [value]="value" [low]="10" [high]="30" [optimum]="100">
          <span t0MeterLabel>More is better, {{ value }}</span>
          <span t0MeterValue></span>
        </div>
      }
      @for (value of [12, 21, 28]; track value) {
        <div t0Meter [value]="value" [min]="10" [max]="30" [low]="18" [high]="24" [format]="celsius">
          <span t0MeterLabel>The middle is best, {{ value }}</span>
          <span t0MeterValue></span>
        </div>
      }
      <div t0Meter [value]="720" [min]="300" [max]="850" [format]="decimal">
        <span t0MeterLabel>Credit score</span>
        <span t0MeterValue></span>
      </div>
      <div t0Meter [value]="750" [max]="1000" [getValueLabel]="requests">
        <span t0MeterLabel>API requests</span>
        <span t0MeterValue>750 / 1,000</span>
      </div>
      <div t0Meter [value]="40" locale="de-DE">
        <span t0MeterLabel>Auslastung</span>
        <span t0MeterValue></span>
      </div>
      <div t0Meter [value]="66" aria-label="No visible label"></div>
      <div t0Meter [value]="58" dir="rtl">
        <span t0MeterLabel>التخزين</span>
        <span t0MeterValue></span>
      </div>
      <div uiMeter [value]="35" class="flex flex-wrap gap-2">
        <span t0MeterLabel>Parts with classes of their own</span>
        <div t0MeterTrack class="h-4"><div t0MeterIndicator class="bg-chart-2"></div></div>
      </div>
    </div>
  `,
})
export class UsageMeterLab {
  protected readonly celsius = { style: 'unit', unit: 'celsius' } as const;
  protected readonly decimal = { style: 'decimal' } as const;
  protected readonly requests = (value: number) => `${value} of 1000 requests`;
}
