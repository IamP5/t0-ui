import {
  ApplicationRef,
  Directive,
  afterEveryRender,
  booleanAttribute,
  computed,
  inject,
  input,
  output,
} from '@angular/core';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import {
  createChange,
  createReorder,
  definePrimitive,
  elements,
  reorderMessage,
  type ChangeDetails,
  type ReorderDraft,
  type ReorderMessage,
  type ReorderOrientation,
  type ReorderReason,
} from '@ui-sdk/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize } from '@/components/ui/button/button';
import { Flip, FlipItem } from '@/lib/flip';
import { cn, override } from '@/lib/utils';

export type ReorderableListOrientation = ReorderOrientation;
export type ReorderableListMessage = ReorderMessage;
/** What `(beforeOrderChange)` emits: the new order, and why. `cancel()` refuses it, and the item goes back. */
export type ReorderableListOrderChange<T = unknown> = ChangeDetails<ReorderReason> & { order: T[] };

interface ReorderableListOptions {
  value?: string[];
  orientation?: ReorderOrientation;
  disabled?: boolean;
  message?: (message: ReorderMessage) => string;
  /** Draws what changed now, and not in the next frame. */
  render?: () => void;
  onValueChange?: (value: string[], details: ChangeDetails<ReorderReason>) => void;
}

interface ReorderableListStore {
  value: string[];
  moving: ReorderDraft | null;
  orientation: ReorderOrientation;
  disabled: boolean;
}

interface ItemProps {
  value: string;
  label?: string;
  disabled?: boolean;
}

const INSTRUCTIONS =
  'Press Space to pick up the item, move it with the arrow keys, and press Space to drop it. Escape puts it back.';

const HANDLE = '[data-slot="reorderable-list-handle"]';

const copyOf = (item: HTMLElement) =>
  item.ownerDocument.querySelector<HTMLElement>(
    '[data-drag-preview][data-slot="reorderable-list-item"]',
  );

const middleOf = (element: HTMLElement) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

