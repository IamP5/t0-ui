import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  NgZone,
  afterEveryRender,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { createVelocityTracker } from '@ui-sdk/angular/gesture';
import { clamp, decimalsOf, formatNumber, maxOnGrid } from '@ui-sdk/angular/number';
import {
  Slider as SliderPrimitive,
  SliderThumb as SliderThumbPrimitive,
  type SliderValueCommit,
} from '@ui-sdk/angular/slider';
import { bindDrag, dragThreshold, isRTL, sourceOf } from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { motionOf } from '@/lib/motion-policy';
import { animateSpring, springOf, type Spring, type SpringAnimation } from '@/lib/spring';
import { override } from '@/lib/utils';

/** How long a scroll is still, in ms, before it is at rest. A trackpad and an older browser have no better sign of it. */
const REST = 120;
/** How long a thrown ruler goes on, in ms: the time in which its speed falls to a third. */
const THROW = 325;

/** A drag, a scroll or a press that ended, with the value it began at. */
interface Finished {
  readonly from: number;
  readonly reason: 'drag' | 'track-press';
  readonly event: PointerEvent | undefined;
}

@Directive({
  selector: '[t0RulerSlider]',
  exportAs: 't0RulerSlider',
  hostDirectives: [
    {
      directive: SliderPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'min',
        'max',
        'step',
        'largeStep',
        // ui-sdk has these three for a straight track and for more thumbs. They change nothing here.
        'minStepsBetweenThumbs',
        'orientation',
        'thumbAlignment',
        'disabled',
        'readOnly',
        'required',
        'name',
        'form',
        'format',
        'locale',
        'controller',
        'debug',
      ],
      outputs: ['valueChange', 'beforeValueChange', 'valueCommit'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  // Focus is on the range input of the indicator, and `blur` does not bubble to the host.
  host: { '[class]': 'classes()', '(focusout)': 'touch.emit()' },
})
export class RulerSlider {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(SliderPrimitive).state;
  protected readonly touch = inject(FormTouch).touch;

  protected readonly classes = computed(() => override('flex w-full min-w-0 flex-col gap-3', this.userClass()));
}

@Component({
  selector: '[t0RulerSliderTrack]',
  exportAs: 't0RulerSliderTrack',
  host: {
    'data-slot': 'ruler-slider-track',
    '[class]': 'classes()',
    '[attr.data-disabled]': "slider.state().disabled ? '' : null",
    '[attr.data-scrolling]': "scrolling() ? '' : null",
    '[attr.data-dragging]': "moving() ? '' : null",
  },
  template: `
    <div
      #viewport
      data-slot="ruler-slider-viewport"
      tabindex="-1"
      [class]="viewportClasses"
      [class.overflow-x-auto]="!locked()"
      [class.cursor-grab]="!locked()"
      [class.active:cursor-grabbing]="!locked()"
      [class.overflow-x-hidden]="locked()"
    >
      <div
        aria-hidden="true"
        data-slot="ruler-slider-scale"
        [class]="scaleClasses"
        [style.width.px]="length()"
        [style.margin-inline-start.px]="placed() ? null : -place()"
      >
        <span
          data-slot="ruler-slider-ticks"
          [class]="ticksClasses"
          [style.--ruler-slider-minor.px]="spacing()"
          [style.--ruler-slider-half.px]="half()"
          [style.--ruler-slider-major.px]="spacing() * majorEvery()"
          [style.--ruler-slider-start.px]="start()"
        ></span>
        @for (label of labels(); track $index) {
          <span data-slot="ruler-slider-label" [class]="labelClasses" [style.inset-inline-start.px]="label.at">{{ label.text }}</span>
        }
      </div>
    </div>
    <ng-content />
  `,
})
export class RulerSliderTrack {
  /** The distance between two ticks in px. One tick is one step. A wider distance is finer to set. */
  readonly spacing = input(10, { transform: (value: unknown) => Math.max(1, numberAttribute(value, 10)) });
  /** Every how many ticks one is tall and has a number. */
  readonly majorEvery = input(10, { transform: (value: unknown) => Math.max(1, Math.round(numberAttribute(value, 10))) });
  /** The text of a number on the ruler. It is the plain number unless you set it. */
  readonly tickLabel = input<((value: number) => string) | undefined>(undefined);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly slider = inject(SliderPrimitive);
  private readonly touch = inject(FormTouch).touch;
  private readonly zone = inject(NgZone);
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');

  protected readonly locked = computed(() => this.slider.state().disabled || this.slider.state().readOnly);

  private readonly range = computed(() => {
    const step = this.slider.step() ?? 1;
    return { min: this.slider.min() ?? 0, max: this.slider.max() ?? 100, step: step > 0 ? step : 1 };
  });
  /** How many steps there are. */
  private readonly count = computed(() => {
    const { min, step } = this.range();
    return Math.max(0, Math.round((maxOnGrid(this.range()) - min) / step));
  });
  protected readonly length = computed(() => this.count() * this.spacing());
  /** How far the ruler is scrolled when it shows the value, in px from its start. A value between two ticks is between them. */
  protected readonly place = computed(() => {
    const { min, step } = this.range();
    return clamp((this.value() - min) / step, 0, this.count()) * this.spacing();
  });
  /** The distance of the ticks of middle height, where a tick is halfway between two tall ones. */
  protected readonly half = computed(() => (this.majorEvery() >= 4 && this.majorEvery() % 2 === 0 ? (this.spacing() * this.majorEvery()) / 2 : 0));

  /**
   * The first tall tick. The numbers are the multiples of `majorEvery` steps, so a ruler from 1 to 90 reads
   * 5, 10, 15. Where the multiples are not on a tick, they count from the first one.
   */
  private readonly first = computed(() => {
    const steps = this.range().min / this.range().step;
    const every = this.majorEvery();
    return Math.abs(steps - Math.round(steps)) > 1e-6 ? 0 : (every - (((Math.round(steps) % every) + every) % every)) % every;
  });
  protected readonly start = computed(() => this.first() * this.spacing());

  protected readonly labels = computed(() => {
    const { min, step } = this.range();
    const decimals = Math.max(decimalsOf(min), decimalsOf(step));
    // As ui-sdk does it: the language of the page is known in the browser, and the server writes English.
    const locale = this.slider.locale() ?? (this.placed() ? this.language || undefined : 'en-US');
    const write = this.tickLabel() ?? ((value: number) => formatNumber(value, locale));
    const ticks = Array.from({ length: Math.max(0, Math.floor((this.count() - this.first()) / this.majorEvery()) + 1) }, (_, index) => this.first() + index * this.majorEvery());
    return ticks.map((tick) => ({ at: tick * this.spacing(), text: write(Number((min + tick * step).toFixed(decimals))) }));
  });

  protected readonly classes = computed(() =>
    override('group/ruler-slider-track relative isolate h-12 w-full min-w-0 select-none data-disabled:opacity-50', this.userClass()),
  );
  // The mask is on the box that scrolls, so it stays in place while the ruler moves. The box asks for
  // no width of its own: without that, a column of a grid around it grows as long as the ruler.
  protected readonly viewportClasses =
    'flex size-full contain-inline-size mask-x-from-70% no-scrollbar overflow-y-hidden overscroll-x-contain outline-none before:w-1/2 before:shrink-0 after:w-1/2 after:shrink-0';
  protected readonly scaleClasses = 'relative h-full shrink-0';
  // A tick is 1px wide and stands with its middle on its number. The three sizes do not cover each
  // other, because their colors are translucent: the middle one is only the part below a small one.
  protected readonly ticksClasses =
    'absolute inset-x-[-0.5px] top-0 h-6 bg-repeat-x rtl:-scale-x-100 [--ruler-slider-tick:color-mix(in_oklab,var(--muted-foreground)_45%,transparent)] [background-image:linear-gradient(to_right,var(--muted-foreground)_1px,transparent_1px),linear-gradient(to_right,var(--ruler-slider-tick)_1px,transparent_1px),linear-gradient(to_right,var(--ruler-slider-tick)_1px,transparent_1px)] [background-size:var(--ruler-slider-major)_100%,var(--ruler-slider-half)_--spacing(1.5),var(--ruler-slider-minor)_--spacing(2.5)] [background-position:var(--ruler-slider-start)_0,var(--ruler-slider-start)_--spacing(2.5),0_0]';
  protected readonly labelClasses =
    'absolute top-8 -translate-x-1/2 text-xs leading-4 whitespace-nowrap text-muted-foreground tabular-nums [unicode-bidi:plaintext] rtl:translate-x-1/2';

  /** Whether the ruler moves. */
  protected readonly scrolling = signal(false);
  /** Set while a person moves the ruler, or it goes on from a throw. Then the ruler sets the value, and else the value the ruler. */
  protected readonly moving = signal<{ readonly from: number } | undefined>(undefined);
  /** False until a script has scrolled the ruler to its value. Until then a margin shows it there, also on the server. */
  protected readonly placed = signal(false);
  /** What a person did last, once it has ended. */
  private readonly finished = signal<Finished | undefined>(undefined);

  private language = '';
  private rtl = false;
  /** The last press or move on the ruler, which ui-sdk reports with a change. A wheel and a scroll of a script have none. */
  private pointer: PointerEvent | undefined;
  private held = false;
  private dragging = false;
  /** A scroll ended while the finger was still down. */
  private missed = false;
  private wheeled = -Infinity;
  /** The place a script last scrolled to. Its scroll event comes a frame later, and is not one of a person. */
  private written = 0;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private spring: SpringAnimation | undefined;
  private stopDrag = () => {};

  constructor() {
    // `ngModel` writes its first value after the first render, and nothing glides to that.
    let settled = false;
    let drawn: readonly unknown[] = [];
    let committed: Finished | undefined;
    afterRenderEffect(() => {
      const to = this.place();
      const scale = [this.spacing(), this.range().min, this.range().step];
      const finished = this.finished();
      if (!this.placed()) return;
      const same = drawn.length > 0 && scale.every((value, index) => value === drawn[index]);
      drawn = scale;
      untracked(() => {
        // Another scale is another picture, also in the middle of a scroll.
        if (!same || !settled) this.put(to);
        else if (!this.moving()) this.glide(to);
        if (finished !== committed) this.commit((committed = finished)!);
      });
    });
    // A list that is put in another order takes the ruler out of the page for a moment.
    afterEveryRender({ read: () => this.restore() });
    // A ruler that is locked under the hand stops there, as the drag of a slider does.
    effect(() => this.locked() && untracked(() => this.drop()));

    const destroyed = new AbortController();
    afterNextRender(() => {
      const viewport = this.viewport().nativeElement;
      this.language = viewport.closest<HTMLElement>('[lang]')?.lang ?? '';
      this.placed.set(true);
      this.zone.runOutsideAngular(() => {
        requestAnimationFrame(() => requestAnimationFrame(() => (settled = true)));
        this.listen(viewport, { passive: true, signal: destroyed.signal });
      });
    });
    inject(DestroyRef).onDestroy(() => {
      destroyed.abort();
      clearTimeout(this.timer);
      this.spring?.stop();
      this.stopDrag();
    });
  }

  /** The first number. A ruler has one mark, so it shows one number. */
  private readonly value = computed(() => [this.slider.state().value].flat()[0] ?? this.range().min);


  // Where the ruler is ------------------------------------------------------------------------------

  private get position(): number {
    return Math.abs(this.viewport().nativeElement.scrollLeft);
  }

  private set position(to: number) {
    this.viewport().nativeElement.scrollLeft = this.rtl ? -to : to;
    this.written = this.position;
  }

  /** A box that is moved in the page forgets how far it was scrolled. Nothing else takes it to its start while it rests. */
  private restore() {
    if (this.written >= 1 && !this.spring && !this.moving() && this.position < 1) this.position = this.written;
  }

  /** Shows a place at once. */
  private put(to: number) {
    this.halt();
    this.position = to;
  }

  private halt() {
    this.spring?.stop();
    this.spring = undefined;
    this.scrolling.set(false);
    this.rtl = isRTL(this.viewport().nativeElement);
  }

  private glide(to: number, { velocity = this.spring?.velocity() ?? 0, spring = springOf(this.viewport().nativeElement, 'morph'), onUpdate, onRest }: { velocity?: number; spring?: Spring; onUpdate?: (value: number) => void; onRest?: () => void } = {}) {
    this.restore();
    const from = this.spring?.value() ?? this.position;
    this.halt();
    if (Math.abs(to - from) < 0.5 && !velocity) {
      this.position = to;
      return onRest?.();
    }
    this.scrolling.set(true);
    this.spring = this.zone.runOutsideAngular(() =>
      animateSpring({
        from,
        to,
        velocity,
        spring,
        onUpdate: (value) => {
          this.position = value;
          onUpdate?.(value);
        },
        onRest: () => {
          this.halt();
          onRest?.();
        },
      }),
    );
    // A jump is at rest before there is a spring to keep.
    if (!this.scrolling()) this.spring = undefined;
  }

  // What moves it -----------------------------------------------------------------------------------

  private listen(viewport: HTMLElement, options: AddEventListenerOptions) {
    const on = <K extends keyof HTMLElementEventMap>(type: K, listener: (event: HTMLElementEventMap[K]) => void) => viewport.addEventListener(type, listener, options);
    const native = 'onscrollend' in viewport;
    on('scroll', () => {
      // A page that turns to the other direction scrolls every box back to its start.
      if (this.rtl !== isRTL(viewport)) return this.put(this.place());
      if (this.spring || this.dragging || (!this.moving() && Math.abs(this.position - this.written) < 1)) return;
      this.scrolling.set(true);
      this.missed = false;
      this.follow();
      if (native) clearTimeout(this.timer);
      else this.wait();
    });
    if (native) on('scrollend', () => this.moving() && !this.spring && this.rest());
    on('wheel', (event) => {
      // A hand that scrolls the page is never quite straight.
      const sideways = event.shiftKey ? event.deltaY || event.deltaX : Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!sideways || this.locked()) return;
      this.restore();
      this.wheeled = performance.now();
      this.pointer = undefined;
      if (!this.spring) return;
      this.grasp();
      this.wait();
    });
    on('touchstart', () => {
      if (this.locked()) return;
      this.restore();
      this.held = true;
      this.missed = false;
      if (this.spring) this.grasp();
    });
    const lift = (event: TouchEvent) => {
      if (event.touches.length) return;
      this.held = false;
      if (this.missed) this.rest();
      // The finger only stopped the ruler, so no scroll follows. A tap does, and takes over.
      else if (this.moving() && !this.scrolling()) this.wait();
    };
    on('touchend', lift);
    on('touchcancel', lift);
    on('pointerdown', (event) => {
      this.restore();
      this.pointer = event;
      if (event.pointerType !== 'touch') this.press(event);
    });
    on('click', (event) => this.tap(event));
    // A key takes over from a throw. It comes here before the mark hears it.
    viewport.parentElement!.addEventListener('keydown', () => {
      if (!this.moving() || !this.spring) return;
      this.halt();
      this.settle();
    }, { ...options, capture: true });
    // A press with the mouse selects no text, and leaves the focus on the mark.
    viewport.addEventListener('mousedown', (event) => event.preventDefault(), { signal: options.signal });

    // A hidden ruler cannot scroll, so it finds its place when it is shown.
    if (typeof ResizeObserver !== 'function') return;
    const sizes = new ResizeObserver(() => {
      if (!this.spring && !this.moving()) this.position = this.place();
    });
    sizes.observe(viewport);
    options.signal!.addEventListener('abort', () => sizes.disconnect());
  }

  /** Stops the ruler where it is, and lets the person go on from there. */
  private grasp() {
    this.halt();
    this.begin();
  }

  private begin() {
    if (!this.moving()) this.moving.set({ from: this.value() });
  }

  /** Lets go of a ruler that can no longer be set. */
  private drop() {
    this.stopDrag();
    this.held = this.dragging = false;
    if (!this.moving()) return;
    this.halt();
    this.settle();
  }

  /** Sets the value to the tick under the mark. */
  private follow() {
    this.begin();
    this.setTick(this.position / this.spacing(), 'drag');
  }

  private setTick(tick: number, reason: Finished['reason']) {
    const { min, step } = this.range();
    this.set(min + clamp(Math.round(tick), 0, this.count()) * step, reason);
  }

  private set(value: number, reason: Finished['reason']) {
    this.slider.handle.api.setValue(Array.isArray(this.slider.state().value) ? [value] : value, { reason, event: this.pointer });
  }

  private wait() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.rest(), REST);
  }

  /** A scroll ended. A trackpad that moves slowly has many ends, and a finger that holds still has one too early. */
  private rest() {
    if (this.held) this.missed = true;
    else if (performance.now() - this.wheeled < REST) this.wait();
    else this.settle();
  }

  private settle() {
    clearTimeout(this.timer);
    const moving = this.moving();
    if (!moving) return;
    this.follow();
    this.finish(moving.from, 'drag');
  }

  /**
   * Ends what a person did. An app that binds the value has it after its next render, so the effect
   * compares it with the start then, and puts the ruler on it: the nearest tick, or the value the app kept.
   */
  private finish(from: number, reason: Finished['reason']) {
    this.moving.set(undefined);
    this.scrolling.set(false);
    this.finished.set({ from, reason, event: this.pointer });
  }

  private commit({ from, reason, event }: Finished) {
    if (this.value() === from) return;
    const { value } = this.slider.state();
    this.slider.valueCommit.emit({ value, reason, event, source: sourceOf(event), thumb: 0 } as SliderValueCommit);
    // A finger and a wheel do not focus the mark, so no focus leaves it later.
    this.touch.emit();
  }

  private focus() {
    const mark = this.viewport().nativeElement.closest('[data-slot="slider"]')?.querySelector<HTMLElement>('input[type="range"]');
    mark?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
  }

  /** A mouse and a pen do not scroll on their own. */
  private press(event: PointerEvent) {
    const viewport = this.viewport().nativeElement;
    if (event.button !== 0 || this.locked()) return;
    this.focus();
    this.held = true;
    if (this.spring) this.grasp();

    const tracker = createVelocityTracker();
    let start: number | undefined;
    this.stopDrag();
    this.stopDrag = bindDrag(viewport, event, {
      threshold: dragThreshold,
      cancelOnEscape: true,
      onStart: () => {
        start = this.position;
        tracker.add(event.timeStamp, start);
        this.grasp();
        this.dragging = true;
        this.scrolling.set(true);
      },
      onMove: ({ x, event: move }) => {
        this.position = clamp(start! + (event.clientX - x) * (this.rtl ? -1 : 1), 0, this.length());
        tracker.add(move.timeStamp, this.position);
        this.pointer = move;
        this.follow();
      },
      onEnd: (end, canceled) => {
        this.held = this.dragging = false;
        // A press that moved nothing is a click, which takes over.
        if (start === undefined) return this.wait();
        if (canceled && end.type !== 'pointercancel') this.cancel();
        else this.release(canceled ? 0 : tracker.velocity(end.timeStamp));
      },
    });
  }

  /** Escape puts the value back. */
  private cancel() {
    const { from } = this.moving()!;
    this.set(from, 'drag');
    this.finish(from, 'drag');
  }

  /**
   * Sends the ruler on with the speed of the hand. It loses that speed evenly. The last tick would take as
   * long as all before it, so there the throw ends, and the ruler glides to its value as after a key.
   */
  private release(velocity: number) {
    const { mode, speed } = motionOf(this.viewport().nativeElement);
    const time = mode === 'full' ? THROW * speed : 0;
    const tick = clamp(Math.round((this.position + velocity * time) / this.spacing()), 0, this.count());
    if (!time || !velocity) return this.settle();
    this.glide(tick * this.spacing(), {
      velocity,
      spring: { response: (2 * Math.PI * time) / 1000, damping: 1 },
      onUpdate: (value) => {
        const { from } = this.moving() ?? {};
        if (from === undefined) return;
        if (Math.abs(tick * this.spacing() - value) > this.spacing()) return this.follow();
        this.setTick(tick, 'drag');
        this.finish(from, 'drag');
      },
    });
  }

  private tap(event: MouseEvent) {
    // A click of a script is at no place.
    if (this.locked() || !event.detail) return;
    const { left, width } = this.viewport().nativeElement.getBoundingClientRect();
    const away = (event.clientX - left - width / 2) * (this.rtl ? -1 : 1);
    const from = this.moving()?.from ?? this.value();
    clearTimeout(this.timer);
    this.halt();
    this.focus();
    this.setTick((this.position + away) / this.spacing(), 'track-press');
    this.finish(from, 'track-press');
  }
}

