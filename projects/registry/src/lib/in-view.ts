import { isPlatformServer } from '@angular/common';
import {
  DestroyRef,
  Directive,
  ElementRef,
  PLATFORM_ID,
  afterRenderEffect,
  booleanAttribute,
  contentChildren,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';

import { motionOf, supports } from '@/lib/motion-policy';

type Handler = (entry: IntersectionObserverEntry) => void;

// One observer per margin, however many elements use it. The last element to stop drops it.
const observers = new Map<string, { readonly observer: IntersectionObserver; readonly handlers: Map<Element, Set<Handler>> }>();

/** Calls `handler` when `el` crosses the edge of the viewport grown by `margin`, and once at the start. Returns how to stop. */
function watch(el: Element, margin: string, handler: Handler): () => void {
  let shared = observers.get(margin);
  if (!shared) {
    const handlers = new Map<Element, Set<Handler>>();
    const observer = new IntersectionObserver(
      (entries) => {
        // A handler that starts another one for the same element and margin answers it with this entry.
        for (const entry of entries) handlers.get(entry.target)?.forEach((handler) => handler(entry));
      },
      // The document and not the default root, which in an iframe is the viewport of the top page.
      { root: el.ownerDocument, rootMargin: margin },
    );
    observers.set(margin, (shared = { observer, handlers }));
  }
  const { observer, handlers } = shared;
  let own = handlers.get(el);
  if (!own) handlers.set(el, (own = new Set()));
  own.add(handler);
  observer.observe(el);
  return () => {
    if (!own.delete(handler) || own.size) return;
    handlers.delete(el);
    observer.unobserve(el);
    if (handlers.size) return;
    observer.disconnect();
    observers.delete(margin);
  };
}

/**
 * Says when its host scrolls into view. With the class `motion-reveal` the host also fades and
 * slides in:
 *
 * ```html
 * <section t0InView class="motion-reveal">…</section>
 * <p t0InView #view="t0InView" t0CountUp [value]="1200" [start]="view.entered()"></p>
 * ```
 *
 * Content that is on the screen when the page loads is never hidden. Only a host that starts fully
 * below the screen gets `data-reveal="pending"`, and `shown` when it comes into view. Under reduced
 * motion and at speed 0 it gets neither. Without a script, on the server and in print it is shown.
 */
@Directive({ selector: '[t0InView]', exportAs: 't0InView' })
export class InView {
  /** Stop at the first view. When false, `inView` and `entered` follow every view. A reveal plays once either way. */
  readonly once = input(true, { transform: booleanAttribute });

  /**
   * Grows the viewport, or shrinks it with a negative value, as `rootMargin` of `IntersectionObserver`.
   * A host near the end of the page, which can't scroll past a shrunk bottom edge, counts as in
   * view as soon as it is on the screen. Give a fixed element at the bottom of the screen `0px`.
   */
  readonly margin = input('0px 0px -10% 0px');

  readonly #inView = signal(false);
  readonly #entered = signal(false);
  readonly #pending = signal(false);
  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Whether the visitor has the host in front of them, or had it there at load. Undefined until the first answer. */
  #seen: boolean | undefined;

  /** Whether the host is in view. False until the first answer, and always true in a browser without `IntersectionObserver`. */
  readonly inView = this.#inView.asReadonly();

  /**
   * True once the host came into view after it was out of view. It stays false for a host that is
   * on the screen at load, so start a count or a drawing on it and show the final state while it is false.
   */
  readonly entered = this.#entered.asReadonly();

  /** True while the host waits below the screen with `data-reveal="pending"`, for a part that starts empty and fills on the first view. */
  readonly pending = this.#pending.asReadonly();

  constructor() {
    if (isPlatformServer(inject(PLATFORM_ID))) return;
    afterRenderEffect({
      read: (onCleanup) => {
        const margin = this.margin();
        if (this.once() && untracked(this.#inView)) return;
        if (typeof IntersectionObserver === 'undefined') this.#inView.set(true);
        else onCleanup(this.#start(margin));
      },
    });
  }

  #start(margin: string): () => void {
    const host = this.#host;
    const view = host.ownerDocument.defaultView!;
    const page = host.ownerDocument.documentElement;
    /** The height of the viewport. `innerHeight` counts a horizontal scrollbar too. */
    const height = () => page.clientHeight || view.innerHeight;
    let inMargin = false;
    let atEnd = false;
    let stopMargin = () => {};
    let stopEnd: (() => void) | undefined;
    const stop = () => {
      stopMargin();
      stopEnd?.();
    };
    const update = () => {
      this.#set(inMargin || atEnd);
      if (this.#inView() && this.once()) stop();
    };

    stopMargin = watch(host, margin, ({ isIntersecting, boundingClientRect: box, rootBounds }) => {
      const screen = height();
      const edge = rootBounds?.bottom ?? screen;
      const below = !isIntersecting && box.top >= edge;
      if (this.#seen === undefined) {
        // On the screen but under the shrunk edge is in front of the visitor too.
        this.#seen = isIntersecting || (below && box.top < screen && box.right > 0 && box.left < view.innerWidth);
        if (box.top >= screen && !isIntersecting && motionOf(host).mode === 'full') {
          host.setAttribute('data-reveal', 'pending');
          this.#pending.set(true);
        }
      }
      // Under a shrunk edge the last of the page may never be in view, and a reveal would stay hidden.
      if (below && edge < screen) {
        stopEnd ??= watch(host, '0px', (entry) => {
          const left = page.scrollHeight - height() - view.scrollY;
          atEnd = entry.isIntersecting && entry.boundingClientRect.top - left > edge - 1;
          update();
        });
      }
      inMargin = isIntersecting;
      update();
    });
    return stop;
  }

  #set(inView: boolean): void {
    if (inView === this.#inView()) return;
    this.#inView.set(inView);
    this.#entered.set(inView && !this.#seen);
    this.#seen = inView;
    if (inView) this.#pending.set(false);
    if (inView && this.#host.dataset['reveal'] === 'pending') this.#host.dataset['reveal'] = 'shown';
  }
}

/**
 * Numbers the `t0StaggerItem`s inside it from 0 in document order, as `--motion-index`, which every
 * `motion-*` utility with a delay reads. The stylesheet caps the delay with `--motion-stagger-max`.
 *
 * ```html
 * <ul t0Stagger>
 *   @for (item of items(); track item.id) {
 *     <li t0StaggerItem t0InView class="motion-reveal">…</li>
 *   }
 * </ul>
 * ```
 */
@Directive({ selector: '[t0Stagger]' })
export class Stagger {
  readonly #host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #items = signal<readonly HTMLElement[]>([]);
  // The items register, so one inside another component counts. A move registers nothing, but it
  // changes this query.
  private readonly query = contentChildren(StaggerItem, { descendants: true });

  constructor() {
    if (isPlatformServer(inject(PLATFORM_ID))) return;
    afterRenderEffect({
      write: () => {
        this.query();
        const items = [...this.#items()].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        // `motion-stagger` counts with sibling-index(), which is the same number when the items are its first children.
        const counted =
          supports('sibling-index') &&
          this.#host.classList.contains('motion-stagger') &&
          items.every((item, index) => this.#host.children[index] === item);
        items.forEach((item, index) => {
          if (counted) item.style.removeProperty('--motion-index');
          else item.style.setProperty('--motion-index', `${index}`);
        });
      },
    });
  }

  /** @internal Adds an item, and returns how to take it off. */
  register(item: HTMLElement): () => void {
    this.#items.update((items) => [...items, item]);
    return () => this.#items.update((items) => items.filter((other) => other !== item));
  }
}

/** One item of the nearest `t0Stagger`. Put it on the element that has the `motion-*` utility. */
@Directive({ selector: '[t0StaggerItem]' })
export class StaggerItem {
  constructor() {
    const host: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(DestroyRef).onDestroy(inject(Stagger).register(host));
  }
}
