import {
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
  type Type,
} from '@angular/core';
import { Toggle, ToggleGroup } from '@ui-sdk/angular/toggle';
import { Button } from '@/components/ui/button/button';
import { AutoSize } from '@/lib/auto-size';
import { Flip, FlipItem } from '@/lib/flip';
import { Drag, Hold, Scrub } from '@/lib/gesture';
import { Highlight, HighlightIndicator, HighlightItem } from '@/lib/highlight';
import { InView, Stagger, StaggerItem } from '@/lib/in-view';
import { injectMotion, supports, type MotionFeature } from '@/lib/motion-policy';
import { Presence, presenceList } from '@/lib/presence';
import { animateSpring, springOf, type SpringAnimation, type SpringRole } from '@/lib/spring';
import { CountUp, TextSplit } from '@/lib/text';

// One live demo per motion file of @/lib. The page loads this file through lazy(), and draws the
// heading, the note and the code of each card without it. A demo that grows starts at the top of its
// box, so its button stays under the pointer.

const FEATURES: readonly MotionFeature[] = [
  'linear',
  'sibling-index',
  'interpolate-size',
  'scroll-timeline',
  'view-transition',
];

@Component({
  selector: 'docs-motion-policy-demo',
  host: { class: 'block w-full' },
  template: `
    <dl class="grid grid-cols-2 gap-x-6 gap-y-1 font-mono text-xs sm:grid-cols-[repeat(4,auto)]">
      @for (row of rows(); track row.name) {
        <dt class="text-muted-foreground">{{ row.name }}</dt>
        <dd>{{ row.value }}</dd>
      }
    </dl>
  `,
})
export class MotionPolicyDemo {
  readonly #motion = injectMotion();
  protected readonly rows = computed(() => {
    const { mode, speed, intensity, movement } = this.#motion();
    return [
      { name: 'mode', value: mode },
      { name: 'speed', value: `${speed}` },
      { name: 'intensity', value: `${intensity}` },
      { name: 'movement', value: `${movement}` },
      ...FEATURES.map((name) => ({ name, value: supports(name) ? 'yes' : 'no' })),
    ];
  });
}

@Component({
  selector: 'docs-spring-demo',
  imports: [Button],
  host: { class: 'grid w-full gap-3' },
  template: `
    @for (role of roles; track role) {
      <div class="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-2">
        <span class="font-mono text-xs text-muted-foreground">{{ role }}</span>
        <div class="rounded-full bg-muted">
          <!-- As wide as the travel, so 100% of itself is the far end. -->
          <div class="w-[calc(100%-1.5rem)]" [attr.data-role]="role">
            <div class="size-6 rounded-full bg-primary"></div>
          </div>
        </div>
      </div>
    }
    <button
      t0Button
      size="xs"
      variant="outline"
      type="button"
      class="justify-self-start"
      (click)="move()"
    >
      Send to the other end
    </button>
  `,
})
export class SpringDemo {
  protected readonly roles: readonly SpringRole[] = ['spatial', 'morph'];
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #running = new Map<SpringRole, SpringAnimation>();
  #to = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#running.forEach((spring) => spring.stop()));
  }

  protected move(): void {
    this.#to = 1 - this.#to;
    for (const role of this.roles) {
      const element = this.#host.querySelector<HTMLElement>(`[data-role="${role}"]`)!;
      const before = this.#running.get(role);
      before?.stop();
      // A new spring and not retarget(), because the motion level may have changed since the last one.
      const spring = animateSpring({
        from: before?.value() ?? 0,
        velocity: before?.velocity() ?? 0,
        to: this.#to,
        spring: springOf(element, role),
        onUpdate: (value) => (element.style.translate = `${value * 100}%`),
      });
      this.#running.set(role, spring);
    }
  }
}

