import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { LucideX } from '@lucide/angular';
import {
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  TokenInputTokenDef,
  TokenInputTokenRemove,
} from '@/components/ui/tag-input/tag-input';
import type { Token, TokenInputValue } from '@ui-sdk/angular/token-input';

const tag = (text: string): Token => ({ type: 'tag', value: text.toLowerCase(), label: text });

@Component({
  selector: 'app-root',
  imports: [LucideX, TokenInput, TokenInputEditor, TokenInputToken, TokenInputTokenDef, TokenInputTokenRemove],
  template: `
    <div class="flex flex-col gap-6 p-10">
      <button id="before">Before</button>
      <form (submit)="$event.preventDefault(); sent = sent + 1">
        <div t0TokenInput id="field" class="w-80" [createToken]="tag" [(value)]="value">
          <div t0TokenInputEditor id="editor" aria-label="Topics" placeholder="Add a topic"></div>
          <span *t0TokenInputTokenDef="let token" t0TokenInputToken [id]="'tag-' + token.value">
            <span class="truncate">{{ token.label }}</span>
            <span t0TokenInputTokenRemove [id]="'remove-' + token.value"><svg lucideX /></span>
          </span>
        </div>
      </form>
      <div t0TokenInput class="w-80">
        <div t0TokenInputEditor id="empty" aria-label="Empty" placeholder="Add a topic"></div>
      </div>
      <button id="after">After</button>
    </div>
  `,
})
export class App {
  protected readonly tag = tag;
  readonly value = signal<TokenInputValue>([tag('Angular'), tag('Signals'), tag('Forms')]);
  sent = 0;

  /** The labels of the tokens, and the text between them in quotes. */
  read(): string[] {
    return this.value().map((part) => (typeof part === 'string' ? `"${part}"` : part.label));
  }

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
