// K3 for badge. Property: for every combination of variant, host element and user class, the Badge
// renders with data-slot="badge", a data-variant that matches the input, the classes of that
// variant and the user class on top, and a linked badge stays a link with its name.
// Harm when it breaks: a variant that silently draws as another, so a failure reads as a neutral
// label, or a user class that the badge's own padding overrides.
import { cn } from '@/lib/utils';
import { attrs, forkPart, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Badge, badgeVariants, type BadgeVariant } from './badge';

// `allOf` stops compiling when badgeVariants gains or loses a value, so the product stays full.
const axes = {
  variant: [undefined, ...allOf<BadgeVariant>()(['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'])],
  element: ['span', 'a'],
  userClass: [undefined, 'px-9'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ variant, element, userClass }: Inputs) => {
  const href = element === 'a' ? 'href="/docs"' : '';
  return `<${element} t0Badge ${href} ${attrs({ variant, class: userClass })}>New</${element}>`;
};

const parts = ({ variant = 'default', element, userClass }: Inputs): PartContract[] => [
  {
    part: 'Badge',
    selector: '[data-slot="badge"]',
    // A span has no role. A linked badge keeps the link role and takes its name from its text.
    ...(element === 'a' ? { role: 'link', name: 'New' } : {}),
    slot: 'badge',
    attributes: { 'data-variant': variant },
    classes: cn(badgeVariants({ variant }), userClass).split(' '),
    absent: userClass ? ['px-2'] : [],
  },
];

describe('Badge rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'badge', axes, imports: [Badge], template, parts }));
  });

  it('catches a broken class binding: a Badge that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Badge, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'badge', axes, imports: [Broken], template, parts });
    catches(task, result, /variant=secondary, .*lacks the class bg-secondary/);
  });

  it('catches a broken variant hook: a Badge that does not write `data-variant`', async ({ task }) => {
    const Broken = forkPart(Badge, withHost('[attr.data-variant]', undefined));
    const result = await checkVariants({ component: 'badge', axes, imports: [Broken], template, parts });
    catches(task, result, /variant=outline, .*data-variant is null, expected "outline"/);
  });
});
