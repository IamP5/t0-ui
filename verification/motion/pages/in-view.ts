import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { InView, Stagger, StaggerItem } from '@/lib/in-view';
import { CountUp } from '@/lib/text';

// In a window of 700px: #above is on the screen, #strip is in the bottom 10% that the default margin
// leaves out, and #end is too short to ever pass that edge.
@Component({
  selector: 'app-root',
  imports: [CountUp, InView, Stagger, StaggerItem],
  template: `
    <h1 id="above" t0InView class="motion-reveal h-20">Above the fold</h1>
    <p id="counter" class="h-10" t0InView margin="0px" #first="t0InView" t0CountUp [value]="total()" [start]="first.entered()"></p>
    <div style="height: 530px"></div>
    <p id="strip" t0InView class="motion-reveal h-8">At the bottom edge</p>
    <div style="height: 900px"></div>
    <p id="below" t0InView class="motion-reveal h-20">Below the fold</p>
    <p id="count" class="h-10" t0InView margin="0px" #later="t0InView" t0CountUp [value]="total()" [start]="later.entered()"></p>
    <ul id="list" t0Stagger>
      @for (item of ['s0', 's1', 's2']; track item) {
        <li [id]="item" t0StaggerItem t0InView class="motion-reveal h-10">{{ item }}</li>
      }
    </ul>
    <div style="height: 900px"></div>
    <p id="end" t0InView class="motion-reveal h-8">The end</p>
  `,
})
export class App {
  readonly total = signal(1200);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
