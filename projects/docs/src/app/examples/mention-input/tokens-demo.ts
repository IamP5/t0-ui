import { Component, computed, signal } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuHighlight,
  TriggerMenuList,
  TriggerMenuStatus,
} from '@/components/ui/mention-input/mention-input';
import { TokenInput, TokenInputEditor, TokenInputToken, TokenInputTokenDef } from '@/components/ui/tag-input/tag-input';
import type { TokenInputValue } from '@ui-sdk/angular/token-input';

@Component({
  selector: 'docs-mention-input-tokens-demo',
  imports: [
    Field,
    FieldDescription,
    FieldLabel,
    TokenInput,
    TokenInputEditor,
    TokenInputToken,
    TokenInputTokenDef,
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuEmpty,
    TriggerMenuHighlight,
    TriggerMenuList,
    TriggerMenuStatus,
  ],
  template: `
    <div t0Field class="w-full max-w-sm">
      <label t0FieldLabel>Assign a task</label>
      <div t0TokenInput [(value)]="value">
        <div t0TokenInputEditor placeholder="Type @ to mention someone"></div>
        <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
          <span class="truncate">&#64;{{ token.label }}</span>
        </span>
        <ng-container t0TriggerMenu [triggers]="triggers">
          <div t0TriggerMenuStatus></div>
          <div t0TriggerMenuContent>
            <span t0TriggerMenuHighlight></span>
            <div t0TriggerMenuEmpty>No one found</div>
            <div t0TriggerMenuList></div>
          </div>
        </ng-container>
      </div>
      <p t0FieldDescription>Notifies: {{ ids() }}</p>
    </div>
  `,
})
export class MentionInputTokensDemo {
  protected readonly triggers = [
    {
      char: '@',
      items: [
        { value: 'hollis', label: 'Hollis Grant' },
        { value: 'ines', label: 'Inès Moreau' },
        { value: 'kofi', label: 'Kofi Mensah' },
      ],
    },
  ];
  protected readonly value = signal<TokenInputValue>(['Ask ', { type: 'mention', value: 'kofi', label: 'Kofi Mensah' }, ' for the figures']);
  protected readonly ids = computed(() =>
    this.value()
      .flatMap((part) => (typeof part === 'string' ? [] : part.value))
      .join(', ') || 'no one',
  );
}
