import { Component } from '@angular/core';
import { LucideArrowUp, LucideAtSign, LucideHash } from '@lucide/angular';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupTextarea } from '@/components/ui/input-group/input-group';
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuHighlight,
  TriggerMenuInput,
  TriggerMenuList,
  TriggerMenuStatus,
} from '@/components/ui/mention-input/mention-input';
import { createTriggerMenuController } from '@ui-sdk/angular/trigger-menu';

@Component({
  selector: 'docs-mention-input-composer-demo',
  imports: [
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupTextarea,
    LucideArrowUp,
    LucideAtSign,
    LucideHash,
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuEmpty,
    TriggerMenuHighlight,
    TriggerMenuInput,
    TriggerMenuList,
    TriggerMenuStatus,
  ],
  template: `
    <ng-container t0TriggerMenu [triggers]="triggers" [controller]="menu">
      <div t0InputGroup class="w-full max-w-sm">
        <textarea #field t0InputGroupTextarea t0TriggerMenuInput aria-label="Chat message" placeholder="Write a message"></textarea>
        <div t0InputGroupAddon align="block-end">
          <button t0InputGroupButton size="icon-xs" aria-label="Mention a person" (mousedown)="$event.preventDefault()" (click)="suggest('@', field)">
            <svg lucideAtSign />
          </button>
          <button t0InputGroupButton size="icon-xs" aria-label="Link a channel" (mousedown)="$event.preventDefault()" (click)="suggest('#', field)">
            <svg lucideHash />
          </button>
          <button t0InputGroupButton size="icon-xs" variant="default" aria-label="Send" class="ms-auto"><svg lucideArrowUp /></button>
        </div>
      </div>
      <div t0TriggerMenuStatus></div>
      <div t0TriggerMenuContent>
        <span t0TriggerMenuHighlight></span>
        <div t0TriggerMenuEmpty>Nothing found</div>
        <div t0TriggerMenuList></div>
      </div>
    </ng-container>
  `,
})
export class MentionInputComposerDemo {
  protected readonly menu = createTriggerMenuController();
  protected readonly triggers = [
    { char: '@', items: ['Hollis Grant', 'Inès Moreau', 'Kofi Mensah', 'Wren Takahashi'] },
    { char: '#', items: ['design', 'engineering', 'general', 'support'] },
  ];

  /** A trigger opens the list only after a space, so this writes one after a word. */
  protected suggest(trigger: string, { value, selectionStart }: HTMLTextAreaElement): void {
    const word = value.slice(0, selectionStart).split(/\s/).at(-1)!;
    if (word && !word.startsWith(trigger)) {
      this.menu.close();
      this.menu.insert(' ');
    }
    this.menu.open({ trigger });
  }
}
