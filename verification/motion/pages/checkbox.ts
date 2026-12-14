import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Checkbox } from '@/components/ui/checkbox/checkbox';

@Component({
  selector: 'app-root',
  imports: [Checkbox],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <button id="off" t0Checkbox [(checked)]="off" aria-label="Off"></button>
      <button id="on" t0Checkbox defaultChecked aria-label="On"></button>
      <button id="all" t0Checkbox [(checked)]="all" aria-label="All"></button>
    </div>
  `,
})
export class App {
  readonly off = signal<boolean | 'indeterminate'>(false);
  readonly all = signal<boolean | 'indeterminate'>('indeterminate');

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
