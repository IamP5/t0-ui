import { Component, ElementRef, computed, input, signal, viewChild } from '@angular/core';
import { Field, FieldLabel } from '@ui-sdk/angular/field';
import { Input } from '@ui-sdk/angular/input';
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@ui-sdk/angular/segmented-control';
import { motionUtilities, type MotionUtility } from '@t0/theme';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion/accordion';
import { Button } from '@/components/ui/button/button';
import { cn } from '@/lib/utils';

type DemoKind =
  | 'presence'
  | 'collapse'
  | 'press'
  | 'indicator'
  | 'stagger'
  | 'enter'
  | 'leave'
  | 'morph'
  | 'fold'
  | 'draw'
  | 'reveal'
  | 'swap'
  | 'replay'
  | 'loop'
  | 'marquee'
  | 'roll'
  | 'follow';

interface Demo {
  readonly kind: DemoKind;
  /** Utilities on the demo element. For `stagger`, on the parent of the items. */
  readonly classes: string;
  readonly note: string;
}

/** The utilities on the element a presence demo animates, whole, so K2 reads every class. */
const PRESENCE_CLASSES = {
  'motion-presence': 'motion-presence motion-fade motion-zoom',
  'motion-fade': 'motion-presence motion-fade',
  'motion-zoom': 'motion-presence motion-zoom',
  'motion-slide': 'motion-presence motion-slide',
  'motion-slide-from-top': 'motion-presence motion-slide motion-slide-from-top',
  'motion-slide-from-bottom': 'motion-presence motion-slide motion-slide-from-bottom',
  'motion-slide-from-left': 'motion-presence motion-slide motion-slide-from-left',
  'motion-slide-from-right': 'motion-presence motion-slide motion-slide-from-right',
  'motion-slide-from-start': 'motion-presence motion-slide motion-slide-from-start',
  'motion-slide-from-end': 'motion-presence motion-slide motion-slide-from-end',
  'motion-blur': 'motion-presence motion-blur',
  'motion-effects': 'motion-effects',
  'motion-wipe': 'motion-wipe',
} satisfies Partial<Record<MotionUtility, string>>;
type PresenceUtility = keyof typeof PRESENCE_CLASSES;

const isPresence = (name: MotionUtility): name is PresenceUtility => name in PRESENCE_CLASSES;

const presence = (utility: PresenceUtility, note: string): Demo => ({
  kind: 'presence',
  classes: PRESENCE_CLASSES[utility],
  note,
});

