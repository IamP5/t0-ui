import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Kbd } from '@/components/ui/kbd/kbd';

@Component({
  selector: 'app-root',
  imports: [Kbd],
  template: `<div class="flex gap-6 p-10"><kbd id="key" t0Kbd [pressed]="pressed()">K</kbd><kbd id="plain" t0Kbd>K</kbd></div>`,
})
export class App {
  readonly pressed = signal(false);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