// ui-sdk ships the behavior of a list that people put in order, and no part for it. A drag moves a
// copy of the item above the page, so no scroller cuts it off and a drag near an edge scrolls. The
// item itself stays in the list and shows where it will drop.
export const reorderableList = definePrimitive({
  name: 'reorderable-list',
  options: {
    value: 'list',
    orientation: 'string',
    disabled: 'boolean',
    message: 'callback',
    render: 'callback',
    onValueChange: 'callback',
  },
  controlled: ['value'],
  state: (options: ReorderableListOptions): ReorderableListStore => ({
    value: options.value ?? [],
    moving: null,
    orientation: options.orientation ?? 'vertical',
    disabled: options.disabled ?? false,
  }),
  sync: (options) => ({
    value: options.value ?? [],
    orientation: options.orientation ?? 'vertical',
    disabled: options.disabled ?? false,
  }),
  api: (context) => {
    const change = createChange(context);
    const { store } = context;
    const itemOf = (key: string) => context.element('item', key) as HTMLElement | undefined;
    const isUp = (draft: ReorderDraft | null): draft is ReorderDraft => !!draft?.keys.length;

    /** The events that matter while an item is up. */
    let watching: AbortController | undefined;
    /** The pointer that a drag follows. */
    let pointerId = 0;
    /** The item that was let go and is not drawn in its place yet. */
    let dropped: string | undefined;
    /** The item that moves with the keys, and the place the page last showed it in. */
    let walked = '';
    /** The control that had focus when a key or a call moved its item. The next render must not drop it. */
    let keeps: HTMLElement | undefined;

    /**
     * The copy is at the end of the page, where a setting of a part of the page does not reach it. So it
     * gets the motion level and the dark theme of the list. It lifts from the place of the item.
     */
    const lift = (item: HTMLElement): void => {
      const copy = copyOf(item);
      if (!copy) return;
      const root = item.ownerDocument.documentElement;
      const level = item.closest('[data-motion]');
      if (level && level !== root)
        copy.setAttribute('data-motion', level.getAttribute('data-motion')!);
      const dark = item.closest('.dark');
      if (dark && dark !== root) copy.classList.add('dark');
      // ui-sdk writes the colors the item had on the copy. Its surface changes as it lifts.
      copy.style.backgroundColor = '';
      copy.style.setProperty('--popover', getComputedStyle(item).getPropertyValue('--popover'));
      void copy.offsetWidth;
      copy.setAttribute('data-lifted', '');
    };

    /**
     * Puts the item, which nobody sees, under the copy. `t0Flip` takes that as the place the item was
     * last drawn in, and it glides to its own from there. This listens before `t0Flip` does.
     */
    const follow = (item: HTMLElement): void => {
      const { signal } = (watching = new AbortController());
      const aim = (event: Event) => {
        const copy = copyOf(item);
        if (!copy || (event.type === 'keydown' && (event as KeyboardEvent).key !== 'Escape'))
          return;
        item.style.translate = '';
        const [from, to] = [middleOf(copy), middleOf(item)];
        item.style.translate = `${from.x - to.x}px ${from.y - to.y}px`;
      };
      for (const type of ['pointerup', 'pointercancel', 'keydown']) {
        item.ownerDocument.defaultView?.addEventListener(type, aim, {
          capture: true,
          signal,
        });
      }
    };

    /**
     * ui-sdk puts an item that moves with the keys back when another control gets focus. A press on the
     * page or, in Safari, on a button gives focus to nothing, and no key would reach the item then. So
     * any press puts it back, as Tab does. The page shows that before the press goes on.
     */
    const putBackOnPress = (item: HTMLElement, key: string): void => {
      const { signal } = (watching = new AbortController());
      item.ownerDocument.addEventListener(
        'pointerdown',
        () => {
          keeps = undefined;
          reorder.keydown(new KeyboardEvent('keydown', { key: 'Tab' }), key);
          context.options().render?.();
        },
        { capture: true, signal },
      );
    };
    context.onDestroy(() => watching?.abort());

    // A list that is disabled while an item is up puts it back. The app is drawing now, so it waits.
    context.onOptions(({ disabled }) => {
      if (!disabled || !isUp(store.get().moving)) return;
      queueMicrotask(() => {
        const { moving } = store.get();
        if (!isUp(moving)) return;
        if (moving.pointer)
          itemOf(moving.key)?.dispatchEvent(
            new PointerEvent('pointercancel', { pointerId, bubbles: true }),
          );
        else reorder.cancel();
      });
    });

    const reorder = createReorder<ReorderableListStore, ItemProps>(context, {
      slot: 'item',
      key: 'value',
      draft: 'moving',
      preview: true,
      orientation: () => store.get().orientation,
      disabled: ({ props }) => store.get().disabled || !!props.disabled,
      label: (key) => context.props<ItemProps>('item', key)?.label,
      message: (message) => (context.options().message ?? reorderMessage)(message),
      set: (value, details) => change('value', value, details),
      step: (commit) => {
        const before = store.get().moving;
        commit();
        const { moving } = store.get();
        if (isUp(moving) && !isUp(before)) {
          dropped = undefined;
          watching?.abort();
          const item = itemOf(moving.key);
          if (!item) return;
          if (!moving.pointer) return putBackOnPress(item, moving.key);
          follow(item);
          // ui-sdk makes the copy right after this.
          queueMicrotask(() => lift(item));
        } else if (isUp(before) && !isUp(moving)) {
          watching?.abort();
          dropped = before.key;
        }
      },
    });

    /** The item that goes to a place rides in front of the ones that make room. */
    const moveTo = (key: string, index: number): boolean => {
      const item = itemOf(key);
      const active = item?.ownerDocument.activeElement;
      if (store.get().disabled || !reorder.move(key, index)) return false;
      dropped = key;
      if (active instanceof HTMLElement && item!.contains(active)) keeps = active;
      return true;
    };

    return {
      reorder,

      grab(event: PointerEvent, key: string): void {
        // A second finger on another handle starts nothing while an item is up.
        if (!isUp(store.get().moving)) pointerId = event.pointerId;
        reorder.pointerdown(event, key);
      },

      keydown(event: KeyboardEvent, key: string): void {
        // A key that stays down picks up or drops once. The arrow keys go on.
        if (event.repeat && (event.key === ' ' || event.key === 'Enter'))
          return event.preventDefault();
        const up = isUp(store.get().moving);
        const handle = event.currentTarget as HTMLElement;
        reorder.keydown(event, key);
        keeps = event.key !== 'Tab' && (up || isUp(store.get().moving)) ? handle : undefined;
        if (!up || event.key !== 'Tab') return;
        // Tab puts the item back. The page shows that before focus moves on. Later, it could move the
        // control that just got focus, which takes focus away from it.
        context.options().render?.();
        if (handle.ownerDocument.activeElement !== handle) handle.focus({ preventScroll: true });
      },

      items: () =>
        elements<ItemProps>(context, 'item').map(({ key, el, props }) => ({
          value: key,
          label: props.label ?? el.textContent!.trim(),
        })),
      moveTo,
      /** For an agent, which may move what a person may move. The bridge itself leaves a disabled list alone. */
      move(key: string, index: number): boolean {
        if (context.props<ItemProps>('item', key)?.disabled)
          throw new Error('This item is disabled, so it stays in its place.');
        return moveTo(key, index);
      },

      /** Runs after each render, before `t0Flip` looks where the items are now. */
      drawn(): void {
        // A browser takes the focus from an element that moves in the page, and ui-sdk gives it back in a
        // timer. A key that comes in between would go to the page: Tab would start from the wrong place,
        // and Space or Escape would be lost. So the control has its focus back before this render is over.
        const control = keeps;
        keeps = undefined;
        if (control?.isConnected) {
          const active = control.ownerDocument.activeElement;
          if (!active || active === control.ownerDocument.body)
            control.focus({ preventScroll: true });
        }
        const { moving } = store.get();
        if (isUp(moving) && !moving.pointer) {
          // ui-sdk scrolls for a drag. A move with the keys can leave what is in view too.
          const place = `${moving.key} ${moving.order.indexOf(moving.key)}`;
          if (place !== walked)
            itemOf(moving.key)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
          walked = place;
        }
        const item = dropped === undefined ? undefined : itemOf(dropped);
        if (!item || item.hasAttribute('data-dragging')) return;
        item.setAttribute('data-dropping', '');
        if (!item.style.translate) return;
        // The copy is gone, and the item takes over its look at once. From there it comes to rest.
        item.style.translate = '';
        item.setAttribute('data-lifted', '');
        const drawnAtOnce = [item, ...item.querySelectorAll(HANDLE)];
        for (const element of drawnAtOnce) element.setAttribute('data-instant', '');
        void item.offsetWidth;
        for (const element of drawnAtOnce) element.removeAttribute('data-instant');
        item.removeAttribute('data-lifted');
      },

      /** Runs after each render, once the items are on their way. */
      settled(): void {
        const { moving } = store.get();
        const key = dropped ?? (isUp(moving) && !moving.pointer ? moving.key : undefined);
        const item = key === undefined ? undefined : itemOf(key);
        if (!item || item.hasAttribute('data-dragging')) return;
        const lands = dropped === key;
        dropped = undefined;
        const glides = (item.getAnimations?.() ?? []).filter(({ id }) => id === 't0-flip');
        void Promise.allSettled(glides.map(({ finished }) => finished)).then(() => {
          if (lands) item.removeAttribute('data-dropping');
          else if (glides.length) item.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
        });
      },
    };
  },
  slots: (slot) => ({
    root: slot<object, { order: string[]; disabled: boolean }>({
      role: 'list',
      state: (state, { api }) => ({ order: api.reorder.order(state), disabled: state.disabled }),
      attrs: (state) => ({
        'data-orientation': state.orientation,
        'data-disabled': state.disabled ? '' : undefined,
      }),
    }),
    item: slot<ItemProps, { moving: boolean; disabled: boolean }>({
      props: { value: 'string', label: 'string', disabled: 'boolean' },
      role: 'listitem',
      state: (state, { api, key, props }) => ({
        moving: api.reorder.moving(state, key),
        disabled: state.disabled || !!props.disabled,
      }),
      attrs: (state, { api, key, props }) => {
        const dragging = api.reorder.dragging(state, key);
        return {
          'data-dragging': dragging ? '' : undefined,
          // The copy is in its place from the first frame, so the item does not fade.
          'data-instant': dragging ? '' : undefined,
          'data-lifted': api.reorder.moving(state, key) && !dragging ? '' : undefined,
          'data-disabled': state.disabled || props.disabled ? '' : undefined,
        };
      },
      bind: (el, part) => part.api.reorder.bind(el, part),
    }),
  }),
  agent: { actions: ['move'], items: (api) => api.items() },
});

