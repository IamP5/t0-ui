import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Chip, ChipGroup } from '@/components/ui/chip-group/chip-group';

@Component({
  selector: 'app-root',
  imports: [Chip, ChipGroup],
  template: `
    <div class="p-10">
      <div t0ChipGroup multiple [(value)]="value" aria-label="Topics" class="w-96">
        <button id="chip" t0Chip value="chip"><svg id="mark" data-show="selected"></svg><span id="text">Design</span></button>
        <button id="after" t0Chip value="after">After</button>
        <button id="both" t0Chip value="both">
          <svg id="idle" data-show="idle"></svg><svg id="both-mark" data-show="selected"></svg><span>Bus</span>
        </button>
        <button id="bare" t0Chip value="bare"><span id="bare-text">No mark</span></button>
        <button id="start" t0Chip value="start"><svg data-show="selected"></svg>On at first</button>
      </div>
    </div>
  `,
})
export class App {
  readonly value = signal<string[]>(['start']);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
