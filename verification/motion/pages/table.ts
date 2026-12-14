import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { TableReorderDemo } from '../../../projects/docs/src/app/examples/table/reorder-demo';

@Component({
  selector: 'app-root',
  imports: [TableReorderDemo],
  template: `<div class="p-10"><docs-table-reorder-demo /></div>`,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