@Component({
  selector: 'docs-gesture-demo',
  imports: [Button, Drag, Hold, Scrub],
  host: { class: 'grid w-full gap-6 self-start md:grid-cols-3' },
  template: `
    <div class="grid content-start justify-items-start gap-2">
      <div class="w-56 rounded-xl bg-muted">
        <div
          t0Drag
          #card="t0Drag"
          [snapPoints]="stops"
          aria-label="Card on a track"
          class="motion-follow size-14 cursor-grab rounded-xl bg-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-dragging:cursor-grabbing"
          (settle)="at.set($any($event))"
        ></div>
      </div>
      <div class="flex gap-1">
        @for (stop of stops; track stop) {
          <button t0Button size="xs" variant="outline" type="button" (click)="card.moveTo(stop)">
            To {{ stop }} px
          </button>
        }
      </div>
      <p class="text-xs text-muted-foreground" aria-live="polite">
        Drag it, throw it, or focus it and press the arrow keys. It rests at {{ at() }} px.
      </p>
    </div>

    <div class="grid content-start justify-items-start gap-2">
      <button
        t0Hold
        class="relative h-14 w-full max-w-56 overflow-hidden rounded-xl border text-sm font-medium outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/50"
        (holdComplete)="confirm()"
        (click)="armed.set(true)"
      >
        <span
          class="absolute inset-0 origin-left scale-x-(--motion-progress) bg-primary/20"
          aria-hidden="true"
        ></span>
        <span class="relative">Hold to archive</span>
      </button>
      @if (armed()) {
        <button t0Button size="xs" variant="outline" type="button" (click)="confirm()">
          Yes, do it now
        </button>
      }
      <p class="text-xs text-muted-foreground" aria-live="polite">
        Archived {{ archived() }} {{ archived() === 1 ? 'time' : 'times' }}. A short press offers a
        second button, for a person who cannot hold one down.
      </p>
    </div>

    <div class="grid content-start justify-items-start gap-2">
      <div class="flex h-14 w-full max-w-56 items-center gap-3">
        <span
          t0Scrub
          [(value)]="opacity"
          aria-label="Opacity"
          class="cursor-ew-resize rounded-md border px-3 py-1.5 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >Opacity {{ opacity() }}%</span
        >
        <div class="size-8 rounded-md bg-primary" [style.opacity.%]="opacity()"></div>
      </div>
      <p class="text-xs text-muted-foreground">
        Drag the label sideways, or focus it and press the arrow keys. Escape puts the value back.
      </p>
    </div>
  `,
})
export class GestureDemo {
  protected readonly stops = [0, 84, 168];
  protected readonly at = signal(0);
  protected readonly armed = signal(false);
  protected readonly archived = signal(0);
  protected readonly opacity = signal(60);

  protected confirm(): void {
    this.armed.set(false);
    this.archived.update((count) => count + 1);
  }
}

@Component({
  selector: 'docs-presence-demo',
  imports: [Button, Flip, FlipItem, Presence],
  host: { class: 'grid w-full content-start gap-2 self-start' },
  template: `
    <button
      t0Button
      size="xs"
      variant="outline"
      type="button"
      class="justify-self-start"
      [disabled]="files().length > 2"
      (click)="add()"
    >
      Add a file
    </button>
    <ul t0Flip class="grid gap-1">
      @for (row of rows(); track row.item) {
        <li
          class="motion-presence flex items-center justify-between rounded-md border bg-background motion-fade motion-slide-from-start px-2 py-1 text-sm motion-slide"
          [t0FlipItem]="row.item"
          [t0Presence]="row.present"
          [presenceEnter]="row.added"
          (exited)="row.done()"
        >
          {{ row.item }}
          <button
            t0Button
            size="xs"
            variant="ghost"
            type="button"
            [attr.aria-label]="'Remove ' + row.item"
            (click)="remove(row.item)"
          >
            Remove
          </button>
        </li>
      }
    </ul>
  `,
})
export class PresenceDemo {
  #count = 2;
  protected readonly files = signal(['file-1.txt', 'file-2.txt']);
  protected readonly rows = presenceList(this.files, (file) => file);

  protected add(): void {
    this.files.update((files) => [...files, `file-${++this.#count}.txt`]);
  }

  protected remove(name: string): void {
    this.files.update((files) => files.filter((file) => file !== name));
  }
}

@Component({
  selector: 'docs-in-view-demo',
  imports: [InView, Stagger, StaggerItem],
  host: { class: 'block w-full' },
  template: `
    <ul t0Stagger class="grid grid-cols-3 gap-2 text-center text-xs font-medium">
      @for (n of [1, 2, 3, 4, 5, 6]; track n) {
        <li t0StaggerItem t0InView class="motion-reveal rounded-md border bg-background py-3">
          Card {{ n }}
        </li>
      }
    </ul>
  `,
})
export class InViewDemo {}

