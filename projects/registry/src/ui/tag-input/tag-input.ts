import { DestroyRef, Directive, ElementRef, afterNextRender, computed, effect, inject, input, untracked } from '@angular/core';
import {
  TokenInput as TokenInputPrimitive,
  TokenInputEditor as TokenInputEditorPrimitive,
  TokenInputToken as TokenInputTokenPrimitive,
  TokenInputTokenDef as TokenInputTokenDefPrimitive,
  TokenInputTokenRemove as TokenInputTokenRemovePrimitive,
  type Token,
  type TokenInputValue,
  type TokenInputValueChange,
} from '@ui-sdk/angular/token-input';
import { animateIn, animateOut } from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { buttonVariants } from '@/components/ui/button/button';
import { FormTouch } from '@/lib/form-touch';
import { motionOf } from '@/lib/motion-policy';
import { cn, override } from '@/lib/utils';

/** Makes a token of typed text. Return `null` to leave the text in the field. */
export type CreateToken = (text: string) => Token | null;

const TOKEN = '[data-slot="token-input-token"]';

const moves = (element: HTMLElement) => typeof requestAnimationFrame === 'function' && motionOf(element).mode !== 'instant';

@Directive({
  selector: '[t0TokenInput]',
  exportAs: 't0TokenInput',
  hostDirectives: [
    {
      directive: TokenInputPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'submitShortcut',
        'tokenDeletion',
        'copy',
        'codec',
        'getTokenDescription',
        'history',
        'disabled',
        'readOnly',
        'required',
        'name',
        'form',
        'controller',
        'debug',
      ],
      outputs: ['submit', 'valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()', '(focusout)': 'leave($event)' },
})
export class TokenInput {
  /**
   * Turns typed text into a token on Enter, on a separator, after a paste that holds one, and when
   * focus leaves. Without it, text stays text. A token the field already holds is not added again.
   */
  readonly createToken = input<CreateToken>();
  /** Where typed and pasted text is cut into tokens. */
  readonly separator = input<string | RegExp>(/[,\n]/);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #primitive = inject(TokenInputPrimitive);
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #touch = inject(FormTouch).touch;
  readonly #ghosts = new Set<() => void>();
  #drawn = false;

  protected readonly classes = computed(() =>
    override(
      'cn-token-input relative isolate w-full cursor-text duration-motion-effects ease-motion-effects has-[[data-slot=token-input-editor][data-disabled]]:cursor-not-allowed has-[[data-slot=token-input-editor][data-disabled]]:opacity-50',
      this.userClass(),
    ),
  );

  constructor() {
    // ui-sdk submits the form on Enter while nobody listens to `submit`, so listen only when Enter makes a token.
    let listens = false;
    effect(() => {
      if (!this.createToken() || listens) return;
      listens = true;
      untracked(() => this.#primitive.submit.subscribe(({ value }) => this.#commit(value, true) || this.#submitForm()));
    });

    let change: TokenInputValueChange | undefined;
    let leaving: (() => void)[] = [];
    this.#primitive.beforeValueChange.subscribe((next) => {
      change = next;
      leaving = next.removed.flatMap((token) => this.#ghost(token) ?? []);
    });
    this.#primitive.valueChange.subscribe((value) => {
      for (const leave of leaving) leave();
      leaving = [];
      const { reason, event } = change ?? {};
      const typed = reason === 'input-change' && !(event instanceof InputEvent && event.isComposing);
      if (typed || reason === 'paste' || reason === 'drop') this.#split(value, !typed);
    });

    // ui-sdk draws the first tokens in the render after this one.
    afterNextRender(() => globalThis.requestAnimationFrame?.(() => (this.#drawn = true)));
    inject(DestroyRef).onDestroy(() => {
      for (const remove of this.#ghosts) remove();
    });
  }

  /** Whether the first tokens are on the page, so one that comes is new. */
  get drawn(): boolean {
    return this.#drawn;
  }

  protected leave(event: FocusEvent): void {
    // Focus of another window comes back to the same place, and leaves the text as it is.
    const to = event.relatedTarget;
    if ((to instanceof Node && this.#host.contains(to)) || this.#host.contains(this.#host.ownerDocument.activeElement)) return;
    this.#commit(this.#primitive.handle.api.getValue(), true);
    this.#touch.emit();
  }

  #split(value: TokenInputValue, all: boolean): void {
    if (!this.createToken()) return;
    const separator = this.separator();
    if (!value.some((part) => typeof part === 'string' && part.split(separator).length > 1)) return;
    // The page has yet to hear of this change, and one made now would overtake it. A bound value
    // comes back with the next render, so the field may still hold the one before.
    queueMicrotask(() => this.#commit(value, all));
  }

  /** Makes tokens of the text in `value`. Without `all`, the text after the last separator stays. */
  #commit(value: TokenInputValue, all: boolean): boolean {
    const create = untracked(this.createToken);
    if (!create) return false;
    const has = (list: TokenInputValue, token: Token) =>
      list.find((part): part is Token => typeof part !== 'string' && part.type === token.type && part.value === token.value);
    const next: (string | Token)[] = [];
    let repeated: Token | undefined;
    let found = false;
    for (const part of value) {
      if (typeof part !== 'string') {
        next.push(part);
        continue;
      }
      const texts = part.split(untracked(this.separator));
      const rest = all ? '' : (texts.pop() ?? '').trimStart();
      const kept: string[] = [];
      for (const text of texts.map((one) => one.trim()).filter(Boolean)) {
        found = true;
        const token = create(text);
        const same = token && (has(value, token) ?? has(next, token));
        if (same) repeated = same;
        else if (token) next.push(token);
        else kept.push(text);
      }
      if (rest) kept.push(rest);
      if (kept.length) next.push(kept.join(' '));
    }
    const focused = this.#host.contains(this.#host.ownerDocument.activeElement);
    const { api } = this.#primitive.handle;
    if (api.setValue(next) && focused) api.focus({ at: 'end' });
    if (repeated) this.#point(repeated);
    return found;
  }

  /** Shows the token that typed text repeats. */
  #point({ id }: Token): void {
    const token = this.#element(id);
    if (!token || !moves(token)) return;
    token.removeAttribute('data-repeated');
    token.getBoundingClientRect();
    token.setAttribute('data-repeated', '');
    token.addEventListener('animationend', () => token.removeAttribute('data-repeated'), { once: true });
  }

  #submitForm(): void {
    const id = this.#primitive.form();
    const form = id ? this.#host.ownerDocument.getElementById(id) : this.#host.closest('form');
    if (form instanceof HTMLFormElement) form.requestSubmit();
  }

  #element(id: string | undefined): HTMLElement | null {
    return id ? this.#host.querySelector(`[data-token-id="${CSS.escape(id)}"] ${TOKEN}`) : null;
  }

  // The editor takes a removed token out of the text at once, as a caret needs it to. So a copy
  // plays the exit in its place, behind the text that closes the gap.
  #ghost({ id }: Token): (() => void) | undefined {
    const token = this.#element(id);
    if (!token || !moves(token)) return;
    const box = token.getBoundingClientRect();
    const from = this.#host.getBoundingClientRect();
    const copy = token.cloneNode(true) as HTMLElement;
    for (const element of [copy, ...copy.querySelectorAll('*')]) element.removeAttribute('data-slot');
    copy.removeAttribute('id');
    copy.setAttribute('aria-hidden', 'true');
    copy.inert = true;
    Object.assign(copy.style, {
      position: 'absolute',
      left: `${box.left - from.left - this.#host.clientLeft}px`,
      top: `${box.top - from.top - this.#host.clientTop}px`,
      width: `${box.width}px`,
      margin: '0',
      zIndex: '-1',
    });
    return () => {
      this.#host.append(copy);
      // The copy needs a drawn style to leave from.
      copy.getBoundingClientRect();
      let stop = () => {};
      const remove = () => {
        stop();
        copy.remove();
        this.#ghosts.delete(remove);
      };
      this.#ghosts.add(remove);
      stop = animateOut(copy, remove);
    };
  }
}

