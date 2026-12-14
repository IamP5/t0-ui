import {
  Component,
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  type DoCheck,
} from '@angular/core';
import { LucideArrowDown } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import {
  ScrollArea as ScrollAreaPrimitive,
  ScrollAreaContent as ScrollAreaContentPrimitive,
  ScrollAreaViewport as ScrollAreaViewportPrimitive,
  type ScrollAreaScrollOptions,
} from '@ui-sdk/angular/scroll-area';
import { definePrimitive, elements } from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';

export type MessageScrollerPosition = 'start' | 'end' | 'last-anchor';
export type MessageScrollerDirection = 'start' | 'end';
export type MessageScrollerAlign = 'start' | 'center' | 'end' | 'nearest';

export interface MessageScrollerScrollOptions {
  behavior?: ScrollBehavior;
}

export interface MessageScrollerMessageOptions extends MessageScrollerScrollOptions {
  align?: MessageScrollerAlign;
  scrollMargin?: number;
}

export interface MessageScrollerScrollable {
  start: boolean;
  end: boolean;
}

export interface MessageScrollerVisibility {
  currentAnchorId: string | null;
  visibleMessageIds: string[];
}

interface MessageScrollerState extends MessageScrollerVisibility {
  autoscrolling: boolean;
  pendingScroll: boolean;
  // Null until the edges are measured against `scrollEdgeThreshold`.
  atStart: boolean | null;
  atEnd: boolean | null;
}

interface MessageScrollerOptions {
  area?: {
    scrollToEnd: (options?: ScrollAreaScrollOptions) => void;
    scrollToStart: (options?: ScrollAreaScrollOptions) => void;
  };
  atEnd?: boolean;
  scrolling?: boolean;
  defaultScrollPosition?: MessageScrollerPosition;
  scrollEdgeThreshold?: number;
  scrollMargin?: number;
  scrollPreviousItemPeek?: number;
  onStateChange?: (state: MessageScrollerState) => void;
}

interface MessageScrollerItemProps {
  id?: string;
  messageId?: string;
  scrollAnchor?: boolean;
}

interface MessageScrollerEdgeProps {
  id?: string;
}

const VIEWPORT = '[data-slot="scroll-area-viewport"]';
const EDGE_THRESHOLD = 8;
const PREVIOUS_ITEM_PEEK = 64;
const paced = (options?: MessageScrollerScrollOptions): ScrollAreaScrollOptions => ({
  behavior: options?.behavior === 'smooth' ? 'smooth' : 'instant',
});

