import { Component, signal } from '@angular/core';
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
    <ng-container t0TriggerMenu [triggers]="triggers" [controller]="menu" [(open)]="suggesting">
      <div class="flex w-full max-w-sm flex-col gap-2">
        <div t0InputGroup>
          <!-- Enter belongs to the list while it has a row to choose. Otherwise it sends, also while the list says "Nothing found". -->
          <textarea
            #field
            t0InputGroupTextarea
            t0TriggerMenuInput
            aria-label="Chat message"
            placeholder="Write a message"
            [(value)]="text"
            [submitShortcut]="suggesting() && !empty.state().empty ? undefined : 'enter'"
            (submit)="enter($event.event)"
          ></textarea>
          <div t0InputGroupAddon align="block-end">
            <button t0InputGroupButton size="icon-xs" aria-label="Mention a person" (mousedown)="$event.preventDefault()" (click)="suggest('@', field)">
              <svg lucideAtSign />
            </button>
            <button t0InputGroupButton size="icon-xs" aria-label="Link a channel" (mousedown)="$event.preventDefault()" (click)="suggest('#', field)">
              <svg lucideHash />
            </button>
            <button t0InputGroupButton size="icon-xs" variant="default" aria-label="Send" class="ms-auto" (mousedown)="$event.preventDefault()" (action)="send()">
              <svg lucideArrowUp />
            </button>
          </div>
        </div>
        <p class="text-sm text-muted-foreground">{{ sent() }}</p>
      </div>
      <div t0TriggerMenuStatus></div>
      <div t0TriggerMenuContent>
        <span t0TriggerMenuHighlight></span>
        <div t0TriggerMenuEmpty #empty="t0TriggerMenuEmpty">Nothing found</div>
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

  protected readonly suggesting = signal(false);
  protected readonly text = signal('');
  protected readonly sent = signal('Nothing sent yet.');

  /** Enter that chose a suggestion and stays down repeats. The list is closed by then, so the repeat would send. */
  protected enter(event: Event | undefined): void {
    if (!(event as KeyboardEvent | undefined)?.repeat) this.send();
  }

  protected send(): void {
    const text = this.text().trim();
    if (!text) return;
    this.sent.set('Sent: ' + text);
    this.text.set('');
  }

  /**
   * A trigger opens the list only at a caret and after a space. So the caret goes to the end of what is selected
   * and of the word it is in, which a mention would cut in two, and a space is written after a word.
   */
  protected suggest(trigger: string, field: HTMLTextAreaElement): void {
    const end = field.selectionEnd + /^\S*/.exec(field.value.slice(field.selectionEnd))![0].length;
    field.setSelectionRange(end, end);
    const word = field.value.slice(0, end).split(/\s/).at(-1)!;
    if (word && !word.startsWith(trigger)) {
      this.menu.close();
      this.menu.insert(' ');
    }
    this.menu.open({ trigger });
  }
}
