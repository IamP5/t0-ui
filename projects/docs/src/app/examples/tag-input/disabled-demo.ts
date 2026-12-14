import { Component } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { Field, FieldLabel } from '@/components/ui/field/field';
import {
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  TokenInputTokenDef,
  TokenInputTokenRemove,
} from '@/components/ui/tag-input/tag-input';
import type { Token } from '@ui-sdk/angular/token-input';

const tag = (text: string): Token => ({ type: 'tag', value: text.toLowerCase(), label: text });

@Component({
  selector: 'docs-tag-input-disabled-demo',
  imports: [
    Field,
    FieldLabel,
    LucideX,
    TokenInput,
    TokenInputEditor,
    TokenInputToken,
    TokenInputTokenDef,
    TokenInputTokenRemove,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-6">
      <div t0Field>
        <label t0FieldLabel>Disabled labels</label>
        <div t0TokenInput disabled [createToken]="tag" [defaultValue]="labels">
          <div t0TokenInputEditor></div>
          <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
            <span class="truncate">{{ token.label }}</span>
            <span t0TokenInputTokenRemove><svg lucideX /></span>
          </span>
        </div>
      </div>
      <div t0Field>
        <label t0FieldLabel>Read-only labels</label>
        <div t0TokenInput readOnly [createToken]="tag" [defaultValue]="labels">
          <div t0TokenInputEditor></div>
          <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
            <span class="truncate">{{ token.label }}</span>
            <span t0TokenInputTokenRemove><svg lucideX /></span>
          </span>
        </div>
      </div>
    </div>
  `,
})
export class TagInputDisabledDemo {
  protected readonly tag = tag;
  protected readonly labels = [tag('Bug'), tag('Needs review')];
}
