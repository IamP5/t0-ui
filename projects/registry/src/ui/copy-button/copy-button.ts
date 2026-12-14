import { Component, DestroyRef, ElementRef, booleanAttribute, computed, inject, input, output, signal } from '@angular/core';
import { LucideCheck, LucideCopy } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { announce } from '@ui-sdk/core';
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
import { BUTTON_DEFAULT_VARIANT, ButtonStyle } from '@/components/ui/button/button';

const COPIED_MS = 2000;

@Component({
  selector: 'button[t0CopyButton]',
  exportAs: 't0CopyButton',
  imports: [ActionSwap, ActionSwapItem, LucideCheck, LucideCopy],
  providers: [{ provide: BUTTON_DEFAULT_VARIANT, useValue: 'outline' }],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
    { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] },
  ],
  host: {
    '[attr.data-copied]': 'copied() ? "" : null',
    '[attr.aria-label]': 'name()',
  },
  template: `
    <span t0ActionSwap [value]="copied() ? 'copied' : 'copy'" [stable]="stable()" [class]="stable() ? '' : 'justify-items-start'">
      <span t0ActionSwapItem value="copy">
        <svg lucideCopy data-icon="inline-start" />
        @if (!iconOnly()) {
          <ng-content>Copy</ng-content>
        }
      </span>
      <span t0ActionSwapItem value="copied">
        <svg lucideCheck data-icon="inline-start" />
        @if (!iconOnly()) {
          {{ copiedLabel() }}
        }
      </span>
    </span>
  `,
})
export class CopyButton {
  /** The text that a press copies. */
  readonly value = input.required<string>();
  /** What it shows, and what a screen reader hears, once the text is copied. */
  readonly copiedLabel = input('Copied');
  /** Keeps the width of the wider of its two labels, so that nothing beside it moves. */
  readonly stable = input(false, { transform: booleanAttribute });
  /** Names a button with an icon alone. Without it the name is Copy, then the `copiedLabel`. */
  readonly label = input<string>(undefined, { alias: 'aria-label' });

  /** The text is on the clipboard. It emits the text. */
  readonly copySuccess = output<string>();
  /** The browser refused the text. It emits the error, and the button stays as it was. */
  readonly copyError = output<unknown>();

  /** The text that it copied in the last two seconds. */
  readonly #copied = signal<string | undefined>(undefined);
  /** Whether it shows the check. A new `value` is not on the clipboard, so the check goes with the old one. */
  readonly copied = computed(() => this.#copied() === this.value());
  readonly state = inject(ButtonPrimitive).state;

  readonly #style = inject(ButtonStyle);
  #timer: ReturnType<typeof setTimeout> | undefined;
  #destroyed = false;

  /** A square button has no room for a text. */
  protected readonly iconOnly = computed(() => this.#style.size()?.startsWith('icon') ?? false);
  protected readonly name = computed(() => this.label() ?? (this.iconOnly() ? (this.copied() ? this.copiedLabel() : 'Copy') : null));

  constructor() {
    // An Enter that stays down would copy, and say so, again and again.
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener('keydown', (event) => {
      if (event.repeat && event.key === 'Enter') event.preventDefault();
    });
    inject(ButtonPrimitive).action.subscribe(() => void this.#copy(this.value()));
    inject(DestroyRef).onDestroy(() => {
      this.#destroyed = true;
      clearTimeout(this.#timer);
    });
  }

  async #copy(value: string): Promise<void> {
    try {
      // A page that is not served over https has no clipboard. The call then throws, which is a refusal too.
      await navigator.clipboard.writeText(value);
    } catch (error) {
      if (this.#destroyed) return;
      this.#show(undefined);
      this.copyError.emit(error);
      return;
    }
    announce(this.copiedLabel());
    // The press may have closed the menu or the dialog that holds the button.
    if (this.#destroyed) return;
    this.#show(value);
    this.copySuccess.emit(value);
  }

  #show(copied: string | undefined): void {
    clearTimeout(this.#timer);
    this.#copied.set(copied);
    if (copied !== undefined) this.#timer = setTimeout(() => this.#copied.set(undefined), COPIED_MS);
  }
}
