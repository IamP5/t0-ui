import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { ItemRevealDemo } from '../../../projects/docs/src/app/examples/item/reveal-demo';

@Component({
  selector: 'app-root',
  imports: [ItemRevealDemo],
  template: `
    <div style="height: 1500px"></div>
    <docs-item-reveal-demo id="demo" class="block" />
    <div style="height: 1500px"></div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
