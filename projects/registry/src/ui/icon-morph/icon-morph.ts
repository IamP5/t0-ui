import { Component, booleanAttribute, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

/** A line on the 24 by 24 grid, and how far it goes in the second state. */
interface Stroke {
  /** The line in the first state. */
  readonly d: string;
  /** How far it moves. A px is one unit of the grid, at every size of the icon. */
  readonly translate?: string;
  /** How far it turns. */
  readonly rotate?: string;
  /** The point it turns around, in the box of the line. Its middle, if there is none. */
  readonly origin?: string;
  /** The length of the line, and how much of its end is not drawn in the first state and in the second. */
  readonly trim?: readonly [length: number, first: number, second: number];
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
  // A triangle with three equal sides. The two at the tip open around it and each become half of the second bar.
  'play-pause': [
    { d: 'M6.5 4.5v15', translate: '2px' },
    { d: 'M19.5 12l-13-7.5', translate: '-4px', rotate: '60deg', origin: '100% 100%', trim: [15, 0, 7.5] },
    { d: 'M19.5 12l-13 7.5', translate: '-4px', rotate: '-60deg', origin: '100% 0%', trim: [15, 0, 7.5] },
  ],
  'chevron-down-up': [
    { d: 'M6 9l6 6', rotate: '-90deg' },
    { d: 'M18 9l-6 6', rotate: '90deg' },
  ],
  // The head turns around its tip into the check, whose long leg is longer than the head. The shaft goes back
  // in front of it.
  'arrow-right-check': [
    { d: 'M5 12h14', trim: [14, 0, 14], hidden: true },
    { d: 'M19 12l-9.9-9.9', translate: '-9.5px 5px', rotate: '90deg', origin: '100% 100%', trim: [14, 4.1, 0] },
    { d: 'M19 12l-7 7', translate: '-9.5px 5px', rotate: '90deg', origin: '100% 0%', trim: [10, 0, 2.9] },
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
        [attr.stroke-dasharray]="stroke.trim?.[0]"
        [style.transform-origin]="stroke.origin"
        [style.translate]="state() ? stroke.translate : null"
        [style.rotate]="state() ? stroke.rotate : null"
        [style.stroke-dashoffset]="stroke.trim?.[state() ? 2 : 1]"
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
