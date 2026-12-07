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
import { cn } from '@/lib/utils';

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
}

interface MessageScrollerOptions {
  area?: {
    scrollToEnd: (options?: ScrollAreaScrollOptions) => void;
    scrollToStart: (options?: ScrollAreaScrollOptions) => void;
  };
  atEnd?: boolean;
  scrolling?: boolean;
  defaultScrollPosition?: MessageScrollerPosition;
  scrollMargin?: number;
  onStateChange?: (state: MessageScrollerState) => void;
}

interface MessageScrollerItemProps {
  id?: string;
  messageId?: string;
  scrollAnchor?: boolean;
}

const VIEWPORT = '[data-slot="scroll-area-viewport"]';
const paced = (options?: MessageScrollerScrollOptions): ScrollAreaScrollOptions => ({
  behavior: options?.behavior === 'smooth' ? 'smooth' : 'instant',
});

// ui-sdk's scroll area scrolls, follows the end and knows its edges. This primitive holds what it
// does not ship: the rows of the transcript, which of them show, the opening position and a jump
// to one row. It ends in an `agent` key, so an agent can scroll the transcript by name.
export const messageScroller = definePrimitive({
  name: 'message-scroller',
  options: {
    area: 'value',
    atEnd: 'boolean',
    scrolling: 'boolean',
    defaultScrollPosition: 'string',
    scrollMargin: 'number',
    onStateChange: 'callback',
  },
  state: (options: MessageScrollerOptions): MessageScrollerState => ({
    currentAnchorId: null,
    visibleMessageIds: [],
    autoscrolling: false,
    pendingScroll: (options.defaultScrollPosition ?? 'end') !== 'start',
  }),
  api: (context) => {
    const shown = new Set<Element>();
    let observer: IntersectionObserver | undefined;
    let opened = false;
    let frame = 0;

    const rows = () => elements<MessageScrollerItemProps>(context, 'item');
    const viewport = () => context.element('content')?.closest<HTMLElement>(VIEWPORT) ?? null;
    const row = (messageId: string) => rows().find((part) => part.key === messageId);

    const report = () => {
      const all = rows();
      const first = all.findIndex((part) => shown.has(part.el));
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
      const { area, atEnd } = context.options();
      if (!area) return false;
      if (!atEnd) context.store.set({ autoscrolling: true });
      area.scrollToEnd(paced(options));
      return true;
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
          const anchor = position === 'last-anchor' ? all.filter((part) => part.props.scrollAnchor).at(-1) : undefined;
          if (anchor) scrollTo(anchor.el);
          else if (position !== 'start') context.options().area?.scrollToEnd({ behavior: 'instant' });
        }
        if (context.store.get().pendingScroll) context.store.set({ pendingScroll: false });
      });
    };

    context.onOptions((options) => {
      if (context.store.get().autoscrolling && (options.atEnd || options.scrolling)) {
        context.store.set({ autoscrolling: false });
      }
      if (options.area) open();
    });
    const unsubscribe = context.store.subscribe(() => context.options().onStateChange?.(context.store.get()));
    context.onDestroy(() => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      unsubscribe();
    });

    return {
      open,
      has: (messageId: string) => row(messageId) !== undefined,
      items: () =>
        rows().flatMap((part) =>
          part.props.messageId
            ? [{ value: part.props.messageId, label: (part.el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 80) }]
            : [],
        ),
      observe(el: HTMLElement) {
        open();
        // jsdom and a server have no IntersectionObserver. The rows still scroll and anchor there.
        if (typeof IntersectionObserver === 'undefined') return undefined;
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
        return () => {
          observer?.unobserve(el);
          shown.delete(el);
          report();
        };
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
  readonly scrollMargin = input(0, { transform: numberAttribute });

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
      scrollMargin: this.scrollMargin(),
      onStateChange: (state) => this.#state.set(state),
    };
  });

  readonly scrollable = computed<MessageScrollerScrollable>(() => {
    const view = this.#area()?.state();
    return { start: view !== undefined && !view.atStart, end: view !== undefined && !view.atEnd };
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
    cn('group/message-scroller relative flex size-full min-h-0 flex-col overflow-hidden', this.userClass()),
  );

  constructor() {
    this.scroller.connect(inject(ScrollAreaPrimitive));
  }
}

@Component({
  selector: 'section[t0ScrollAreaViewport]',
  imports: [ScrollAreaContentPrimitive],
  hostDirectives: [ScrollAreaViewportPrimitive],
  host: {
    '[attr.aria-label]': 'label()',
    '[attr.data-scrollable]': 'scroller.edges()',
    '[attr.data-autoscrolling]': 'scroller.autoscrolling() ? "" : null',
    '[attr.data-pending-scroll]': 'scroller.pendingScroll() ? "" : null',
    '[class]': 'classes()',
  },
  template: `<div uiScrollAreaContent class="flex min-h-full flex-col"><ng-content /></div>`,
})
export class ScrollAreaViewport {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  // A section is a region landmark while it has a name, so the viewport needs no role.
  readonly label = input('Messages');

  readonly state = inject(ScrollAreaViewportPrimitive).state;
  protected readonly scroller = inject(MessageScrollerProvider);

  protected readonly classes = computed(() =>
    cn(
      'size-full min-h-0 min-w-0 scroll-fade-y [--scroll-fade-t-size:0px] scrollbar-thin scrollbar-gutter-stable overflow-y-auto overscroll-contain contain-content data-autoscrolling:scrollbar-thumb-transparent data-autoscrolling:scrollbar-track-transparent data-pending-scroll:invisible',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MessageScrollerContent]',
  host: { '[class]': 'classes()' },
})
export class MessageScrollerContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = usePart(inject(MessageScrollerProvider).handle, 'content').state;

  protected readonly classes = computed(() => cn('flex h-max min-h-full grow flex-col gap-6', this.userClass()));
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
    cn('min-w-0 shrink-0 [contain-intrinsic-size:auto_10rem] [content-visibility:auto]', this.userClass()),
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

  // Whether there is anything to scroll toward. The button is inert while there is not.
  readonly active = computed(() => this.#scroller.scrollable()[this.direction()]);

  protected readonly classes = computed(() =>
    cn(
      buttonVariants({ variant: this.variant(), size: this.size() }),
      'absolute inset-s-1/2 -translate-x-1/2 border-border bg-background text-foreground hover:bg-muted hover:text-foreground data-[active=false]:pointer-events-none data-[active=false]:scale-95 data-[active=false]:opacity-0 data-[active=true]:translate-y-0 data-[active=true]:scale-100 data-[active=true]:opacity-100 data-[direction=end]:bottom-4 data-[direction=end]:data-[active=false]:translate-y-full data-[direction=start]:top-4 data-[direction=start]:data-[active=false]:-translate-y-full rtl:translate-x-1/2 data-[direction=start]:[&_svg]:rotate-180',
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