/** One entry per utility, so a new utility fails the build until it has a demo. */
export const DEMOS: Readonly<Record<MotionUtility, Demo>> = {
  'motion-presence': presence(
    'motion-presence',
    'The enter and exit driver. Shown here with fade and zoom.',
  ),
  'motion-fade': presence('motion-fade', 'Opacity from --motion-fade-from.'),
  'motion-zoom': presence(
    'motion-zoom',
    'Scale from --motion-zoom-from, about the transform origin.',
  ),
  'motion-slide': presence(
    'motion-slide',
    'Moves by --motion-slide-distance, away from data-side.',
  ),
  'motion-slide-from-top': presence('motion-slide-from-top', 'A fixed direction: from above.'),
  'motion-slide-from-bottom': presence(
    'motion-slide-from-bottom',
    'A fixed direction: from below.',
  ),
  'motion-slide-from-left': presence('motion-slide-from-left', 'A fixed direction: from the left.'),
  'motion-slide-from-right': presence(
    'motion-slide-from-right',
    'A fixed direction: from the right.',
  ),
  'motion-slide-from-start': presence(
    'motion-slide-from-start',
    'From the reading start. Flips in right to left.',
  ),
  'motion-slide-from-end': presence(
    'motion-slide-from-end',
    'From the reading end. Flips in right to left.',
  ),
  'motion-blur': presence('motion-blur', 'Blur from --motion-blur-from. Composes with the others.'),
  'motion-effects': presence(
    'motion-effects',
    'Opacity and color on effects timing, with no spring. For backdrops and tooltips.',
  ),
  'motion-collapse': {
    kind: 'collapse',
    classes: 'motion-collapse',
    note: 'Height for accordion and collapsible panels.',
  },
  'motion-press': {
    kind: 'press',
    classes: 'motion-press',
    note: 'Scales down while pressed. Press and hold.',
  },
  'motion-indicator': {
    kind: 'indicator',
    classes: 'motion-indicator',
    note: 'The sliding indicator of tabs and segmented controls.',
  },
  'motion-stagger': {
    kind: 'stagger',
    classes: 'motion-stagger',
    note: 'Delays each child by --motion-stagger, up to --motion-stagger-max.',
  },
  'motion-enter': {
    kind: 'enter',
    classes: 'motion-enter',
    note: 'For animate.enter on elements Angular control flow adds.',
  },
  'motion-leave': {
    kind: 'leave',
    classes: 'motion-leave',
    note: 'For animate.leave on elements Angular control flow removes.',
  },
  'motion-morph': {
    kind: 'morph',
    classes: 'motion-morph',
    note: 'Size and shape: width, height, grid tracks and corners, with no overshoot.',
  },
  'motion-fold': {
    kind: 'fold',
    classes: 'motion-fold',
    note: 'Opens its one child while it has data-open. Closed, the child leaves the tab order.',
  },
  'motion-wipe': presence(
    'motion-wipe',
    'Uncovers an element from the reading start, up to --motion-wipe-amount.',
  ),
  'motion-draw': {
    kind: 'draw',
    classes: 'motion-draw',
    note: 'Draws an SVG path with pathLength="1", up to --motion-draw-amount.',
  },
  'motion-reveal': {
    kind: 'reveal',
    classes: 'motion-reveal',
    note: 'Fades and rises when data-reveal stops being pending. Always shown in print.',
  },
  'motion-swap': {
    kind: 'swap',
    classes: 'motion-swap',
    note: 'Cross-fades two states in one cell. The one with inert or data-swap="out" is hidden.',
  },
  'motion-swap-out': {
    kind: 'swap',
    classes: 'motion-swap-out',
    note: 'The hidden state of a swap, for a variant such as dark:motion-swap-out.',
  },
  'motion-shake': {
    kind: 'replay',
    classes: 'motion-shake',
    note: 'Shakes by --motion-shake-distance from where the element is. For a refused input.',
  },
  'motion-pop': {
    kind: 'replay',
    classes: 'motion-pop',
    note: 'Grows from --motion-pop-from. For a mark that has just been set.',
  },
  'motion-pulse': {
    kind: 'loop',
    classes: 'motion-pulse',
    note: 'A loop of opacity. Stops under reduced motion.',
  },
  'motion-spin': {
    kind: 'loop',
    classes: 'motion-spin',
    note: 'A spinner. It also turns under reduced motion, and stops at a speed of 0.',
  },
  'motion-marquee': {
    kind: 'marquee',
    classes: 'motion-marquee',
    note: 'Moves a track that holds its content twice. Stops under reduced motion.',
  },
  'motion-roll': {
    kind: 'roll',
    classes: 'motion-roll',
    note: 'Rolls a column of --motion-roll-count rows to --motion-roll-index.',
  },
  'motion-follow': {
    kind: 'follow',
    classes: 'motion-follow',
    note: 'Places an element at --motion-x, --motion-y and --motion-rotate. At once while dragging.',
  },
};

const isUtility = (name: string): name is MotionUtility => name in motionUtilities;

