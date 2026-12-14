import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Sparkline } from '@/components/ui/sparkline/sparkline';

// In a window of 700px: #top is on the screen and the others are below it.
@Component({
  selector: 'app-root',
  imports: [Sparkline],
  template: `
    <div class="p-10">
      <span id="top" t0Sparkline [data]="data()"></span>
      <div style="height: 1200px"></div>
      <span id="line" t0Sparkline [data]="data()"></span>
      <span id="area" t0Sparkline variant="area" [data]="data()"></span>
      <span id="bars" t0Sparkline variant="bars" [data]="data()"></span>
      <div id="box" class="w-64"><span id="wide" t0Sparkline [data]="data()" class="h-4 w-full"></span></div>
      <div style="height: 600px"></div>
    </div>
  `,
})
export class App {
  readonly data = signal([2, 6, 4, 9, 1]);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
