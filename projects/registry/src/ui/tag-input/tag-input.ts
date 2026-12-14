import { DestroyRef, Directive, ElementRef, Injector, afterNextRender, computed, effect, inject, input, untracked } from '@angular/core';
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
import { afterPress } from '@/lib/press';
import { cn, override } from '@/lib/utils';

/** Makes a token of typed text. Return `null` to leave the text in the field. */
export type CreateToken = (text: string) => Token | null;

const TOKEN = '[data-slot="token-input-token"]';

/** The pieces of a text, each with the separator after it. The last piece has none. */
function cut(text: string, separator: string | RegExp): readonly (readonly [text: string, separator: string])[] {
  const pattern =
    typeof separator === 'string'
      ? new RegExp(separator.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'), 'g')
      : new RegExp(separator.source, `${separator.flags.replace(/[gy]/g, '')}g`);
  const pieces: (readonly [string, string])[] = [];
  let from = 0;
  for (const { 0: found, index } of text.matchAll(pattern)) {
    if (!found) continue;
    pieces.push([text.slice(from, index), found]);
    from = index + found.length;
  }
  return [...pieces, [text.slice(from), '']];
}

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
  readonly #injector = inject(Injector);
  readonly #ghosts = new Set<() => void>();
  /** Holds the ghosts and cuts them at the edge of the field. */
  #layer: HTMLElement | undefined;
  #drawn = false;
  /** A press outside the field is down, and the text waits for its end. */
  #pressed = false;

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
      if (change && this.#separates(value, change)) {
        const all = change.reason !== 'input-change';
        // The page has yet to hear of this change, and one made now would overtake it. A bound value
        // comes back with the next render, so the field may still hold the one before.
        queueMicrotask(() => this.#commit(value, all));
      }
    });

    // ui-sdk draws the first tokens in the render after this one.
    const pressing = new AbortController();
    afterNextRender(() => {
      globalThis.requestAnimationFrame?.(() => (this.#drawn = true));
      this.#host.ownerDocument.addEventListener('pointerdown', (event) => this.#press(event), { capture: true, signal: pressing.signal });
    });
    inject(DestroyRef).onDestroy(() => {
      pressing.abort();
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
    if ((to instanceof Node && this.#host.contains(to)) || this.#focused() || this.#pressed) return;
    this.#left();
  }

  #focused(): boolean {
    return this.#host.contains(this.#host.ownerDocument.activeElement);
  }

  #left(): void {
    this.#commit(this.#primitive.handle.api.getValue(), true);
    this.#touch.emit();
  }

  /**
   * A press on a button takes the focus away at once, and a tag that wraps to a new line, or the error
   * of a field that was touched, would move that button from under the pointer before its click. So
   * the text waits until the press is over. A handler of the click still finds the tag: by the time
   * of a click the browser has chosen the button.
   */
  #press({ target }: PointerEvent): void {
    if (this.#pressed || !this.#focused() || (target instanceof Node && this.#host.contains(target))) return;
    const doc = this.#host.ownerDocument;
    const click = new AbortController();
    const over = (): void => {
      if (!this.#pressed) return;
      this.#pressed = false;
      click.abort();
      if (this.#host.isConnected && !this.#focused()) this.#left();
    };
    this.#pressed = true;
    doc.addEventListener('click', over, { capture: true, signal: click.signal });
    afterPress(doc, over);
  }

  /**
   * Whether a change put a separator into the text. One that is there already, after text that
   * `createToken` refused, does not count, or correcting that text would cut it at every key.
   */
  #separates(value: TokenInputValue, { reason, event, inputType }: TokenInputValueChange): boolean {
    if (!this.createToken()) return false;
    const separator = this.separator();
    if (reason === 'paste' || reason === 'drop') return value.some((part) => typeof part === 'string' && cut(part, separator).length > 1);
    if (reason !== 'input-change' || inputType?.startsWith('delete')) return false;
    const { data, isComposing } = event instanceof InputEvent ? event : { data: null, isComposing: false };
    if (isComposing) return false;
    const before = cut(this.#primitive.handle.api.editor.textBefore(Infinity)?.text ?? '', separator);
    return cut(data ?? '', separator).length > 1 || (before.length > 1 && before.at(-1)![0] === '');
  }

  /** Makes tokens of the text in `value`. Without `all`, the text after the last separator stays. */
  #commit(value: TokenInputValue, all: boolean): boolean {
    const create = untracked(this.createToken);
    const { api, instance } = this.#primitive.handle;
    const { disabled, formDisabled, readOnly } = instance.get();
    if (!create || disabled || formDisabled || readOnly) return false;
    const has = (list: TokenInputValue, token: Token) =>
      list.find((part): part is Token => typeof part !== 'string' && part.type === token.type && part.value === token.value);
    const next: (string | Token)[] = [];
    let repeated: Token | undefined;
    let found = false;
    // Offsets as ui-sdk counts them: a character is 1 and a token is 1.
    const caret = api.editor.selection()?.end;
    let from = 0;
    let length = 0;
    let at = 0;
    const add = (part: string | Token) => {
      next.push(part);
      length += typeof part === 'string' ? part.length : 1;
    };
    for (const part of value) {
      const pieces = typeof part === 'string' ? cut(part, untracked(this.separator)) : [];
      if (typeof part !== 'string') {
        add(part);
        from += 1;
        if (caret !== undefined && caret >= from) at = length;
      }
      for (const [index, [piece, separator]] of pieces.entries()) {
        const raw = piece + separator;
        const text = piece.trim();
        let stays = !all && index === pieces.length - 1;
        if (!stays && text) {
          found = true;
          const token = create(text);
          const same = token && (has(value, token) ?? has(next, token));
          if (same) repeated = same;
          else if (token) add(token);
          // Refused text keeps its separator, so it does not run into the text after it.
          else stays = true;
        }
        const kept = !stays ? '' : typeof next.at(-1) === 'string' ? raw : raw.trimStart();
        if (caret !== undefined && caret >= from) at = length + (kept ? Math.max(0, Math.min(caret - from, raw.length) - (raw.length - kept.length)) : 0);
        if (kept) add(kept);
        from += raw.length;
      }
    }
    if (api.setValue(next) && caret !== undefined) {
      api.focus({ at: 'end' });
      if (at < length) this.#placeCaret(at);
    }
    if (repeated) this.#point(repeated);
    return found;
  }

  /** `setValue` puts the caret at the end. This puts it back where the person types. */
  #placeCaret(offset: number): void {
    const put = () => this.#primitive.handle.api.insert([], { at: { start: offset, end: offset } });
    // A bound value is drawn with the next render, which places the caret once more.
    if (this.#primitive.value() === undefined) put();
    else afterNextRender(put, { injector: this.#injector });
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
    // The classes of the token read slots that the copy loses, so its padding is written. Its width is
    // not that of `box` while it still grows in.
    const { padding, width } = getComputedStyle(token);
    const growth = (parseFloat(width) - box.width) / 2;
    const copy = token.cloneNode(true) as HTMLElement;
    for (const element of [copy, ...copy.querySelectorAll('*')]) element.removeAttribute('data-slot');
    copy.removeAttribute('id');
    Object.assign(copy.style, {
      position: 'absolute',
      left: `${box.left - growth - from.left - this.#host.clientLeft}px`,
      top: `${box.top - from.top - this.#host.clientTop}px`,
      width,
      margin: '0',
      padding,
    });
    return () => {
      this.#layer ??= this.#makeLayer();
      this.#layer.append(copy);
      // Appending it again would end the exits in it.
      if (!this.#layer.isConnected) this.#host.append(this.#layer);
      this.#host.setAttribute('data-leaving', '');
      // The copy needs a drawn style to leave from.
      copy.getBoundingClientRect();
      let stop = () => {};
      const remove = () => {
        stop();
        copy.remove();
        this.#ghosts.delete(remove);
        if (this.#ghosts.size) return;
        this.#layer?.remove();
        this.#host.removeAttribute('data-leaving');
      };
      this.#ghosts.add(remove);
      stop = animateOut(copy, remove);
    };
  }

  #makeLayer(): HTMLElement {
    const layer = this.#host.ownerDocument.createElement('span');
    layer.setAttribute('aria-hidden', 'true');
    layer.inert = true;
    Object.assign(layer.style, { position: 'absolute', inset: '0', overflow: 'clip', zIndex: '-1' });
    return layer;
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

  // The placeholder floats with no height, so the caret stays in front of it. It waits for the last
  // tag to leave, which would be behind it.
  protected readonly classes = computed(() =>
    override(
      'cn-token-input-editor min-w-0 flex-1 wrap-anywhere whitespace-pre-wrap outline-none data-empty:before:pointer-events-none data-empty:before:float-start data-empty:before:h-0 data-empty:before:text-muted-foreground data-empty:before:content-[attr(aria-placeholder)] data-empty:before:transition-opacity data-empty:before:duration-motion-effects data-empty:before:ease-motion-effects in-data-leaving:data-empty:before:opacity-0',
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
