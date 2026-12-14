import { Component, provideZonelessChangeDetection, viewChild } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { TextReveal } from '@/components/ui/text-reveal/text-reveal';

// In a window of 700px: #hero is on the screen, and the others are below it.
@Component({
  selector: 'app-root',
  imports: [TextReveal],
  template: `
    <h1 id="hero" t0TextReveal #hero="t0TextReveal" text="Made to move" class="text-4xl"></h1>
    <div style="height: 1400px"></div>
    <h2 id="rise" t0TextReveal text="Four words that rise" class="w-40 text-4xl"></h2>
    <h2 id="fade" t0TextReveal variant="fade" text="Four words that fade" class="text-4xl"></h2>
    <h2 id="blur" t0TextReveal variant="blur" text="Four words that clear" class="text-4xl"></h2>
    <h2 id="long" t0TextReveal by="char" text="Every letter of this has a turn" class="text-4xl"></h2>
    <h2 id="slow" t0TextReveal by="char" text="Every letter of this has a turn" class="text-4xl [--motion-stagger:60ms] [--motion-stagger-max:600ms]"></h2>
    <div style="height: 1400px"></div>
  `,
})
export class App {
  readonly hero = viewChild.required<TextReveal>('hero');

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
