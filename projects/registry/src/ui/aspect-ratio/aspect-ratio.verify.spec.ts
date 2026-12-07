// K3 for aspect-ratio. Property: for every combination of host element, ratio and user class, an
// AspectRatio renders with its data-slot, its ratio in --ratio, and its classes, and a user class
// wins over the class it replaces.
// Harm when it breaks: a box with no height, so the image inside it collapses or shifts the page
// when it loads.
import { override } from '@/lib/utils';
import { attrs, forkPart, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { AspectRatio } from './aspect-ratio';

// `ratio` takes any number, so it is not a finite input. The axis holds the three ratios of
// shadcn's examples: landscape, square and portrait.
const axes = {
  element: ['div', 'figure'],
  ratio: [16 / 9, 1, 9 / 16],
  userClass: [undefined, 'w-full max-w-sm rounded-lg bg-muted', 'static', 'aspect-square'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ element, ratio, userClass }: Inputs) =>
  `<${element} t0AspectRatio ${attrs({ ratio, class: userClass })}></${element}>`;

// The classes of shadcn's aspect-ratio.tsx. style-nova.css has no .cn-aspect-ratio rule.
const BASE = 'relative aspect-(--ratio)';

const REPLACED: Readonly<Record<string, readonly string[]>> = {
  static: ['relative'],
  'aspect-square': ['aspect-(--ratio)'],
};

const parts = ({ element, ratio, userClass }: Inputs): PartContract[] => [
  {
    part: 'AspectRatio',
    selector: `${element}[t0AspectRatio]`,
    slot: 'aspect-ratio',
    attributes: { style: `--ratio: ${ratio};`, role: null, 'aria-label': null },
    classes: override(BASE, userClass).split(' '),
    absent: REPLACED[userClass ?? ''] ?? [],
  },
];

const check = (part: unknown) =>
  checkVariants({ component: 'aspect-ratio', axes, imports: [part], template, parts });

describe('AspectRatio rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check(AspectRatio));
  });

  it('catches a broken ratio: an AspectRatio that does not write --ratio to the host', async ({ task }) => {
    const Broken = forkPart(AspectRatio, withHost('[style.--ratio]', undefined));
    catches(task, await check(Broken), /AspectRatio .*style/);
  });

  it('catches a broken class binding: an AspectRatio that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(AspectRatio, withHost('[class]', undefined));
    catches(task, await check(Broken), /AspectRatio .*lacks the class aspect-\(--ratio\)/);
  });

  it('catches a broken slot: an AspectRatio that does not set its data-slot', async ({ task }) => {
    const Broken = forkPart(AspectRatio, withHost('data-slot', undefined));
    catches(task, await check(Broken), /AspectRatio .*data-slot/);
  });
});