// ui-sdk's scroll area scrolls and follows the end. This primitive holds what it does not ship:
// the rows of the transcript, which of them show, the opening position, a jump to one row, the
// edges within a threshold, a new turn that settles at the top, and a place kept while history
// loads above. It ends in an `agent` key, so an agent can scroll the transcript by name.
export const messageScroller = definePrimitive({
  name: 'message-scroller',
  options: {
    area: 'value',
    atEnd: 'boolean',
    scrolling: 'boolean',
    defaultScrollPosition: 'string',
    scrollEdgeThreshold: 'number',
    scrollMargin: 'number',
    scrollPreviousItemPeek: 'number',
    onStateChange: 'callback',
  },
  state: (options: MessageScrollerOptions): MessageScrollerState => ({
    currentAnchorId: null,
    visibleMessageIds: [],
    autoscrolling: false,
    pendingScroll: (options.defaultScrollPosition ?? 'end') !== 'start',
    atStart: null,
    atEnd: null,
  }),
  api: (context) => {
    const shown = new Set<Element>();
    const edges = new Set<HTMLElement>();
    const added = new Set<HTMLElement>();
    let observer: IntersectionObserver | undefined;
    let edgeObserver: IntersectionObserver | undefined;
    let edgeThreshold: number | undefined;
    let firstShown: HTMLElement | undefined;
    let kept: { el: HTMLElement; top: number; scrollTop: number } | undefined;
    let turn: HTMLElement | undefined;
    let wasScrolling = false;
    let opened = false;
    let settling = false;
    let frame = 0;

    const rows = () => elements<MessageScrollerItemProps>(context, 'item');
    const viewport = () => context.element('content')?.closest<HTMLElement>(VIEWPORT) ?? null;
    const row = (messageId: string) => rows().find((part) => part.key === messageId);
    const offset = (el: HTMLElement, view: HTMLElement) => el.getBoundingClientRect().top - view.getBoundingClientRect().top;
    // Where the layout puts an element. A box is where it is drawn, and a row that slides in is drawn
    // below its place when it is added.
    const layoutTop = (el: HTMLElement) => {
      let top = 0;
      for (let at: HTMLElement | null = el; at; at = at.offsetParent as HTMLElement | null) top += at.offsetTop;
      return top;
    };

    const report = () => {
      const all = rows();
      const first = all.findIndex((part) => shown.has(part.el));
      firstShown = all[first]?.el;
      const anchor = all
        .slice(0, first + 1)
        .filter((part) => part.props.scrollAnchor && part.props.messageId)
        .at(-1);
      const visibleMessageIds = all.flatMap((part) =>
        shown.has(part.el) && part.props.messageId ? [part.props.messageId] : [],
      );
      const currentAnchorId = anchor?.props.messageId ?? null;
      const state = context.store.get();
      if (currentAnchorId !== state.currentAnchorId || visibleMessageIds.join('\n') !== state.visibleMessageIds.join('\n')) {
        context.store.set({ currentAnchorId, visibleMessageIds });
      }
    };

    const scrollTo = (el: HTMLElement, options?: MessageScrollerMessageOptions) => {
      const view = viewport();
      if (!view) return false;
      const margin = options?.scrollMargin ?? context.options().scrollMargin ?? 0;
      const box = view.getBoundingClientRect();
      const target = el.getBoundingClientRect();
      const start = target.top - box.top - margin;
      const end = target.bottom - box.bottom + margin;
      const align = options?.align ?? 'start';
      const by =
        align === 'start'
          ? start
          : align === 'end'
            ? end
            : align === 'center'
              ? (start + end) / 2
              : start < 0
                ? start
                : end > 0
                  ? Math.min(start, end)
                  : 0;
      const top = view.scrollTop + by;
      if (options?.behavior === 'smooth') view.scrollTo({ top, behavior: 'smooth' });
      else view.scrollTop = top;
      return true;
    };

    const scrollToEnd = (options?: MessageScrollerScrollOptions) => {
      const { area, scrollEdgeThreshold = EDGE_THRESHOLD } = context.options();
      const view = viewport();
      if (!area) return false;
      // Measured here, because a row added in this render has not reached the edges yet.
      if (view && view.scrollHeight - view.clientHeight - view.scrollTop > scrollEdgeThreshold) {
        context.store.set({ autoscrolling: true });
      }
      area.scrollToEnd(paced(options));
      return true;
    };

    const unseat = () => {
      turn = undefined;
      context.element('content')?.style.removeProperty('min-height');
    };

    // Where the viewport must scroll for the turn to sit at its top, under the margin and a peek
    // of the row before it. The log takes the height that lets the viewport scroll that far. The
    // reply then streams into the room below the turn, and nothing moves until it is full. The
    // height stays until the next turn: once the rows are taller than it, it changes nothing.
    const seat = (el: HTMLElement) => {
      const view = viewport();
      const content = context.element('content');
      if (!view || !content) return undefined;
      unseat();
      const { scrollMargin = 0, scrollPreviousItemPeek = PREVIOUS_ITEM_PEEK } = context.options();
      const start = offset(content, view) + view.scrollTop;
      const top = Math.max(0, start + layoutTop(el) - layoutTop(content) - scrollMargin - scrollPreviousItemPeek);
      turn = el;
      content.style.minHeight = `${Math.ceil(top + view.clientHeight - start)}px`;
      return top;
    };

    // Rows bind one after another in one render, so what they changed is settled once after it.
    const settle = () => {
      settling = false;
      const view = viewport();
      const all = rows();
      const news = [...added];
      added.clear();
      if (!view || news.length === 0) return;
      if (kept?.el.isConnected && news.some((el) => el.compareDocumentPosition(kept!.el) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        const moved = offset(kept.el, view) - kept.top;
        if (Math.abs(moved) >= 1) view.scrollTop += moved;
      }
      const last = all.at(-1);
      if (all.length > 1 && last?.props.scrollAnchor && news.includes(last.el)) {
        const top = seat(last.el);
        if (top === undefined) return;
        // The room ends where the turn sits, so the scroll area's own scroll to the end goes there,
        // and it keeps following the end. A turn taller than the viewport is scrolled to directly.
        if (view.scrollHeight - view.clientHeight - top > 1 || !scrollToEnd({ behavior: 'smooth' })) {
          view.scrollTo({ top, behavior: 'smooth' });
        }
      }
    };

    // The first rows render one after another, so the opening position waits a frame for them all.
    const open = () => {
      if (opened) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const all = rows();
        const position = context.options().defaultScrollPosition ?? 'end';
        if (all.length > 0 && (position === 'start' || context.options().area)) {
          opened = true;
          added.clear();
          const anchor = position === 'last-anchor' ? all.filter((part) => part.props.scrollAnchor).at(-1) : undefined;
          if (anchor) scrollTo(anchor.el);
          else if (position !== 'start') context.options().area?.scrollToEnd({ behavior: 'instant' });
        }
        if (context.store.get().pendingScroll) context.store.set({ pendingScroll: false });
      });
    };

    // An edge is a line at the start or the end of the content. It meets the viewport, grown by the
    // threshold, exactly while the scroll position is within the threshold of that edge.
    const watchEdges = () => {
      edgeObserver?.disconnect();
      edgeObserver = undefined;
      const root = [...edges][0]?.closest(VIEWPORT);
      if (!root || typeof IntersectionObserver === 'undefined') return;
      edgeThreshold = context.options().scrollEdgeThreshold ?? EDGE_THRESHOLD;
      edgeObserver = new IntersectionObserver(
        (entries) => {
          const state = context.store.get();
          let { atStart, atEnd, autoscrolling } = state;
          for (const entry of entries) {
            if (entry.target.getAttribute('data-side') === 'start') atStart = entry.isIntersecting;
            else {
              atEnd = entry.isIntersecting;
              if (atEnd) autoscrolling = false;
            }
          }
          if (atStart !== state.atStart || atEnd !== state.atEnd || autoscrolling !== state.autoscrolling) {
            context.store.set({ atStart, atEnd, autoscrolling });
          }
        },
        { root, rootMargin: `${Math.max(0, edgeThreshold)}px 0px` },
      );
      for (const edge of edges) edgeObserver.observe(edge);
    };

    context.onOptions((options) => {
      // The scroll to the latest message is over at the end, or where the reader stopped it.
      const rested = wasScrolling && !options.scrolling;
      wasScrolling = options.scrolling ?? false;
      if (context.store.get().autoscrolling && (rested || (!edgeObserver && options.atEnd))) {
        context.store.set({ autoscrolling: false });
      }
      if (edgeObserver && (options.scrollEdgeThreshold ?? EDGE_THRESHOLD) !== edgeThreshold) watchEdges();
      if (options.area) open();
    });
    const unsubscribe = context.store.subscribe(() => context.options().onStateChange?.(context.store.get()));
    context.onDestroy(() => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      edgeObserver?.disconnect();
      unsubscribe();
    });

    return {
      has: (messageId: string) => row(messageId) !== undefined,
      items: () =>
        rows().flatMap((part) =>
          part.props.messageId
            ? [{ value: part.props.messageId, label: (part.el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 80) }]
            : [],
        ),
      open,
      observe(el: HTMLElement) {
        open();
        if (opened) {
          added.add(el);
          if (!settling) {
            settling = true;
            queueMicrotask(settle);
          }
        }
        // jsdom and a server have no IntersectionObserver. The rows still scroll and anchor there.
        if (typeof IntersectionObserver !== 'undefined') {
          observer ??= new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.isIntersecting) shown.add(entry.target);
                else shown.delete(entry.target);
              }
              report();
            },
            { root: el.closest(VIEWPORT) },
          );
          observer.observe(el);
        }
        return () => {
          observer?.unobserve(el);
          shown.delete(el);
          added.delete(el);
          if (turn === el) unseat();
          if (observer) report();
        };
      },
      edge(el: HTMLElement) {
        edges.add(el);
        watchEdges();
        return () => {
          edges.delete(el);
          edgeObserver?.unobserve(el);
        };
      },
      // Called before a render that may add rows above: notes where the first row in view sits,
      // so `settle` can put it back there. `keep` false forgets it. A row that moved while the
      // viewport did not scroll was pushed by rows that are not settled yet, so its place stays.
      note(keep: boolean) {
        const view = keep && opened ? viewport() : null;
        if (!view) {
          kept = undefined;
          return;
        }
        if (kept?.el.isConnected && view.scrollTop === kept.scrollTop && offset(kept.el, view) !== kept.top) return;
        const el = firstShown?.isConnected ? firstShown : rows()[0]?.el;
        kept = el ? { el, top: offset(el, view), scrollTop: view.scrollTop } : undefined;
      },
      scrollToEnd,
      scrollToStart(options?: MessageScrollerScrollOptions) {
        const { area } = context.options();
        if (!area) return false;
        area.scrollToStart(paced(options));
        return true;
      },
      scrollToMessage(messageId: string, options?: MessageScrollerMessageOptions) {
        const target = row(messageId);
        if (!target) {
          const known = rows().flatMap((part) => (part.props.messageId ? [part.props.messageId] : []));
          throw new Error(`No message "${messageId}". Messages: ${known.join(', ') || 'none'}.`);
        }
        return scrollTo(target.el, options);
      },
    };
  },
  slots: (slot) => ({
    content: slot({
      role: 'log',
      attrs: () => ({ 'aria-relevant': 'additions' }),
      bind: (_el, part) => part.api.open(),
    }),
    item: slot<MessageScrollerItemProps>({
      props: { id: 'id', messageId: 'string', scrollAnchor: 'boolean' },
      attrs: (_state, part) => ({
        'data-message-id': part.props.messageId,
        'data-scroll-anchor': String(part.props.scrollAnchor ?? false),
      }),
      bind: (el, part) => part.api.observe(el),
    }),
    edge: slot<MessageScrollerEdgeProps>({
      props: { id: 'id' },
      attrs: (_state, part) => ({ 'data-side': part.key, 'aria-hidden': 'true' }),
      bind: (el, part) => part.api.edge(el),
    }),
  }),
  agent: { actions: ['scrollToEnd', 'scrollToStart', 'scrollToMessage'], items: (api) => api.items() },
});

