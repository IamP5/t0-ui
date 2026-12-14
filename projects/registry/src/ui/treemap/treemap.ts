import { isPlatformServer } from '@angular/common';
import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  PLATFORM_ID,
  afterEveryRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
  type OnInit,
} from '@angular/core';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import {
  createFocusRecovery,
  createRovingFocus,
  definePrimitive,
  isRTL,
  nearestInDirection,
  type RovingFocusMoveContext,
} from '@ui-sdk/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { Flip, FlipItem } from '@/lib/flip';
import { InView } from '@/lib/in-view';
import { isSecondClick, pressOnce } from '@/lib/press';
import { cn, override } from '@/lib/utils';

/** Which color of the theme a tile has: `1` is `--chart-1`. */
export type TreemapColor = 1 | 2 | 3 | 4 | 5;
/** How strong the color of a tile is, from a hint to the strongest that text stays readable on. */
export type TreemapLevel = 1 | 2 | 3 | 4;

/** A part of the area. All four numbers go from 0 to 1, and `x` starts at the side that text starts at. */
interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The shape of `aspect-video`, for the server, which has no box to measure. */
const START_RATIO = 16 / 9;
/** How long the box keeps its size before the tiles are laid out again, in ms. */
const RESIZE_REST = 120;
/** How far the tiles of a level grow or shrink when another level takes its place. */
const ZOOM = 0.15;

/**
 * The squarified layout: rows along the short side of what is left, each one closed when one more tile
 * would make its worst tile longer. `values` are above 0 and go from the largest to the smallest, and
 * `ratio` is the width of the box by its height.
 */
function squarify(values: readonly number[], ratio: number): Rect[] {
  const total = values.reduce((sum, value) => sum + value, 0);
  // The box is `ratio` wide and 1 high, so an area and a side have the same unit.
  const areas = values.map((value) => (value / total) * ratio);
  const rects: Rect[] = [];
  let [x, y, width, height] = [0, 0, ratio, 1];
  while (rects.length < areas.length) {
    const side = Math.min(width, height);
    // The last of values that are far apart can have no space left.
    if (!(side > 0)) {
      rects.push({ x: x / ratio, y, width: 0, height: 0 });
      continue;
    }
    const from = rects.length;
    let row = areas[from]!;
    /** The longest tile of a row with this area that ends with the tile at `to`. */
    const worst = (area: number, to: number) => Math.max((side * side * areas[from]!) / area ** 2, area ** 2 / (side * side * areas[to]!));
    let to = from;
    while (to + 1 < areas.length && worst(row + areas[to + 1]!, to + 1) <= worst(row, to)) row += areas[++to]!;

    const depth = row / side;
    let at = 0;
    for (const area of areas.slice(from, to + 1)) {
      const length = area / depth;
      rects.push(
        width >= height
          ? { x: x / ratio, y: y + at, width: depth / ratio, height: length }
          : { x: (x + at) / ratio, y, width: length / ratio, height: depth },
      );
      at += length;
    }
    if (width >= height) [x, width] = [x + depth, width - depth];
    else [y, height] = [y + depth, height - depth];
  }
  return rects;
}

/** What was drawn of a tile. */
interface Drawn {
  readonly element: HTMLElement;
  readonly rect: Rect;
}

interface TreemapState {
  focused: string | null;
}
interface OfTile {
  value: string;
}
interface OfButton extends OfTile {
  /** Whether its tile has no place, so the button can't take the focus. */
  hidden: boolean;
}

const DIRECTIONS: Readonly<Record<string, [number, number]>> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
/** How far one stretch is from another, and 0 when they overlap. Two that only touch are 1 apart, as with no gap between the tiles. */
const gap = (start: number, end: number, from: number, to: number) =>
  from > end - 1 ? Math.max(from - end, 1) : to < start + 1 ? Math.min(to - start, -1) : 0;

