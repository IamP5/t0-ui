import { Component, booleanAttribute, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

/** A line on the 24 by 24 grid, and how far it goes in the second state. */
interface Stroke {
  /** The line in the first state. */
  readonly d: string;
  /** How far its middle moves. A px is one unit of the grid, at every size of the icon. */
  readonly translate?: string;
  /** How far it turns around its middle. */
  readonly rotate?: string;
  /** How much of its end it loses. Only for a line of at most 10 units. */
  readonly trim?: number;
  /** Whether it fades out. */
  readonly hidden?: boolean;
}

// The lines keep their length as they turn, so each mark is drawn with lines that fit both states.
const PAIRS = {
  'menu-close': [
    { d: 'M4 5h16', translate: '0px 7px', rotate: '45deg' },
    { d: 'M4 12h16', hidden: true },
    { d: 'M4 19h16', translate: '0px -7px', rotate: '-45deg' },
  ],
  'plus-minus': [{ d: 'M5 12h14' }, { d: 'M12 5v14', rotate: '90deg' }],
  'plus-close': [
    { d: 'M5 12h14', rotate: '45deg' },
    { d: 'M12 5v14', rotate: '45deg' },
  ],
  // A triangle with three equal sides. Two of them become the second bar.
  'play-pause': [
    { d: 'M6.5 4.5v15', translate: '2px' },
    { d: 'M6.5 4.5l13 7.5', translate: '2.5px 3.75px', rotate: '60deg' },
    { d: 'M6.5 19.5l13-7.5', translate: '2.5px -3.75px', rotate: '-60deg' },
  ],
  'chevron-down-up': [
    { d: 'M6 9l6 6', rotate: '-90deg' },
    { d: 'M18 9l-6 6', rotate: '90deg' },
  ],
  // The shaft and the lower half of the head become the long leg of the check, the upper half the short one.
  'arrow-right-check': [
    { d: 'M5 12h14', translate: '2.45px 0.05px', rotate: '-45deg' },
    { d: 'M12 19l7-7', translate: '-2.5px -2px' },
    { d: 'M19 12l-7-7', translate: '-9.5px 5px', trim: 2.9 },
  ],
} as const satisfies Readonly<Record<string, readonly Stroke[]>>;

/** The first state, then the second. */
export type IconMorphPair = keyof typeof PAIRS;

// Its attributes are those of a Lucide icon, so the styles size and color it as one.
@Component({
  selector: 'svg[t0IconMorph]',
  host: {
    'data-slot': 'icon-morph',
    xmlns: 'http://www.w3.org/2000/svg',
    width: '24',
    height: '24',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': '2',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
    '[attr.data-pair]': 'pair()',
    '[attr.data-state]': "state() ? 'second' : 'first'",
    '[class]': 'classes()',
  },
  template: `
    @for (stroke of strokes(); track stroke) {
      <svg:path
        class="motion-morph origin-center [transform-box:fill-box]"
        [attr.d]="stroke.d"
        [attr.stroke-dasharray]="stroke.trim ? 10 : null"
        [style.translate]="state() ? stroke.translate : null"
        [style.rotate]="state() ? stroke.rotate : null"
        [style.stroke-dashoffset]="state() ? stroke.trim : null"
        [style.opacity]="state() && stroke.hidden ? 0 : null"
      />
    }
  `,
})
export class IconMorph {
  readonly pair = input.required<IconMorphPair>();
  /** Whether it shows the second state. */
  readonly state = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly strokes = computed((): readonly Stroke[] => PAIRS[this.pair()]);
  protected readonly classes = computed(() => override('shrink-0', this.userClass()));
}