interface HandleOptions {
  disabled?: boolean;
  onKey?: (event: KeyboardEvent) => void;
  onGrab?: (event: PointerEvent) => void;
}

// The handle is hidden from agents, which cannot drag and call `move` of the list. One hidden part
// hides its whole primitive, so the handle is a primitive of its own.
export const reorderableHandle = definePrimitive({
  name: 'reorderable-list-handle',
  options: { disabled: 'boolean', onKey: 'callback', onGrab: 'callback' },
  state: (options: HandleOptions) => ({ disabled: options.disabled ?? false }),
  sync: (options) => ({ disabled: options.disabled ?? false }),
  api: ({ options }) => ({
    key: (event: KeyboardEvent) => options().onKey?.(event),
    grab: (event: PointerEvent) => options().onGrab?.(event),
  }),
  slots: (slot) => ({
    root: slot<object, { disabled: boolean }>({
      state: ({ disabled }) => ({ disabled }),
      attrs: ({ disabled }) => ({
        type: 'button',
        'aria-description': INSTRUCTIONS,
        'aria-disabled': disabled ? 'true' : undefined,
        'data-disabled': disabled ? '' : undefined,
        'data-agent-hidden': '',
      }),
      on: {
        keydown: (event, { api }) => api.key(event),
        pointerdown: (event, { api }) => api.grab(event),
      },
    }),
  }),
  agent: { actions: [] },
});

