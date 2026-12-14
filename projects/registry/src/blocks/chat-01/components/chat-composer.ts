import { Component, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { LucideArrowUp, LucideAtSign, LucideSquare } from '@lucide/angular';
import type { ButtonAction } from '@ui-sdk/angular/button';
import { createTriggerMenuController, type TriggerDefinition } from '@ui-sdk/angular/trigger-menu';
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
import { isSecondClick, pressOnce } from '@/lib/press';
import { PEOPLE } from './replies';

@Component({
  selector: 't0-chat-composer',
  imports: [
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    InputGroupTextarea,
    LucideArrowUp,
    LucideAtSign,
    LucideSquare,
    TriggerMenu,
    TriggerMenuContent,
    TriggerMenuEmpty,
    TriggerMenuHighlight,
    TriggerMenuInput,
    TriggerMenuList,
    TriggerMenuStatus,
  ],
  host: { class: 'block' },
  template: `
    <ng-container t0TriggerMenu [triggers]="triggers" [controller]="menu" [(open)]="suggesting">
      <div t0InputGroup>
        <!--
          While the list has a person to choose, Enter writes that one. Otherwise it sends, also while the list says
          that it found no one, and Shift+Enter starts a line.
        -->
        <textarea
          #field
          t0InputGroupTextarea
          t0TriggerMenuInput
          autoResize
          class="max-h-40"
          aria-label="Message"
          placeholder="Ask anything, @ to mention"
          [(value)]="text"
          [submitShortcut]="suggesting() && !empty.state().empty ? undefined : 'enter'"
          (submit)="enter($event.event)"
        ></textarea>
        <div t0InputGroupAddon align="block-end">
          <button
            t0InputGroupButton
            size="icon-xs"
            aria-label="Mention someone"
            (mousedown)="$event.preventDefault()"
            (keydown)="pressOnce($event)"
            (click)="suggest(field)"
          >
            <svg lucideAtSign />
          </button>
          <!-- One button sends and stops. It stays when an answer is stopped, so it keeps the focus. -->
          <button
            t0InputGroupButton
            size="icon-xs"
            variant="default"
            class="ms-auto"
            focusableWhenDisabled
            [attr.aria-label]="busy() ? 'Stop' : 'Send'"
            [disabled]="!busy() && !text().trim()"
            (keydown)="pressOnce($event)"
            (action)="press($event)"
          >
            <span class="motion-swap">
              <svg lucideArrowUp [attr.data-swap]="busy() ? 'out' : null" />
              <svg lucideSquare class="size-2.5 fill-current" [attr.data-swap]="busy() ? null : 'out'" />
            </span>
          </button>
        </div>
      </div>
      <div t0TriggerMenuStatus></div>
      <!-- Above the field, over the conversation. Below it, the list would cover the buttons and leave the card. -->
      <div t0TriggerMenuContent side="top">
        <span t0TriggerMenuHighlight></span>
        <div t0TriggerMenuEmpty #empty="t0TriggerMenuEmpty">No one found</div>
        <div t0TriggerMenuList></div>
      </div>
    </ng-container>
  `,
})
export class ChatComposer {
  /** True while an answer arrives. The send button stops it then, and Enter sends nothing. */
  readonly busy = input(false);
  /** The text to send, without the space around it. */
  readonly send = output<string>();
  readonly stop = output<void>();

  protected readonly menu = createTriggerMenuController();
  protected readonly triggers: TriggerDefinition[] = [{ char: '@', items: [...PEOPLE] }];
  protected readonly suggesting = signal(false);
  protected readonly text = signal('');
  // A key that stays down would send and then stop, or open the list and then choose from it.
  protected readonly pressOnce = pressOnce;
  private readonly field = viewChild.required<ElementRef<HTMLTextAreaElement>>('field');

  focus(): void {
    this.field().nativeElement.focus();
  }

  /** Puts a message that got no answer back in the field. A draft that was written since then stays. */
  restore(text: string): void {
    if (!this.text()) this.text.set(text);
  }

  #sentAt = -Infinity;

  /**
   * The second click of a double click on Send lands on Stop, and must not stop the answer it asked for. The
   * browser counts the clicks in `detail`, so a first click on Stop stops at any time, also right after Enter sent.
   */
  protected press({ event }: ButtonAction): void {
    if (!this.busy()) this.submit();
    else if (!(((event as UIEvent | undefined)?.detail ?? 0) > 1 && isSecondClick(event, this.#sentAt))) this.stop.emit();
  }

  /** Enter that chose a person and stays down must not send the message it wrote the name in. */
  protected enter(event: Event | undefined): void {
    if (!(event as KeyboardEvent | undefined)?.repeat) this.submit();
  }

  protected submit(): void {
    const text = this.text().trim();
    if (!text || this.busy()) return;
    this.#sentAt = performance.now();
    this.text.set('');
    this.focus();
    this.send.emit(text);
  }

  /**
   * A trigger opens the list only at a caret and after a space. So the caret goes to the end of what is selected
   * and of the word it is in, which a mention would cut in two, and a space is written after a word.
   */
  protected suggest(field: HTMLTextAreaElement): void {
    const end = field.selectionEnd + /^\S*/.exec(field.value.slice(field.selectionEnd))![0].length;
    field.setSelectionRange(end, end);
    const word = field.value.slice(0, end).split(/\s/).at(-1)!;
    if (word && !word.startsWith('@')) {
      this.menu.close();
      this.menu.insert(' ');
    }
    this.menu.open({ trigger: '@' });
  }
}
