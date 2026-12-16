import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { InView } from '@/lib/in-view';

/** Locales that write from right to left, and some that do not, with a format that has a symbol. */
const TEXTS: readonly (readonly [locale: string, format: Intl.NumberFormatOptions])[] = ['ar-EG', 'ar-AE', 'he-IL', 'fa-IR', 'ur-PK', 'de-DE', 'hi-IN-u-nu-deva'].flatMap((locale) =>
  [{}, { style: 'currency', currency: 'EGP' }, { style: 'currency', currency: 'ILS' }, { style: 'currency', currency: 'IRR' }, { style: 'percent' }, { notation: 'compact' }].map((format) => [locale, format as Intl.NumberFormatOptions] as const),
);

@Component({
  selector: 'app-root',
  imports: [AnimatedCounter, InView],
  template: `
    <div class="flex flex-col items-start gap-6 p-10 text-4xl">
      <div><span id="counter" t0AnimatedCounter [value]="value()" [format]="format()" [start]="start()"></span></div>
      <div><span id="slow" t0AnimatedCounter [value]="value()" class="[&_.motion-roll]:[--motion-duration:var(--motion-duration-slower)]"></span></div>
      <p id="line" class="text-base">Total <span id="inline" t0AnimatedCounter [value]="1999"></span> <span id="word">1999</span></p>
      <!-- The mask draws both lines with grey edges, as the mask of a wheel draws its digits. -->
      <div id="italic" class="[mask-image:linear-gradient(#000,#000)]" style="font-family: sans-serif; font-kerning: none">
        <p class="w-100 ps-10 italic"><span t0AnimatedCounter [value]="7777" [format]="{ style: 'percent' }"></span></p>
        <p class="w-100 ps-10 tabular-nums italic">{{ written(['en-US', { style: 'percent' }], 7777) }}</p>
      </div>
      <div id="native">
        @for (text of texts; track $index) {
          @for (value of [1234.5, -1234.5]; track value) {
            <div class="pair text-base">
              <span t0AnimatedCounter [value]="value" [locale]="text[0]" [format]="text[1]"></span>
              <span class="tabular-nums">{{ written(text, value) }}</span>
            </div>
          }
        }
      </div>
      <div id="sizes">
        @for (size of [10, 11, 12, 13, 14, 15, 16, 30]; track size) {
          <p class="w-100 tabular-nums" [style.font-size.px]="size" style="font-family: sans-serif; font-weight: 600; line-height: 1.45; padding-block: 0.3px"><span t0AnimatedCounter [value]="value()" [format]="{ useGrouping: false }"></span>&ngsp;<span>{{ value() }}</span></p>
        }
      </div>
      <p id="below" t0InView margin="0px" #view="t0InView" t0AnimatedCounter [value]="3579" [start]="view.entered()"></p>
    </div>
  `,
})
export class App {
  readonly value = signal(1239);
  readonly format = signal<Intl.NumberFormatOptions>({});
  readonly start = signal(true);
  readonly texts = TEXTS;

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  written([locale, format]: (typeof TEXTS)[number], value: number) {
    return new Intl.NumberFormat(locale, format).format(value);
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
