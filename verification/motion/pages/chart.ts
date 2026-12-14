import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { ChartContainer, type ChartFactory } from '@/components/ui/chart/chart';

const draws: Record<string, number> = { top: 0, below: 0 };
const bars =
  (name: string): ChartFactory =>
  (element) => {
    draws[name]!++;
    return new XYContainer<number>(
      element,
      { yDomain: [0, 4], components: [new GroupedBar<number>({ x: (_, index) => index, y: (value) => value })] },
      [4, 4, 4],
    );
  };

// Each bar is as high as its chart, so the height of one says how far the animation is.
@Component({
  selector: 'app-root',
  imports: [ChartContainer],
  template: `
    <div id="top" t0ChartContainer [config]="{}" [chart]="top" label="Top" class="aspect-auto h-50 w-100"></div>
    <div style="height: 1500px"></div>
    <div id="below" t0ChartContainer [config]="{}" [chart]="below" label="Below" class="aspect-auto h-50 w-100"></div>
    <div style="height: 1500px"></div>
  `,
})
export class App {
  readonly draws = draws;
  protected readonly top = bars('top');
  protected readonly below = bars('below');

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
