import { Directive, ElementRef, booleanAttribute, computed, effect, inject, input, numberAttribute, output, untracked } from '@angular/core';
import { useFieldControl } from '@ui-sdk/angular/field';
import { createVelocityTracker } from '@ui-sdk/angular/gesture';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { bindDrag, createChange, definePrimitive, settleDraft, type ChangeDetails } from '@ui-sdk/core';
import { button } from '@ui-sdk/core/button';
import type { ClassValue } from 'clsx';
import { BUTTON_DEFAULT_VARIANT, ButtonStyle } from '@/components/ui/button/button';
import { motionOf } from '@/lib/motion-policy';
import { override } from '@/lib/utils';

/** One place of the pen. `width` is how thick the line is there. */
export interface SignaturePoint {
  readonly x: number;
  readonly y: number;
  readonly width: number;
}
/** The points from a press to its release. */
export type SignatureStroke = readonly SignaturePoint[];
/** The strokes, in CSS pixels of a pad of this size. It is plain data, so it goes through JSON. */
export interface Signature {
  readonly width: number;
  readonly height: number;
  readonly strokes: readonly SignatureStroke[];
}

export type SignaturePadValueChangeReason = 'draw' | 'undo' | 'clear-press' | 'imperative';
/** What `(beforeValueChange)` emits: the signature about to be set, why, and `cancel()` to keep the one before. */
export type SignaturePadValueChange = ChangeDetails<SignaturePadValueChangeReason> & { value: Signature | null };

export interface SignatureImageOptions {
  /** `image/png`, `image/jpeg`, or another type the browser writes. */
  readonly type?: string;
  /** From 0 to 1, for a type that loses detail, such as `image/jpeg`. */
  readonly quality?: number;
  /** The color of the ink. It does not follow the theme, because an image goes to a document that has none. */
  readonly color?: string;
  /** The color behind the ink. Without one a PNG is transparent and a JPEG is white. */
  readonly background?: string;
  /** Cuts the image to the ink. */
  readonly trim?: boolean;
  /** Pixels of the image for each CSS pixel of the pad. */
  readonly scale?: number;
}

interface SignaturePadState {
  value: Signature | null;
  /** The stroke that is being drawn, and after the release until the value has it. */
  stroke: SignatureStroke | null;
  disabled: boolean;
  readOnly: boolean;
}

interface SignaturePadOptions {
  value?: Signature | null;
  defaultValue?: Signature | null;
  strokeWidth?: number;
  disabled?: boolean;
  readOnly?: boolean;
  onValueChange?: (value: Signature | null, details: ChangeDetails<SignaturePadValueChangeReason>) => void;
}

const STROKE_WIDTH = 3;
/** The thinnest a fast line gets, as a part of the stroke width. */
const THINNEST = 0.35;
/** A point nearer to the last one than this, in CSS pixels, is the shake of a hand. */
const NEAR = 1.5;
/** How many points at the start of a line wait for a speed to give them their width. */
const START = 2;

const round = (value: number) => Math.round(value * 100) / 100;
/** How large a signature is drawn in a box. All of it is in the box, also when the box has another shape. */
const scaleIn = (signature: Signature | null, width: number, height: number) =>
  signature ? Math.min(width / signature.width, height / signature.height) || 1 : 1;

/** How many steps of a line go in one path. A path of twice the length takes Chrome four times as long to fill. */
const PIECE = 25;

/**
 * The strokes as shapes to fill: a circle on each point, and a band from each to the next. All
 * outlines turn the same way, so a shape has no holes where they overlap.
 */