/** Goes by the space between the tiles and not by their centers, which are far apart beside a large tile. */
function nearestTile(event: KeyboardEvent, { from, items }: RovingFocusMoveContext<OfButton>): string | undefined {
  if (event.ctrlKey || event.metaKey) return undefined;
  if (event.key === 'Home' || event.key === 'End') return items.at(event.key === 'Home' ? 0 : -1)?.key;
  const direction = DIRECTIONS[event.key];
  if (!direction) return undefined;
  const box = from.el.getBoundingClientRect();
  const tiles = items.map(({ key, el }) => {
    const tile = el.getBoundingClientRect();
    const x = gap(box.left, box.right, tile.left, tile.right);
    const y = gap(box.top, box.bottom, tile.top, tile.bottom);
    return { key, rect: { left: x, right: x, top: y, bottom: y } };
  });
  // The key of the tile itself keeps the page from scrolling at an edge.
  return nearestInDirection({ left: 0, right: 0, top: 0, bottom: 0 }, tiles, direction) ?? from.key;
}

// ui-sdk ships no treemap. This primitive gives the buttons of the tiles one tab stop and the arrow keys,
// and takes care of the focus of a tile that goes away.
export const treemap = definePrimitive({
  name: 'treemap',
  state: (): TreemapState => ({ focused: null }),
  api: (context) => {
    const roving = createRovingFocus<TreemapState, OfButton>(context, {
      slot: 'button',
      key: 'focused',
      focusable: ({ props }) => !props.hidden,
      move: nearestTile,
    });
    /** The tiles with a button, in the order of the page, at the time one of them took the focus. */
    let order: readonly string[] = [];
    let pressed: string | undefined;
    /** What takes the focus of a tile that goes away: the next one, or else the one before. */
    const near = (lost: string) => {
      const items = roving.items();
      const at = order.indexOf(lost);
      const key = [...order.slice(at + 1), ...order.slice(0, Math.max(at, 0)).reverse()].find((key) => items.some((item) => item.key === key));
      return (items.find((item) => item.key === key) ?? items[0])?.el ?? takesFocus(context.element('root'));
    };
    const recovery = createFocusRecovery<OfButton>({ fallback: (lost) => near(lost.key) });
    return {
      roving,
      recovery,
      near,
      focusin: () => void (order = roving.items().map(({ key }) => key)),
      press: (key: string) => void (pressed = key),
      /** The tile that was pressed last. */
      pressed: () => pressed,
    };
  },
  slots: (slot) => ({
    root: slot({}),
    item: slot<OfTile>({ props: { value: 'string' } }),
    button: slot<OfButton>({
      props: { value: 'string', hidden: 'boolean' },
      attrs: (state, part) => ({ type: 'button', tabindex: part.api.roving.tabIndex(state, part) }),
      press: ({ key, api }) => api.press(key),
      on: {
        keydown: (event, { el, api }) => {
          // A press can put other tiles in the place of this one, and a key that stays down would press those.
          pressOnce(event);
          if (el) api.roving.keydown(event, el);
        },
        focusin: (_event, { api }) => api.focusin(),
      },
      bind: (el, part) => {
        const stops = [part.api.roving.bind(el, part), part.api.recovery.bind(el, part)];
        return () => stops.forEach((stop) => stop?.());
      },
    }),
  }),
  agent: { actions: [] },
});

/** Lets an element take the focus once, for a level with no button in it. */
function takesFocus(element: HTMLElement | null | undefined): HTMLElement | undefined {
  if (!element) return undefined;
  if (!element.hasAttribute('tabindex')) {
    element.setAttribute('tabindex', '-1');
    element.addEventListener('blur', () => element.removeAttribute('tabindex'), { once: true });
  }
  return element;
}

// An agent finds the button of each tile by its name, as a person does. The treemap draws the element,
// and its slot has the same `data-slot`, so the two parts on it write nothing that differs.
export const treemapButton = definePrimitive({
  name: 'treemap-button',
  state: () => ({}),
  api: () => ({}),
  slots: (slot) => ({ root: slot({}) }),
  agent: { actions: [] },
});

