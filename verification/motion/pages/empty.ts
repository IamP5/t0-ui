import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { EmptyRevealDemo } from '../../../projects/docs/src/app/examples/empty/reveal-demo';

@Component({
  selector: 'app-root',
  imports: [EmptyRevealDemo],
  template: `
    <div style="height: 1500px"></div>
    <docs-empty-reveal-demo id="demo" class="block" />
    <div style="height: 1500px"></div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
