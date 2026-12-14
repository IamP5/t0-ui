import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { DataTable } from '@/blocks/dashboard-01/components/data-table';
import { data } from '@/blocks/dashboard-01/data';

@Component({
  selector: 'app-root',
  imports: [DataTable],
  template: `<div class="@container/main py-6"><t0-data-table [data]="rows" /></div>`,
})
export class App {
  protected readonly rows = data.slice(0, 20);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
