// K3 for spinner. Property: for every combination of user class and accessible name, a Spinner
// is one `svg` with `data-slot="spinner"`, the status role, a name, its classes and its drawn
// glyph, it stays in the accessibility tree, and a user class wins over the class it replaces.
// Harm when it breaks: a loading state a screen reader never announces, a spinner that does not
// turn or cannot be resized, or an empty box where the icon should be.
import { override } from '@/lib/utils';
import { attrs, forkPart, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Spinner } from './spinner';

// shadcn's Spinner has no variant and no size. Its finite inputs are the class and the name that
// replaces "Loading".
const axes = {
  userClass: [undefined, 'size-6 text-muted-foreground'],
  label: [undefined, 'Saving your changes'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ userClass, label }: Inputs) => `<svg t0Spinner ${attrs({ class: userClass, 'aria-label': label })} />`;

const parts = ({ userClass, label }: Inputs): PartContract[] => [
  {
    part: 'Spinner',
    selector: 'svg[data-slot="spinner"]',
    slot: 'spinner',
    role: 'status',
    name: label ?? 'Loading',
    attributes: {
      'aria-label': label ?? 'Loading',
      'aria-hidden': 'false',
      viewBox: '0 0 24 24',
    },
    classes: override('size-4 animate-spin', userClass).split(' '),
    absent: userClass ? ['size-4'] : [],
  },
  { part: 'Spinner glyph', selector: 'svg[data-slot="spinner"] > path' },
];

const check = (part: unknown) => checkVariants({ component: 'spinner', axes, imports: [part], template, parts });

describe('Spinner rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check(Spinner));
  });

  it('catches a broken class binding: a Spinner that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Spinner, withHost('[class]', undefined));
    catches(task, await check(Broken), /Spinner .*lacks the class animate-spin/);
  });

  it('catches a broken role: a Spinner a screen reader does not announce', async ({ task }) => {
    const Broken = forkPart(Spinner, withHost('role', undefined));
    catches(task, await check(Broken), /Spinner .*does not have the role status/);
  });

  it('catches a broken name: a Spinner that does not say "Loading"', async ({ task }) => {
    const Broken = forkPart(Spinner, withHost('aria-label', undefined));
    catches(task, await check(Broken), /Spinner .*aria-label/);
  });

  it('catches a broken glyph: a Spinner that draws nothing', async ({ task }) => {
    const Broken = forkPart(Spinner, withTemplate(() => ''));
    catches(task, await check(Broken), /Spinner glyph/);
  });
});
