import { Component } from '@angular/core';
import { LucideX } from '@lucide/angular';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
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
  selector: 'docs-tag-input-demo',
  imports: [
    Field,
    FieldDescription,
    FieldLabel,
    LucideX,
    TokenInput,
    TokenInputEditor,
    TokenInputToken,
    TokenInputTokenDef,
    TokenInputTokenRemove,
  ],
  template: `
    <div t0Field class="w-full max-w-sm">
      <label t0FieldLabel>Topics</label>
      <div t0TokenInput [createToken]="tag" [defaultValue]="topics">
        <div t0TokenInputEditor placeholder="Add a topic"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
          <span class="truncate">{{ token.label }}</span>
          <span t0TokenInputTokenRemove><svg lucideX /></span>
        </span>
      </div>
      <p t0FieldDescription>Press Enter or type a comma to add one.</p>
    </div>
  `,
})
export class TagInputDemo {
  protected readonly tag = tag;
  protected readonly topics = [tag('Angular'), tag('Design systems')];
}
