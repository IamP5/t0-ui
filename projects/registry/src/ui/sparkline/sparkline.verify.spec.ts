// K3 for sparkline.
//
// Property: for every combination of variant, label and user class, the sparkline is an image with
// its label or hidden from a screen reader, draws the paths of its variant in the color of the text,
// and waits for the screen in the element that wipes it in.
// Harm when it breaks: an image with no name in the middle of a sentence, a sparkline in another
// color than its text, or one that stays hidden.
//
// K4 does not apply: a sparkline takes no key and no press. sparkline.spec.ts covers the drawing of the
// data, and verification/motion/sparkline.test.ts the motion.
import { override } from '@/lib/utils';
import { attrs, forkPart, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Sparkline, type SparklineVariant } from './sparkline';

const axes = {
  variant: [undefined, ...allOf<SparklineVariant>()(['line', 'area', 'bars'])],
  label: [undefined, 'Going up'],
  userClass: [undefined, 'h-4 w-full text-chart-1'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ variant, label, userClass }: Inputs) => `<span t0Sparkline [data]="[1, 3, 2]" ${attrs({ variant, label, class: userClass })}></span>`;
const parts = ({ variant = 'line', label, userClass }: Inputs): PartContract[] => [
  {
    part: 'Sparkline',
    selector: '[t0Sparkline]',
    slot: 'sparkline',
    ...(label === undefined ? {} : { role: 'img', name: label }),
    attributes: { role: 'img', 'aria-label': label ?? null, 'aria-hidden': label === undefined ? 'true' : null, 'data-variant': variant },
    classes: override('inline-block h-8 w-24 shrink-0 align-middle', userClass).split(' '),
    absent: userClass ? ['h-8', 'w-24'] : [],
  },
  {
    part: 'Sparkline',
    selector: '[t0Sparkline] > [t0InView]',
    attributes: { dir: 'ltr', 'data-reveal': null },
    classes: ['motion-wipe', 'block', 'size-full', 'print:[clip-path:none]!'],
  },
  { part: 'Sparkline line', selector: 'path.stroke-current', count: variant === 'bars' ? 0 : 1, classes: ['fill-none', 'stroke-2'] },
  { part: 'Sparkline area', selector: 'path.fill-current.opacity-15', count: variant === 'area' ? 1 : 0 },
  { part: 'Sparkline bars', selector: 'path.fill-current:not(.opacity-15)', count: variant === 'bars' ? 1 : 0 },
];
const check = (imports: readonly unknown[]) => checkVariants({ component: 'sparkline', axes, imports, template, parts });

describe('Sparkline rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check([Sparkline]));
  });

  it('catches a broken label: a sparkline that a screen reader reads without a name', async ({ task }) => {
    const Broken = forkPart(Sparkline, withHost('[attr.aria-hidden]', undefined));
    catches(task, await check([Broken]), /aria-hidden is null, expected "true"/);
  });

  it('catches a broken variant: an area that draws no line', async ({ task }) => {
    const Broken = forkPart(Sparkline, withTemplate((template) => template.replace('stroke-current', '')));
    catches(task, await check([Broken]), /Sparkline line \[.*0 elements match/);
  });

  it('catches a broken class binding: a sparkline that does not take the size of a user class', async ({ task }) => {
    catches(task, await check([forkPart(Sparkline, withHost('[class]', undefined))]), /Sparkline \[.*lacks the class/);
  });
});