@Directive({
  selector: '[t0TokenInputEditor]',
  exportAs: 't0TokenInputEditor',
  hostDirectives: [{ directive: TokenInputEditorPrimitive, inputs: ['placeholder'] }],
  host: { '[class]': 'classes()' },
})
export class TokenInputEditor {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TokenInputEditorPrimitive).state;

  // The placeholder floats with no height, so the caret stays in front of it.
  protected readonly classes = computed(() =>
    override(
      'cn-token-input-editor min-w-0 flex-1 wrap-anywhere whitespace-pre-wrap outline-none data-empty:before:pointer-events-none data-empty:before:float-start data-empty:before:h-0 data-empty:before:text-muted-foreground data-empty:before:content-[attr(aria-placeholder)]',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'ng-template[t0TokenInputTokenDef]',
  hostDirectives: [TokenInputTokenDefPrimitive],
})
export class TokenInputTokenDef {
  static ngTemplateContextGuard(_directive: TokenInputTokenDef, _context: unknown): _context is { $implicit: Token } {
    return true;
  }
}

@Directive({
  selector: 'span[t0TokenInputToken]',
  exportAs: 't0TokenInputToken',
  hostDirectives: [TokenInputTokenPrimitive],
  host: { '[class]': 'classes()' },
})
export class TokenInputToken {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TokenInputTokenPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-token-input-token motion-presence motion-fade motion-zoom inline-flex max-w-[calc(100%-0.5rem)] cursor-default align-baseline select-none data-pending:motion-pulse data-repeated:motion-pop data-selected:ring-2 data-selected:ring-ring data-unresolved:ring-1 data-unresolved:ring-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0',
      this.userClass(),
    ),
  );

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const fresh = inject(TokenInput, { optional: true })?.drawn;
    let stop = () => {};
    afterNextRender(() => {
      if (fresh && moves(element)) stop = animateIn(element);
    });
    inject(DestroyRef).onDestroy(() => stop());
  }
}

@Directive({
  selector: 'span[t0TokenInputTokenRemove]',
  hostDirectives: [TokenInputTokenRemovePrimitive],
  host: { '[class]': 'classes()' },
})
export class TokenInputTokenRemove {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: 'ghost', size: 'icon-xs' }),
        'cn-combobox-chip-remove data-disabled:pointer-events-none data-readonly:hidden',
      ),
      this.userClass(),
    ),
  );
}
