import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  NgZone,
  TemplateRef,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { createVelocityTracker, rubberBand } from '@ui-sdk/angular/gesture';
import { stepFromKey } from '@ui-sdk/angular/number';
import {
  Slider as SliderPrimitive,
  SliderControl as SliderControlPrimitive,
  SliderIndicator as SliderIndicatorPrimitive,
  SliderThumb as SliderThumbPrimitive,
  SliderTrack as SliderTrackPrimitive,
} from '@ui-sdk/angular/slider';
import { dragThreshold, isRTL } from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { motionOf } from '@/lib/motion-policy';
import { animateSpring, springOf, type SpringAnimation } from '@/lib/spring';
import { override } from '@/lib/utils';

/** What a `t0SliderTooltip` template gets for the thumb it is drawn over. */
export interface SliderTooltipContext {
  /** The number the thumb is at: `let value`. */
  $implicit: number;
  /** Which thumb it is, from 0: `let index = index`. */
  index: number;
}

/**
 * A bubble over each thumb with what the template draws, such as `<span *t0SliderTooltip="let value">{{ value }}%</span>`.
 * It is inside the thumb, so it follows it, and it stays over the track at both ends. It shows on keyboard focus, during a drag and for a
 * moment after one, and not under a pointer that only passes over the thumb.
 */
@Directive({ selector: 'ng-template[t0SliderTooltip]', exportAs: 't0SliderTooltip' })
export class SliderTooltip {
  readonly template = inject<TemplateRef<SliderTooltipContext>>(TemplateRef);

  static ngTemplateContextGuard(_: SliderTooltip, context: unknown): context is SliderTooltipContext {
    return true;
  }
}

/** The most a thumb stretches past an end of the track, in px, as far as iOS lets a slider go. */
const STRETCH = 9;
/** How far a key nudges a thumb that is at its end already, in px, before it comes back. */
const NUDGE = 3;
/** How long the bubble stays after a drag, in ms, so the last value can be read once the finger is off it. */
const LINGER = 700;

/** How far each thumb is drawn from its value, in px toward `max`. ui-sdk places it at its value. */
interface Shift {
  /** The part that springs back to 0: the way to a press on the track, a stretch that was let go, a nudge. */
  settle: number;
  spring: SpringAnimation | null;
  /** The part under the pointer: the stretch past an end. */
  band: number;
  readonly tracker: ReturnType<typeof createVelocityTracker>;
}

/** A press that ui-sdk takes. */
interface Press {
  readonly pointerId: number;
  readonly x: number;
  readonly y: number;
  /** The thumb under the press, or null for the track. */
  readonly thumb: number | null;
  /** The values before the press. */
  readonly from: readonly number[];
  /** Whether the value that the press sets is still to come, for the way of the thumb to it. */
  arriving: boolean;
  /** Whether the stretch may be drawn: not at level none or under reduced motion. */
  readonly stretch: number;
  last?: { readonly x: number; readonly y: number };
}