const keyOf = (item: unknown): string | number => {
  const key = typeof item === 'object' && item !== null ? (item as { id?: unknown }).id : item;
  if (typeof key === 'string' || typeof key === 'number') return key;
  throw new Error(
    'An item of a reorderable list is a string, a number or an object with an `id`. Set `itemKey` for anything else.',
  );
};

@Directive({
  selector: '[t0ReorderableList]',
  exportAs: 't0ReorderableList',
  hostDirectives: [Flip],
  host: { '[class]': 'classes()' },
})
export class ReorderableList<T> {
  readonly order = input.required<readonly T[]>();
  readonly itemKey = input<(item: T) => string | number>(keyOf);
  readonly orientation = input<ReorderableListOrientation>('vertical');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly message = input<(message: ReorderableListMessage) => string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly orderChange = output<T[]>();
  readonly beforeOrderChange = output<ReorderableListOrderChange<T>>();

  readonly #app = inject(ApplicationRef);
  readonly #byKey = computed(
    () => new Map(this.order().map((item) => [String(this.itemKey()(item)), item])),
  );
  readonly handle = usePrimitive(reorderableList, () => ({
    value: [...this.#byKey().keys()],
    orientation: this.orientation(),
    disabled: this.disabled(),
    message: this.message(),
    render: () => this.#app.tick(),
    onValueChange: (value, details) => {
      const order = this.#pick(value);
      this.beforeOrderChange.emit({ ...details, order });
      if (!details.canceled) this.orderChange.emit(order);
    },
  }));
  readonly state = usePart(this.handle, 'root').state;

  /** The items in the order the list shows: while one is picked up, the order a drop would give. */
  readonly items = computed<readonly T[]>(() => {
    const shown = this.#pick(this.state().order);
    return shown.length === this.order().length ? shown : this.order();
  });

  protected readonly classes = computed(() =>
    override(
      'flex flex-col gap-2 data-[orientation=grid]:grid data-[orientation=horizontal]:flex-row',
      this.userClass(),
    ),
  );

  constructor() {
    // `t0Flip` is on this element too and reads the new places in between.
    afterEveryRender({
      write: () => this.handle.api.drawn(),
      read: () => this.handle.api.settled(),
    });
  }

  /**
   * Moves an item to a place, counted from 0, as a menu item such as "Move to top" does. Returns whether
   * it moved. Nothing moves while the list is disabled.
   */
  move(value: string | number, index: number): boolean {
    return this.handle.api.moveTo(String(value), index);
  }

  #pick(keys: readonly string[]): T[] {
    const byKey = this.#byKey();
    return keys.filter((key) => byKey.has(key)).map((key) => byKey.get(key)!);
  }
}