const scrollableEdges = ({ start, end }: MessageScrollerScrollable) =>
  [start && 'start', end && 'end'].filter(Boolean).join(' ') || null;

@Directive({
  selector: '[t0MessageScrollerProvider]',
  exportAs: 't0MessageScrollerProvider',
})
export class MessageScrollerProvider {
  readonly defaultScrollPosition = input<MessageScrollerPosition>('end');
  readonly scrollEdgeThreshold = input(EDGE_THRESHOLD, { transform: numberAttribute });
  readonly scrollMargin = input(0, { transform: numberAttribute });
  readonly scrollPreviousItemPeek = input(PREVIOUS_ITEM_PEEK, { transform: numberAttribute });

  readonly #area = signal<ScrollAreaPrimitive | undefined>(undefined);
  readonly #state = signal<MessageScrollerState | undefined>(undefined);

  readonly handle = usePrimitive(messageScroller, () => {
    const area = this.#area();
    const view = area?.state();
    return {
      area: area?.handle.api,
      atEnd: view?.atEnd,
      scrolling: view?.scrolling,
      defaultScrollPosition: this.defaultScrollPosition(),
      scrollEdgeThreshold: this.scrollEdgeThreshold(),
      scrollMargin: this.scrollMargin(),
      scrollPreviousItemPeek: this.scrollPreviousItemPeek(),
      onStateChange: (state) => this.#state.set(state),
    };
  });

