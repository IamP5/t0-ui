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

type DemoKind = 'presence' | 'collapse' | 'press' | 'indicator' | 'stagger' | 'enter' | 'leave';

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
