import { Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { createVelocityTracker, projectDistance, rubberBand } from '@ui-sdk/angular/gesture';
import {
  Switch as SwitchPrimitive,
  SwitchThumb as SwitchThumbPrimitive,
} from '@ui-sdk/angular/switch';
import { bindDrag, dragThreshold, isRTL } from '@ui-sdk/core';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { motionOf } from '@/lib/motion-policy';
import { override } from '@/lib/utils';

export type SwitchSize = 'default' | 'sm';

/** A change this soon after a press ended came from that press, which stretched the thumb already. */
const PRESS_WINDOW = 250;
/** How much wider the thumb gets for a moment when it flips with no press, as a share of its width. */
const BUMP = 0.16;
/** The share of the speed that is left after each millisecond of a flick. */
const FLICK = 0.99;

/** The thumb while a pointer drags it, in px from the start of the track along the line it reads. */
interface Held {
  readonly rtl: boolean;
  readonly origin: number;
  readonly from: number;
  /** From the start of the track to the far end of the thumb at rest. */
  readonly room: number;
  readonly full: boolean;
  readonly speed: ReturnType<typeof createVelocityTracker>;
  at: number;
}

const px = (value: number) => `${Math.round(value * 100) / 100}px`;
const sum = (style: CSSStyleDeclaration, ...names: string[]) => names.reduce((total, name) => total + (parseFloat(style.getPropertyValue(name)) || 0), 0);

@Component({
  selector: 'button[t0Switch]',
  exportAs: 't0Switch',
  imports: [SwitchThumbPrimitive],
  hostDirectives: [
    {
      directive: SwitchPrimitive,
      inputs: [
        'checked',
        'defaultChecked',
        'disabled',
        'readOnly',
        'required',
        'name',
        'value',
        'form',
        'controller',
        'debug',
      ],
      outputs: ['checkedChange', 'beforeCheckedChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: {
    '[class]': 'classes()',
    '[attr.data-size]': 'size()',
    '[attr.data-pressed]': 'pressed() ? "" : null',
    '[attr.data-dragging]': 'dragging() ? "" : null',
    '(pointerdown)': 'pointerdown($event)',
    '(blur)': 'pressed.set(false)',
  },
  template: `<span #thumb uiSwitchThumb [class]="thumbClasses"></span>`,
})
export class Switch {
  readonly size = input<SwitchSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #primitive = inject(SwitchPrimitive);
  readonly state = this.#primitive.state;

  /** A pointer or Space holds it. Events set it, not `:active`, which iOS Safari gives a finger only now and then. */
  protected readonly pressed = signal(false);
  protected readonly dragging = signal(false);

  readonly #host = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  private readonly thumb = viewChild.required<ElementRef<HTMLElement>>('thumb');
  #releasedAt = -Infinity;
  #stop = () => {};
  #bump: Animation | undefined;

  protected readonly classes = computed(() =>
    override(
      'cn-switch peer group/switch relative inline-flex touch-pan-y touch-pinch-zoom items-center transition-colors duration-motion-effects ease-motion-effects outline-none after:absolute after:-inset-x-3 after:-inset-y-2 data-disabled:cursor-not-allowed data-disabled:opacity-50',
      this.userClass(),
    ),
  );

  // A pressed thumb is an eighth of the track longer. A thumb that is on also moves back by that much, twice: once for
  // its own `translate`, which counts in its width, and once to keep the edge it rests against in place.
  protected readonly thumbClasses =
    'cn-switch-thumb pointer-events-none block box-content ring-0 transition-[translate,padding,margin] [transition-duration:calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement))] ease-motion-morph not-data-disabled:not-data-readonly:group-data-pressed/switch:pe-[calc(12.5%*var(--motion-intensity)*var(--motion-movement))] not-data-disabled:not-data-readonly:group-data-pressed/switch:data-checked:-ms-[calc(25%*var(--motion-intensity)*var(--motion-movement))]';

  constructor() {
    let was: boolean | undefined;
    effect(() => {
      const checked = this.state().checked;
      untracked(() => {
        if (was !== undefined && was !== checked) this.#flipped();
        was = checked;
      });
    });
    // It only watches the keys. ui-sdk's switch does what Space does.
    this.#host.addEventListener('keydown', (event) => event.key === ' ' && !event.repeat && this.#takes() && this.pressed.set(true));
    this.#host.addEventListener('keyup', (event) => {
      if (event.key !== ' ' || !this.pressed()) return;
      this.pressed.set(false);
      this.#releasedAt = performance.now();
    });
    inject(DestroyRef).onDestroy(() => {
      this.#stop();
      this.#bump?.cancel();
    });
  }

  #takes(): boolean {
    const { disabled, readOnly } = this.state();
    return !disabled && !readOnly;
  }

  protected pointerdown(down: PointerEvent) {
    if (down.button !== 0 || !down.isPrimary || !this.#takes()) return;
    this.#stop();
    this.pressed.set(true);
    let held: Held | undefined;
    this.#stop = bindDrag(this.#host, down, {
      threshold: dragThreshold,
      cancelOnEscape: true,
      onStart: (move) => {
        held = this.#grab(down, move);
        this.dragging.set(true);
        return true;
      },
      onMove: ({ x, event }) => held && this.#follow(held, x, event),
      onEnd: (up, canceled) => {
        this.#stop = () => {};
        this.pressed.set(false);
        this.#releasedAt = performance.now();
        if (held) this.#land(held, up, canceled);
      },
    });
  }

  /**
   * Takes the thumb where it is drawn now, also on its way somewhere, and writes its place inline from
   * here on. The margin of a pressed thumb that is on is in that place already, so it goes.
   */
  #grab(down: PointerEvent, move: PointerEvent): Held {
    const host = this.#host;
    const thumb = this.thumb().nativeElement;
    const rtl = isRTL(host);
    const [track, box] = [host.getBoundingClientRect(), thumb.getBoundingClientRect()];
    const style = getComputedStyle(host);
    const start = rtl ? track.right - sum(style, 'border-right-width', 'padding-right') : track.left + sum(style, 'border-left-width', 'padding-left');
    const end = rtl ? track.left + sum(style, 'border-left-width', 'padding-left') : track.right - sum(style, 'border-right-width', 'padding-right');
    const from = rtl ? start - box.right : box.left - start;
    const speed = createVelocityTracker();
    speed.add(move.timeStamp, from);
    thumb.style.transitionProperty = 'padding';
    thumb.style.marginInlineStart = '0px';
    thumb.style.translate = px(rtl ? -from : from);
    return {
      rtl,
      // Counted from the edge of the threshold, so the thumb does not jump by it.
      origin: down.clientX + Math.max(-dragThreshold, Math.min(dragThreshold, move.clientX - down.clientX)),
      from,
      room: Math.abs(end - start),
      full: motionOf(host).mode === 'full',
      speed,
      at: from,
    };
  }

  /** The far end of the thumb stays inside the track. The stretch of the press is part of its width. */
  #reach(): number {
    return this.thumb().nativeElement.getBoundingClientRect().width;
  }

  #follow(held: Held, x: number, event: PointerEvent) {
    const wanted = held.from + (held.rtl ? held.origin - x : x - held.origin);
    const width = this.#reach();
    const kept = Math.max(0, Math.min(held.room - width, wanted));
    const past = held.full ? rubberBand(Math.abs(wanted - kept), width) : 0;
    held.at = kept + Math.sign(wanted - kept) * past;
    // The speed of the finger, not of the thumb: a pressed thumb grows and moves back from the end as it does.
    held.speed.add(event.timeStamp, wanted);
    this.thumb().nativeElement.style.translate = px(held.rtl ? -held.at : held.at);
  }

  /**
   * Lands on the side the thumb is on, or the side a flick sends it to. The thumb goes back to its
   * classes, which glide it there. A parent that refuses the change leaves it off, and it glides back.
   */
  #land(held: Held, up: PointerEvent, canceled: boolean) {
    const thumb = this.thumb().nativeElement;
    const middle = (held.room - this.#reach()) / 2;
    const thrown = canceled ? 0 : projectDistance(held.speed.velocity(up.timeStamp), FLICK);
    for (const name of ['transition-property', 'margin-inline-start', 'translate']) thumb.style.removeProperty(name);
    this.dragging.set(false);
    const on = held.at + thrown > middle;
    if (!canceled && on !== this.state().checked) this.#primitive.handle.api.setChecked(on, { reason: 'press', event: up });
  }

  /** A flip that no press stretched for, such as a label, a controller or a parent, stretches the thumb for a moment. */
  #flipped() {
    if (this.dragging() || performance.now() - this.#releasedAt < PRESS_WINDOW) return;
    const thumb = this.thumb().nativeElement;
    const { mode, speed, intensity } = motionOf(thumb);
    if (mode !== 'full' || typeof thumb.animate !== 'function') return;
    const style = getComputedStyle(thumb);
    const read = (name: string) => style.getPropertyValue(name).trim();
    const time = read('--motion-duration-morph');
    const duration = parseFloat(time) * (time.endsWith('ms') ? 1 : 1000) * speed;
    const [out, inOut] = [read('--motion-ease-decelerate'), read('--motion-ease-in-out')];
    if (!(duration > 0) || !out || !inOut) return;
    this.#bump?.cancel();
    this.#bump = thumb.animate(
      [
        { scale: '1 1', easing: out },
        { scale: `${1 + BUMP * intensity} 1`, offset: 0.4, easing: inOut },
        { scale: '1 1' },
      ],
      { duration },
    );
  }
}
