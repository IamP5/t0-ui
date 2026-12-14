import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { DataTable01 } from '@/blocks/data-table-01/index';

@Component({ selector: 'app-root', imports: [DataTable01], template: `<t0-data-table-01 />` })
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
