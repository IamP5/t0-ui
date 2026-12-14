import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Reaction, ReactionCount, Reactions } from '@/components/ui/reactions/reactions';
import { ReactionsPickerDemo } from '../../../projects/docs/src/app/examples/reactions/picker-demo';

@Component({
  selector: 'app-root',
  imports: [Reaction, ReactionCount, Reactions, ReactionsPickerDemo],
  template: `
    <div class="flex flex-col gap-10 p-40">
      <div t0Reactions multiple [(value)]="mine" aria-label="Reactions">
        <button id="nine" t0Reaction value="nine">
          <span id="emoji" role="img" aria-label="Thumbs up">👍</span>
          <span id="count" t0ReactionCount [value]="9 + (mine().includes('nine') ? 1 : 0)"></span>
        </button>
        <button id="after" t0Reaction value="after">
          <span id="after-emoji" role="img" aria-label="Heart">❤️</span>
          <span t0ReactionCount [value]="4"></span>
        </button>
      </div>
      <docs-reactions-picker-demo id="picker" />
    </div>
  `,
})
export class App {
  readonly mine = signal<string[]>(['after']);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
