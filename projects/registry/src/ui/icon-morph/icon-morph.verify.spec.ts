// K3 for icon-morph.
//
// Property: for every pair, state and user class, the icon is hidden from assistive technology, has
// the attributes by which a style sizes and colors an icon, and has its classes. Each of its lines
// has the path of the first state, and in the second state the move, the turn, the trim and the
// opacity that make the other sign. Each line has the class that moves it and the one that puts the
// center of its turn in its middle.
// Harm when it breaks: a menu button that shows a cross while the menu is closed, a line that turns
// around the corner of the icon and leaves it, or a screen reader that reads an image with no name.
//
// K1 does not apply: the icon draws no text. K4 does not apply: it takes no key and no press.
// verification/motion/icon-morph.test.ts covers the motion, and that the lines meet in both states.
import { override } from '@/lib/utils';
import { attrs, forkPart, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { IconMorph, type IconMorphPair } from './icon-morph';

/** The path of each line, its move, turn and opacity in the second state, and the point it turns around and its dash with the offset in each state. */
type Line = readonly [d: string, translate: string, rotate: string, opacity: string, origin?: string, dash?: readonly [string, string, string]];
const LINES: Readonly<Record<IconMorphPair, readonly Line[]>> = {
  'menu-close': [
    ['M4 5h16', '0px 7px', '45deg', ''],
    ['M4 12h16', '', '', '0'],
    ['M4 19h16', '0px -7px', '-45deg', ''],
  ],
  'plus-minus': [
    ['M5 12h14', '', '', ''],
    ['M12 5v14', '', '90deg', ''],
  ],
  'plus-close': [
    ['M5 12h14', '', '45deg', ''],
    ['M12 5v14', '', '45deg', ''],
  ],
  'play-pause': [
    ['M6.5 4.5v15', '2px', '', ''],
    ['M19.5 12l-13-7.5', '-4px', '60deg', '', '100% 100%', ['15', '0', '7.5']],
    ['M19.5 12l-13 7.5', '-4px', '-60deg', '', '100% 0%', ['15', '0', '7.5']],
  ],
  'chevron-down-up': [
    ['M6 9l6 6', '', '-90deg', ''],
    ['M18 9l-6 6', '', '90deg', ''],
  ],
  'arrow-right-check': [
    ['M5 12h14', '', '', '0', '', ['14', '0', '14']],
    ['M19 12l-9.9-9.9', '-9.5px 5px', '90deg', '', '100% 100%', ['14', '4.1', '0']],
    ['M19 12l-7 7', '-9.5px 5px', '90deg', '', '100% 0%', ['10', '0', '2.9']],
  ],
};

const axes = {
  pair: allOf<IconMorphPair>()(['menu-close', 'plus-minus', 'plus-close', 'play-pause', 'chevron-down-up', 'arrow-right-check']),
  state: [undefined, false, true],
  userClass: [undefined, 'size-10 shrink'],
} as const;
type Inputs = Combination<typeof axes>;

// Another spec of the suite can leave an <svg> on the page, so the contract looks inside this element alone.
const template = ({ pair, state, userClass }: Inputs) => `<span data-morph><svg t0IconMorph ${attrs({ pair, state, class: userClass })} /></span>`;
const ICON = '[data-morph] > svg';

/** The declarations a line must have, in the order of the template. */
const styleOf = ([, translate, rotate, opacity, origin, dash]: Line, second = false) =>
  Object.entries({
    'transform-origin': origin,
    translate: second && translate,
    rotate: second && rotate,
    'stroke-dashoffset': dash?.[second ? 2 : 1],
    opacity: second && opacity,
  })
    .filter(([, value]) => value)
    .map(([name, value]) => `${name}: ${value};`)
    .join(' ') || null;

const parts = ({ pair, state, userClass }: Inputs): PartContract[] => [
  {
    part: 'IconMorph',
    selector: ICON,
    slot: 'icon-morph',
    attributes: {
      'aria-hidden': 'true',
      'data-pair': pair,
      'data-state': state ? 'second' : 'first',
      width: '24',
      height: '24',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
    },
    classes: override('shrink-0', userClass).split(' '),
    absent: userClass ? ['shrink-0'] : [],
  },
  { part: 'IconMorph', selector: `${ICON} > path`, count: LINES[pair].length, classes: [] },
  ...LINES[pair].map((line, index): PartContract => ({
    part: 'IconMorph',
    selector: `${ICON} > path:nth-child(${index + 1})`,
    attributes: { d: line[0], 'stroke-dasharray': line[5]?.[0] ?? null, style: styleOf(line, state) },
    classes: ['motion-morph', 'origin-center', '[transform-box:fill-box]'],
  })),
];
const check = (part: unknown) => checkVariants({ component: 'icon-morph', axes, imports: [part], template, parts });

describe('IconMorph rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check(IconMorph));
  });

  it('catches a broken icon: one a screen reader reads', async ({ task }) => {
    const Broken = forkPart(IconMorph, withHost('aria-hidden', undefined));
    catches(task, await check(Broken), /IconMorph \[pair=menu-close, .*aria-hidden is null, expected "true"/);
  });

  it('catches a broken icon: one whose lines move and do not turn', async ({ task }) => {
    const Broken = forkPart(IconMorph, withTemplate((template) => template.replace('[style.rotate]', '[attr.data-rotate]')));
    catches(task, await check(Broken), /IconMorph \[pair=menu-close, state=true, .*rotate: 45deg/);
  });

  it('catches a broken icon: one whose lines turn around the corner of the icon', async ({ task }) => {
    const Broken = forkPart(IconMorph, withTemplate((template) => template.replace('[transform-box:fill-box]', '')));
    catches(task, await check(Broken), /IconMorph \[.*lacks the class \[transform-box:fill-box\]/);
  });
});