  // ui-sdk's own edges, which are within a pixel, stand in until the threshold ones are measured.
  readonly scrollable = computed<MessageScrollerScrollable>(() => {
    const view = this.#area()?.state();
    const state = this.#state();
    return {
      start: view !== undefined && !(state?.atStart ?? view.atStart),
      end: view !== undefined && !(state?.atEnd ?? view.atEnd),
    };
  });
  readonly visibility = computed<MessageScrollerVisibility>(() => ({
    currentAnchorId: this.#state()?.currentAnchorId ?? null,
    visibleMessageIds: this.#state()?.visibleMessageIds ?? [],
  }));
  readonly autoscrolling = computed(() => this.#state()?.autoscrolling ?? false);
  readonly pendingScroll = computed(() => this.#state()?.pendingScroll ?? this.defaultScrollPosition() !== 'start');
  readonly edges = computed(() => scrollableEdges(this.scrollable()));

  connect(area: ScrollAreaPrimitive) {
    this.#area.set(area);
  }

  scrollToEnd(options?: MessageScrollerScrollOptions) {
    return this.handle.api.scrollToEnd(options);
  }

  scrollToStart(options?: MessageScrollerScrollOptions) {
    return this.handle.api.scrollToStart(options);
  }

  scrollToMessage(messageId: string, options?: MessageScrollerMessageOptions) {
    return this.handle.api.has(messageId) && this.handle.api.scrollToMessage(messageId, options);
  }
}

@Directive({
  selector: '[t0MessageScroller]',
  exportAs: 't0MessageScroller',
  hostDirectives: [
    {
      directive: ScrollAreaPrimitive,
      inputs: ['type', 'scrollHideDelay', 'stickToEnd', 'controller', 'debug'],
    },
  ],
  host: {
    '[attr.data-scrollable]': 'scroller.edges()',
    '[attr.data-autoscrolling]': 'scroller.autoscrolling() ? "" : null',
    '[attr.data-pending-scroll]': 'scroller.pendingScroll() ? "" : null',
    '[class]': 'classes()',
  },
})
export class MessageScroller {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ScrollAreaPrimitive).state;
  protected readonly scroller = inject(MessageScrollerProvider);

  protected readonly classes = computed(() =>
    override('group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden', this.userClass()),
  );

  constructor() {
    this.scroller.connect(inject(ScrollAreaPrimitive));
  }
}

// A line at one end of the content. The viewport renders one at each end to measure its edges,
// so an app never writes it. It is exported because the agent guide lists every selector here.
@Directive({ selector: '[t0MessageScrollerEdge]' })
export class MessageScrollerEdge {
  readonly side = input.required<MessageScrollerDirection>();

