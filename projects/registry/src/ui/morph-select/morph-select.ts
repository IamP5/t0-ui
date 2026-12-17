import {
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  afterRenderEffect,
  computed,
  forwardRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { Select as SelectPrimitive, SelectContent as SelectContentPrimitive } from '@ui-sdk/angular/select';
import type { ClassValue } from 'clsx';
import { SelectHighlight } from '@/components/ui/select/select';
import { Highlight, provideHighlight } from '@/lib/highlight';
import { motionOf } from '@/lib/motion-policy';
import { POPUP_CONTENT } from '@/lib/popup';
import { sampleSpring, springOf, type SampledSpring } from '@/lib/spring';
import { cn, override } from '@/lib/utils';

/** The edges of the surface in the window, and its corners. Each has a spring of its own, so a target that moves halfway bends the motion and does not break it. */
const CHANNELS = ['left', 'top', 'right', 'bottom', 'radius'] as const;
type Shape = Record<(typeof CHANNELS)[number], number>;

const FRAME = 1000 / 60;

const shapeOf = (element: Element): Shape => {
  const { left, top, right, bottom } = element.getBoundingClientRect();
  // A pill has corners of thousands of pixels, and would stay a pill until the last frame.
  const radius = Math.min(parseFloat(getComputedStyle(element).borderTopLeftRadius) || 0, (bottom - top) / 2, (right - left) / 2);
  return { left, top, right, bottom, radius };
};
const widthOf = ({ left, right }: Shape) => right - left;
const heightOf = ({ top, bottom }: Shape) => bottom - top;
const each = (read: (channel: keyof Shape) => number) => Object.fromEntries(CHANNELS.map((channel) => [channel, read(channel)])) as Shape;

/** What the surface does on its way: a spring per channel, and the trigger it started from. */
interface Flight {
  readonly springs: Readonly<Record<keyof Shape, SampledSpring>>;
  readonly animation: Animation;
  readonly others: readonly Animation[];
  readonly trigger: Shape;
}

/**
 * The list of a `t0Select` that the trigger grows into, in the place of `t0SelectContent`. The rows go
 * right inside it, and it has the highlight that glides from row to row.
 *
 * ```html
 * <ng-container t0Select presentation="auto">
 *   <button t0SelectTrigger aria-label="Plan"><span t0SelectValue></span></button>
 *   <div t0MorphSelectContent>
 *     <div t0SelectItem value="pro">Pro</div>
 *   </div>
 * </ng-container>
 * ```
 */
// ui-sdk places the host below the trigger, or above it, at its final size, as it does for any select.
// The surface inside is taller by the trigger and a gap, and a negative margin puts that part over the
// trigger. On the way its margins take up what its size lacks, so the host keeps its size and ui-sdk has
// nothing to place again. Only the surface has the hooks of a translucent menu: its blur must not show
// in the part of the host that the surface has not reached.
//
// The size is a real one, and not a scale or a clip path. Text does not stretch, the ring and the
// shadow follow the shape, and a clip path would hide the page from the blur.
@Component({
  selector: '[t0MorphSelectContent]',
  exportAs: 't0MorphSelectContent',
  imports: [SelectHighlight],
  providers: [
    { provide: POPUP_CONTENT, useExisting: forwardRef(() => MorphSelectContent) },
    provideHighlight({ mode: 'state', stateSelector: '[data-highlighted]' }),
  ],
  hostDirectives: [
    Highlight,
    {
      directive: SelectContentPrimitive,
      inputs: [
        'side',
        'align',
        'sideOffset',
        'alignOffset',
        'collisionPadding',
        'arrowPadding',
        'anchor',
        'alignItemWithTrigger',
        'initialFocus',
        'finalFocus',
        'keepMounted',
        'container',
      ],
    },
  ],
  host: {
    '[attr.align]': 'null',
    '[attr.data-align-trigger]': 'alignTrigger()',
    '[style.--morph-select-gap]': 'gap()',
    '[class]': 'classes()',
  },
  template: `
    <div #surface data-slot="morph-select-surface" [class]="surfaceClasses">
      <div #plate data-slot="morph-select-plate" aria-hidden="true" inert [class]="plateClasses"></div>
      <div #lid data-slot="morph-select-lid" aria-hidden="true" inert [class]="lidClasses"></div>
      <div #list data-slot="morph-select-list" [class]="listClasses">
        <span t0SelectHighlight></span>
        <ng-content />
      </div>
    </div>
  `,
})
export class MorphSelectContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #primitive = inject(SelectContentPrimitive);
  readonly state = this.#primitive.state;

  /** For `t0PopupLazy`, which has to make the rows before ui-sdk measures the list. */
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly surfaceRef = viewChild.required<ElementRef<HTMLElement>>('surface');
  private readonly plateRef = viewChild.required<ElementRef<HTMLElement>>('plate');
  private readonly lidRef = viewChild.required<ElementRef<HTMLElement>>('lid');
  private readonly listRef = viewChild.required<ElementRef<HTMLElement>>('list');

  #trigger: HTMLElement | undefined;
  #open: boolean | undefined;
  #flight: Flight | undefined;
  /** Hides the trigger while the surface stands in for it. */
  #cover: Animation | undefined;
  #resized: ResizeObserver | undefined;

  protected readonly alignTrigger = computed(() => !!this.#primitive.alignItemWithTrigger());
  /** What ui-sdk leaves between the trigger and the list, which the surface reaches over. */
  protected readonly gap = computed(() => `${this.#primitive.sideOffset() ?? 4}px`);

  // ui-sdk does not hand --available-height down to what is inside the host. A press on the host, where
  // the surface is not or not yet, is a press on the page. Opacity is all that changes on the host: under
  // reduced motion, and for a list that does not grow because it is beside its trigger or on it.
  protected readonly classes = computed(() =>
    override(
      cn(
        'group/morph-select w-max max-w-(--available-width) min-w-[max(var(--anchor-width),--spacing(36))] overflow-visible border-0 bg-transparent p-0 outline-none [--morph-select-room:var(--available-height)]',
        'motion-presence motion-fade pointer-events-none [--motion-fade-from:var(--motion-movement)]',
        'data-[side=left]:[--motion-fade-from:0] data-[side=right]:[--motion-fade-from:0] data-[align-trigger=true]:[--motion-fade-from:0]',
        'data-[presentation=sheet]:pointer-events-auto data-[presentation=sheet]:w-full! data-[presentation=sheet]:max-w-none!',
      ),
      this.userClass(),
    ),
  );
  protected readonly surfaceClasses = cn(
    'cn-morph-select-surface cn-menu-target cn-menu-translucent relative isolate flex flex-col overflow-clip',
    'group-data-[side=bottom]/morph-select:mt-[calc(var(--morph-select-gap)*-1-var(--anchor-height,0px))]',
    'group-data-[side=top]/morph-select:mb-[calc(var(--morph-select-gap)*-1-var(--anchor-height,0px))] group-data-[side=top]/morph-select:flex-col-reverse',
    'group-data-[align-trigger=true]/morph-select:m-0!',
    'group-data-[presentation=sheet]/morph-select:m-0! group-data-[presentation=sheet]/morph-select:flex-col group-data-[presentation=sheet]/morph-select:rounded-b-none group-data-[presentation=sheet]/morph-select:pb-[env(safe-area-inset-bottom)]',
  );
  // Two copies of the trigger make the surface look like it at the start and at the end: the plate is the
  // box of the trigger around the whole surface, and fades once the list is open. The lid is what is in
  // the trigger, in its place.
  protected readonly plateClasses = cn(
    'absolute inset-0 -z-1 rounded-[inherit] transition-opacity duration-motion-morph ease-motion-effects group-data-[presentation=sheet]/morph-select:hidden group-data-[side=left]/morph-select:hidden group-data-[side=right]/morph-select:hidden group-data-[align-trigger=true]/morph-select:hidden',
    'group-data-open/morph-select:group-not-data-starting-style/morph-select:opacity-0',
    '*:pointer-events-none! *:absolute! *:inset-0! *:m-0! *:size-auto! *:max-w-none! *:min-w-0! *:rounded-[inherit]! *:opacity-100! *:[box-shadow:none]!',
  );
  // The dash offset draws nothing on a box. ui-sdk keeps a list that closes in the page for as long as
  // what it finds moving in it at that moment, and the way back of the surface starts just after.
  protected readonly lidClasses = cn(
    'hidden h-(--anchor-height) w-full shrink-0 group-data-[side=bottom]/morph-select:mb-(--morph-select-gap) group-data-[side=bottom]/morph-select:block group-data-[side=top]/morph-select:mt-(--morph-select-gap) group-data-[side=top]/morph-select:block',
    'group-data-[align-trigger=true]/morph-select:hidden! group-data-[presentation=sheet]/morph-select:hidden!',
    '*:pointer-events-none! *:static! *:m-0! *:h-full! *:w-full! *:max-w-none! *:min-w-0! *:border-transparent! *:bg-transparent! *:opacity-100! *:[box-shadow:none]!',
    '[&>*>svg:last-child]:motion-morph group-data-open/morph-select:group-not-data-starting-style/morph-select:[&>*>svg:last-child]:rotate-180',
    'group-data-ending-style/morph-select:motion-morph group-data-ending-style/morph-select:[stroke-dashoffset:1px]',
  );
  protected readonly listClasses = cn(
    'pointer-events-auto relative max-h-(--morph-select-room) shrink-0 overflow-x-hidden overflow-y-auto overscroll-contain',
    'transition-opacity duration-motion-effects ease-motion-effects group-data-starting-style/morph-select:opacity-0 group-data-ending-style/morph-select:opacity-0 group-data-[presentation=sheet]/morph-select:opacity-100!',
    'group-data-[presentation=sheet]/morph-select:**:data-[slot=select-item]:min-h-11',
  );

  constructor() {
    const highlight = inject(Highlight);
    const select = inject(SelectPrimitive);
    const zone = inject(NgZone);
    const destroyed = inject(DestroyRef);
    const moves = select.highlight.subscribe(() => highlight.refresh());
    const chosen = signal<unknown>(undefined, { equal: () => false });
    const chooses = select.valueChange.subscribe((value) => chosen.set(value));
    const completes = select.openChangeComplete.subscribe((open) => {
      if (!open) this.#rest();
      // Under reduced motion the list fades in over the trigger, and takes its place then.
      else if (this.#open) this.#hideTrigger(true);
    });
    destroyed.onDestroy(() => {
      moves.unsubscribe();
      chooses.unsubscribe();
      completes.unsubscribe();
    });

    // ui-sdk has placed and measured the list by then, and nothing is drawn yet.
    afterRenderEffect(() => {
      const { open } = this.state();
      // The value can change while the list is open, and with it the text of the trigger.
      select.value();
      chosen();
      zone.runOutsideAngular(() => this.#follow(open));
    });
    destroyed.onDestroy(() => this.#rest());
  }

  #follow(open: boolean): void {
    const first = this.#open === undefined;
    const turned = open !== this.#open;
    this.#open = open;
    if (open && turned) {
      this.#trigger = this.#findTrigger();
      this.#resized?.disconnect();
      if (this.#trigger && this.#grows()) {
        // The chosen row can change the size of the trigger, and rows can come after the list opened.
        if (typeof ResizeObserver === 'function') this.#resized ??= new ResizeObserver(() => this.#flight && this.#aim());
        this.#resized?.observe(this.#trigger, { box: 'border-box' });
        this.#resized?.observe(this.listRef().nativeElement);
      }
    }
    // On the way back too: a row that is chosen closes the list, and the trigger has its text by now.
    if (open || turned || this.#flight) this.#copyTrigger();
    if (turned && !first) this.#aim(true);
    // A list that is open from the start was never closed, so it has nothing to grow from.
    else if (first && open) this.#hideTrigger(true);
  }

  /** Whether the surface covers the trigger: not as a sheet, and not beside the trigger or on it. */
  #grows(): boolean {
    const { presentation, side, alignTrigger } = this.element.dataset;
    return presentation !== 'sheet' && alignTrigger !== 'true' && (side === 'top' || side === 'bottom');
  }

  /** The trigger that opened the list, which a controller can have put anywhere in the page. */
  #findTrigger(): HTMLElement | undefined {
    const root = this.element.getRootNode() as Document | ShadowRoot;
    const triggers = [...root.querySelectorAll<HTMLElement>(`[aria-controls="${CSS.escape(this.element.id)}"]`)].filter((element) => !this.element.contains(element));
    return triggers.find((element) => element.getAttribute('aria-expanded') === 'true') ?? triggers[0];
  }

  /** Copies the trigger, and keeps what did not change in the lid, such as a chevron that turns. */
  #copyTrigger(): void {
    const lid = this.lidRef().nativeElement;
    if (!this.#trigger) return;
    const copy = this.#trigger.cloneNode(true) as HTMLElement;
    for (const element of [copy, ...copy.querySelectorAll('*')]) element.removeAttribute('id');
    for (const name of copy.getAttributeNames()) {
      // What says that it is open, or names it, belongs to the real one. `aria-invalid` has a look.
      if (/^(role|name|data-slot|data-open|data-highlight.*|aria-(?!invalid).*)$/.test(name)) copy.removeAttribute(name);
    }
    this.plateRef().nativeElement.replaceChildren(copy.cloneNode());
    const old = lid.firstElementChild;
    if (!old || old.childNodes.length !== copy.childNodes.length) return lid.replaceChildren(copy);
    old.toggleAttribute('data-placeholder', copy.hasAttribute('data-placeholder'));
    const fresh = [...copy.childNodes];
    [...old.childNodes].forEach((node, index) => node.isEqualNode(fresh[index]!) || node.replaceWith(fresh[index]!));
  }

  /** Where the surface is now and how fast it moves, if it is on its way. */
  #now(): { shape: Shape; velocity: Shape } | undefined {
    const flight = this.#flight;
    if (!flight || !this.#trigger) return undefined;
    const time = Number(flight.animation.currentTime ?? 0);
    const at = each((channel) => flight.springs[channel].at(time).value);
    const velocity = each((channel) => flight.springs[channel].at(time).velocity);
    // The page may have scrolled, and the surface with it. A trigger of another size did not scroll.
    const trigger = shapeOf(this.#trigger);
    const scrolled = Math.abs(widthOf(trigger) - widthOf(flight.trigger)) < 0.5 && Math.abs(heightOf(trigger) - heightOf(flight.trigger)) < 0.5;
    const [x, y] = scrolled ? [trigger.left - flight.trigger.left, trigger.top - flight.trigger.top] : [0, 0];
    return { shape: { left: at.left + x, right: at.right + x, top: at.top + y, bottom: at.bottom + y, radius: at.radius }, velocity };
  }

  /** Sends the surface to the list or to the trigger, from where it is and at the speed it has. */
  #aim(turned = false): void {
    const surface = this.surfaceRef().nativeElement;
    const list = this.listRef().nativeElement;
    const lid = this.lidRef().nativeElement;
    const now = this.#now();
    const before = now && getComputedStyle(surface);
    const skin = before && { backgroundColor: before.backgroundColor, boxShadow: before.boxShadow };
    this.#stop();
    const { mode } = motionOf(this.element);
    const panel = shapeOf(surface);
    if (!this.#trigger || !this.#grows() || widthOf(panel) <= 0 || mode !== 'full' || typeof surface.animate !== 'function') {
      if (turned) this.#hideTrigger(false);
      return;
    }
    this.#hideTrigger(true);

    const trigger = shapeOf(this.#trigger);
    const [rest, to] = this.#open ? [trigger, panel] : [panel, trigger];
    const from = now?.shape ?? rest;
    const spring = springOf(this.element, 'morph');
    const springs = Object.fromEntries(
      CHANNELS.map((channel) => [channel, sampleSpring({ from: from[channel], to: to[channel], velocity: now?.velocity[channel] ?? 0, spring })]),
    ) as Record<keyof Shape, SampledSpring>;
    const duration = Math.max(...CHANNELS.map((channel) => springs[channel].duration));
    if (!(duration > 0)) return;

    const style = getComputedStyle(surface);
    const [marginTop, marginBottom] = [parseFloat(style.marginTop), parseFloat(style.marginBottom)];
    const rtl = style.direction === 'rtl';
    const count = Math.ceil(duration / FRAME);
    const shapes = Array.from({ length: count + 1 }, (_, index) => each((channel) => springs[channel].at((index * duration) / count).value));
    // It stays at the trigger until ui-sdk hides the list, or the last frame would show the whole list.
    const options: KeyframeAnimationOptions = { duration, fill: this.#open ? 'none' : 'forwards' };
    const animation = surface.animate(
      shapes.map((shape) => ({
        width: `${widthOf(shape)}px`,
        height: `${heightOf(shape)}px`,
        marginTop: `${marginTop + shape.top - panel.top}px`,
        marginBottom: `${marginBottom + panel.bottom - shape.bottom}px`,
        marginLeft: `${shape.left - panel.left}px`,
        marginRight: `${panel.right - shape.right}px`,
        borderRadius: `${shape.radius}px`,
      })),
      options,
    );
    // The rows keep their final width and their place in the window while the surface moves over them.
    const rows = list.animate(
      shapes.map((shape) => ({ width: `${widthOf(panel)}px`, translate: `${rtl ? panel.right - shape.right : panel.left - shape.left}px` })),
      options,
    );
    // At the trigger the surface is clear under the plate, and has the focus ring the trigger may have, so
    // nothing pops when they change places.
    const solid = { backgroundColor: style.backgroundColor, boxShadow: style.boxShadow };
    const clear = { backgroundColor: 'transparent', boxShadow: getComputedStyle(this.#trigger).boxShadow };
    const look = surface.animate(
      this.#open ? [skin ?? clear, { ...solid, offset: 0.3 }, solid] : [skin ?? solid, { ...(skin ?? solid), offset: 0.4 }, clear],
      options,
    );
    const others = [rows, look];
    // One that takes over goes on in this frame. A list that is placed again on each frame would stand still.
    if (now) for (const each of [animation, ...others]) each.startTime = document.timeline.currentTime;
    this.#flight = { springs, animation, others, trigger };
    // A page that scrolls can send the list to the other side of the trigger on the way.
    const { side } = this.element.dataset;
    const watch = () => {
      if (this.#flight?.animation !== animation) return;
      if (this.element.dataset['side'] === side) requestAnimationFrame(watch);
      else this.#aim();
    };
    requestAnimationFrame(watch);
    if (this.#open) {
      animation.onfinish = () => this.#flight?.animation === animation && this.#stop();
    } else {
      // What ui-sdk waits for ends with the surface, also when its speed made the way back longer.
      for (const hold of lid.getAnimations()) hold.effect?.updateTiming({ duration });
    }
  }

  #hideTrigger(hidden: boolean): void {
    if (hidden === !!this.#cover) return;
    this.#cover?.cancel();
    this.#cover = hidden && this.#grows() ? this.#trigger?.animate?.({ opacity: 0 }, { duration: 0, fill: 'both' }) : undefined;
  }

  #stop(): void {
    for (const animation of this.#flight ? [this.#flight.animation, ...this.#flight.others] : []) {
      animation.onfinish = null;
      animation.cancel();
    }
    this.#flight = undefined;
  }

  /** The list is gone. */
  #rest(): void {
    this.#stop();
    this.#hideTrigger(false);
    this.#resized?.disconnect();
  }
}
