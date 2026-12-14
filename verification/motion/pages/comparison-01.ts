import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Comparison01 } from '@/blocks/comparison-01/index';

@Component({
  selector: 'app-root',
  imports: [Comparison01],
  template: `
    <t0-comparison-01 />
    <div style="height: 900px"></div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