@Component({
  selector: 'docs-motion-demo',
  imports: [
    Accordion,
    AccordionHeader,
    AccordionItem,
    AccordionPanel,
    AccordionTrigger,
    Button,
    Field,
    FieldLabel,
    Input,
    SegmentedControl,
    SegmentedControlIndicator,
    SegmentedControlItem,
  ],
  host: { class: 'block' },
  template: `
    <article
      class="grid h-full content-start gap-3 rounded-xl border bg-card p-4 text-card-foreground"
      [attr.aria-labelledby]="headingId()"
    >
      <div class="flex min-h-7 items-center justify-between gap-2">
        <h3 class="font-mono text-sm font-medium" [id]="headingId()">{{ utility() }}</h3>
        <div class="flex gap-1">
          @switch (demo().kind) {
            @case ('presence') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="enter()"
                [attr.aria-label]="'Play enter, ' + utility()"
              >
                Enter
              </button>
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="exit()"
                [attr.aria-label]="'Play exit, ' + utility()"
              >
                Exit
              </button>
            }
            @case ('collapse') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="toggleOpen()"
                [attr.aria-label]="'Toggle, ' + utility()"
              >
                Toggle
              </button>
            }
            @case ('indicator') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="next()"
                [attr.aria-label]="'Move indicator, ' + utility()"
              >
                Next
              </button>
            }
            @case ('leave') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="shown.set(!shown())"
                [attr.aria-label]="(shown() ? 'Remove, ' : 'Add, ') + utility()"
              >
                {{ shown() ? 'Remove' : 'Add' }}
              </button>
            }
            @case ('press') {}
            @case ('roll') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="digit.set((digit() + 3) % 10)"
                [attr.aria-label]="'Next digit, ' + utility()"
              >
                Next
              </button>
            }
            @case ('morph') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="on.set(!on())"
                [attr.aria-label]="'Toggle, ' + utility()"
              >
                Toggle
              </button>
            }
            @case ('fold') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="on.set(!on())"
                [attr.aria-label]="'Toggle, ' + utility()"
              >
                Toggle
              </button>
            }
            @case ('draw') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="on.set(!on())"
                [attr.aria-label]="'Toggle, ' + utility()"
              >
                Toggle
              </button>
            }
            @case ('reveal') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="on.set(!on())"
                [attr.aria-label]="'Toggle, ' + utility()"
              >
                Toggle
              </button>
            }
            @case ('swap') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="on.set(!on())"
                [attr.aria-label]="'Toggle, ' + utility()"
              >
                Toggle
              </button>
            }
            @case ('follow') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="on.set(!on())"
                [attr.aria-label]="'Toggle, ' + utility()"
              >
                Toggle
              </button>
            }
            @case ('loop') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="on.set(!on())"
                [attr.aria-label]="(on() ? 'Play, ' : 'Pause, ') + utility()"
              >
                {{ on() ? 'Play' : 'Pause' }}
              </button>
            }
            @case ('marquee') {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="on.set(!on())"
                [attr.aria-label]="(on() ? 'Play, ' : 'Pause, ') + utility()"
              >
                {{ on() ? 'Play' : 'Pause' }}
              </button>
            }
            @default {
              <button
                t0Button
                size="xs"
                variant="outline"
                type="button"
                (click)="replay()"
                [attr.aria-label]="'Replay, ' + utility()"
              >
                Replay
              </button>
            }
          }
        </div>
      </div>
      <p class="text-xs text-muted-foreground">{{ demo().note }}</p>

      <div class="grid h-28 place-items-center overflow-hidden rounded-lg bg-muted/50 px-3">
        @switch (demo().kind) {
          @case ('presence') {
            <div #target [class]="targetClasses()" [style]="style()"></div>
          }
          @case ('collapse') {
            <div
              t0Accordion
              class="w-full self-start"
              [value]="open() ? ['panel'] : []"
              (valueChange)="open.set($any($event).length > 0)"
            >
              <div t0AccordionItem value="panel">
                <h4 t0AccordionHeader><button t0AccordionTrigger>Details</button></h4>
                <div t0AccordionPanel [style]="style()" class="text-xs text-muted-foreground">
                  The panel's height animates from zero to its content.
                </div>
              </div>
            </div>
          }
          @case ('press') {
            <button t0Button type="button" [style]="style()">Press and hold</button>
          }
          @case ('indicator') {
            <div
              uiSegmentedControl
              aria-label="Indicator demo"
              [value]="item()"
              (valueChange)="item.set($event ?? 'one')"
              class="relative isolate inline-flex h-8 rounded-lg bg-muted p-[3px]"
            >
              <span
                uiSegmentedControlIndicator
                class="motion-indicator -z-10 rounded-md bg-background shadow-sm dark:bg-input/60"
                [style]="style()"
              ></span>
              @for (value of items; track value) {
                <button
                  uiSegmentedControlItem
                  type="button"
                  [value]="value"
                  class="rounded-md px-3 text-sm font-medium text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-checked:text-foreground"
                >
                  {{ value }}
                </button>
              }
            </div>
          }
          @case ('stagger') {
            @for (run of [generation()]; track run) {
              <ul class="motion-stagger flex gap-2" [style]="style()" aria-hidden="true">
                @for (n of [1, 2, 3, 4, 5]; track n) {
                  <li
                    class="motion-enter motion-slide-from-bottom size-8 rounded-md bg-primary"
                    style="--motion-slide-distance: 12px"
                  ></li>
                }
              </ul>
            }
          }
          @case ('enter') {
            @for (run of [generation()]; track run) {
              <div
                animate.enter="motion-enter"
                class="size-12 rounded-lg bg-primary"
                [style]="style()"
              ></div>
            }
          }
          @case ('leave') {
            @if (shown()) {
              <div
                animate.enter="motion-enter"
                animate.leave="motion-leave"
                class="size-12 rounded-lg bg-primary"
                [style]="style()"
              ></div>
            }
          }
          @case ('morph') {
            <div
              class="motion-morph bg-primary"
              [class]="on() ? 'h-20 w-40 rounded-2xl' : 'size-12 rounded-lg'"
              [style]="style()"
            ></div>
          }
          @case ('fold') {
            <div class="w-full self-start pt-3 text-xs text-muted-foreground">
              <div class="motion-fold" [attr.data-open]="on() ? '' : null" [style]="style()">
                <div>
                  The row grows from nothing to its content.
                  <a href="/motion#playground" class="underline">A link inside</a>
                </div>
              </div>
            </div>
          }
          @case ('draw') {
            <svg viewBox="0 0 160 48" class="h-12 w-40 text-primary" aria-hidden="true">
              <path
                class="motion-draw"
                pathLength="1"
                d="M4 40 L36 18 L68 30 L100 10 L156 22"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"
                [attr.data-reveal]="on() ? 'pending' : null"
                [style]="style()"
              />
            </svg>
          }
          @case ('reveal') {
            <div
              class="motion-reveal size-12 rounded-lg bg-primary"
              [attr.data-reveal]="on() ? 'pending' : 'shown'"
              [style]="style()"
            ></div>
          }
          @case ('swap') {
            @if (utility() === 'motion-swap') {
              <span class="motion-swap text-sm font-medium" [style]="style()">
                <span [attr.data-swap]="on() ? 'out' : null">Copy</span>
                <span [attr.data-swap]="on() ? null : 'out'">Copied</span>
              </span>
            } @else {
              <span class="motion-swap text-sm font-medium">
                <span [class.motion-swap-out]="on()" [style]="style()">Copy</span>
                <span [class.motion-swap-out]="!on()" [style]="style()">Copied</span>
              </span>
            }
          }
          @case ('replay') {
            @for (run of [generation()]; track run) {
              <div
                class="size-12 rounded-lg bg-primary"
                [class.motion-shake]="utility() === 'motion-shake'"
                [class.motion-pop]="utility() === 'motion-pop'"
                [style]="style()"
              ></div>
            }
          }
          @case ('loop') {
            <div
              class="size-8 rounded-full border-4 border-primary border-t-transparent"
              [class.motion-pulse]="utility() === 'motion-pulse'"
              [class.motion-spin]="utility() === 'motion-spin'"
              [attr.data-paused]="on() ? '' : null"
              [style]="style()"
            ></div>
          }
          @case ('marquee') {
            <div class="w-full overflow-hidden">
              <div
                class="motion-marquee flex w-max [--motion-duration:8s]"
                [attr.data-paused]="on() ? '' : null"
                [style]="style()"
                aria-hidden="true"
              >
                @for (copy of [1, 2]; track copy) {
                  <div class="flex gap-3 pe-3">
                    @for (n of [1, 2, 3, 4, 5, 6, 7, 8]; track n) {
                      <span class="size-8 rounded-md bg-primary"></span>
                    }
                  </div>
                }
              </div>
            </div>
          }
          @case ('roll') {
            <div class="h-10 overflow-hidden font-mono text-4xl leading-10" aria-hidden="true">
              <div class="motion-roll" [style.--motion-roll-index]="digit()" [style]="style()">
                @for (n of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; track n) {
                  <div>{{ n }}</div>
                }
              </div>
            </div>
          }
          @case ('follow') {
            <div
              class="motion-follow size-12 rounded-lg bg-primary"
              [style.--motion-x]="on() ? '4rem' : null"
              [style.--motion-rotate]="on() ? '12deg' : null"
              [style]="style()"
            ></div>
          }
        }
      </div>

      @if (knobs().length > 0) {
        <div t0Accordion class="-mb-2">
          <div t0AccordionItem value="variables">
            <h4 t0AccordionHeader>
              <button t0AccordionTrigger class="text-xs">Variables ({{ knobs().length }})</button>
            </h4>
            <div t0AccordionPanel>
              <div class="grid gap-2 pt-1">
                @for (knob of knobs(); track knob) {
                  <div uiField class="grid grid-cols-[minmax(0,1fr)_7rem] items-center gap-2">
                    <label
                      uiFieldLabel
                      class="truncate font-mono text-[0.7rem] text-muted-foreground"
                      [title]="knob"
                      >{{ knob }}</label
                    >
                    <input
                      uiInput
                      class="h-7 min-w-0 rounded-md border border-input bg-transparent px-2 font-mono text-xs outline-none placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
                      placeholder="token"
                      [value]="values()[knob] ?? ''"
                      (input)="setKnob(knob, $any($event.target).value)"
                    />
                  </div>
                }
              </div>
            </div>
          </div>
        </div>
      }
    </article>
  `,
})
export class MotionDemo {
  readonly utility = input.required<MotionUtility>();
  protected readonly demo = computed(() => DEMOS[this.utility()]);
  protected readonly headingId = computed(() => `demo-${this.utility()}`);
  protected readonly targetClasses = computed(() => {
    const utility = this.utility();
    return cn(isPresence(utility) && PRESENCE_CLASSES[utility], 'size-12 rounded-lg bg-primary');
  });
  /** Every per-instance variable the utilities on the demo element read. */
  protected readonly knobs = computed(() => [
    ...new Set(
      this.demo()
        .classes.split(' ')
        .filter(isUtility)
        .flatMap((name) => motionUtilities[name].knobs),
    ),
  ]);
  protected readonly values = signal<Record<string, string>>({});
  protected readonly style = computed(() =>
    Object.fromEntries(Object.entries(this.values()).filter(([, v]) => v.trim() !== '')),
  );

