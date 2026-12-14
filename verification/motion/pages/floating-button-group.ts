import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { FloatingButtonGroup, FloatingButtonGroupItem } from '@/components/ui/floating-button-group/floating-button-group';

@Component({
  selector: 'app-root',
  imports: [FloatingButtonGroup, FloatingButtonGroupItem],
  template: `
    <button id="toggle" (click)="open.set(!open())">Select</button>
    @for (side of sides; track side) {
      <div
        [id]="side"
        t0FloatingButtonGroup
        [open]="open()"
        [side]="side"
        [attr.aria-label]="side"
        class="fixed inset-0 m-auto h-fit"
      >
        <button t0FloatingButtonGroupItem>{{ side }}</button>
        <button [id]="'close-' + side" t0FloatingButtonGroupItem (click)="open.set(false)">Close</button>
      </div>
    }
    <div id="start-open" t0FloatingButtonGroup [presenceEnter]="false" aria-label="Open at first"><button t0FloatingButtonGroupItem>Fit</button></div>
    <button id="after">After</button>
  `,
})
export class App {
  readonly sides = ['bottom', 'top', 'start', 'end'] as const;
  readonly open = signal(false);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
