import { NgTemplateOutlet } from '@angular/common';
import { Component, ElementRef, TemplateRef, computed, contentChild, inject, input, linkedSignal, signal } from '@angular/core';
import { LucideStar } from '@lucide/angular';
import { Rating as RatingPrimitive, RatingItem as RatingItemPrimitive } from '@ui-sdk/angular/rating';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

export const ratingVariants = cva(
  // The margin takes back the padding of the first and the last star, so the row lines up with a label above it.
  'group/rating -mx-1 inline-flex w-fit items-center text-primary data-disabled:opacity-50',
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

// Trade-off: the ui-sdk item is a component, which Angular cannot compose as a host directive. The
// rating draws its items itself, so no extra element stands between the radio group and a star.
@Component({
  selector: '[t0Rating]',
  exportAs: 't0Rating',
  imports: [LucideStar, NgTemplateOutlet, RatingItemPrimitive],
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
          [style.--motion-index]="popping().get(item)"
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
  `,
})
export class Rating {
  readonly size = input<RatingSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(RatingPrimitive).state;
  /** The stars, from 1. */
  readonly items = inject(RatingPrimitive).items;

  /** An `<ng-template>` in the rating replaces the star. It is drawn twice, once empty and once full. */
  protected readonly icon = contentChild(TemplateRef);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly touch = inject(FormTouch).touch;

  /** The score the stars show, which follows the pointer, and the one they showed before it. */
  private readonly sweep = linkedSignal<number, { readonly from: number; readonly to: number }>({
    source: () => this.state().highlighted ?? this.state().value ?? 0,
    computation: (to, previous) => ({ from: previous?.source ?? to, to }),
  });

  /** The stars a new score just filled, each with its place in the row of pops. */
  protected readonly popping = signal<ReadonlyMap<number, number>>(new Map());

  protected readonly classes = computed(() => override(ratingVariants({ size: this.size() }), this.userClass()));

  protected readonly itemClasses =
    'cn-rating-item motion-press p-1 [--motion-press-scale:0.9] has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-ring [&>[role=radio]]:outline-none';
  protected readonly emptyClasses = 'cn-rating-empty';
  protected readonly fillClasses =
    'motion-wipe [--motion-duration:var(--motion-duration-moderate)] [--motion-wipe-amount:var(--rating-fill)] [&_svg]:fill-current';

  constructor() {
    inject(RatingPrimitive).valueChange.subscribe((to) => {
      // The state still holds the old score here.
      const from = this.state().value ?? 0;
      const first = to !== null && to > from ? Math.floor(from) + 1 : Math.ceil(to ?? 0);
      this.popping.set(new Map(this.items().flatMap((item) => (item >= first && item <= Math.ceil(to ?? 0) ? [[item, item - first]] : []))));
    });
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
