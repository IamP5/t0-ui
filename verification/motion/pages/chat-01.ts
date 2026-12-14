import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Chat } from '../../../projects/registry/src/blocks/chat-01/components/chat';
import { Chat01 } from '../../../projects/registry/src/blocks/chat-01/index';

// The answers of the block come after a wait, a few words at a time. A test that has to act in the middle
// of one gives the words itself: after `script()`, an answer holds what `say` gave it and ends on `end`.
let scripted = false;
let pieces: string[] = [];
let ended = false;
let wake = (): void => {};

async function* fromTest(): AsyncGenerator<string> {
  for (;;) {
    while (pieces.length) yield pieces.shift()!;
    if (ended) return;
    await new Promise<void>((resolve) => (wake = resolve));
  }
}

const saved = Chat.prototype['reply'];
Chat.prototype['reply'] = function (this: Chat, prompt, turn, signal) {
  return scripted ? fromTest() : saved.call(this, prompt, turn, signal);
};

@Component({ selector: 'app-root', imports: [Chat01], template: '<div id="box" [style.height]="box()"><t0-chat-01 /></div>' })
export class App {
  /** The height of the box around the block. Without one it is as high as its content, as the body of a page is. */
  readonly box = signal<string | null>(null);

  script(): void {
    scripted = true;
    pieces = [];
    ended = false;
  }

  say(text: string): void {
    pieces.push(text);
    wake();
  }

  end(): void {
    ended = true;
    wake();
  }

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
