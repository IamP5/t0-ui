// K3 for skeleton. Property: for every combination of host element, variant and user class, a
// Skeleton renders with its data-slot, its variant and its classes, and a user class wins over the class it replaces.
// Harm when it breaks: a placeholder that draws nothing while content loads, or one an app
// cannot size or reshape.
import { override } from '@/lib/utils';
import { attrs, forkPart, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Skeleton } from './skeleton';

// Skeleton has no size, so the finite inputs are the element it sits on, the variant and the user class.
const axes = {
  element: ['div', 'span'],
  variant: [undefined, 'pulse', 'shimmer'],
  userClass: [undefined, 'h-4 w-[250px]', 'size-12 rounded-full', 'bg-primary/10'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ element, variant, userClass }: Inputs) =>
  `<${element} t0Skeleton ${attrs({ variant, class: userClass })}></${element}>`;

// The classes of shadcn's skeleton.tsx with the .cn-skeleton rule of style-nova.css written inline.
// The pulse is `motion-pulse` in place of `animate-pulse`, and shadcn has no shimmer.
const BASE = 'rounded-md bg-muted';
const BAND =
  'shimmer bg-clip-border text-transparent [--shimmer-color:--alpha(var(--background)/80%)] dark:[--shimmer-color:--alpha(var(--foreground)/12%)]';

const REPLACED: Readonly<Record<string, readonly string[]>> = {
  'size-12 rounded-full': ['rounded-md'],
  'bg-primary/10': ['bg-muted'],
};

const parts = ({ element, variant = 'pulse', userClass }: Inputs): PartContract[] => [
  {
    part: 'Skeleton',
    selector: `${element}[t0Skeleton]`,
    slot: 'skeleton',
    attributes: { role: null, 'aria-label': null, 'data-variant': variant },
    classes: override(`${BASE} ${variant === 'shimmer' ? BAND : 'motion-pulse'}`, userClass).split(' '),
    absent: [...(REPLACED[userClass ?? ''] ?? []), ...(variant === 'shimmer' ? ['motion-pulse'] : ['shimmer', 'text-transparent'])],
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

  it('catches a broken variant: a Skeleton that does not say which variant it draws', async ({ task }) => {
    const Broken = forkPart(Skeleton, withHost('[attr.data-variant]', undefined));
    const result = await checkVariants({ component: 'skeleton', axes, imports: [Broken], template, parts });
    catches(task, result, /Skeleton .*variant=shimmer.*data-variant/);
  });

  it('catches a broken slot: a Skeleton that does not set its data-slot', async ({ task }) => {
    const Broken = forkPart(Skeleton, withHost('data-slot', undefined));
    const result = await checkVariants({ component: 'skeleton', axes, imports: [Broken], template, parts });
    catches(task, result, /Skeleton .*data-slot/);
  });
});
