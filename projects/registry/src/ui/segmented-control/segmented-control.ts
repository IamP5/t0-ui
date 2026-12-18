import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  contentChild,
  contentChildren,
  forwardRef,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import {
  SegmentedControl as SegmentedControlPrimitive,
  SegmentedControlIndicator as SegmentedControlIndicatorPrimitive,
  SegmentedControlItem as SegmentedControlItemPrimitive,
} from '@ui-sdk/angular/segmented-control';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { bindDrag, dragThreshold } from '@ui-sdk/core';
import { FormTouch } from '@/lib/form-touch';
import { motionOf } from '@/lib/motion-policy';
import { afterPress } from '@/lib/press';
import { override } from '@/lib/utils';

export const segmentedControlVariants = cva(
  'cn-segmented-control group/segmented-control no-scrollbar relative isolate inline-flex w-fit max-w-full items-center justify-center-safe overflow-x-auto overscroll-x-contain bg-muted data-overflowing:data-[orientation=horizontal]:scroll-fade-x text-muted-foreground aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-[orientation=vertical]:flex-col dark:aria-invalid:ring-destructive/40',
  {
    variants: {
      size: {
        default: 'cn-segmented-control-size-default',
        sm: 'cn-segmented-control-size-sm',
        lg: 'cn-segmented-control-size-lg',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);

export const segmentedControlItemVariants = cva(
  'cn-segmented-control-item motion-effects relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center whitespace-nowrap text-foreground/60 data-checked:not-data-disabled:not-data-readonly:[touch-action:pan-y_pinch-zoom] group-data-[orientation=vertical]/segmented-control:w-full group-data-[orientation=vertical]/segmented-control:data-checked:not-data-disabled:not-data-readonly:[touch-action:pan-x_pinch-zoom] group-data-[orientation=vertical]/segmented-control:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring data-checked:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground dark:data-checked:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      size: {
        default: 'cn-segmented-control-item-size-default',
        sm: 'cn-segmented-control-item-size-sm',
        lg: 'cn-segmented-control-item-size-lg',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);

export type SegmentedControlVariants = VariantProps<typeof segmentedControlVariants>;
export type SegmentedControlItemVariants = VariantProps<typeof segmentedControlItemVariants>;
export type SegmentedControlSize = NonNullable<SegmentedControlVariants['size']>;

/** The share of its length a control that scrolls fades at each end, at most. */
const FADE = 0.12;
/** The most frames a drag waits for ui-sdk to measure the item it chose. */
const LANDING = 30;
const EDGES = ['left', 'top', 'width', 'height'] as const;

@Directive({
  selector: '[t0SegmentedControl]',
  exportAs: 't0SegmentedControl',
  hostDirectives: [
    {
      directive: SegmentedControlPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'disabled',
        'readOnly',
        'required',
        'name',
        'form',
        'loop',
        'orientation',
        'controller',
        'debug',
      ],
      outputs: ['valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: {
    '[class]': 'classes()',
    '[attr.data-size]': 'size()',
    '[attr.data-dragging]': 'over() ? "" : null',
    '[attr.data-overflowing]': 'overflowing() ? "" : null',
    '(focusout)': 'touchWhenFocusLeaves($event)',
    '(pointerdown)': 'pointerdown($event)',
  },
})
export class SegmentedControl {
  readonly size = input<SegmentedControlSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #primitive = inject(SegmentedControlPrimitive);
  readonly state = this.#primitive.state;

  /** The item a pointer or Space holds. */
  readonly pressed = signal<SegmentedControlItem | null>(null);
  /** The item a finger drags the indicator to, until it lets go. */
  protected readonly over = signal<SegmentedControlItem | null>(null);
  protected readonly overflowing = signal(false);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly touch = inject(FormTouch).touch;
  private readonly items = contentChildren(forwardRef(() => SegmentedControlItem), { descendants: true });
  private readonly indicator = contentChild(forwardRef(() => SegmentedControlIndicator), { descendants: true, read: ElementRef });
  #stop = () => {};
  /** The item a drag chose, which the indicator stays behind until ui-sdk has measured it. */
  #landing: readonly number[] | null = null;
  #frame = 0;

  protected readonly classes = computed(() =>
    override(segmentedControlVariants({ size: this.size() }), this.userClass()),
  );

  constructor() {
    // It only watches Space. ui-sdk's items do what it does.
    this.host.addEventListener('keydown', (event) => {
      const item = this.#itemOf(event.target);
      if (event.key === ' ' && !event.repeat && item && this.#takes(item)) this.#press(item);
    });
    this.host.addEventListener('keyup', (event) => event.key === ' ' && this.#press(null));

    // The first time it overflows the chosen item is put in view at once, and later ones glide there.
    let first = true;
    afterRenderEffect(() => {
      this.state().value;
      const overflowing = this.overflowing();
      untracked(() => this.#reveal(first));
      if (overflowing) first = false;
    });

    const sizes = typeof ResizeObserver === 'function' ? new ResizeObserver(() => this.#measure()) : undefined;
    afterRenderEffect(() => {
      const items = this.items();
      untracked(() => {
        sizes?.disconnect();
        sizes?.observe(this.host);
        for (const item of items) sizes?.observe(item.element);
      });
    });
    afterNextRender(() => this.#measure());
    inject(DestroyRef).onDestroy(() => {
      this.#stop();
      cancelAnimationFrame(this.#frame);
      sizes?.disconnect();
    });
  }

  // The control itself never has focus, so FormTouch's blur never fires on it. The field is
  // touched when focus leaves the control, not when it moves from one item to the next.
  protected touchWhenFocusLeaves(event: FocusEvent) {
    if (!(event.relatedTarget instanceof Node && this.host.contains(event.relatedTarget))) {
      this.#press(null);
      this.touch.emit();
    }
  }

  #itemOf(target: EventTarget | null): SegmentedControlItem | undefined {
    return this.items().find((item) => target instanceof Node && item.element.contains(target));
  }

  #takes(item: SegmentedControlItem): boolean {
    const { disabled, readOnly } = item.state();
    return !disabled && !readOnly;
  }

  #press(item: SegmentedControlItem | null) {
    this.pressed.set(item);
    this.#paint();
  }

  /**
   * A press on the chosen item can drag the indicator to another item. It follows the item under the
   * pointer and chooses that one when the pointer lets go, as on iOS. A press on another item is a
   * click, which ui-sdk handles.
   */
  protected pointerdown(down: PointerEvent) {
    const item = this.#itemOf(down.target);
    if (down.button !== 0 || !down.isPrimary || !item || !this.#takes(item)) return;
    this.#stop();
    this.#press(item);
    if (!item.state().checked) return afterPress(this.host.ownerDocument, () => this.pressed() === item && this.#press(null));
    this.#stop = bindDrag(this.host, down, {
      threshold: dragThreshold,
      cancelOnEscape: true,
      onStart: () => {
        this.over.set(item);
        return true;
      },
      onMove: ({ x, y }) => {
        this.over.set(this.#itemAt(x, y) ?? item);
        this.#paint();
      },
      onEnd: (up, canceled) => {
        this.#stop = () => {};
        const to = this.over();
        this.over.set(null);
        this.pressed.set(null);
        if (!canceled && to && to !== item) {
          if (this.host.contains(this.host.ownerDocument.activeElement)) to.element.focus({ preventScroll: true });
          const want = this.#box(item, to);
          if (this.#primitive.handle.api.setValue(to.value(), { reason: 'item-press', event: up }) && want) return this.#land(to, want);
        }
        this.#paint();
      },
    });
  }

  /**
   * ui-sdk measures the new choice a frame or more later. Until then the indicator stays behind it,
   * or it would head back to the item it came from first. A parent that keeps its value sends it back.
   */
  #land(item: SegmentedControlItem, want: readonly number[]) {
    this.#landing = want;
    this.#paint();
    let frames = 0;
    const check = () => {
      const checked = this.items().find((each) => each.state().checked);
      const measured = checked === item && this.#given(checked)?.every((value, i) => Math.abs(value - want[i]!) < 0.5);
      if (measured || (checked !== item && frames > 1) || frames > LANDING) {
        this.#landing = null;
        return this.#paint();
      }
      frames++;
      this.#frame = requestAnimationFrame(check);
    };
    cancelAnimationFrame(this.#frame);
    this.#frame = requestAnimationFrame(check);
  }

  /** The enabled item under the point, or the nearest one along the line of the control. */
  #itemAt(x: number, y: number): SegmentedControlItem | undefined {
    const across = this.state().orientation === 'vertical' ? 'y' : 'x';
    const at = across === 'x' ? x : y;
    const away = (item: SegmentedControlItem) => {
      const box = item.element.getBoundingClientRect();
      const [start, end] = across === 'x' ? [box.left, box.right] : [box.top, box.bottom];
      return at < start ? start - at : at > end ? at - end : 0;
    };
    let best: SegmentedControlItem | undefined;
    for (const item of this.items()) if (!item.state().disabled && (!best || away(item) < away(best))) best = item;
    return best;
  }

  /**
   * Draws the indicator behind the item a finger drags it to, and a little smaller while the chosen
   * item is pressed, through the variables `motion-indicator` reads first. It glides there on the
   * timing of the indicator. With nothing held it takes ui-sdk's place again.
   */
  #paint() {
    const indicator: HTMLElement | undefined = this.indicator()?.nativeElement;
    if (!indicator) return;
    const pressed = this.pressed();
    const checked = this.items().find((item) => item.state().checked);
    const { intensity, movement } = motionOf(indicator);
    const press = parseFloat(getComputedStyle(indicator).getPropertyValue('--motion-scale-press'));
    const shrink = pressed && press > 0 ? (1 - press) * intensity * movement : 0;
    // A press that does not shrink it leaves the indicator to ui-sdk.
    const to = this.over() ?? (shrink && pressed === checked ? checked : null);
    const box = to && checked ? this.#box(checked, to) : this.#landing;
    if (!box) {
      for (const name of EDGES) indicator.style.removeProperty(`--motion-indicator-${name}`);
      return;
    }
    const [left, top, width, height] = box as [number, number, number, number];
    const drawn = [left + (width * shrink) / 2, top + (height * shrink) / 2, width * (1 - shrink), height * (1 - shrink)];
    EDGES.forEach((name, i) => indicator.style.setProperty(`--motion-indicator-${name}`, `${Math.round(drawn[i]! * 100) / 100}px`));
  }

  /** Where ui-sdk puts the indicator now: behind the chosen item, once it has measured it. */
  #given(checked: SegmentedControlItem | undefined): number[] | undefined {
    const indicator: HTMLElement | undefined = this.indicator()?.nativeElement;
    if (!indicator || !checked) return undefined;
    const style = getComputedStyle(indicator);
    const given = EDGES.map((name) => parseFloat(style.getPropertyValue(`--segmented-control-indicator-${name}`)));
    return given.some(Number.isNaN) ? undefined : given;
  }

  /**
   * The box of `to` for the indicator. ui-sdk measures the chosen item, and another item lies as far
   * from it on the page, at the scale of the control.
   */
  #box(checked: SegmentedControlItem, to: SegmentedControlItem): number[] | undefined {
    const given = this.#given(checked);
    if (!given) return undefined;
    const [from, there] = [checked.element.getBoundingClientRect(), to.element.getBoundingClientRect()];
    const scale = this.host.offsetWidth ? this.host.getBoundingClientRect().width / this.host.offsetWidth : 1;
    return [given[0]! + (there.left - from.left) / scale, given[1]! + (there.top - from.top) / scale, there.width / scale, there.height / scale];
  }

  #measure() {
    const host = this.host;
    this.overflowing.set(host.scrollWidth > host.clientWidth + 1 || host.scrollHeight > host.clientHeight + 1);
  }

  /** Scrolls a control that is longer than its place, so the chosen item is clear of the faded edges. */
  #reveal(instant: boolean) {
    const item = this.items().find((each) => each.state().checked)?.element;
    if (!item || !this.overflowing()) return;
    const [view, box] = [this.host.getBoundingClientRect(), item.getBoundingClientRect()];
    const vertical = this.state().orientation === 'vertical';
    const [start, end, size] = vertical ? (['top', 'bottom', 'height'] as const) : (['left', 'right', 'width'] as const);
    // As far in as `scroll-fade-x` fades at most.
    const room = Math.min(view[size] * FADE, (view[size] - box[size]) / 2);
    const before = box[start] - view[start] - room;
    const after = box[end] - view[end] + room;
    const by = before < 0 ? before : after > 0 ? after : 0;
    if (!by) return;
    const behavior = instant || motionOf(this.host).mode !== 'full' ? 'instant' : 'smooth';
    this.host.scrollBy({ [vertical ? 'top' : 'left']: by, behavior });
  }
}

@Directive({
  selector: 'button[t0SegmentedControlItem]',
  exportAs: 't0SegmentedControlItem',
  hostDirectives: [{ directive: SegmentedControlItemPrimitive, inputs: ['value', 'disabled'] }],
  host: { '[class]': 'classes()', '[attr.data-pressed]': 'control?.pressed() === this ? "" : null' },
})
export class SegmentedControlItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #primitive = inject(SegmentedControlItemPrimitive);
  readonly state = this.#primitive.state;
  readonly value = this.#primitive.value;
  readonly element: HTMLElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly control = inject(SegmentedControl, { optional: true });

  protected readonly classes = computed(() =>
    override(segmentedControlItemVariants({ size: this.control?.size() }), this.userClass()),
  );
}

@Directive({
  selector: '[t0SegmentedControlIndicator]',
  exportAs: 't0SegmentedControlIndicator',
  hostDirectives: [{ directive: SegmentedControlIndicatorPrimitive, inputs: ['followHover'] }],
  host: { '[class]': 'classes()' },
})
export class SegmentedControlIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(SegmentedControlIndicatorPrimitive).state;

  protected readonly classes = computed(() =>
    override('cn-segmented-control-indicator motion-indicator -z-10 has-[~[data-checked][data-disabled]]:opacity-50', this.userClass()),
  );
}