  readonly state = usePart(inject(MessageScrollerProvider).handle, 'edge', () => ({ id: this.side() })).state;
}

@Component({
  selector: 'section[t0ScrollAreaViewport]',
  imports: [MessageScrollerEdge, ScrollAreaContentPrimitive],
  hostDirectives: [ScrollAreaViewportPrimitive],
  host: {
    '[attr.aria-label]': 'label()',
    '[attr.data-scrollable]': 'scroller.edges()',
    '[attr.data-autoscrolling]': 'scroller.autoscrolling() ? "" : null',
    '[attr.data-pending-scroll]': 'scroller.pendingScroll() ? "" : null',
    '[class]': 'classes()',
  },
  template: `
    <div uiScrollAreaContent class="flex min-h-full flex-col">
      <div t0MessageScrollerEdge side="start"></div>
      <ng-content />
      <div t0MessageScrollerEdge side="end"></div>
    </div>
  `,
})
export class ScrollAreaViewport implements DoCheck {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  // A section is a region landmark while it has a name, so the viewport needs no role.
  readonly label = input('Messages');
  readonly preserveScrollOnPrepend = input(true, { transform: booleanAttribute });

  readonly state = inject(ScrollAreaViewportPrimitive).state;
  protected readonly scroller = inject(MessageScrollerProvider);

