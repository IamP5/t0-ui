// K3 for spinner. Property: for every combination of user class, accessible name and role, a
// Spinner is one `svg` with `data-slot="spinner"`, a name, its classes and its drawn glyph, it
// stays in the accessibility tree, and a user class wins over the class it replaces.
// Harm when it breaks: a loading state a screen reader never announces, a spinner that does not
// turn or cannot be resized, or an empty box where the icon should be.
import { cn } from '@/lib/utils';
import { attrs, forkPart, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Spinner } from './spinner';

// shadcn's Spinner has no variant and no size. Its finite inputs are the class, the name that
// replaces "Loading", and the role, which the app writes because the part sets none.
const axes = {
  userClass: [undefined, 'size-6 text-muted-foreground'],
  label: [undefined, 'Saving your changes'],
  role: [undefined, 'status'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ userClass, label, role }: Inputs) =>
  `<svg t0Spinner ${attrs({ class: userClass, 'aria-label': label, role })} />`;

const parts = ({ userClass, label, role }: Inputs): PartContract[] => [
  {
    part: 'Spinner',
    selector: 'svg[data-slot="spinner"]',
    slot: 'spinner',
    ...(role ? { role, name: label ?? 'Loading' } : {}),
    attributes: {
      role: role ?? null,
      'aria-label': label ?? 'Loading',
      'aria-hidden': 'false',
      viewBox: '0 0 24 24',
    },
    classes: cn('size-4 animate-spin', userClass).split(' '),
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

  it('catches a broken name: a Spinner that does not say "Loading"', async ({ task }) => {
    const Broken = forkPart(Spinner, withHost('aria-label', undefined));
    catches(task, await check(Broken), /Spinner .*aria-label/);
  });

  it('catches a broken glyph: a Spinner that draws nothing', async ({ task }) => {
    const Broken = forkPart(Spinner, withTemplate(() => ''));
    catches(task, await check(Broken), /Spinner glyph/);
  });
});