// A level that zooms passes the box for a moment, and is cut off there. A browser that can't leave room
// for the line around the tile with the focus cuts nothing.
// `t0Flip` moves a tile and `motion-morph` gives it its size. Both take the spring of the morph role, so
// the edges that two tiles share stay together on the way.
@Directive({
  selector: '[t0Treemap]',
  exportAs: 't0Treemap',
  hostDirectives: [Flip, InView],
  host: { '[class]': 'classes()' },
})
export class Treemap {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly handle = usePrimitive(treemap, () => ({}));
  readonly state = usePart(this.handle, 'root').state;

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #items = signal<readonly TreemapItem[]>([]);
  readonly #ratio = signal(START_RATIO);
  /** Read by the tiles. True while the treemap waits below the screen. */
  readonly pending = inject(InView).pending;

  /** Read by the tiles. A tile with no value has no place. */
  readonly layout = computed((): ReadonlyMap<TreemapItem, Rect & { readonly index: number }> => {
    const items = this.#items()
      .filter((item) => item.value() > 0 && Number.isFinite(item.value()))
      .sort((a, b) => b.value() - a.value());
    const rects = squarify(items.map((item) => item.value()), this.#ratio());
    return new Map(items.map((item, at) => [item, { ...rects[at]!, index: at / items.length }]));
  });

  protected readonly classes = computed(() =>
    override(
      'relative aspect-video w-full min-w-0 list-none outline-none [overflow-clip-margin:--spacing(1)] supports-[overflow-clip-margin:1px]:overflow-clip [--treemap-gap:--spacing(0.75)] [--motion-spring-spatial-damping:var(--motion-spring-morph-damping)] [--motion-spring-spatial-response:var(--motion-spring-morph-response)] [--motion-stagger:var(--motion-duration-moderate)]',
      this.userClass(),
    ),
  );

  /** The tiles of the last render, by their keys, with the place of each. */
  #tiles: ReadonlyMap<string, Drawn> = new Map();
  /** The keys of the tiles that led to the level on show. */
  #path: readonly string[] = [];
  #changedAt = -Infinity;

  constructor() {
    if (isPlatformServer(inject(PLATFORM_ID))) return;
    const host = this.#host;
    let timer: ReturnType<typeof setTimeout> | undefined;
    /** The size at the last render. */
    let [width, height] = [0, 0];
    /** Whether the tiles have the layout of a box that was on the screen. */
    let measured = false;
    /** Lays the tiles out for the box. False when they are already. */
    const measure = () => {
      clearTimeout(timer);
      const { clientWidth, clientHeight } = host;
      // In a closed tab it has no size.
      measured = clientWidth > 0 && clientHeight > 0;
      if (!measured) return false;
      const before = untracked(this.#ratio);
      this.#ratio.set(clientWidth / clientHeight);
      return untracked(this.#ratio) !== before;
    };
    // The tiles are parts of the box and follow it while its size changes. The new layout comes after that.
    const resize = () => {
      clearTimeout(timer);
      if (measured && host.clientWidth) timer = setTimeout(measure, RESIZE_REST);
      else measure();
    };
    const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : undefined;
    sizes?.observe(host);
    // The second click of a double click must not press the tile that came in under the mouse.
    const onClick = (event: Event) => {
      if (!isSecondClick(event, this.#changedAt)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    host.addEventListener('click', onClick, true);

    afterRenderEffect({
      write: () => {
        const tiles = new Map([...this.layout()].map(([item, rect]) => [item.key(), { element: item.element, rect }]));
        untracked(() => this.#change(tiles));
      },
    });
    // `t0Flip` reads the places after the first of these and before the second. A tile that has a new place
    // because the box has a new size is there at once, as its width is.
    afterEveryRender({
      mixedReadWrite: () => {
        const { clientWidth, clientHeight } = host;
        if (!measured || clientWidth !== width || clientHeight !== height) host.style.setProperty('--motion-speed', '0');
        [width, height] = [clientWidth, clientHeight];
      },
      read: () => {
        // The layout of the first size comes with the next render and moves nothing either.
        if (!measured && measure()) return;
        host.style.removeProperty('--motion-speed');
      },
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(timer);
      sizes?.disconnect();
      host.removeEventListener('click', onClick, true);
    });
  }

  /** Moves the focus to the button of a tile, also of one that the same change adds. */
  focusItem(key: unknown): void {
    this.handle.api.roving.focus(String(key));
  }

  /** Called by each tile. Returns how to leave. */
  register(item: TreemapItem): () => void {
    this.#items.update((items) => [...items, item]);
    return () => this.#items.update((items) => items.filter((other) => other !== item));
  }

  /**
   * When all tiles give way to others, one level takes the place of another. The new tiles grow out of
   * the tile that was pressed, and on the way back the old ones shrink into the tile they came from.
   */
  #change(tiles: ReadonlyMap<string, Drawn>): void {
    const { roving, near } = this.handle.api;
    // A tile whose value fell to 0 keeps its element, and the focus can't stay in it.
    roving.check();
    const active = this.#host.ownerDocument.activeElement;
    for (const [key, { element }] of this.#tiles) if (element.hidden && element.contains(active)) near(key)?.focus();
    // An app that loads a level can draw none in between.
    if (!tiles.size) return;
    const before = this.#tiles;
    this.#tiles = tiles;
    if (before.size) for (const [key, { element }] of tiles) if (before.get(key)?.element !== element) stopTransitions(element);
    const replaced = before.size > 0 && ![...tiles.keys()].some((key) => before.has(key));
    for (const { element } of [...before.values(), ...tiles.values()]) setZoom(element, undefined);
    if (!replaced) return;
    this.#changedAt = performance.now();

    const pressed = this.handle.api.pressed();
    const back = this.#path.map((key) => tiles.has(key)).lastIndexOf(true);
    const into = pressed !== undefined && before.has(pressed);
    if (!into && back < 0) return;
    const { rect } = into ? before.get(pressed)! : tiles.get(this.#path[back]!)!;
    this.#path = into ? [...this.#path, pressed] : this.#path.slice(0, back);
    const rtl = isRTL(this.#host);
    for (const tile of before.values()) setZoom(tile.element, { tile: tile.rect, rect, rtl, scale: into ? 1 + ZOOM : 1 - ZOOM });
    for (const tile of tiles.values()) setZoom(tile.element, { tile: tile.rect, rect, rtl, scale: into ? 1 - ZOOM : 1 + ZOOM });
  }
}

/**
 * Angular reads the styles of the page when a tile leaves, and at that time a new tile has no classes
 * yet. Its color and corners would come as transitions, and with one of those on, it has no enter.
 */
function stopTransitions(element: HTMLElement): void {
  for (const animation of element.getAnimations?.() ?? []) if ('transitionProperty' in animation) animation.cancel();
}

/**
 * Makes a tile zoom with all the others, as if the whole treemap did, on the point that keeps its place
 * when the box becomes `rect`.
 */
function setZoom(element: HTMLElement, zoom: { tile: Rect; rect: Rect; rtl: boolean; scale: number } | undefined): void {
  const set = (name: string, value: string | undefined) => (value === undefined ? element.style.removeProperty(name) : element.style.setProperty(name, value));
  const origin = (() => {
    if (!zoom) return undefined;
    const { tile, rect, rtl } = zoom;
    const still = (start: number, size: number) => (size < 1 ? start / (1 - size) : 0.5);
    const x = (still(rect.x, rect.width) - tile.x) / tile.width;
    const y = (still(rect.y, rect.height) - tile.y) / tile.height;
    return `${100 * (rtl ? 1 - x : x)}% ${100 * y}%`;
  })();
  set('--transform-origin', origin);
  set('--motion-zoom-from', zoom && `${zoom.scale}`);
  set('--motion-delay', zoom && '0s');
}

// The colors are mixed with the background and not see-through, so a tile that glides over another hides it.
export const treemapItemVariants = cva('', {
  variants: {
    fill: {
      'primary-1': 'bg-[color-mix(in_oklab,var(--primary)_10%,var(--background))]',
      'primary-2': 'bg-[color-mix(in_oklab,var(--primary)_20%,var(--background))]',
      'primary-3': 'bg-[color-mix(in_oklab,var(--primary)_30%,var(--background))]',
      'primary-4': 'bg-[color-mix(in_oklab,var(--primary)_40%,var(--background))]',
      'chart-1-1': 'bg-[color-mix(in_oklab,var(--chart-1)_10%,var(--background))]',
      'chart-1-2': 'bg-[color-mix(in_oklab,var(--chart-1)_20%,var(--background))]',
      'chart-1-3': 'bg-[color-mix(in_oklab,var(--chart-1)_30%,var(--background))]',
      'chart-1-4': 'bg-[color-mix(in_oklab,var(--chart-1)_40%,var(--background))]',
      'chart-2-1': 'bg-[color-mix(in_oklab,var(--chart-2)_10%,var(--background))]',
      'chart-2-2': 'bg-[color-mix(in_oklab,var(--chart-2)_20%,var(--background))]',
      'chart-2-3': 'bg-[color-mix(in_oklab,var(--chart-2)_30%,var(--background))]',
      'chart-2-4': 'bg-[color-mix(in_oklab,var(--chart-2)_40%,var(--background))]',
      'chart-3-1': 'bg-[color-mix(in_oklab,var(--chart-3)_10%,var(--background))]',
      'chart-3-2': 'bg-[color-mix(in_oklab,var(--chart-3)_20%,var(--background))]',
      'chart-3-3': 'bg-[color-mix(in_oklab,var(--chart-3)_30%,var(--background))]',
      'chart-3-4': 'bg-[color-mix(in_oklab,var(--chart-3)_40%,var(--background))]',
      'chart-4-1': 'bg-[color-mix(in_oklab,var(--chart-4)_10%,var(--background))]',
      'chart-4-2': 'bg-[color-mix(in_oklab,var(--chart-4)_20%,var(--background))]',
      'chart-4-3': 'bg-[color-mix(in_oklab,var(--chart-4)_30%,var(--background))]',
      'chart-4-4': 'bg-[color-mix(in_oklab,var(--chart-4)_40%,var(--background))]',
      'chart-5-1': 'bg-[color-mix(in_oklab,var(--chart-5)_10%,var(--background))]',
      'chart-5-2': 'bg-[color-mix(in_oklab,var(--chart-5)_20%,var(--background))]',
      'chart-5-3': 'bg-[color-mix(in_oklab,var(--chart-5)_30%,var(--background))]',
      'chart-5-4': 'bg-[color-mix(in_oklab,var(--chart-5)_40%,var(--background))]',
    },
  },
});

export type TreemapItemVariants = VariantProps<typeof treemapItemVariants>;

@Directive({
  selector: '[t0TreemapItem]',
  exportAs: 't0TreemapItem',
  hostDirectives: [{ directive: FlipItem, inputs: ['t0FlipItem: t0TreemapItem'] }],
  host: {
    '[class]': 'classes()',
    '[hidden]': '!rect()',
    '[attr.data-level]': 'level()',
    '[attr.data-starting-style]': "treemap.pending() ? '' : null",
    '[style.--treemap-x]': 'rect()?.x',
    '[style.--treemap-y]': 'rect()?.y',
    '[style.--treemap-width]': 'rect()?.width',
    '[style.--treemap-height]': 'rect()?.height',
    '[style.--motion-index]': 'rect()?.index',
  },
})
export class TreemapItem implements OnInit {
  /** The share of the tile in the area. A tile with 0 is not there. */
  readonly value = input.required({ transform: numberAttribute });
  /** The chart color of the tile, for a group of them. Unset, it is the primary color. */
  readonly color = input<TreemapColor>();
  /** How strong the color is, for a second number such as growth. */
  readonly level = input<TreemapLevel>(2);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly treemap = inject(Treemap);
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #flip = inject(FlipItem);
  readonly #destroyRef = inject(DestroyRef);
  /** What you gave as `t0TreemapItem`. */
  readonly key = computed(() => String(this.#flip.key()));
  readonly state = usePart(this.treemap.handle, 'item', () => ({ value: this.key() })).state;

  /** The place of the tile. None without a value. */
  readonly rect = computed(() => this.treemap.layout().get(this));
  protected readonly classes = computed(() => {
    const color = this.color();
    const fill = `${color ? (`chart-${color}` as const) : ('primary' as const)}-${this.level()}` as const;
    return override(
      cn(
        'cn-treemap-item absolute start-[calc(var(--treemap-x)*(100%+var(--treemap-gap)))] top-[calc(var(--treemap-y)*(100%+var(--treemap-gap)))] flex h-[calc(var(--treemap-height)*(100%+var(--treemap-gap))-var(--treemap-gap))] w-[calc(var(--treemap-width)*(100%+var(--treemap-gap))-var(--treemap-gap))] flex-col overflow-clip text-foreground inset-ring inset-ring-foreground/10 outline-foreground [container:treemap-item/size] has-[>:focus-visible]:z-1 has-[>:focus-visible]:outline-2 motion-morph motion-fade motion-zoom print:[--motion-fade-from:1] print:[--motion-zoom-from:1]',
        treemapItemVariants({ fill }),
      ),
      this.userClass(),
    );
  });

  ngOnInit(): void {
    const remove = this.treemap.register(this);
    this.#destroyRef.onDestroy(() => {
      remove();
      // Where it has an exit, it stays on the page until its exit is over, and is out of reach for that time.
      this.element.inert = true;
    });
  }
}

/** The button of a tile that leads to more. It fills the tile, and its text is its name. */
@Directive({
  selector: 'button[t0TreemapButton]',
  exportAs: 't0TreemapButton',
  host: { '[class]': 'classes()' },
})
export class TreemapButton {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #item = inject(TreemapItem);
  readonly state = usePart(this.#item.treemap.handle, 'button', () => ({ value: this.#item.key(), hidden: !this.#item.rect() })).state;

  protected readonly classes = computed(() =>
    override('motion-effects flex size-full min-h-0 flex-col rounded-[inherit] text-start outline-none hover:bg-foreground/5 active:bg-foreground/10 aria-pressed:inset-ring-2 aria-pressed:inset-ring-foreground', this.userClass()),
  );

  constructor() {
    usePart(usePrimitive(treemapButton, () => ({})), 'root');
  }
}

// A label that does not fit is see-through and stays in the name of the tile. The space around the text
// is its margin, because a padding would give a small tile a size of its own.
@Directive({
  selector: '[t0TreemapLabel]',
  host: { 'data-slot': 'treemap-label', '[class]': 'classes()' },
})
export class TreemapLabel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-treemap-label motion-effects shrink-0 truncate font-medium @max-[3rem]/treemap-item:opacity-0 [@container_treemap-item_(height<1.75rem)]:opacity-0', this.userClass()),
  );
}

/** The number of a tile. It begins with a space, so a name does not run into it: "Photos 60 GB". */
@Component({
  selector: '[t0TreemapValue]',
  template: '&ngsp;<ng-content />',
  host: { 'data-slot': 'treemap-value', '[class]': 'classes()' },
})
export class TreemapValue {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-treemap-value motion-effects shrink-0 truncate tabular-nums @max-[3rem]/treemap-item:opacity-0 [@container_treemap-item_(height<3rem)]:opacity-0', this.userClass()),
  );
}