  protected readonly open = signal(false);
  protected readonly shown = signal(true);
  /** The second state of the demos that toggle, and whether a loop is paused. */
  protected readonly on = signal(false);
  protected readonly digit = signal(3);
  protected readonly generation = signal(0);
  protected readonly items = ['one', 'two', 'three'];
  protected readonly item = signal('one');
  private readonly target = viewChild<ElementRef<HTMLElement>>('target');

  protected setKnob(knob: string, value: string): void {
    this.values.update((v) => ({ ...v, [knob]: value }));
  }

  // ui-sdk sets these attributes on the parts it mounts. The playground sets them by hand to replay.
  protected enter(): void {
    const el = this.target()?.nativeElement;
    if (!el) return;
    el.setAttribute('data-instant', '');
    el.removeAttribute('data-ending-style');
    el.setAttribute('data-starting-style', '');
    el.getBoundingClientRect();
    el.removeAttribute('data-instant');
    el.getBoundingClientRect();
    el.removeAttribute('data-starting-style');
  }

  protected exit(): void {
    this.target()?.nativeElement.setAttribute('data-ending-style', '');
  }

  protected toggleOpen(): void {
    this.open.update((o) => !o);
  }

  protected next(): void {
    this.item.update((v) => this.items[(this.items.indexOf(v) + 1) % this.items.length]);
  }

  protected replay(): void {
    this.generation.update((g) => g + 1);
  }
}
