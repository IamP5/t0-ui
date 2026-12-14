import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { createTreeController } from '@ui-sdk/angular/tree';
import { JsonViewer } from '@/components/ui/json-viewer/json-viewer';

@Component({
  selector: 'app-root',
  imports: [JsonViewer],
  template: `
    <div class="flex flex-col items-start gap-8 p-10">
      <button id="before">Before</button>
      <div t0JsonViewer id="viewer" class="w-80" aria-label="Order" name="order" pageSize="3" [value]="value()" [controller]="controller"></div>
      <button id="after">After</button>
      <div t0JsonViewer id="texts" class="w-80" aria-label="Texts" name="texts" [value]="texts"></div>
    </div>
  `,
})
export class App {
  readonly value = signal<unknown>({
    id: 7,
    customer: { name: 'Ada', city: 'London' },
    items: [1, 2, 3, 4, 5, 6, 7].map((amount) => ({ amount })),
  });
  readonly texts = { long: 'word '.repeat(80), wide: Object.fromEntries(['first', 'second', 'third'].map((key) => [`the_${key}_key_of_a_wide_object`, 1])) };
  readonly controller = createTreeController();
  readonly copies: string[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
