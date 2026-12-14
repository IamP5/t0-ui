// K3 for animated-counter.
//
// Property: for every combination of value, format, `start` and user class, the counter renders with
// its data-slot and its classes, one text with the formatted number that a screen reader reads, and
// beside it a copy hidden from the screen reader with one piece per character, in which each digit is
// a wheel that stands at its row and has the row written.
// Harm when it breaks: a screen reader that reads the digits 0 to 9 for each place, a wheel that shows
// an empty window or a wrong digit, or a price without its currency.
//
// K4 does not apply: the counter takes no key and no press. animated-counter.spec.ts covers what a
// change of the value does, and verification/motion/animated-counter.test.ts the motion.
import { override } from '@/lib/utils';
import { attrs, forkPart, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { AnimatedCounter } from './animated-counter';

const FORMATS: Readonly<Record<string, string>> = {
  plain: '{}',
  currency: `{ style: 'currency', currency: 'USD' }`,
  percent: `{ style: 'percent', signDisplay: 'always' }`,
};
const TEXTS: Readonly<Record<string, readonly [string, string, string]>> = {
  plain: ['0', '1,204.5', '-7'],
  currency: ['$0.00', '$1,204.50', '-$7.00'],
  percent: ['+0%', '+120,450%', '-700%'],
};
const VALUES = [0, 1204.5, -7] as const;
const axes = {
  value: VALUES,
  format: ['plain', 'currency', 'percent'],
  start: [undefined, false],
  userClass: [undefined, 'block text-4xl'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ value, format, start, userClass }: Inputs) =>
  `<p t0AnimatedCounter [value]="${value}" [format]="${FORMATS[format]}" ${attrs({ start, class: userClass })}></p>`;

const SCREEN = '[t0AnimatedCounter] > [aria-hidden="true"]';
const parts = ({ value, format, userClass }: Inputs): PartContract[] => {
  const text = TEXTS[format]![VALUES.indexOf(value)]!;
  const digits = [...text].filter((char) => /\d/.test(char));
  const part = 'AnimatedCounter';
  return [
    {
      part,
      selector: '[t0AnimatedCounter]',
      slot: 'animated-counter',
      classes: override('relative inline-block tabular-nums', userClass).split(' '),
      absent: userClass ? ['inline-block'] : [],
    },
    { part, selector: '[t0AnimatedCounter] > .sr-only', attributes: { 'aria-hidden': null } },
    { part, selector: SCREEN, attributes: { dir: 'ltr' }, classes: 'inline-flex items-baseline whitespace-pre select-none'.split(' ') },
    {
      part,
      selector: `${SCREEN} > span`,
      count: text.length,
      attributes: { inert: null },
      classes:
        'motion-morph motion-fade -mx-[0.15em] grid shrink-0 grid-cols-[minmax(0,1fr)] overflow-x-clip px-[0.15em] data-ending-style:grid-cols-[minmax(0,0fr)] data-starting-style:grid-cols-[minmax(0,0fr)]'.split(' '),
    },
    ...(text.length > digits.length ? [{ part, selector: `${SCREEN} > span > :not(.relative)`, count: text.length - digits.length, classes: ['w-max'] }] : []),
    {
      part,
      selector: `${SCREEN} > span > .relative`,
      count: digits.length,
      classes:
        '-mx-[0.15em] -my-(--digit-room) w-max overflow-clip px-[0.15em] py-(--digit-room) [mask-image:linear-gradient(transparent,#000_0.1em,#000_calc(100%-0.1em),transparent)]'.split(' '),
    },
    { part, selector: `${SCREEN} > span > .relative > .invisible`, count: digits.length },
    {
      part,
      selector: `${SCREEN} > span > .relative > .motion-roll`,
      count: digits.length,
      classes: 'absolute inset-x-0 top-0 h-[calc(10*(1lh+2*var(--digit-room)))]'.split(' '),
      absent: ['starting:translate-y-0'],
    },
    {
      part,
      selector: `${SCREEN} .motion-roll > span`,
      count: digits.length,
      classes: 'absolute inset-x-0 text-center leading-[calc(1lh+2*var(--digit-room))]'.split(' '),
    },
  ];
};
const check = (list: readonly unknown[]) => checkVariants({ component: 'animated-counter', axes, imports: list, template, parts });

describe('AnimatedCounter rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check([AnimatedCounter]));
  });

  it('catches a broken counter: one whose wheels a screen reader reads', async ({ task }) => {
    const Broken = forkPart(AnimatedCounter, withTemplate((template) => template.replace('aria-hidden="true" ', '')));
    catches(task, await check([Broken]), /AnimatedCounter \[.*0 elements match/);
  });

  it('catches a broken counter: one with no text for a screen reader', async ({ task }) => {
    const Broken = forkPart(AnimatedCounter, withTemplate((template) => template.replace('<span class="sr-only">{{ text() }}</span>', '')));
    catches(task, await check([Broken]), /AnimatedCounter \[.*0 elements match/);
  });

  it('catches a broken counter: one whose window cuts nothing', async ({ task }) => {
    const Broken = forkPart(AnimatedCounter, withTemplate((template) => template.replace(' overflow-clip ', ' ')));
    catches(task, await check([Broken]), /AnimatedCounter \[.*overflow-clip/);
  });

  it('catches a broken counter: one with digits of unequal width', async ({ task }) => {
    const Broken = forkPart(AnimatedCounter, withHost('[class]', "'relative inline-block'"));
    catches(task, await check([Broken]), /AnimatedCounter \[.*tabular-nums/);
  });
});
