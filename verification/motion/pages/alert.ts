import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AlertDismissDemo } from '../../../projects/docs/src/app/examples/alert/dismiss-demo';
import { AlertStatusDemo } from '../../../projects/docs/src/app/examples/alert/status-demo';

// The demos of the docs page themselves, because a reader copies them.
@Component({
  selector: 'app-root',
  imports: [AlertDismissDemo, AlertStatusDemo],
  template: `
    <div class="p-10"><docs-alert-dismiss-demo id="dismiss" class="block" /></div>
    <div class="p-10"><docs-alert-status-demo id="status" class="block" /></div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
