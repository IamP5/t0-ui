import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, TemplateRef, computed, contentChild, effect, inject, input, linkedSignal, signal } from '@angular/core';
import { LucideStar } from '@lucide/angular';
import { Field as FieldPrimitive, FieldDescription as FieldDescriptionPrimitive } from '@ui-sdk/angular/field';
import { Rating as RatingPrimitive, RatingItem as RatingItemPrimitive, type RatingValueChange } from '@ui-sdk/angular/rating';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

export const ratingVariants = cva(
  // The margin takes back the padding of the first and the last star, so the row lines up with a label
  // above it. A field gives its control the full width. The row stays as wide as its stars, because the
  // preview ends where the pointer leaves the row.
  'group/rating -mx-1 inline-flex max-w-fit items-center text-primary data-disabled:opacity-50',
  {
    variants: {
      size: {
        default: 'cn-rating-size-default',
        sm: 'cn-rating-size-sm',
        lg: 'cn-rating-size-lg',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);

export type RatingVariants = VariantProps<typeof ratingVariants>;
export type RatingSize = NonNullable<RatingVariants['size']>;

/** How a star pops: after how many others, and the scale it starts from where that is not the usual one. */
interface Pop {
  readonly order: number;
  readonly from: number | undefined;
}

// Trade-off: the ui-sdk item is a component, which Angular cannot compose as a host directive. The
// rating draws its items itself, so no extra element stands between the radio group and a star.
@Component({
  selector: '[t0Rating]',
  exportAs: 't0Rating',
  imports: [FieldDescriptionPrimitive, LucideStar, NgTemplateOutlet, RatingItemPrimitive],
  hostDirectives: [
    {
      directive: RatingPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'max',
        'step',
        'deselectable',
        'disabled',
        'readOnly',
        'required',
        'name',
        'form',
        'loop',
        'previewOnHover',
        'getValueLabel',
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
    '(focusout)': 'touchWhenFocusLeaves($event)',
  },
  template: `
    <ng-template #star><svg lucideStar /></ng-template>
    @for (item of items(); track item) {
      <span uiRatingItem [index]="item" [class]="itemClasses">
        <span
          aria-hidden="true"
          class="grid *:col-start-1 *:row-start-1"
          [class.motion-pop]="popping().has(item)"
          [style.--motion-index]="popping().get(item)?.order"
          [style.--motion-pop-from]="popping().get(item)?.from"
          (animationend)="stopPop(item)"
        >
          <span [class]="emptyClasses">
            <ng-container [ngTemplateOutlet]="icon() ?? star" [ngTemplateOutletContext]="{ $implicit: item }" />
          </span>
          <span [class]="fillClasses" [style.--motion-index]="order(item)">
            <ng-container [ngTemplateOutlet]="icon() ?? star" [ngTemplateOutletContext]="{ $implicit: item }" />
          </span>
        </span>
      </span>
    }
    @if (scoreInField(); as score) {
      <span uiFieldDescription hidden>{{ score }}</span>
    }
  `,
})
export class Rating {
  readonly size = input<RatingSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly rating = inject(RatingPrimitive);
  readonly state = this.rating.state;
  /** The stars, from 1. */
  readonly items = this.rating.items;

  /** An `<ng-template>` in the rating replaces the star. It is drawn twice, once empty and once full. */
  protected readonly icon = contentChild(TemplateRef);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly touch = inject(FormTouch).touch;

  private readonly inField = !!inject(FieldPrimitive, { optional: true });
  /**
   * A field names the rating by its label alone, and an image has no value to read beside its name. So a
   * read-only rating describes itself with the score there, in the words ui-sdk has for it.
   */
  protected readonly scoreInField = computed(() => {
    const { readOnly, value } = this.state();
    if (!this.inField || !readOnly) return undefined;
    const score = value ?? 0;
    return this.rating.getValueLabel()?.(score, this.items().length) ?? (score === 1 ? '1 star' : `${score} stars`);
  });

  /** The score the stars show, which follows the pointer. */
  private readonly shown = computed(() => this.state().highlighted ?? this.state().value ?? 0);
  /** That score, and the one the stars showed before it. */
  private readonly sweep = linkedSignal<number, { readonly from: number; readonly to: number }>({
    source: () => this.shown(),
    computation: (to, previous) => ({ from: previous?.source ?? to, to }),
  });

  /** The stars that pop for a new score. */
  protected readonly popping = signal<ReadonlyMap<number, Pop>>(new Map());

  protected readonly classes = computed(() => override(ratingVariants({ size: this.size() }), this.userClass()));

  protected readonly itemClasses =
    'cn-rating-item motion-press p-1 [--motion-press-scale:0.9] has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-ring [&>[role=radio]]:outline-none';
  protected readonly emptyClasses = 'cn-rating-empty';
  protected readonly fillClasses =
    'motion-wipe [--motion-duration:var(--motion-duration-moderate)] [--motion-wipe-amount:var(--rating-fill)] [&_svg]:fill-current';

  constructor() {
    let reason: RatingValueChange['reason'];
    this.rating.beforeValueChange.subscribe((change) => (reason = change.reason));
    // The state still holds the old score when the rating says that it changes. The stars pop once it
    // holds the new one, which an app that binds the score can refuse. A form that is reset picks nothing.
    let picked: { readonly score: number; readonly shown: number } | undefined;
    this.rating.valueChange.subscribe((score) => {
      picked = score === null || reason === 'reset' || reason === 'restore' ? undefined : { score, shown: this.shown() };
    });
    effect(() => {
      const { value } = this.state();
      if (picked && picked.score === value) this.pop(value, picked.shown);
      picked = undefined;
    });
  }

  /** Pops the stars that a pick fills, one after the other. Where the pointer had them full, the picked one alone grows. */
  private pop(score: number, shown: number) {
    const last = Math.ceil(score);
    const first = score > shown ? Math.floor(shown) + 1 : last;
    const from = score > shown ? undefined : 1.2;
    this.popping.set(new Map(this.items().slice(first - 1, last).map((item) => [item, { order: item - first, from }])));
  }

  /** Where a star is in the wave that goes from the old score to the new one. */
  protected order(item: number): number {
    const { from, to } = this.sweep();
    return Math.max(0, to > from ? item - 1 - Math.floor(from) : Math.ceil(from) - item);
  }

  protected stopPop(item: number) {
    this.popping.update((popping) => new Map([...popping].filter(([other]) => other !== item)));
  }

  // The rating itself never has focus, so FormTouch's blur never fires on it. The field is
  // touched when focus leaves the rating, not when it moves from one star to the next.
  protected touchWhenFocusLeaves(event: FocusEvent) {
    if (!(event.relatedTarget instanceof Node && this.host.contains(event.relatedTarget))) this.touch.emit();
  }
}
