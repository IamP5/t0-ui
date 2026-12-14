import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Calendar } from '@/components/ui/calendar/calendar';

@Component({
  selector: 'app-root',
  imports: [Calendar],
  template: `
    <div class="flex items-start gap-6 p-10">
      <div id="one" t0Calendar aria-label="Appointment" defaultValue="2026-10-16" [(month)]="month"></div>
      <div id="two" t0Calendar aria-label="Trip" [months]="2" defaultMonth="2026-10" today="2026-10-28"></div>
      <div id="now" t0Calendar aria-label="Now"></div>
      <div id="still" t0Calendar aria-label="Still" data-motion="none" defaultMonth="2026-10"></div>
    </div>
  `,
})
export class App {
  readonly month = signal('2026-10');

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
