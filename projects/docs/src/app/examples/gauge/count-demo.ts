import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Gauge, GaugeLabel, GaugeValue } from '@/components/ui/gauge/gauge';
import { CountUp } from '@/lib/text';

@Component({
  selector: 'docs-gauge-count-demo',
  imports: [Button, CountUp, Gauge, GaugeLabel, GaugeValue],
  template: `
    <div class="flex flex-col items-center gap-4">
      <div t0Gauge #gauge="t0Gauge" size="lg" [value]="score()" [format]="{ style: 'decimal' }">
        <span t0GaugeValue><span t0CountUp [value]="score()" [start]="!gauge.pending()"></span></span>
        <span t0GaugeLabel>Page speed score</span>
      </div>
      <button t0Button variant="outline" size="sm" (click)="measure()">Measure again</button>
    </div>
  `,
})
export class GaugeCountDemo {
  readonly #scores = [78, 92, 41];
  protected readonly score = signal(this.#scores[0]!);

  protected measure(): void {
    this.score.update((score) => this.#scores[(this.#scores.indexOf(score) + 1) % this.#scores.length]!);
  }
}
