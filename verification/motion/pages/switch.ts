import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { createSwitchController } from '@ui-sdk/angular/switch';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'app-root',
  imports: [Switch],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <button id="off" t0Switch aria-label="Off" (checkedChange)="changes.set(changes() + 1)"></button>
      <button id="on" t0Switch defaultChecked aria-label="On"></button>
      <button id="small-off" t0Switch size="sm" aria-label="Small off"></button>
      <button id="small-on" t0Switch size="sm" defaultChecked aria-label="Small on"></button>
      <button id="read-only" t0Switch readOnly aria-label="Read-only"></button>
      <button id="disabled" t0Switch disabled aria-label="Disabled"></button>
      <label id="label" class="flex items-center gap-3">
        Wi-Fi
        <button id="labelled" t0Switch [controller]="wifi"></button>
      </label>
      <button id="refused" t0Switch [checked]="kept()" (checkedChange)="asked.set(asked() + 1)" aria-label="Refused"></button>
    </div>
    <div class="h-[200vh]"></div>
  `,
})
export class App {
  readonly changes = signal(0);
  readonly wifi = createSwitchController();
  /** A parent that hears every change and keeps the switch off. */
  readonly kept = signal(false);
  readonly asked = signal(0);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
