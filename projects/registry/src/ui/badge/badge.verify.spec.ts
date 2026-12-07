// K3 for badge. Property: for every combination of variant, host element and user class, the badge
// renders with a data-variant that matches the input, the classes of that variant and the user
// class on top. A Badge on a span has data-slot="badge" and no role. A BadgeLink stays a link with
// its name and is a ui-sdk button part, with data-slot="button".
// Harm when it breaks: a variant that silently draws as another, so a failure reads as a neutral
// label, a user class that the badge's own padding overrides, or a linked badge no agent can press.
import { override } from '@/lib/utils';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { attrs, forkPart, swap, withHost, withoutHostDirective } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Badge, BadgeLink, badgeVariants, type BadgeVariant } from './badge';

// `allOf` stops compiling when badgeVariants gains or loses a value, so the product stays full.
const axes = {
  variant: [undefined, ...allOf<BadgeVariant>()(['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'])],
  element: ['span', 'a'],
  userClass: [undefined, 'px-9'],
} as const;
type Inputs = Combination<typeof axes>;

const imports = [Badge, BadgeLink];

const template = ({ variant, element, userClass }: Inputs) =>
  element === 'a'
    ? `<a t0BadgeLink href="/docs" ${attrs({ variant, class: userClass })}>New</a>`
    : `<span t0Badge ${attrs({ variant, class: userClass })}>New</span>`;

const parts = ({ variant = 'default', element, userClass }: Inputs): PartContract[] => [
  {
    // A span has no role. A linked badge keeps the link role and takes its name from its text.
    ...(element === 'a'
      ? { part: 'BadgeLink', selector: '[t0BadgeLink]', role: 'link', name: 'New', slot: 'button' }
      : { part: 'Badge', selector: '[t0Badge]', slot: 'badge' }),
    attributes: { 'data-variant': variant },
    classes: override(badgeVariants({ variant }), userClass).split(' '),
    absent: userClass ? ['px-2'] : [],
  },
];

describe('Badge rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'badge', axes, imports, template, parts }));
  });

  it('catches a broken class binding: a Badge that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Badge, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'badge', axes, imports: swap(imports, Badge, Broken), template, parts });
    catches(task, result, /variant=secondary, .*lacks the class bg-secondary/);
  });

  it('catches a broken variant hook: a Badge that does not write `data-variant`', async ({ task }) => {
    const Broken = forkPart(Badge, withHost('[attr.data-variant]', undefined));
    const result = await checkVariants({ component: 'badge', axes, imports: swap(imports, Badge, Broken), template, parts });
    catches(task, result, /variant=outline, .*data-variant is null, expected "outline"/);
  });

  it('catches a broken link: a BadgeLink that does not compose the ui-sdk Button', async ({ task }) => {
    const Broken = forkPart(BadgeLink, withoutHostDirective(ButtonPrimitive));
    const result = await checkVariants({ component: 'badge', axes, imports: swap(imports, BadgeLink, Broken), template, parts });
    catches(task, result, /BadgeLink \[variant=unset, element=a, .*data-slot is null, expected "button"/);
  });
});
