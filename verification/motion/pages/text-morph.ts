import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { TextMorph } from '@/components/ui/text-morph/text-morph';

/** Texts whose letters a browser does not simply put one beside the other. */
const TEXTS: readonly (readonly [text: string, style?: string])[] = [
  ['AVATAR To Yes'],
  ['office fluffy'],
  ['Save all changes', 'letter-spacing: 2px; text-transform: uppercase'],
  ['in progress', 'text-transform: capitalize'],
  ['Crème brûlée 👩‍👩‍👧 ok'],
  ['שלום 12 world'],
  ['مرحبا بالعالم'],
  ['नमस्ते दुनिया'],
  ['Ready', 'font-style: italic; font-family: serif'],
];

@Component({
  selector: 'app-root',
  imports: [TextMorph],
  template: `
    <div class="p-10 text-4xl">
      <p><span id="label" t0TextMorph [text]="text()"></span><span id="next">|</span></p>
      <p id="centered" class="w-100 text-center"><span t0TextMorph [text]="text()"></span></p>
      <p id="line" class="text-base/6">The plan is <span id="inline" t0TextMorph [text]="text()"></span> <span id="word">{{ text() }}</span></p>
      <p><span id="slow" t0TextMorph [text]="slow()" class="[--motion-duration-morph:var(--motion-duration-slower)]"></span></p>
      <p class="leading-tight"><span id="beside" class="text-2xl tracking-wider uppercase" t0TextMorph [text]="text()"></span></p>
      <p><span id="empty" t0TextMorph [text]="gone()"></span></p>
      <p class="line"><button class="underline">Publish</button></p>
      <p class="line"><button class="underline"><span id="under" t0TextMorph [text]="under()"></span></button></p>
      <p class="line"><button><span id="own" class="underline" t0TextMorph [text]="under()"></span></button></p>
      @for (entry of texts; track $index) {
        <p class="native" [attr.style]="entry[1] ?? null"><span t0TextMorph [text]="drawn() ? entry[0] : ''"></span></p>
      }
    </div>
  `,
})
export class App {
  readonly text = signal('Publish');
  readonly slow = signal('Publish');
  readonly gone = signal('Saved');
  readonly under = signal('Publish');
  readonly drawn = signal(false);
  readonly texts = TEXTS;

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
