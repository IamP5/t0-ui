import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  contentChild,
  forwardRef,
  inject,
  input,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  Collapsible as CollapsiblePrimitive,
  CollapsibleTrigger as CollapsibleTriggerPrimitive,
} from '@ui-sdk/angular/collapsible';
import type { ClassValue } from 'clsx';
import { ButtonStyle, buttonVariants } from '@/components/ui/button/button';
import { motionOf } from '@/lib/motion-policy';
import { cn, override } from '@/lib/utils';

@Directive({
  selector: '[t0ExpandableText]',
  exportAs: 't0ExpandableText',
  hostDirectives: [
    {
      directive: CollapsiblePrimitive,
      inputs: ['open', 'defaultOpen', 'disabled', 'controller'],
      outputs: ['openChange', 'beforeOpenChange', 'openChangeComplete'],
    },
  ],
  host: {
    '[class]': 'classes()',
    '[style.--expandable-text-lines]': 'lines()',
  },
})
export class ExpandableText {
  /** How many lines show while the text is closed. */
  readonly lines = input(3, { transform: numberAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #primitive = inject(CollapsiblePrimitive);
  readonly state = this.#primitive.state;

  /** Whether the text has more lines than it shows closed. `undefined` until it is measured. */
  readonly overflowing = signal<boolean | undefined>(undefined);
  private readonly content = contentChild(forwardRef(() => ExpandableTextContent), { descendants: true });
  /** The id of the content. */
  readonly contentId = computed(() => this.content()?.id() ?? `${this.#primitive.handle.instance.id}-content`);

  protected readonly classes = computed(() => override('flex w-full min-w-0 flex-col items-start gap-1', this.userClass()));

  /** Opens the text from code. It works while the trigger is disabled too. */
  open(): void {
    this.#primitive.handle.api.open();
  }

  /** The content reports here when it has its new height. ui-sdk knows of no panel, so it reports none. */
  settled(open: boolean): void {
    this.#primitive.openChangeComplete.emit(open);
  }
}

const CLOSED = 'calc(var(--expandable-text-lines) * 1lh)';

// ui-sdk's panel is hidden while it is closed, and here the first lines stay on the page. So the
// content is a part of its own, and it measures the heights that `motion-collapse` moves between.
//
// The host carries the fade and the element inside it the height, because each has a transition of
// its own. The fade is a mask that is one fade taller than the open text, so it slides out below the
// last line.
//
// `hidden="until-found"` is on text that is cut, and the styles keep it visible. With it, find in page
// and a link to an element in the cut part send `beforematch` in browsers that have it. It is not
// there before the text is measured, so a page without layout, such as a test, sees visible text.
@Component({
  selector: '[t0ExpandableTextContent]',
  host: {
    'data-slot': 'expandable-text-content',
    '[attr.id]': 'root.contentId()',
    '[attr.data-open]': "open() ? '' : null",
    '[attr.data-closed]': "open() ? null : ''",
    '[attr.data-fade]': "fades() ? '' : null",
    '[class]': 'classes()',
  },
  // Spans, because the host may be a paragraph.
  template: `
    <span
      #clip
      class="motion-collapse relative block [content-visibility:visible] [interpolate-size:numeric-only]"
      [class]="unmeasured() ? 'max-h-[calc(var(--expandable-text-lines)*1lh)] noscript:max-h-none' : ''"
      [attr.hidden]="root.overflowing() && !open() ? 'until-found' : null"
      style="--motion-collapse-height: auto"
      (beforematch)="root.open()"
      (focusin)="openTo($event)"
    >
      <span #probe aria-hidden="true" class="invisible absolute h-[calc(var(--expandable-text-lines)*1lh)] w-0"></span>
      <span #text class="flow-root wrap-anywhere"><ng-content /></span>
    </span>
  `,
})
export class ExpandableTextContent {
  readonly id = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly root = inject(ExpandableText);
  protected readonly open = computed(() => this.root.state().open);

  private readonly clip = viewChild.required<ElementRef<HTMLElement>>('clip');
  private readonly probe = viewChild.required<ElementRef<HTMLElement>>('probe');
  private readonly text = viewChild.required<ElementRef<HTMLElement>>('text');

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #moving = signal(false);
  /** Counts the moves, so one that another has replaced does not end it. */
  #moves = 0;

  protected readonly unmeasured = computed(() => this.root.overflowing() === undefined && !this.open());
  protected readonly fades = computed(() => this.root.overflowing() === true && (!this.open() || this.#moving()));
  protected readonly classes = computed(() =>
    override(
      'w-full min-w-0 mask-size-[100%_100%] mask-no-repeat transition-[mask-size] duration-motion-collapse ease-motion-collapse data-fade:mask-b-from-[calc(100%-1.5lh)] data-open:mask-size-[100%_calc(100%+1.5lh)]',
      this.userClass(),
    ),
  );

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender({
      read: () => {
        this.#measure();
        if (typeof ResizeObserver === 'undefined') return;
        // The probe is as tall as the lines that show, so it follows the font and the line height.
        const observer = new ResizeObserver(() => this.#measure());
        observer.observe(this.probe().nativeElement);
        observer.observe(this.text().nativeElement);
        destroyRef.onDestroy(() => observer.disconnect());
      },
    });

    let last: boolean | undefined;
    afterRenderEffect(() => {
      const open = this.open();
      if (last !== undefined && open !== last) untracked(() => this.#move(open));
      last = open;
    });
    destroyRef.onDestroy(() => this.#moves++);
  }

  #measure(): void {
    const { height } = this.text().nativeElement.getBoundingClientRect();
    // Hidden with the page around it, or in a page without layout, it says nothing about the text.
    if (!height) return;
    this.root.overflowing.set(height > this.probe().nativeElement.getBoundingClientRect().height + 1);
    if (!this.#moving()) this.#rest();
  }

  #setHeight(value: string): void {
    this.clip().nativeElement.style.setProperty('--motion-collapse-height', value);
  }

  #rest(): void {
    this.#setHeight(!this.open() && this.root.overflowing() ? CLOSED : 'auto');
  }

  #move(open: boolean): void {
    const move = ++this.#moves;
    const clip = this.clip().nativeElement;
    if (this.root.overflowing()) {
      const full = `${this.text().nativeElement.getBoundingClientRect().height}px`;
      if (open) this.#setHeight(full);
      else {
        this.#showStart();
        // Nothing moves from `auto`. In the middle of opening, the height goes on from where it is.
        if (!this.#moving()) {
          this.#setHeight(full);
          void clip.offsetHeight;
        }
        this.#setHeight(CLOSED);
      }
    }
    this.#moving.set(true);
    const running = clip.getAnimations?.().map((animation) => animation.finished) ?? [];
    const end = () => {
      if (move !== this.#moves) return;
      this.#moving.set(false);
      this.#measure();
      this.root.settled(open);
    };
    if (running.length) void Promise.allSettled(running).then(end);
    else end();
  }

  /** Closing from far down would leave the reader below the text. */
  #showStart(): void {
    if (this.#host.getBoundingClientRect().top >= 0) return;
    this.#host.scrollIntoView({ block: 'start', behavior: motionOf(this.#host).mode === 'full' ? 'smooth' : 'instant' });
  }

  /** A control in the cut part is out of sight, so the text opens when focus reaches it. */
  protected openTo(event: FocusEvent): void {
    if (this.open() || !this.root.overflowing()) return;
    const { bottom } = (event.target as Element).getBoundingClientRect();
    if (bottom > this.clip().nativeElement.getBoundingClientRect().bottom + 1) this.root.open();
  }
}

// Both labels are in one grid cell, so the button keeps its width and an icon after them its place.
@Component({
  selector: 'button[t0ExpandableTextTrigger]',
  hostDirectives: [CollapsibleTriggerPrimitive, { directive: ButtonStyle, inputs: ['variant', 'size', 'class'] }],
  host: {
    '[attr.hidden]': "root.overflowing() === false ? '' : null",
    '[class]': 'classes()',
  },
  template: `
    <span class="motion-swap [justify-items:start]">
      <span [attr.inert]="open() ? '' : null" [attr.aria-hidden]="open() ? 'true' : null">{{ more() }}</span>
      <span [attr.inert]="open() ? null : ''" [attr.aria-hidden]="open() ? null : 'true'">{{ less() }}</span>
    </span>
    <ng-content />
  `,
})
export class ExpandableTextTrigger {
  /** The label while the text is closed. */
  readonly more = input('Show more');
  /** The label while the text is open. */
  readonly less = input('Show less');
  // ButtonStyle takes it too, and draws it together with a `variant`.
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CollapsibleTriggerPrimitive).state;
  protected readonly root = inject(ExpandableText);
  protected readonly open = computed(() => this.state().open);

  readonly #style = inject(ButtonStyle);
  /** Without a `variant` it looks like a link, with no padding, so it lines up with the text. */
  protected readonly classes = computed(() =>
    this.#style.variant()
      ? ''
      : override(cn(buttonVariants({ variant: 'link', size: null }), 'gap-1'), this.userClass()),
  );

  constructor() {
    const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef);
    // As in ui-sdk, the trigger names its content while that is open. ui-sdk knows of no panel here, so
    // it takes the attribute off once when the text is open at first.
    const control = () => {
      if (this.open()) nativeElement.setAttribute('aria-controls', this.root.contentId());
      else nativeElement.removeAttribute('aria-controls');
    };
    afterRenderEffect(control);
    const { instance } = inject(CollapsiblePrimitive).handle;
    inject(DestroyRef).onDestroy(instance.subscribe(() => queueMicrotask(() => untracked(control))));
  }
}
