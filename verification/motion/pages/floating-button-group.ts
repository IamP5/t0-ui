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
    <div class="mt-20 w-60">
      <div id="narrow" t0FloatingButtonGroup [presenceEnter]="false" aria-label="Narrow">
        <span id="text">12 of 48 selected</span>
        <button id="first-item" t0FloatingButtonGroupItem>Archive</button>
        <button t0FloatingButtonGroupItem>Move to a folder</button>
        <button id="last-item" t0FloatingButtonGroupItem>Delete</button>
      </div>
    </div>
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
