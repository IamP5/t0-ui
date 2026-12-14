import { Component, ElementRef, afterRenderEffect, computed, inject, input } from '@angular/core';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { InView } from '@/lib/in-view';
import { TextSplit } from '@/lib/text';
import { override } from '@/lib/utils';

// The classes of one piece. `t0InView` writes `data-reveal` only on a host that starts below the
// screen: `pending`, then `shown`. So a headline that is on the screen at load has no animation, nor
// has one on the server, without a script, under reduced motion or at level none. A pending piece
// waits at the first frame of its entrance. Print draws it as it ends, and `!` is what wins over a
// running animation. Taking the animation away there would play it again after the print dialog.
// `--motion-stagger-max` alone would start every piece after the eleventh at once. So the delay is
// shared out: `--text-reveal-last` is the place of the last piece, and the steps get shorter to fit.
export const textRevealVariants = cva(
  'group-data-reveal/text-reveal:motion-enter motion-fade [--motion-duration:var(--motion-duration-slow)] [--motion-delay:calc(var(--motion-index)*min(var(--motion-stagger),var(--motion-stagger-max)/max(1,var(--text-reveal-last,1)))*var(--motion-movement))] group-data-[reveal=pending]/text-reveal:[animation-play-state:paused] print:opacity-100!',
  {
    variants: {
      variant: {
        rise: 'motion-slide [--motion-slide-distance:0.5em] print:transform-none!',
        fade: '',
        blur: 'motion-blur [--motion-blur-from:0.15em] print:filter-none!',
      },
    },
    defaultVariants: {
      variant: 'rise',
    },
  },
);

export type TextRevealVariants = VariantProps<typeof textRevealVariants>;
export type TextRevealVariant = NonNullable<TextRevealVariants['variant']>;

/**
 * Draws a short headline whose parts enter one after another when it scrolls into view:
 *
 * ```html
 * <h2 t0TextReveal text="Built to move"></h2>
 * ```
 *
 * It plays once. A headline that is on the screen when the page loads is shown as it is. A screen
 * reader reads the whole text once, whatever the parts are.
 */
@Component({
  selector: '[t0TextReveal]',
  exportAs: 't0TextReveal',
  imports: [TextSplit],
  hostDirectives: [{ directive: InView, inputs: ['margin'] }],
  host: {
    'data-slot': 'text-reveal',
    '[attr.data-variant]': 'variant()',
    '[class]': 'classes()',
  },
  template: `<span t0TextSplit [text]="text()" [by]="by()" [pieceClass]="pieceClasses()"></span>`,
})
export class TextReveal {
  readonly text = input.required<string>();
  /** What enters as one: a word, a character, or a line you ended with a newline. */
  readonly by = input<'word' | 'char' | 'line'>('word');
  /** `rise` fades and moves up, `fade` only fades, and `blur` fades and gets sharp. */
  readonly variant = input<TextRevealVariant>('rise');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly classes = computed(() => override('group/text-reveal', this.userClass()));
  protected readonly pieceClasses = computed(() => textRevealVariants({ variant: this.variant() }));

  constructor() {
    afterRenderEffect({
      write: () => {
        this.text();
        this.by();
        const last = [...this.#host.querySelectorAll<HTMLElement>('[style*="--motion-index"]')].at(-1);
        this.#host.style.setProperty('--text-reveal-last', last?.style.getPropertyValue('--motion-index') ?? '0');
      },
    });
  }

  /** Plays the entrance now, from the start, also for a headline that was on the screen at load. */
  replay(): void {
    this.#host.setAttribute('data-reveal', 'shown');
    for (const animation of this.#host.getAnimations?.({ subtree: true }) ?? []) {
      animation.currentTime = 0;
      animation.play();
    }
  }
}
