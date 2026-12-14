import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'app-root',
  imports: [Switch],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <button id="off" t0Switch aria-label="Off"></button>
      <button id="on" t0Switch defaultChecked aria-label="On"></button>
      <button id="small-off" t0Switch size="sm" aria-label="Small off"></button>
      <button id="small-on" t0Switch size="sm" defaultChecked aria-label="Small on"></button>
      <button id="read-only" t0Switch readOnly aria-label="Read-only"></button>
      <button id="disabled" t0Switch disabled aria-label="Disabled"></button>
    </div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