export const reorderableItemVariants = cva(
  'cn-reorderable-item cn-item group/item relative flex scroll-m-10 items-center bg-background motion-presence motion-fade data-dragging:opacity-0 data-dropping:z-10 data-lifted:z-10 data-lifted:scale-[calc(1+0.02*var(--motion-intensity)*var(--motion-movement))]',
  {
    variants: {
      variant: { outline: 'cn-item-variant-outline', default: 'cn-item-variant-default' },
      size: { default: 'cn-item-size-default', sm: 'cn-item-size-sm', xs: 'cn-item-size-xs' },
    },
    defaultVariants: { variant: 'outline', size: 'sm' },
  },
);
export type ReorderableItemVariants = VariantProps<typeof reorderableItemVariants>;

@Directive({
  selector: '[t0ReorderableItem]',
  hostDirectives: [{ directive: FlipItem, inputs: ['t0FlipItem: value'] }],
  host: {
    '[class]': 'classes()',
    '[attr.data-size]': 'size()',
    '[attr.data-variant]': 'variant()',
  },
})
export class ReorderableItem {
  readonly value = input.required<string, string | number>({ transform: String });
  readonly label = input<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly variant = input<NonNullable<ReorderableItemVariants['variant']>>('outline');
  readonly size = input<NonNullable<ReorderableItemVariants['size']>>('sm');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = usePart(inject(ReorderableList).handle, 'item', () => ({
    value: this.value(),
    label: this.label(),
    disabled: this.disabled(),
  })).state;

  protected readonly classes = computed(() =>
    override(
      reorderableItemVariants({ variant: this.variant(), size: this.size() }),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'button[t0ReorderableHandle]',
  host: { '[class]': 'classes()' },
})
export class ReorderableHandle {
  readonly size = input<ButtonSize>('icon-sm');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #list = inject(ReorderableList);
  readonly #item = inject(ReorderableItem);
  readonly handle = usePrimitive(reorderableHandle, () => ({
    disabled: this.#list.disabled() || this.#item.disabled(),
    onKey: (event) => this.#list.handle.api.keydown(event, this.#item.value()),
    onGrab: (event) => this.#list.handle.api.grab(event, this.#item.value()),
  }));
  readonly state = usePart(this.handle, 'root').state;

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: 'ghost', size: this.size() }),
        'cursor-grab touch-none text-muted-foreground active:cursor-grabbing in-data-lifted:bg-muted in-data-lifted:text-foreground',
      ),
      this.userClass(),
    ),
  );
}
