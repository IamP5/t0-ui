// K3 for skeleton. Property: for every combination of host element and user class, a Skeleton
// renders with its data-slot and its classes, and a user class wins over the class it replaces.
// Harm when it breaks: a placeholder that draws nothing while content loads, or one an app
// cannot size or reshape.
import { override } from '@/lib/utils';
import { attrs, forkPart, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Skeleton } from './skeleton';

// Skeleton has no variant and no size, so the finite inputs are the element it sits on and the
// user class.
const axes = {
  element: ['div', 'span'],
  userClass: [undefined, 'h-4 w-[250px]', 'size-12 rounded-full', 'bg-primary/10'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ element, userClass }: Inputs) =>
  `<${element} t0Skeleton ${attrs({ class: userClass })}></${element}>`;

// The classes of shadcn's skeleton.tsx with the .cn-skeleton rule of style-nova.css written inline.
const BASE = 'animate-pulse rounded-md bg-muted';

const REPLACED: Readonly<Record<string, readonly string[]>> = {
  'size-12 rounded-full': ['rounded-md'],
  'bg-primary/10': ['bg-muted'],
};

const parts = ({ element, userClass }: Inputs): PartContract[] => [
  {
    part: 'Skeleton',
    selector: `${element}[t0Skeleton]`,
    slot: 'skeleton',
    attributes: { role: null, 'aria-label': null },
    classes: override(BASE, userClass).split(' '),
    absent: REPLACED[userClass ?? ''] ?? [],
  },
];

describe('Skeleton rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'skeleton', axes, imports: [Skeleton], template, parts }));
  });

  it('catches a broken class binding: a Skeleton that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Skeleton, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'skeleton', axes, imports: [Broken], template, parts });
    catches(task, result, /Skeleton .*lacks the class bg-muted/);
  });

  it('catches a broken slot: a Skeleton that does not set its data-slot', async ({ task }) => {
    const Broken = forkPart(Skeleton, withHost('data-slot', undefined));
    const result = await checkVariants({ component: 'skeleton', axes, imports: [Broken], template, parts });
    catches(task, result, /Skeleton .*data-slot/);
  });
});
