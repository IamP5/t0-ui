import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { BadgeCountDemo } from '../../../projects/docs/src/app/examples/badge/count-demo';

@Component({
  selector: 'app-root',
  imports: [BadgeCountDemo],
  template: `<div class="p-10"><docs-badge-count-demo /></div>`,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
