import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { InView } from '@/lib/in-view';
import { CountUp, TextSplit } from '@/lib/text';

const TEXTS = {
  en: 'The quick brown fox jumps over the lazy dog and rests',
  ar: 'مرحبا بالعالم الجميل اليوم نعم',
  he: 'שלום עולם טוב מאוד היום',
  hi: 'नमस्ते दुनिया कैसे हो आज',
};
const HELD = 'motion-enter motion-fade motion-slide in-data-[reveal=pending]:[animation-play-state:paused] print:animate-none';

@Component({
  selector: 'app-root',
  imports: [CountUp, InView, TextSplit],
  template: `
    @for (text of texts; track text.id) {
      <div class="w-[220px]" [attr.dir]="text.dir">
        <p [id]="text.id + '-plain'">{{ text.text }}</p>
        <p [id]="text.id + '-split'" t0TextSplit [text]="text.text"></p>
      </div>
    }
    <h1 id="live" t0TextSplit [text]="live()"></h1>
    <p id="count" t0CountUp [value]="count()"></p>
    <div style="height: 2000px"></div>
    <h2 id="held" t0TextSplit t0InView text="Held until seen" [pieceClass]="held"></h2>
    <div style="height: 900px"></div>
  `,
})
export class App {
  protected readonly held = HELD;
  protected readonly texts = Object.entries(TEXTS).map(([id, text]) => ({ id, text, dir: id === 'ar' || id === 'he' ? 'rtl' : 'ltr' }));
  readonly live = signal('Saved to disk');
  readonly count = signal(10);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