@Component({
  selector: '[t0Slider]',
  exportAs: 't0Slider',
  imports: [NgTemplateOutlet, SliderControlPrimitive, SliderIndicatorPrimitive, SliderThumbPrimitive, SliderTrackPrimitive],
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
  // Focus is on the range input inside a thumb, and `blur` does not bubble to the host.
  host: {
    '[class]': 'classes()',
    '[style.--slider-glide]': "settled() ? null : '0s'",
    '[attr.aria-label]': 'groupLabel()',
    '(focusout)': 'touch.emit()',
    '(pointerdown)': 'pressed()',
  },
  template: `
    <ng-content select="[t0SliderHistogram]" />
    <div #control uiSliderControl [class]="controlClasses" [style.container-type]="measured() ? 'inline-size' : null">
      <div #track uiSliderTrack [class]="trackClasses">
        <div uiSliderIndicator [class]="indicatorClasses"></div>
      </div>
      @for (thumb of thumbs(); track thumb.index) {
        <div
          uiSliderThumb
          [index]="thumb.index"
          [aria-label]="thumb.label"
          [class]="thumbClasses"
          [attr.data-linger]="lingering() === thumb.index ? '' : null"
        >
          @if (tooltip(); as tooltip) {
            <div aria-hidden="true" [class]="tooltipPlaceClasses" [style.--slider-tooltip-at]="thumb.at">
              <div data-slot="slider-tooltip" [class]="tooltipClasses">
                <ng-container *ngTemplateOutlet="tooltip.template; context: { $implicit: thumb.value, index: thumb.index }" />
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
})
export class Slider {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly thumbLabels = input<readonly string[]>([]);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly slider = inject(SliderPrimitive);
  readonly state = this.slider.state;
  protected readonly touch = inject(FormTouch).touch;

  protected readonly tooltip = contentChild(SliderTooltip);

  /** The bubbles read the width of a horizontal control. A vertical one is as wide as its content, which a container is not. */
  protected readonly measured = computed(() => !!this.tooltip() && this.state().orientation !== 'vertical');

  private readonly values = computed(() => [this.state().value].flat());
  private readonly count = computed(() => this.values().length);

  // The slider's `aria-label` names the one thumb, or the group when there are several thumbs.
  protected readonly groupLabel = computed(() => (this.count() > 1 ? (this.ariaLabel() ?? null) : null));

  protected readonly thumbs = computed(() =>
    this.values().map((value, index) => ({
      index,
      value,
      at: this.place(value),
      label: this.thumbLabels()[index] ?? (this.count() > 1 ? undefined : this.ariaLabel()),
    })),
  );

  /** Where a value is on the scale, from 0 to 1. */
  private place(value: number): number {
    const min = this.slider.min() ?? 0;
    const size = (this.slider.max() ?? 100) - min;
    return size > 0 ? Math.min(1, Math.max(0, (value - min) / size)) : 0;
  }

  /** False until the page has drawn the slider. `ngModel` writes its first value after the first render, and nothing glides to that. */
  protected readonly settled = signal(false);

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly zone = inject(NgZone);
  private readonly control = viewChild.required<ElementRef<HTMLElement>>('control');
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');

  /** The thumb whose bubble stays a moment after its drag. */
  protected readonly lingering = signal<number | null>(null);
  private linger = 0;

  private readonly shifts: Shift[] = [];
  private press: Press | null = null;
  /** The copy of a press of a finger that is sent on to ui-sdk once the finger moves sideways. */
  private replaying: PointerEvent | null = null;
  /** What ends the wait for the way a finger moves. */
  private waiting = () => {};
  private frame = 0;

  constructor() {
    afterNextRender(() => requestAnimationFrame(() => requestAnimationFrame(() => this.settled.set(true))));

    // Capture: before ui-sdk hears the press or the key, to read the values and the place before they change.
    const down = (event: PointerEvent) => this.zone.runOutsideAngular(() => this.down(event));
    const key = (event: KeyboardEvent) => this.zone.runOutsideAngular(() => this.key(event));
    this.host.addEventListener('pointerdown', down, true);
    this.host.addEventListener('keydown', key, true);

    // A track press moves a thumb under the finger at once. It is drawn where it was, and glides there.
    const arrive = this.slider.valueChange.subscribe((value) => {
      const press = this.press;
      if (!press?.arriving) return;
      press.arriving = false;
      const next = [value].flat();
      press.from.forEach((from, index) => {
        if (next[index] !== undefined && next[index] !== from) this.spring(index, { by: this.at(from) - this.at(next[index]!) });
      });
    });

    // A drag that ends in any way, a release, Escape or a lost pointer, lets the stretch go back.
    const dragging = computed(() => this.state().dragging);
    effect(() => {
      if (dragging()) return;
      untracked(() => this.release());
    });

    inject(DestroyRef).onDestroy(() => {
      this.host.removeEventListener('pointerdown', down, true);
      this.host.removeEventListener('keydown', key, true);
      arrive.unsubscribe();
      this.waiting();
      this.follow(false);
      clearTimeout(this.linger);
      for (const shift of this.shifts) shift?.spring?.stop();
    });
  }

  private get locked(): boolean {
    const { disabled, readOnly } = this.state();
    return disabled || readOnly;
  }

  private get vertical(): boolean {
    return this.state().orientation === 'vertical';
  }

  /**
   * Where a point is along the track, in px from where `min` is, toward `max`. ui-sdk reads the track
   * the same way. An edge aligned thumb travels a thumb less.
   */
  private along(x: number, y: number): number {
    const box = this.track().nativeElement.getBoundingClientRect();
    const edge = this.edge();
    if (this.vertical) return box.bottom - edge - y;
    return isRTL(this.host) ? box.right - edge - x : x - box.left - edge;
  }

  /** How long the way of a thumb is, in px. */
  private size(): number {
    const box = this.track().nativeElement.getBoundingClientRect();
    return (this.vertical ? box.height : box.width) - 2 * this.edge();
  }

  private edge(): number {
    if (this.slider.thumbAlignment() !== 'edge') return 0;
    const thumb = this.thumb(0);
    return thumb ? (this.vertical ? thumb.offsetHeight : thumb.offsetWidth) / 2 : 0;
  }

  /** Where a value is, in px from `min`. */
  private at(value: number): number {
    return this.place(value) * this.size();
  }

  private thumb(index: number): HTMLElement | null {
    return this.control().nativeElement.querySelector<HTMLElement>(`:scope > [data-slot="slider-thumb"][data-index="${index}"]`);
  }

  /** Whether a thumb is at the end it would go past. A step that does not land on `max` stops below it. */
  private atEnd(index: number, up: boolean): boolean {
    const value = this.values()[index];
    if (value === undefined) return false;
    const [min, max] = [this.slider.min() ?? 0, this.slider.max() ?? 100];
    return up ? value + (this.slider.step() ?? 1) > max + 1e-9 : value <= min;
  }

  private shift(index: number): Shift {
    return (this.shifts[index] ??= { settle: 0, spring: null, band: 0, tracker: createVelocityTracker() });
  }

  /** Sends the part of a thumb that settles back to 0, from where it is plus `by`, at its speed plus `speed`. */
  private spring(index: number, { by = 0, speed }: { by?: number; speed?: (now: number) => number }): void {
    const shift = this.shift(index);
    const now = shift.spring?.velocity() ?? 0;
    shift.spring?.stop();
    shift.spring = null;
    // Drawn there in this frame, before the spring draws its first.
    shift.settle += by;
    let rested = false;
    const spring = animateSpring({
      from: shift.settle,
      to: 0,
      velocity: speed ? speed(now) : now,
      spring: springOf(this.host, 'morph'),
      onUpdate: (value) => {
        shift.settle = value;
        this.draw();
      },
      onRest: () => {
        rested = true;
        shift.spring = null;
        this.draw();
      },
    });
    if (!rested) shift.spring = spring;
    this.draw();
  }

  /**
   * Draws each thumb where its value is plus its shift, and the ends of the range with them. A thumb is
   * moved with `transform`, which its `scale` grows with it, so the shift is divided by that.
   */
  private draw(): void {
    const total = this.shifts.map((shift) => (shift ? shift.settle + shift.band : 0));
    const vertical = this.vertical;
    const forward = isRTL(this.host) ? -1 : 1;
    total.forEach((by, index) => {
      const thumb = this.thumb(index);
      if (!thumb) return;
      if (!by) return void thumb.style.removeProperty('transform');
      const scale = parseFloat(getComputedStyle(thumb).scale) || 1;
      const px = Math.round((by / scale) * 100) / 100;
      thumb.style.setProperty('transform', vertical ? `translateY(${-px}px)` : `translateX(${forward * px}px)`);
    });
    const count = this.count();
    const set = (name: string, by = 0) => (by ? this.host.style.setProperty(name, `${Math.round(by * 100) / 100}px`) : this.host.style.removeProperty(name));
    set('--slider-shift-start', count > 1 ? total[0] : 0);
    set('--slider-shift-end', total[count - 1]);
    // The range follows the thumbs on each frame of a spring, so it does not glide behind them as well.
    const moving = this.shifts.some((shift) => shift && (shift.spring || shift.band));
    this.host.toggleAttribute('data-settling', moving);
  }

  /** A press on the slider, before ui-sdk hears it. */
  private down(event: PointerEvent): void {
    const target = event.target as Element;
    const control = target.closest?.('[data-slot="slider-control"]');
    if (!control || !this.host.contains(control) || event.button !== 0 || this.locked) return;
    // `touch-action: pan-y` lets a finger that goes up or down scroll the page. ui-sdk would move the
    // thumb under it at once, and commit that value as the page scrolls, so it hears the press only
    // once the finger goes sideways, or lifts where it went down.
    if (event !== this.replaying && event.pointerType !== 'mouse' && !this.vertical) {
      event.stopPropagation();
      this.wait(event);
      return;
    }
    const thumb = target.closest('[data-slot="slider-thumb"]');
    const index = thumb && control.contains(thumb) ? Number(thumb.getAttribute('data-index') ?? 0) : null;
    const { mode, intensity } = motionOf(this.host);
    this.press = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      thumb: index,
      from: this.values(),
      arriving: index === null,
      stretch: mode === 'full' ? intensity : 0,
    };
  }

  /** After ui-sdk heard the press. */
  protected pressed(): void {
    const press = this.press;
    if (!press) return;
    press.arriving = false;
    if (this.state().dragging || this.control().nativeElement.hasAttribute('data-dragging')) this.follow(true);
    else this.press = null;
  }

  /** Waits until a finger goes sideways, or lifts, to send its press on to ui-sdk. */
  private wait(down: PointerEvent): void {
    this.waiting();
    const doc = this.host.ownerDocument;
    const ours = (event: PointerEvent) => event.pointerId === down.pointerId;
    const move = (event: PointerEvent) => {
      if (!ours(event)) return;
      const [dx, dy] = [Math.abs(event.clientX - down.clientX), Math.abs(event.clientY - down.clientY)];
      if (Math.max(dx, dy) < dragThreshold) return;
      stop();
      if (dx > dy) this.replay(down);
    };
    const up = (event: PointerEvent) => {
      if (!ours(event)) return;
      stop();
      // A tap on the track moves the thumb there, as a click does.
      this.replay(down);
      doc.dispatchEvent(this.copy('pointerup', event));
    };
    const cancel = (event: PointerEvent) => ours(event) && stop();
    const stop = () => {
      doc.removeEventListener('pointermove', move);
      doc.removeEventListener('pointerup', up);
      doc.removeEventListener('pointercancel', cancel);
      this.waiting = () => {};
    };
    doc.addEventListener('pointermove', move);
    doc.addEventListener('pointerup', up);
    doc.addEventListener('pointercancel', cancel);
    this.waiting = stop;
  }

  private copy(type: string, event: PointerEvent): PointerEvent {
    const view = this.host.ownerDocument.defaultView ?? window;
    return new view.PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      isPrimary: event.isPrimary,
      clientX: event.clientX,
      clientY: event.clientY,
      screenX: event.screenX,
      screenY: event.screenY,
      width: event.width,
      height: event.height,
      pressure: type === 'pointerup' ? 0 : event.pressure,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
    });
  }

  private replay(down: PointerEvent): void {
    const copy = this.copy('pointerdown', down);
    this.replaying = copy;
    try {
      down.target?.dispatchEvent(copy);
    } finally {
      this.replaying = null;
    }
  }

  private readonly move = (event: PointerEvent) => {
    const press = this.press;
    if (!press || event.pointerId !== press.pointerId) return;
    press.last = { x: event.clientX, y: event.clientY };
    // ui-sdk takes the last move of each frame, in a frame it asked for first.
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0;
      this.stretch();
    });
  };

  private follow(on: boolean): void {
    const doc = this.host.ownerDocument;
    doc.removeEventListener('pointermove', this.move);
    if (on) doc.addEventListener('pointermove', this.move, { passive: true });
    else if (this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
  }

  /** Stretches the dragged thumb past the end it is at, as far as the pointer is past it, and less the further it goes. */
  private stretch(): void {
    const press = this.press;
    const thumb = this.control().nativeElement.querySelector(':scope > [data-slot="slider-thumb"][data-dragging]');
    if (!press?.last || !thumb) return;
    const index = Number(thumb.getAttribute('data-index') ?? 0);
    // A thumb keeps the place where it was grabbed. A press on the track takes the middle of the thumb.
    const grab = press.thumb === null ? 0 : this.along(press.x, press.y) - this.at(press.from[press.thumb] ?? 0);
    const past = this.along(press.last.x, press.last.y) - grab - this.at(this.values()[index] ?? 0);
    const band =
      past > 0 && this.atEnd(index, true) ? rubberBand(past, STRETCH) : past < 0 && this.atEnd(index, false) ? -rubberBand(-past, STRETCH) : 0;
    this.shifts.forEach((shift, at) => {
      if (shift && at !== index && shift.band) this.let(at);
    });
    const shift = this.shift(index);
    shift.band = band * press.stretch;
    shift.tracker.add(performance.now(), shift.band);
    this.draw();
  }

  /** Lets the stretch of a thumb spring back, at the speed it had. */
  private let(index: number): void {
    const shift = this.shift(index);
    const band = shift.band;
    const speed = shift.tracker.velocity(performance.now());
    shift.band = 0;
    shift.tracker.reset();
    if (band) this.spring(index, { by: band, speed: (now) => now + speed });
  }

  private release(): void {
    const press = this.press;
    this.follow(false);
    this.shifts.forEach((shift, index) => shift && this.let(index));
    if (!press) return;
    this.press = null;
    const thumb = press.thumb ?? this.nearest(press);
    clearTimeout(this.linger);
    this.zone.run(() => this.lingering.set(thumb));
    this.linger = window.setTimeout(() => this.zone.run(() => this.lingering.set(null)), LINGER);
  }

  /** The thumb a press on the track moved: the one whose value changed most. */
  private nearest(press: Press): number {
    const values = this.values();
    let best = 0;
    press.from.forEach((from, index) => {
      if (Math.abs((values[index] ?? from) - from) > Math.abs((values[best] ?? 0) - (press.from[best] ?? 0))) best = index;
    });
    return best;
  }

  /** A key at the end a thumb is at changes nothing, so the thumb nudges toward it and comes back. */
  private key(event: KeyboardEvent): void {
    const thumb = (event.target as Element).closest?.('[data-slot="slider-thumb"]');
    if (!thumb || !this.host.contains(thumb) || this.locked || event.ctrlKey || event.metaKey) return;
    const move = stepFromKey(event, { orientation: this.state().orientation, dir: isRTL(this.host) ? 'rtl' : 'ltr' });
    if (!move) return;
    const up = 'bound' in move ? move.bound === 'max' : move.direction > 0;
    const index = Number(thumb.getAttribute('data-index') ?? 0);
    if (!this.atEnd(index, up)) return;
    // A spring that settles without a bounce goes furthest at `speed / (ω·e)`, so this speed takes the
    // thumb `NUDGE` px out at any motion speed.
    const { response } = springOf(this.host, 'morph');
    const kick = response > 0 ? ((up ? NUDGE : -NUDGE) * motionOf(this.host).intensity * Math.E * 2 * Math.PI) / (response * 1000) : 0;
    // A key held down nudges no further than one press.
    this.spring(index, { speed: (now) => (up ? Math.max(now, kick) : Math.min(now, kick)) });
  }

  // `--slider-glide` is how long the thumbs, the range and the lit bars take to reach a value that a key,
  // a form or the app sets. All three read it, so they arrive together. It is 0 during a drag, where they
  // are under the pointer, while a thumb springs back to its value, at level none, and under reduced motion.
  protected readonly classes = computed(() =>
    override(
      'data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full [--slider-glide:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement))] data-dragging:[--slider-glide:0s] data-settling:[--slider-glide:0s]',
      this.userClass(),
    ),
  );

  // ui-sdk writes `touch-action: none` on the control. A horizontal one lets the page scroll up and down.
  protected readonly controlClasses =
    'cn-slider relative flex w-full touch-none data-[orientation=horizontal]:touch-pan-y! items-center select-none data-disabled:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col';

  protected readonly trackClasses =
    'cn-slider-track relative grow overflow-hidden select-none';

  // ui-sdk places the range with inline styles and the same two numbers as variables. Here its ends also
  // take the shift of the thumbs, so the range goes with a thumb that glides to a press or stretches.
  protected readonly indicatorClasses =
    'cn-slider-range select-none data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full transition-[inset,width,height] [transition-duration:var(--slider-glide)] ease-motion-morph data-[orientation=horizontal]:[inset-inline-start:calc(var(--slider-indicator-start)+var(--slider-shift-start,0px))]! data-[orientation=horizontal]:[width:calc(var(--slider-indicator-size)+var(--slider-shift-end,0px)-var(--slider-shift-start,0px))]! data-[orientation=vertical]:[bottom:calc(var(--slider-indicator-start)+var(--slider-shift-start,0px))]! data-[orientation=vertical]:[height:calc(var(--slider-indicator-size)+var(--slider-shift-end,0px)-var(--slider-shift-start,0px))]!';

  // Two timings, in turn: ui-sdk places the thumb with `inset` and `translate`, which glide. The ring and
  // the size take the effects timing. The growth is 0 where nothing moves, as it is in `motion-press`.
  protected readonly thumbClasses =
    'cn-slider-thumb group/slider-thumb block shrink-0 transition-[inset,box-shadow,translate,scale] [transition-duration:var(--slider-glide),calc(var(--motion-duration-effects)*var(--motion-speed))] [transition-timing-function:var(--motion-ease-morph),var(--motion-ease-effects)] select-none data-dragging:scale-[calc(1+0.1*var(--motion-intensity)*var(--motion-movement))] has-[:focus-visible]:ring-3 data-disabled:pointer-events-none';

  // The bubble is over the middle of its thumb, and at an end of the track it moves aside, so it goes no
  // more than 4px past the track and the page never scrolls to it. `cqw` is the width of the control.
  // While the thumb is dragged and larger, this is smaller by as much, around the middle of the thumb.
  protected readonly tooltipPlaceClasses =
    'pointer-events-none absolute bottom-full start-1/2 mb-2 flex w-max [--slider-tooltip-x:clamp(calc(var(--slider-tooltip-at)*-100cqw-(--spacing(1))),-50%,calc((1-var(--slider-tooltip-at))*100cqw-100%+(--spacing(1))))] [translate:var(--slider-tooltip-x)] rtl:[translate:calc(-1*var(--slider-tooltip-x))] origin-[calc(-1*var(--slider-tooltip-x))_100%] rtl:origin-[calc(100%+var(--slider-tooltip-x))_100%] transition-[translate,scale] [transition-duration:var(--slider-glide),calc(var(--motion-duration-effects)*var(--motion-speed))] [transition-timing-function:var(--motion-ease-morph),var(--motion-ease-effects)] group-data-dragging/slider-thumb:scale-[calc(1/(1+0.1*var(--motion-intensity)*var(--motion-movement)))] group-data-[orientation=vertical]/slider-thumb:start-full group-data-[orientation=vertical]/slider-thumb:bottom-1/2 group-data-[orientation=vertical]/slider-thumb:ms-2 group-data-[orientation=vertical]/slider-thumb:mb-0 group-data-[orientation=vertical]/slider-thumb:[translate:0_50%] group-data-[orientation=vertical]/slider-thumb:origin-[0_50%] rtl:group-data-[orientation=vertical]/slider-thumb:origin-[100%_50%]';

  protected readonly tooltipClasses =
    'cn-tooltip-content bg-foreground text-background tabular-nums opacity-0 group-has-[:focus-visible]/slider-thumb:opacity-100 group-data-dragging/slider-thumb:opacity-100 group-data-linger/slider-thumb:opacity-100';
}

/**
 * Bars over a horizontal slider that count how many of `values` are at each place of its scale. The bars
 * between the thumbs, or up to a single thumb, are lit, cut at the thumb and not at the next bar. It is a
 * second control, so a press on the bars moves the nearest thumb. Screen readers skip it.
 */
@Component({
  selector: '[t0SliderHistogram]',
  exportAs: 't0SliderHistogram',
  imports: [SliderControlPrimitive, SliderIndicatorPrimitive],
  host: { 'data-slot': 'slider-histogram', 'aria-hidden': 'true', '[class]': 'classes()' },
  template: `
    <div uiSliderControl [class]="controlClasses">
      <div [class]="barsClasses">
        @for (height of heights(); track $index) {
          <span [class]="barClasses" [style.height.%]="height"></span>
        }
      </div>
      <div uiSliderIndicator [class]="litClasses">
        @for (height of heights(); track $index) {
          <span [class]="litBarClasses" [style.height.%]="height"></span>
        }
      </div>
    </div>
  `,
})
export class SliderHistogram {
  /** The numbers to count, such as the price of each listing. One outside `min` and `max` is left out. */
  readonly values = input<readonly number[]>([]);
  /** How many bars the scale is cut into. */
  readonly bins = input(24, { transform: numberAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly slider = inject(SliderPrimitive);

  /** The height of each bar in percent of the tallest one. A bar with one value is at least 4% high, so it can be seen. */
  protected readonly heights = computed(() => {
    const min = this.slider.min() ?? 0;
    const max = this.slider.max() ?? 100;
    const counts = Array.from({ length: Math.max(1, Math.floor(this.bins()) || 1) }, () => 0);
    for (const value of this.values()) {
      if (!(value >= min && value <= max)) continue;
      // `max` itself is in the last bar.
      counts[Math.min(counts.length - 1, Math.floor(((value - min) / (max - min || 1)) * counts.length))]++;
    }
    const tallest = Math.max(...counts, 1);
    return counts.map((count) => (count ? Math.max(4, (count / tallest) * 100) : 0));
  });

  protected readonly classes = computed(() => override('h-16 w-full', this.userClass()));

  protected readonly controlClasses = 'relative size-full touch-pan-y! select-none data-disabled:opacity-50';

  protected readonly barsClasses = 'flex size-full items-end gap-px';
  protected readonly barClasses = 'cn-slider-histogram-bar min-w-0 flex-1 bg-muted-foreground/20';

  // ui-sdk places the indicator with inline styles. Here it covers the whole chart, and the two numbers
  // ui-sdk writes beside them cut it at the thumbs, with the shift of the thumbs that the slider writes.
  protected readonly litClasses =
    'inset-0! flex w-auto! items-end gap-px transition-[clip-path] [transition-duration:var(--slider-glide)] ease-motion-morph [clip-path:inset(0_calc(100%-var(--slider-indicator-start)-var(--slider-indicator-size)-var(--slider-shift-end,0px))_0_calc(var(--slider-indicator-start)+var(--slider-shift-start,0px)))] rtl:[clip-path:inset(0_calc(var(--slider-indicator-start)+var(--slider-shift-start,0px))_0_calc(100%-var(--slider-indicator-start)-var(--slider-indicator-size)-var(--slider-shift-end,0px)))]';
  protected readonly litBarClasses = 'cn-slider-histogram-bar cn-slider-range min-w-0 flex-1';
}
