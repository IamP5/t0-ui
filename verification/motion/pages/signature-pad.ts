import { Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { SignaturePad, SignaturePadCanvas, SignaturePadClear, type Signature } from '@/components/ui/signature-pad/signature-pad';

const line = (y: number) => [40, 80, 120, 160].map((x) => ({ x, y, width: 4 }));

@Component({
  selector: 'app-root',
  imports: [SignaturePad, SignaturePadCanvas, SignaturePadClear],
  template: `
    <div class="flex flex-col items-start gap-6 p-4">
      <!-- The canvas is 400 by 160 pixels inside its border. -->
      <div id="box" t0SignaturePad #pad="t0SignaturePad" [value]="value()" (valueChange)="take($event)" class="w-[402px]">
        <canvas t0SignaturePadCanvas id="pad" class="aspect-auto h-[162px]"></canvas>
        <button t0SignaturePadClear id="clear">Clear</button>
      </div>
      <div id="closed" hidden>
        <div t0SignaturePad readOnly [defaultValue]="saved" class="w-[202px]"><canvas t0SignaturePadCanvas id="saved" class="aspect-auto h-[82px]" aria-label="Saved"></canvas></div>
      </div>
    </div>
  `,
})
export class App {
  readonly value = signal<Signature | null>(null);
  readonly saved: Signature = { width: 400, height: 160, strokes: [line(40), line(120)] };
  readonly pad = viewChild.required<SignaturePad>('pad');
  /** How long the app takes to give a new value back, as one that saves it first. */
  wait = 0;

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  take(value: Signature | null) {
    if (this.wait) setTimeout(() => this.value.set(value), this.wait);
    else this.value.set(value);
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
