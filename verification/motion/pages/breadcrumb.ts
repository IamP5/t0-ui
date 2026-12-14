import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { BreadcrumbPathDemo } from '../../../projects/docs/src/app/examples/breadcrumb/path-demo';

// The demo of the docs page itself, because a reader copies it.
@Component({
  selector: 'app-root',
  imports: [BreadcrumbPathDemo],
  template: `<div class="p-10"><docs-breadcrumb-path-demo /></div>`,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
