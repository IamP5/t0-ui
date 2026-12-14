import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Button } from '@/components/ui/button/button';
import { IconMorph } from '@/components/ui/icon-morph/icon-morph';

// At 240px a unit of the grid is 10px.
@Component({
  selector: 'app-root',
  imports: [Button, IconMorph],
  template: `
    <div class="flex flex-wrap gap-4 p-4">
      @for (pair of pairs; track pair) {
        <svg t0IconMorph [id]="pair" [pair]="pair" [state]="second()" class="size-60" />
      }
      <button t0Button size="icon" aria-label="Menu"><svg id="in-button" t0IconMorph pair="menu-close" [state]="second()" /></button>
    </div>
    <!-- The pair of the docs page, "Your own pair", as an app adds it. -->
    <svg id="own" class="size-60" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      @for (line of own; track line.d) {
        <path
          class="origin-center [transform-box:fill-box]"
          [attr.d]="line.d"
          [style.translate]="line.translate"
          [style.rotate]="line.rotate"
        />
      }
    </svg>
  `,
})
export class App {
  readonly pairs = ['menu-close', 'plus-minus', 'plus-close', 'play-pause', 'chevron-down-up', 'arrow-right-check'] as const;
  readonly own: readonly { readonly d: string; readonly translate?: string; readonly rotate?: string }[] = [
    { d: 'M5 12h14', rotate: '-45deg' },
    { d: 'M12 5l7 7', translate: '-3.5px -1.45px', rotate: '-45deg' },
    { d: 'M12 19l7-7', translate: '1.45px -3.5px', rotate: '-45deg' },
  ];
  readonly second = signal(false);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
