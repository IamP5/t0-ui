// K3 for countdown.
//
// Property: for every combination of variant, time, segments and user class, the Countdown renders as
// a timer with its name, its variant, its end and its classes. Each segment has its unit, the classes
// of the variant and the user class on top, a number once the time is known and dashes before.
// Harm: a timer with no name, a stack of numbers in the middle of a sentence, or a number that is
// made up before the time is known.
//
// There is no K4: no part takes a press or a key. What the segments say as time passes is in
// countdown.spec.ts, and the roll of the digits in verification/motion/countdown.test.ts.
// Not an axis: `locale`, `digits`, `announce` and `now`, which countdown.spec.ts tries.
import { override } from '@/lib/utils';
import { attrs, forkPart, swap, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Countdown, CountdownSegment, type CountdownVariant } from './countdown';

const ROOT: Readonly<Record<CountdownVariant, string>> = {
  default: 'group/countdown flex items-start gap-4 text-3xl leading-none',
  inline: 'group/countdown inline-flex items-baseline gap-1.5',
};
const SEGMENT: Readonly<Record<CountdownVariant, string>> = {
  default: 'flex flex-col items-center gap-[0.3em]',
  inline: 'inline-flex items-baseline',
};
const VALUE = 'font-heading font-semibold';
const LABEL: Readonly<Record<CountdownVariant, string>> = {
  default: 'text-xs font-normal text-muted-foreground',
  inline: 'font-normal text-muted-foreground',
};

const axes = {
  variant: [undefined, ...allOf<CountdownVariant>()(['default', 'inline'])],
  time: ['ahead', 'past', 'none'],
  units: ['days', 'days hours minutes seconds'],
  rootClass: [undefined, 'gap-8 text-5xl'],
  segmentClass: [undefined, 'gap-3'],
} as const;
type Inputs = Combination<typeof axes>;
const TIMES = { ahead: '2999-01-01T00:00:00Z', past: '2000-01-01T00:00:00Z', none: 'soon' } as const;
const template = ({ variant, time, units, rootClass, segmentClass }: Inputs) =>
  `<div t0Countdown aria-label="Launch" ${attrs({ variant, to: TIMES[time], class: rootClass })}>
     ${units.split(' ').map((unit) => `<span t0CountdownSegment ${attrs({ unit, class: segmentClass })}></span>`).join('')}
   </div>`;
const parts = ({ variant = 'default', time, units, rootClass, segmentClass }: Inputs): PartContract[] => [
  {
    part: 'Countdown',
    selector: '[data-slot="countdown"]',
    role: 'timer',
    name: 'Launch',
    attributes: { 'data-variant': variant, 'data-complete': time === 'past' ? '' : null, 'aria-live': null },
    classes: override(ROOT[variant], rootClass).split(' '),
    absent: rootClass ? ['gap-4', 'gap-1.5', 'text-3xl'] : [],
  },
  ...units.split(' ').flatMap((unit): PartContract[] => {
    const own = `[data-slot="countdown-segment"][data-unit="${unit}"]`;
    return [
      { part: 'CountdownSegment', selector: own, classes: override(SEGMENT[variant], segmentClass).split(' '), absent: segmentClass ? ['gap-[0.3em]'] : [] },
      { part: 'CountdownSegment value', selector: `${own} > [data-slot="countdown-value"]`, classes: VALUE.split(' ') },
      { part: 'CountdownSegment number', selector: `${own} [data-slot="animated-counter"]`, count: time === 'none' ? 0 : 1 },
      { part: 'CountdownSegment dashes', selector: `${own} [data-slot="countdown-value"] > [aria-hidden="true"]`, count: time === 'none' ? 1 : 0 },
      { part: 'CountdownSegment label', selector: `${own} > [data-slot="countdown-label"]`, classes: LABEL[variant].split(' ') },
      ...(variant === 'default'
        ? [
            { part: 'CountdownSegment name', selector: `${own} > [data-slot="countdown-label"] > span`, classes: 'inline-grid justify-items-center *:[grid-area:1/1]'.split(' ') },
            { part: 'CountdownSegment room', selector: `${own} [data-name="${unit}"]`, classes: ['invisible', 'before:content-[attr(data-name)]'], attributes: { 'aria-hidden': 'true' } },
          ]
        : []),
    ];
  }),
];

const imports = [Countdown, CountdownSegment];
const rule = { component: 'countdown', axes, template, parts };

describe('Countdown rules', () => {
  it('K3: holds its contract for every combination of variant, time, segments and user class', async ({ task }) => {
    holds(task, await checkVariants({ ...rule, imports }));
  });

  it('catches a broken role: a Countdown that is no timer', async ({ task }) => {
    const Broken = forkPart(Countdown, withHost('role', undefined));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, Countdown, Broken) }), /Countdown \[.*does not have the role timer/);
  });

  it('catches a broken end: a Countdown that does not say it is over', async ({ task }) => {
    const Broken = forkPart(Countdown, withHost('[attr.data-complete]', undefined));
    catches(task, await checkVariants({ ...rule, imports: swap(imports, Countdown, Broken) }), /time=past.*data-complete is null, expected ""/);
  });

  it('catches a broken start: a segment that shows no dashes while the time is not known', async ({ task }) => {
    const Broken = forkPart(
      CountdownSegment,
      withTemplate((source) => source.replace('} @else {\n        <span aria-hidden="true"', '} @else {\n        <span')),
    );
    catches(task, await checkVariants({ ...rule, imports: swap(imports, CountdownSegment, Broken) }), /dashes \[.*time=none.*0 elements match/);
  });
});
