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
import type { Token, TokenInputValue } from '@ui-sdk/angular/token-input';

const tag = (text: string): Token => ({ type: 'tag', value: text.toLowerCase(), label: text });

@Component({
  selector: 'docs-tag-input-lab',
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
    <div class="flex w-full max-w-md flex-col gap-5">
      <div t0TokenInput >
        <div t0TokenInputEditor aria-label="Plain text with no tokens" placeholder="Write something"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
          <span class="truncate">{{ token.label }}</span>
          <span t0TokenInputTokenRemove><svg lucideX /></span>
        </span>
      </div>
      <div t0TokenInput [createToken]="tag">
        <div t0TokenInputEditor aria-label="No tags yet" placeholder="Add a tag"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
          <span class="truncate">{{ token.label }}</span>
          <span t0TokenInputTokenRemove><svg lucideX /></span>
        </span>
      </div>
      <div t0TokenInput [createToken]="tag" [defaultValue]="few">
        <div t0TokenInputEditor aria-label="A few tags" placeholder="Add a tag"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
          <span class="truncate">{{ token.label }}</span>
          <span t0TokenInputTokenRemove><svg lucideX /></span>
        </span>
      </div>
      <div t0TokenInput [createToken]="tag" [defaultValue]="many">
        <div t0TokenInputEditor aria-label="Many tags" placeholder="Add a tag"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
          <span class="truncate">{{ token.label }}</span>
          <span t0TokenInputTokenRemove><svg lucideX /></span>
        </span>
      </div>
      <div t0TokenInput [createToken]="tag" [defaultValue]="long">
        <div t0TokenInputEditor aria-label="A long tag" placeholder="Add a tag"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
          <span class="truncate">{{ token.label }}</span>
          <span t0TokenInputTokenRemove><svg lucideX /></span>
        </span>
      </div>
      <div t0TokenInput [defaultValue]="mixed">
        <div t0TokenInputEditor aria-label="Tags inside text" placeholder="Add a tag"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
          <span class="truncate">{{ token.label }}</span>
          <span t0TokenInputTokenRemove><svg lucideX /></span>
        </span>
      </div>
      <div t0TokenInput [createToken]="tag" [defaultValue]="states">
        <div t0TokenInputEditor aria-label="Pending and unresolved tags" placeholder="Add a tag"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
          <span class="truncate">{{ token.label }}</span>
          <span t0TokenInputTokenRemove><svg lucideX /></span>
        </span>
      </div>
      <div t0TokenInput disabled [createToken]="tag" [defaultValue]="few">
        <div t0TokenInputEditor aria-label="Disabled tags" placeholder="Add a tag"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
          <span class="truncate">{{ token.label }}</span>
          <span t0TokenInputTokenRemove><svg lucideX /></span>
        </span>
      </div>
      <div t0TokenInput readOnly [createToken]="tag" [defaultValue]="few">
        <div t0TokenInputEditor aria-label="Read-only tags" placeholder="Add a tag"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
          <span class="truncate">{{ token.label }}</span>
          <span t0TokenInputTokenRemove><svg lucideX /></span>
        </span>
      </div>

      <div t0Field [invalid]="true">
        <label t0FieldLabel>Tags in an invalid field</label>
        <div t0TokenInput [createToken]="tag" [defaultValue]="few" required name="tags">
          <div t0TokenInputEditor placeholder="Add a tag"></div>
          <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
            <span class="truncate">{{ token.label }}</span>
            <span t0TokenInputTokenRemove><svg lucideX /></span>
          </span>
        </div>
        <p t0FieldDescription>Two at most.</p>
        <p t0FieldError>Remove a tag.</p>
      </div>

      <div class="flex flex-col gap-2">
        <div t0TokenInput [createToken]="tag" [(value)]="bound">
          <div t0TokenInputEditor aria-label="Controlled tags" placeholder="Add a tag"></div>
          <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
            <span class="truncate">{{ token.label }}</span>
            <span t0TokenInputTokenRemove><svg lucideX /></span>
          </span>
        </div>
        <span class="text-sm text-muted-foreground">Tags: {{ bound().length }}</span>
      </div>
    </div>
  `,
})
export class TagInputLab {
  protected readonly tag = tag;
  protected readonly few = [tag('Alpha'), tag('Beta')];
  protected readonly many = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven'].map(tag);
  protected readonly long = [tag('A tag whose text is much longer than the field that holds it, so the end of it is cut off and three dots stand there')];
  protected readonly mixed: TokenInputValue = ['Ask ', tag('Design'), ' and ', tag('Support'), ' before Friday'];
  protected readonly states: TokenInputValue = [
    { ...tag('Loading'), status: 'pending' },
    { ...tag('Unknown'), status: 'unresolved' },
  ];
  protected readonly bound = signal<TokenInputValue>([tag('First')]);
}