function inkOf(strokes: readonly SignatureStroke[]): readonly Path2D[] {
  const pieces: Path2D[] = [];
  let path: Path2D;
  const circle = ({ x, y, width }: SignaturePoint) => {
    path.moveTo(x + width / 2, y);
    path.arc(x, y, width / 2, 0, Math.PI * 2);
  };
  const band = (a: SignaturePoint, b: SignaturePoint) => {
    const length = Math.hypot(b.x - a.x, b.y - a.y) * 2;
    if (!length) return;
    const [nx, ny] = [(b.y - a.y) / length, (a.x - b.x) / length];
    path.moveTo(a.x + nx * a.width, a.y + ny * a.width);
    path.lineTo(b.x + nx * b.width, b.y + ny * b.width);
    path.lineTo(b.x - nx * b.width, b.y - ny * b.width);
    path.lineTo(a.x - nx * a.width, a.y - ny * a.width);
    path.closePath();
  };
  const mix = (a: number, b: number, c: number, t: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t ** 2 * c;

  for (const stroke of strokes) {
    let from = stroke[0];
    if (!from) continue;
    pieces.push((path = new Path2D()));
    circle(from);
    let count = 0;
    // A curve from the middle of one step to the middle of the next, which each point bends.
    stroke.forEach((point, index) => {
      const next = stroke[index + 1];
      const to = next ? { x: (point.x + next.x) / 2, y: (point.y + next.y) / 2, width: (point.width + next.width) / 2 } : point;
      const start = from!;
      const steps = Math.ceil(Math.hypot(to.x - start.x, to.y - start.y) / 2);
      for (let step = 1; step <= steps; step++) {
        const t = step / steps;
        const at = { x: mix(start.x, point.x, to.x, t), y: mix(start.y, point.y, to.y, t), width: mix(start.width, point.width, to.width, t) };
        if (++count % PIECE === 0) pieces.push((path = new Path2D()));
        band(from!, at);
        circle(at);
        from = at;
      }
    });
  }
  return pieces;
}

/** Gives everything drawn so far one color, so ink that lets the light through is even where lines cross. */
function dye(context: CanvasRenderingContext2D, color: string) {
  context.resetTransform();
  context.globalCompositeOperation = 'source-in';
  context.fillStyle = color;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  context.globalCompositeOperation = 'source-over';
  context.fillStyle = 'black';
}

/**
 * The box of the ink that is on the pad. A line that went on past the edge has points out there, which
 * the signer never saw.
 */
function boundsOf({ width, height, strokes }: Signature) {
  const points = strokes.flat();
  const [left, top] = [Math.max(0, Math.min(...points.map(({ x, width }) => x - width))), Math.max(0, Math.min(...points.map(({ y, width }) => y - width)))];
  const [right, bottom] = [Math.min(width, Math.max(...points.map(({ x, width }) => x + width))), Math.min(height, Math.max(...points.map(({ y, width }) => y + width)))];
  return { x: left, y: top, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

/** Draws the state of the pad on its canvas, at the resolution of the screen, whenever one of them changes. */
function paintOn(canvas: HTMLCanvasElement, store: { get(): SignaturePadState; subscribe(listener: () => void): () => void }): () => void {
  const context = canvas.getContext('2d');
  if (!context) return () => {};
  let shown = store.get().value;
  let ink: { readonly of: Signature; readonly pieces: readonly Path2D[] } | undefined;
  /** What was cleared fades, as the colors of a part do. */
  let leaving: { readonly pieces: readonly Path2D[]; readonly of: Signature; readonly scale: number; readonly time: number; start?: number } | undefined;
  let frame = 0;
  /** The size in pixels of the screen, where the browser says it. */
  let exact: ResizeObserverSize | undefined;

  // A signature is cut at its own edge. A pad of another shape has room beside it, and what a line
  // drew on past the edge was never on the pad it was signed on.
  const draw = (pieces: readonly Path2D[], scale: number, box?: Signature) => {
    context.save();
    context.setTransform(scale, 0, 0, scale, 0, 0);
    if (box) {
      context.beginPath();
      context.rect(0, 0, box.width, box.height);
      context.clip();
    }
    for (const piece of pieces) context.fill(piece);
    context.restore();
  };
  const paint = (now: number) => {
    const { clientWidth: width, clientHeight: height } = canvas;
    const { value, stroke } = store.get();
    const density = window.devicePixelRatio;
    // The browser rounds a pad of half a pixel to one side, and only its own size says to which.
    const [x, y] =
      exact && Math.abs(exact.inlineSize - width * density) <= density ? [exact.inlineSize, exact.blockSize] : [Math.round(width * density), Math.round(height * density)];
    if (canvas.width !== x) canvas.width = x;
    if (canvas.height !== y) canvas.height = y;
    context.resetTransform();
    context.clearRect(0, 0, x, y);

    const scale = scaleIn(value, width, height) * density;
    if (leaving) {
      leaving.start ??= now;
      context.globalAlpha = Math.max(0, 1 - (now - leaving.start) / leaving.time);
      draw(leaving.pieces, leaving.scale * density, leaving.of);
      if (!context.globalAlpha) leaving = undefined;
      else soon();
      context.globalAlpha = 1;
    }
    if (value && ink?.of !== value) ink = { of: value, pieces: inkOf(value.strokes) };
    if (value) draw(ink!.pieces, scale, value);
    if (stroke) draw(inkOf([stroke]), scale);
    dye(context, getComputedStyle(canvas).color);
  };
  const soon = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(paint);
  };

  const stop = store.subscribe(() => {
    const { value } = store.get();
    if (value !== shown) {
      const gone = shown?.strokes.filter((stroke) => !value?.strokes.includes(stroke)) ?? [];
      const { mode, speed } = motionOf(canvas);
      const time = (parseFloat(getComputedStyle(canvas).getPropertyValue('--motion-duration-effects')) || 150) * speed;
      leaving = shown && gone.length && mode !== 'instant' ? { pieces: inkOf(gone), of: shown, scale: scaleIn(shown, canvas.clientWidth, canvas.clientHeight), time } : undefined;
      shown = value;
    }
    soon();
  });
  // A new size empties the canvas, so it is drawn again before the browser shows it.
  const observer = new ResizeObserver(([entry]) => {
    exact = entry!.devicePixelContentBoxSize?.[0];
    paint(performance.now());
  });
  try {
    observer.observe(canvas, { box: 'device-pixel-content-box' });
  } catch {
    // Safari has no such box. It misses a window that moves to a screen of another resolution.
    observer.observe(canvas);
  }
  // The ink has the color of the text. No event says that a color changed, but a transition of it has
  // one. It lasts a moment and begins at its end, so nothing moves. It is `important`, because an app
  // that changes its theme may switch every transition off for that moment, with `!important`.
  canvas.style.setProperty('transition', 'color 1ms step-start', 'important');
  canvas.addEventListener('transitionrun', soon);
  return () => {
    stop();
    observer.disconnect();
    canvas.removeEventListener('transitionrun', soon);
    cancelAnimationFrame(frame);
  };
}

// ui-sdk follows a pointer and measures its speed, and ships no part that draws. This primitive holds
// the strokes. An agent can take a signature away and cannot read or write one.
export const signaturePad = definePrimitive({
  name: 'signature-pad',
  options: {
    value: 'value',
    defaultValue: 'value',
    strokeWidth: 'number',
    disabled: 'boolean',
    readOnly: 'boolean',
    onValueChange: 'callback',
  },
  controlled: ['value'],
  live: ['stroke'],
  state: (options: SignaturePadOptions): SignaturePadState => ({
    value: options.value ?? options.defaultValue ?? null,
    stroke: null,
    disabled: options.disabled ?? false,
    readOnly: options.readOnly ?? false,
  }),
  sync: (options) => ({
    ...(options.value === undefined ? {} : { value: options.value }),
    disabled: options.disabled ?? false,
    readOnly: options.readOnly ?? false,
  }),
  api: (context) => {
    const change = createChange(context);
    const { store } = context;
    const speeds = [createVelocityTracker(), createVelocityTracker()] as const;
    /** The pointer that draws, and its points so far. */
    let pen: { readonly id: number; readonly type: string; readonly points: SignaturePoint[]; readonly stop: () => void } | undefined;
    let unsettle: (() => void) | undefined;

    const locked = () => store.get().disabled || store.get().readOnly;
    const drop = () => {
      pen?.stop();
      pen = undefined;
      unsettle?.();
      if (store.get().stroke) store.set({ stroke: null });
    };
    context.onDestroy(() => {
      pen?.stop();
      unsettle?.();
    });

    /** The point of an event in the pixels of the signature, as thick as the speed and the pressure make it. */
    const add = (event: PointerEvent, canvas: HTMLElement, points: SignaturePoint[]) => {
      const { strokeWidth = STROKE_WIDTH } = context.options();
      const box = canvas.getBoundingClientRect();
      const scale = scaleIn(store.get().value, canvas.clientWidth, canvas.clientHeight);
      // A dialog that grows as it opens is drawn smaller than it is.
      const zoom = box.width / canvas.offsetWidth || 1;
      const [x, y] = [event.clientX - box.left, event.clientY - box.top];
      speeds[0].add(event.timeStamp, x);
      speeds[1].add(event.timeStamp, y);
      const point = { x: (x / zoom - canvas.clientLeft) / scale, y: (y / zoom - canvas.clientTop) / scale };
      const last = points.at(-1);
      if (last && Math.hypot(point.x - last.x, point.y - last.y) * scale < NEAR) return;
      const speed = Math.hypot(speeds[0].velocity(event.timeStamp), speeds[1].velocity(event.timeStamp));
      const pressure = event.pointerType === 'pen' ? 0.5 + event.pressure : 1;
      const width = (strokeWidth / scale) * pressure * Math.max(THINNEST, 1 / (1 + speed));
      // No speed is known at the press, so a line starts as thick as a dot. Its first points take the
      // width of the first speeds, or a fast line would begin with a blob.
      if (last && points.length <= START) {
        for (const [index, { x, y }] of points.entries()) points[index] = { x, y, width: round(width) };
      }
      const from = points.at(-1);
      points.push({ x: round(point.x), y: round(point.y), width: round(from ? from.width + (width - from.width) * 0.3 : width) });
    };

    const undo = () => {
      const { value } = store.get();
      if (locked() || !value) return false;
      drop();
      return change('value', value.strokes.length > 1 ? { ...value, strokes: value.strokes.slice(0, -1) } : null, { reason: 'undo' });
    };
    const clear = (event?: Event) => {
      if (locked() || !store.get().value) return false;
      drop();
      return change('value', null, { reason: event ? 'clear-press' : 'imperative', event });
    };

    return {
      undo,
      clear,
      internal: {
        drop,
        press(event: PointerEvent, canvas: HTMLElement) {
          if (locked() || event.button !== 0) return;
          // One pointer draws. A pen takes over from the hand that rests on the pad before it.
          if (pen && (event.pointerType !== 'pen' || pen.type === 'pen')) return;
          drop();
          const points: SignaturePoint[] = [];
          for (const speed of speeds) speed.reset();
          add(event, canvas, points);
          const show = () => store.set({ stroke: [...points] });
          const stop = bindDrag(canvas, event, {
            cancelOnEscape: true,
            onMove: show,
            onEnd: (end, canceled) => {
              pen = undefined;
              // Escape takes the stroke back. One that the browser ends stays.
              if (canceled && end.type !== 'pointercancel') return drop();
              if (!canceled) add(end, canvas, points);
              show();
              const { stroke, value } = store.get();
              const scale = scaleIn(value, canvas.clientWidth, canvas.clientHeight);
              // A pad of another shape has room beside the signature, and the stroke may be there.
              const next = {
                width: round(canvas.clientWidth / scale),
                height: round(canvas.clientHeight / scale),
                strokes: [...(value?.strokes ?? []), stroke!],
              };
              if (!change('value', next, { reason: 'draw', event: end })) return drop();
              // It stays on the pad until an app that holds the value gives it back, for a second at most:
              // then ui-sdk takes it that the app refused the stroke.
              unsettle = settleDraft(store, () => store.get().value, value, () => {
                if (store.get().stroke === stroke) store.set({ stroke: null });
              });
            },
          });
          pen = { id: event.pointerId, type: event.pointerType, points, stop };
          show();
        },
        move(event: PointerEvent, canvas: HTMLElement) {
          if (event.pointerId !== pen?.id) return;
          // The browser sends one event for each frame, with the moves of a fast hand inside.
          const moves = event.getCoalescedEvents?.() ?? [];
          for (const move of moves.length ? moves : [event]) add(move, canvas, pen.points);
        },
      },
    };
  },
  slots: (slot) => ({
    root: slot<object, { value: Signature | null; disabled: boolean; readOnly: boolean }>({
      state: ({ value, disabled, readOnly }) => ({ value, disabled, readOnly }),
      attrs: (state) => ({ 'data-filled': state.value ? '' : undefined, 'data-disabled': state.disabled ? '' : undefined, 'data-readonly': state.readOnly ? '' : undefined }),
    }),
    canvas: slot({
      role: 'img',
      attrs: (state, part) => ({
        id: `${part.id}-canvas`,
        // Here and not on the host, where it would win over the label of a field.
        'aria-label': 'Signature',
        'data-filled': state.value ? '' : undefined,
        'data-disabled': state.disabled ? '' : undefined,
        'data-readonly': state.readOnly ? '' : undefined,
      }),
      on: {
        pointerdown: (event, { api, el }) => api.internal.press(event, el!),
        pointermove: (event, { api, el }) => api.internal.move(event, el!),
      },
      bind: (el, { store }) => paintOn(el as HTMLCanvasElement, store),
    }),
  }),
  agent: { actions: ['undo', 'clear'], secret: true },
});

@Directive({
  selector: '[t0SignaturePad]',
  exportAs: 't0SignaturePad',
  host: { '[class]': 'classes()', '(focusout)': 'touchWhenFocusLeaves($event)' },
})
export class SignaturePad {
  /** The signature, and `null` while there is none. */
  readonly value = input<Signature | null>();
  readonly defaultValue = input<Signature | null>();
  /** How thick a slow line is, in pixels. A fast one is thinner. */
  readonly strokeWidth = input(STROKE_WIDTH, { transform: (value: unknown) => numberAttribute(value, STROKE_WIDTH) });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Shows the signature and lets nobody change it. */
  readonly readOnly = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly valueChange = output<Signature | null>();
  readonly beforeValueChange = output<SignaturePadValueChange>();
  readonly touch = output<void>();

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #field = useFieldControl();
  readonly handle = usePrimitive(signaturePad, () => ({
    value: this.value(),
    defaultValue: this.defaultValue(),
    strokeWidth: this.strokeWidth(),
    disabled: this.disabled() || (this.#field?.disabled() ?? false),
    readOnly: this.readOnly(),
    onValueChange: (value, details) => {
      this.beforeValueChange.emit({ ...details, value });
      if (details.canceled) return;
      this.valueChange.emit(value);
      if (details.reason === 'draw') this.touch.emit();
    },
  }));
  /** `value`, `disabled` and `readOnly`. */
  readonly state = usePart(this.handle, 'root').state;

  // The color is for the ink and for the buttons, which an invalid field would draw in red.
  protected readonly classes = computed(() => override('flex w-full min-w-0 flex-col gap-2 text-foreground [:where(&>button)]:self-end', this.userClass()));

  constructor() {
    effect(() => {
      const { disabled, readOnly } = this.state();
      if (disabled || readOnly) untracked(() => this.handle.api.internal.drop());
    });
  }

  /** Takes the last stroke away. */
  undo(): void {
    this.handle.api.undo();
  }

  clear(): void {
    this.handle.api.clear();
  }

  /** The signature as an image, or an empty string while there is none. Call it in the browser. */
  toDataURL({ type = 'image/png', quality, color = 'black', background = type === 'image/jpeg' ? 'white' : undefined, trim = false, scale = 2 }: SignatureImageOptions = {}): string {
    const { value } = this.state();
    const canvas = this.#host.ownerDocument.createElement('canvas');
    const context = value && canvas.getContext('2d');
    if (!context) return '';
    const box = trim ? boundsOf(value) : { x: 0, y: 0, width: value.width, height: value.height };
    [canvas.width, canvas.height] = [Math.ceil(box.width * scale), Math.ceil(box.height * scale)];
    context.setTransform(scale, 0, 0, scale, -box.x * scale, -box.y * scale);
    for (const piece of inkOf(value.strokes)) context.fill(piece);
    dye(context, color);
    if (background) {
      context.globalCompositeOperation = 'destination-over';
      context.fillStyle = background;
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    return canvas.toDataURL(type, quality);
  }

  protected touchWhenFocusLeaves(event: FocusEvent): void {
    if (!(event.relatedTarget instanceof Node && this.#host.contains(event.relatedTarget))) this.touch.emit();
  }
}

// The line to sign on is a background of the canvas, so it is not in the image.
@Directive({
  selector: 'canvas[t0SignaturePadCanvas]',
  host: { '[class]': 'classes()' },
})
export class SignaturePadCanvas {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = usePart(inject(SignaturePad).handle, 'canvas', undefined, { joined: useFieldControl()?.joined }).state;

  protected readonly classes = computed(() =>
    override(
      'cn-signature-pad-canvas block aspect-[5/2] w-full cursor-crosshair touch-none select-none [background-image:linear-gradient(var(--signature-pad-line),var(--signature-pad-line))] [background-position:50%_75%] [background-size:calc(100%-(--spacing(12)))_1px] bg-no-repeat data-disabled:pointer-events-none data-disabled:opacity-50 data-readonly:cursor-default data-readonly:touch-auto',
      this.userClass(),
    ),
  );
}

// It keeps its place and its focus while there is nothing to clear, so its own press loses neither.
@Directive({
  selector: 'button[t0SignaturePadClear]',
  providers: [{ provide: BUTTON_DEFAULT_VARIANT, useValue: 'ghost' }],
  hostDirectives: [{ directive: ButtonStyle, inputs: ['variant', 'size', 'class'] }],
})
export class SignaturePadClear {
  readonly #root = inject(SignaturePad);
  readonly state = usePart(
    usePrimitive(button, () => {
      const { disabled, readOnly, value } = this.#root.state();
      const locked = disabled || readOnly;
      return { disabled: locked || !value, focusableWhenDisabled: !locked, action: (event?: Event) => void this.#root.handle.api.clear(event) };
    }),
    'root',
  ).state;
}