@Component({
  selector: '[t0RulerSliderIndicator]',
  exportAs: 't0RulerSliderIndicator',
  imports: [SliderThumbPrimitive],
  host: {
    'data-slot': 'ruler-slider-indicator',
    '[class]': 'classes()',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
  },
  template: `
    <div
      uiSliderThumb
      [aria-label]="ariaLabel()"
      [aria-labelledby]="ariaLabelledby()"
      [aria-describedby]="ariaDescribedby()"
      [class]="thumbClasses"
    ></div>
  `,
})
export class RulerSliderIndicator {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  // It grows a little while a person moves the ruler, as the thumb of a slider does under a drag.
  protected readonly classes = computed(() =>
    override(
      'cn-ruler-slider-indicator pointer-events-none absolute top-0 start-1/2 h-7 origin-top -translate-x-1/2 transition-[scale,box-shadow] duration-motion-effects ease-motion-effects rtl:translate-x-1/2 group-data-dragging/ruler-slider-track:scale-y-[calc(1+0.15*var(--motion-intensity)*var(--motion-movement))]',
      this.userClass(),
    ),
  );
  // ui-sdk places the thumb at the value with inline styles. Here the mark stays and the ruler moves.
  protected readonly thumbClasses = 'inset-0! m-0! translate-none!';
}
