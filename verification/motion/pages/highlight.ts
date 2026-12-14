import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Toggle, ToggleGroup } from '@ui-sdk/angular/toggle';
import { Highlight, HighlightIndicator, HighlightItem } from '@/lib/highlight';

@Component({
  selector: 'app-root',
  imports: [Highlight, HighlightIndicator, HighlightItem, Toggle, ToggleGroup],
  template: `
    <div class="p-10">
      <div uiToggleGroup [defaultValue]="['b']" t0Highlight class="relative isolate flex w-fit gap-[3.3px] border p-1">
        <span id="toggled" t0HighlightIndicator class="-z-10 rounded-md bg-accent"></span>
        @for (value of ['a', 'b', 'c']; track value) {
          <button uiToggle t0HighlightItem [value]="value" [id]="value" [style.padding-inline.px]="pad()">Option {{ value }}</button>
        }
      </div>

      <div id="bar" t0Highlight mode="hover" itemSelector="button" class="relative isolate mt-8 flex w-fit">
        <span id="hovered" t0HighlightIndicator class="-z-10 bg-accent"></span>
        <button id="one" class="px-4">One</button>
        <button id="two" class="px-4">A longer two</button>
      </div>

      <div id="menu" popover t0Highlight mode="focus" class="absolute isolate m-auto w-64 border p-1" [style.transform]="scaled() ? 'scale(0.5)' : 'none'">
        <span id="focused" t0HighlightIndicator class="-z-10 bg-accent"></span>
        <button id="first" t0HighlightItem class="block w-full outline-none">First</button>
        <button id="second" t0HighlightItem class="block w-full outline-none">Second</button>
      </div>

      <div id="list" t0Highlight itemSelector="p" stateSelector="[data-on]" class="relative isolate mt-8 h-40 w-40 overflow-auto">
        <span id="listed" t0HighlightIndicator class="-z-10 bg-accent"></span>
        @for (row of rows(); track row) {
          <p class="h-8" [id]="row" [attr.data-on]="on() === row ? '' : null">{{ row }}</p>
        }
      </div>

      <div id="grown" t0Highlight itemSelector="p" stateSelector="p" class="relative isolate mt-8 w-40">
        <span id="pushed" t0HighlightIndicator class="-z-10 bg-accent"></span>
        <div class="transition-[height] ease-out [transition-duration:calc(400ms*var(--motion-speed))]" [style.height.px]="above()"></div>
        <p id="below">Below</p>
      </div>
    </div>
  `,
})
export class App {
  readonly pad = signal(12.3);
  readonly scaled = signal(true);
  readonly above = signal(0);
  readonly on = signal('r1');
  readonly rows = signal(Array.from({ length: 12 }, (_, index) => `r${index}`));

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
