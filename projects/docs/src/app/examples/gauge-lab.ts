import { Component } from '@angular/core';
import { Gauge, GaugeLabel, GaugeValue } from '@/components/ui/gauge/gauge';

@Component({
  selector: 'docs-gauge-lab',
  imports: [Gauge, GaugeLabel, GaugeValue],
  template: `
    <div class="flex flex-col gap-8">
      @for (shape of shapes; track shape) {
        <div class="flex flex-wrap items-end gap-6">
          @for (size of sizes; track size) {
            <div t0Gauge [shape]="shape" [size]="size" [value]="60" [attr.aria-label]="shape + ' ' + size">
              <span t0GaugeValue></span>
            </div>
          }
        </div>
        <div class="flex flex-wrap items-end gap-6">
          @for (value of [0, 2, 98, 100]; track value) {
            <div t0Gauge [shape]="shape" [value]="value">
              <span t0GaugeValue></span>
              <span t0GaugeLabel>{{ shape }} at {{ value }}</span>
            </div>
          }
        </div>
      }
      <div class="flex flex-wrap items-end gap-6">
        @for (value of [40, 80, 95]; track value) {
          <div t0Gauge [value]="value" [low]="75" [high]="90" [optimum]="0">
            <span t0GaugeValue></span>
            <span t0GaugeLabel>Level at {{ value }}</span>
          </div>
        }
        <div t0Gauge [value]="18" [max]="25" [getValueLabel]="seats">
          <span t0GaugeValue>18/25</span>
          <span t0GaugeLabel>Seats</span>
        </div>
        <div t0Gauge [value]="40" locale="de-DE" class="w-32" aria-label="Width of its own">
          <span t0GaugeValue class="text-xl text-primary"></span>
        </div>
      </div>
    </div>
  `,
})
export class GaugeLab {
  protected readonly shapes = ['arc', 'half', 'ring'] as const;
  protected readonly sizes = ['sm', 'default', 'lg'] as const;
  protected readonly seats = (value: number) => `${value} of 25 seats`;
}