@Component({
  selector: 'docs-highlight-demo',
  imports: [Highlight, HighlightIndicator, HighlightItem, Toggle, ToggleGroup],
  template: `
    <div
      uiToggleGroup
      [defaultValue]="['week']"
      aria-label="Range"
      t0Highlight
      class="relative isolate flex w-fit rounded-lg bg-muted p-1"
    >
      <span t0HighlightIndicator class="-z-10 rounded-md bg-background shadow-sm"></span>
      @for (range of ranges; track range.value) {
        <button
          uiToggle
          t0HighlightItem
          type="button"
          [value]="range.value"
          class="rounded-md px-3 py-1 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {{ range.label }}
        </button>
      }
    </div>
  `,
})
export class HighlightDemo {
  protected readonly ranges = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'This week' },
    { value: 'quarter', label: 'The last quarter' },
  ];
}

@Component({
  selector: 'docs-auto-size-demo',
  imports: [AutoSize, Button],
  host: { class: 'grid w-full content-start justify-items-start gap-2 self-start' },
  template: `
    <button t0Button size="xs" variant="outline" type="button" (click)="long.set(!long())">
      {{ long() ? 'Show less text' : 'Show more text' }}
    </button>
    <div
      t0AutoSize
      class="motion-morph flow-root w-full overflow-clip rounded-lg border bg-background"
    >
      <div class="p-3 text-sm">
        The box follows its text.
        @if (long()) {
          <p class="mt-2 text-muted-foreground">
            The new text is laid out first. The box then moves from its old height to the new one,
            and has no height of its own once it is there.
          </p>
        }
      </div>
    </div>
  `,
})
export class AutoSizeDemo {
  protected readonly long = signal(false);
}

const ORDERS = ['ABCDEF', 'FEDCBA', 'CAFDBE', 'DBEAFC'].map((order) => [...order]);

@Component({
  selector: 'docs-flip-demo',
  imports: [Button, Flip, FlipItem],
  host: { class: 'grid w-full content-start justify-items-start gap-2' },
  template: `
    <button t0Button size="xs" variant="outline" type="button" (click)="turn.set(turn() + 1)">
      Change the order
    </button>
    <ul t0Flip class="grid w-full grid-cols-3 gap-2">
      @for (key of order(); track key) {
        <li
          [t0FlipItem]="key"
          class="rounded-md border bg-background py-2 text-center text-sm font-medium"
        >
          {{ key }}
        </li>
      }
    </ul>
  `,
})
export class FlipDemo {
  protected readonly turn = signal(0);
  protected readonly order = computed(() => ORDERS[this.turn() % ORDERS.length]!);
}

const STATES = [
  { title: 'Orders are up this week', value: 1280 },
  { title: 'Orders are up this month', value: 5460 },
  { title: 'Returns are down this month', value: 312 },
];

@Component({
  selector: 'docs-text-demo',
  imports: [Button, CountUp, TextSplit],
  host: { class: 'grid w-full content-start justify-items-start gap-2' },
  template: `
    <button t0Button size="xs" variant="outline" type="button" (click)="turn.set(turn() + 1)">
      Next figure
    </button>
    <p t0TextSplit [text]="shown().title" class="text-sm text-muted-foreground"></p>
    <p t0CountUp [value]="shown().value" class="text-3xl font-semibold"></p>
  `,
})
export class TextDemo {
  protected readonly turn = signal(0);
  protected readonly shown = computed(() => STATES[this.turn() % STATES.length]!);
}

/** By the name of the registry item, which is the name of the file in @/lib. */
export const LIB_DEMOS = {
  'motion-policy': MotionPolicyDemo,
  spring: SpringDemo,
  gesture: GestureDemo,
  presence: PresenceDemo,
  'in-view': InViewDemo,
  highlight: HighlightDemo,
  'auto-size': AutoSizeDemo,
  flip: FlipDemo,
  text: TextDemo,
} satisfies Record<string, Type<unknown>>;

export type LibName = keyof typeof LIB_DEMOS;
