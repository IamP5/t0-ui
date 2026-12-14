import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Progress } from '@/components/ui/progress/progress';

@Component({
  selector: 'app-root',
  imports: [Progress],
  template: `
    <div
      id="bar"
      t0Progress
      [value]="value()"
      aria-label="Upload"
      class="w-[400px] *:data-[slot=progress-track]:data-complete:motion-pop *:data-[slot=progress-track]:data-complete:[--motion-pop-from:0.96] *:data-[slot=progress-track]:data-complete:[--motion-delay:var(--motion-duration-morph)] *:data-[slot=progress-track]:data-complete:[animation-fill-mode:none]"
    ></div>
  `,
})
export class App {
  readonly value = signal<number | null>(20);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
