import { Component, signal } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
import {
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  TokenInputTokenDef,
  TokenInputTokenRemove,
} from '@/components/ui/tag-input/tag-input';
import type { Token, TokenInputValue, TokenInputValueChange } from '@ui-sdk/angular/token-input';

@Component({
  selector: 'docs-tag-input-emails-demo',
  imports: [
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
    LucideX,
    TokenInput,
    TokenInputEditor,
    TokenInputToken,
    TokenInputTokenDef,
    TokenInputTokenRemove,
  ],
  template: `
    <div t0Field class="w-full max-w-sm" [invalid]="wrong()">
      <label t0FieldLabel>Invite people</label>
      <div t0TokenInput [createToken]="email" [(value)]="people" [separator]="separator" (beforeValueChange)="typing($event)">
        <div t0TokenInputEditor placeholder="name@example.com"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
          <span class="truncate">{{ token.label }}</span>
          <span t0TokenInputTokenRemove><svg lucideX /></span>
        </span>
      </div>
      @if (wrong()) {
        <p t0FieldError>Enter a full email address.</p>
      } @else {
        <p t0FieldDescription>You can paste a list.</p>
      }
    </div>
  `,
})
export class TagInputEmailsDemo {
  protected readonly separator = /[,;\s]/;
  protected readonly people = signal<TokenInputValue>([{ type: 'email', value: 'ada@example.com', label: 'ada@example.com' }]);
  protected readonly wrong = signal(false);

  protected typing({ reason }: TokenInputValueChange): void {
    if (reason === 'input-change') this.wrong.set(false);
  }

  protected readonly email = (text: string): Token | null => {
    const valid = /^\S+@\S+\.\S+$/.test(text);
    if (!valid) this.wrong.set(true);
    return valid ? { type: 'email', value: text.toLowerCase(), label: text } : null;
  };
}
