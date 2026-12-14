import { Component, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuHighlight,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuList,
  TriggerMenuStatus,
} from '@/components/ui/mention-input/mention-input';
import { Textarea } from '@/components/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-mention-input-lab',
  imports: [
    Field,
    FieldError,
    FieldLabel,
    FormField,
    Input,
    PopupLazy,
    Textarea,
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuEmpty,
    TriggerMenuHighlight,
    TriggerMenuInput,
    TriggerMenuItem,
    TriggerMenuList,
    TriggerMenuStatus,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-5">
      <ng-container t0TriggerMenu [triggers]="triggers">
        <textarea t0Textarea t0TriggerMenuInput aria-label="No highlight part" placeholder="Each row draws its background"></textarea>
        <div t0TriggerMenuContent>
          <div t0TriggerMenuEmpty>No one found</div>
          <div t0TriggerMenuList></div>
        </div>
      </ng-container>

      <ng-container t0TriggerMenu [triggers]="triggers" [autoHighlight]="false" [loop]="false">
        <input t0Input t0TriggerMenuInput aria-label="Single line" placeholder="Enter submits until an arrow key chose a row" />
        <div t0TriggerMenuContent>
          <span t0TriggerMenuHighlight></span>
          <div t0TriggerMenuList></div>
        </div>
      </ng-container>

      <ng-container t0TriggerMenu [triggers]="triggers">
        <textarea t0Textarea t0TriggerMenuInput aria-label="Another accent" placeholder="The highlight in the primary color"></textarea>
        <div t0TriggerMenuContent class="[--accent-foreground:var(--primary-foreground)] [--accent:var(--primary)]">
          <span t0TriggerMenuHighlight></span>
          <div t0TriggerMenuList></div>
        </div>
      </ng-container>

      <ng-container t0TriggerMenu [triggers]="[{ char: '@' }]">
        <textarea t0Textarea t0TriggerMenuInput aria-label="Rows made on opening" placeholder="A long list, made when it opens"></textarea>
        <div t0TriggerMenuContent>
          <span t0TriggerMenuHighlight></span>
          <ng-container *t0PopupLazy>
            <div t0TriggerMenuList>
              @for (name of many; track name) {
                <div t0TriggerMenuItem [value]="name">{{ name }}</div>
              }
            </div>
          </ng-container>
        </div>
      </ng-container>

      <ng-container t0TriggerMenu [triggers]="triggers">
        <textarea t0Textarea t0TriggerMenuInput disabled aria-label="Disabled comment" placeholder="Disabled"></textarea>
        <div t0TriggerMenuContent><div t0TriggerMenuList></div></div>
      </ng-container>

      <ng-container t0TriggerMenu [triggers]="triggers">
        <div t0Field [invalid]="true">
          <label t0FieldLabel>Review</label>
          <textarea t0Textarea t0TriggerMenuInput></textarea>
          <p t0FieldError>Mention a reviewer.</p>
        </div>
        <div t0TriggerMenuContent><div t0TriggerMenuList></div></div>
      </ng-container>

      <div class="flex flex-col gap-2">
        <ng-container t0TriggerMenu [triggers]="triggers" [(open)]="open">
          <textarea t0Textarea t0TriggerMenuInput aria-label="Bound to a form" [formField]="note.text"></textarea>
          <div t0TriggerMenuStatus class="not-sr-only text-sm text-muted-foreground"></div>
          <div t0TriggerMenuContent><div t0TriggerMenuList></div></div>
        </ng-container>
        <span class="text-sm text-muted-foreground">{{ open() ? 'Open' : 'Closed' }}, {{ model().text.length }} characters</span>
      </div>
    </div>
  `,
})
export class MentionInputLab {
  protected readonly triggers = [{ char: '@', items: ['Hollis Grant', 'Inès Moreau', 'Kofi Mensah', 'Wren Takahashi'] }];
  protected readonly many = Array.from({ length: 40 }, (_, index) => ['Person', index + 1].join('-'));
  protected readonly open = signal(false);
  protected readonly model = signal({ text: '' });
  protected readonly note = form(this.model);
}