  // shadcn fades the end alone, and the start edge then cuts a line of text in two wherever the view is
  // not at its start. So each end fades, and only while messages are scrolled under it, which
  // `data-scrollable` says in every browser: a fade follows the scroll only where there is a scroll
  // timeline, and WebKit fades the end of a transcript that does not scroll at all. Each state has a
  // utility of its own, because WebKit does not size a running fade again when a variable changes.
  protected readonly classes = computed(() =>
    override(
      'size-full min-h-0 min-w-0 scrollbar-thin scrollbar-gutter-stable overflow-y-auto overscroll-contain contain-content data-[scrollable=end]:scroll-fade-b data-[scrollable=start]:scroll-fade-t data-[scrollable=start_end]:scroll-fade-y data-autoscrolling:scrollbar-thumb-transparent data-autoscrolling:scrollbar-track-transparent data-pending-scroll:invisible',
      this.userClass(),
    ),
  );

  // This runs before the rows of the same render are added, which is the last moment the place
  // of the first row in view can be read.
  ngDoCheck() {
    this.scroller.handle.api.note(this.preserveScrollOnPrepend());
  }
}

@Directive({
  selector: '[t0MessageScrollerContent]',
  host: { '[class]': 'classes()' },
})
export class MessageScrollerContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = usePart(inject(MessageScrollerProvider).handle, 'content').state;

  protected readonly classes = computed(() => override('cn-message-scroller-content flex h-max min-h-full grow flex-col', this.userClass()));
}

@Directive({
  selector: '[t0MessageScrollerItem]',
  host: { '[class]': 'classes()' },
})
export class MessageScrollerItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly messageId = input<string>();
  readonly scrollAnchor = input(false, { transform: booleanAttribute });

  readonly state = usePart(inject(MessageScrollerProvider).handle, 'item', () => ({
    id: this.messageId(),
    messageId: this.messageId(),
    scrollAnchor: this.scrollAnchor(),
  })).state;

  protected readonly classes = computed(() =>
    override('min-w-0 shrink-0 [contain-intrinsic-size:auto_10rem] [content-visibility:auto]', this.userClass()),
  );
}

@Component({
  selector: 'button[t0MessageScrollerButton]',
  exportAs: 't0MessageScrollerButton',
  imports: [LucideArrowDown],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    '[attr.data-direction]': 'direction()',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[attr.data-active]': 'active()',
    '[attr.inert]': 'active() ? null : ""',
    '[attr.tabindex]': 'active() ? null : -1',
    '[class]': 'classes()',
  },
  template: `
    <ng-content>
      <svg lucideArrowDown />
      <span class="sr-only">{{ direction() === 'end' ? 'Scroll to end' : 'Scroll to start' }}</span>
    </ng-content>
  `,
})
export class MessageScrollerButton {
  readonly direction = input<MessageScrollerDirection>('end');
  readonly behavior = input<ScrollBehavior>('smooth');
  readonly variant = input<ButtonVariant>('secondary');
  readonly size = input<ButtonSize>('icon-sm');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;
  readonly #scroller = inject(MessageScrollerProvider);
  readonly #host = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;

  // Whether there is anything to scroll toward. The button is inert while there is not. The view is not
  // at its end while the scroller itself scrolls there, with a sent message or after a press of this
  // button, and the button to the end would show for that long and leave again. So it waits for that
  // scroll to end, or for the reader to stop it.
  readonly active = computed(
    () => this.#scroller.scrollable()[this.direction()] && !(this.direction() === 'end' && this.#scroller.autoscrolling()),
  );

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: this.variant(), size: this.size() }),
        'absolute inset-s-1/2 -translate-x-1/2 border-border bg-background text-foreground transition-[translate,scale,opacity] duration-motion-moderate hover:bg-muted hover:text-foreground data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=false]:duration-motion-slower data-[active=false]:ease-motion-accelerate data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[active=true]:ease-motion-decelerate data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180',
      ),
      this.userClass(),
    ),
  );

  constructor() {
    inject(ButtonPrimitive).action.subscribe(() => {
      const options = { behavior: this.behavior() };
      if (this.direction() === 'end') this.#scroller.scrollToEnd(options);
      else this.#scroller.scrollToStart(options);
    });
    // A browser drops focus to the page when the focused button goes inert, so the viewport takes it first.
    effect(() => {
      if (this.active() || this.#host.ownerDocument.activeElement !== this.#host) return;
      this.#host.closest('[data-slot="scroll-area"]')?.querySelector<HTMLElement>(VIEWPORT)?.focus();
    });
  }
}
