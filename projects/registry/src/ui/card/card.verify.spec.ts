// K3 for card. Property: for every combination of size and user class, each of the seven parts
// renders with its data-slot and its classes, the Card carries a data-size that matches the input,
// and a user class wins over the class it replaces.
// Harm when it breaks: a small card that draws at the default spacing, a part the card's own
// selectors (`has-data-[slot=card-footer]`, `group-data-[size=sm]/card`) no longer find, or a user
// class that cannot restyle a part.
import { attrs, forkPart, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  type CardSize,
} from './card';

const imports = [Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter];

// `allOf` stops compiling when CardSize gains or loses a value, so the product stays full.
// The user class goes on every part at once: each part merges it on its own, so crossing the
// parts with each other would render nothing new.
const axes = {
  size: [undefined, ...allOf<CardSize>()(['default', 'sm'])],
  userClass: [undefined, 'gap-9 rounded-none bg-muted p-9 text-lg col-start-1'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ size, userClass }: Inputs) => {
  const user = attrs({ class: userClass });
  return `
    <div t0Card ${attrs({ size })} ${user}>
      <div t0CardHeader ${user}>
        <div t0CardTitle ${user}>Plan</div>
        <div t0CardDescription ${user}>Billed monthly</div>
        <div t0CardAction ${user}>Edit</div>
      </div>
      <div t0CardContent ${user}>Body</div>
      <div t0CardFooter ${user}>Footer</div>
    </div>`;
};

// The classes of shadcn's card.tsx with the .cn-card* rules of style-nova.css written inline.
const BASE = {
  card: 'group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-xl bg-card py-(--card-spacing) text-sm text-card-foreground ring-1 ring-foreground/10 [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl',
  header:
    'group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-xl px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)',
  title: 'font-heading text-base leading-snug font-medium group-data-[size=sm]/card:text-sm',
  description: 'text-sm text-muted-foreground',
  action: 'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
  content: 'px-(--card-spacing)',
  footer: 'flex items-center rounded-b-xl border-t bg-muted/50 p-(--card-spacing)',
} as const;
type Key = keyof typeof BASE;

// What the user class of the axis replaces on each part, and so what must be gone.
const REPLACED: Record<Key, readonly string[]> = {
  card: ['gap-(--card-spacing)', 'rounded-xl', 'bg-card', 'py-(--card-spacing)', 'text-sm', 'has-data-[slot=card-footer]:pb-0', 'has-[>img:first-child]:pt-0', 'data-[size=sm]:has-data-[slot=card-footer]:pb-0'],
  header: ['gap-1', 'rounded-t-xl', 'px-(--card-spacing)', '[.border-b]:pb-(--card-spacing)'],
  // The line height stays, as it does on shadcn's site, where `leading-snug` is in a lower layer than `text-lg`.
  title: ['text-base', 'group-data-[size=sm]/card:text-sm'],
  description: ['text-sm'],
  action: ['col-start-2'],
  content: ['px-(--card-spacing)'],
  footer: ['rounded-b-xl', 'bg-muted/50', 'p-(--card-spacing)'],
};

const contract = (
  part: string,
  key: Key,
  slot: string,
  userClass: Inputs['userClass'],
  attributes?: PartContract['attributes'],
): PartContract => {
  const base = BASE[key].split(' ');
  return {
    part,
    selector: `[data-slot="${slot}"]`,
    slot,
    attributes,
    classes: userClass
      ? [...base.filter((token) => !REPLACED[key].includes(token)), ...userClass.split(' ')]
      : base,
    absent: userClass ? REPLACED[key] : [],
  };
};

const parts = ({ size = 'default', userClass }: Inputs): PartContract[] => [
  contract('Card', 'card', 'card', userClass, { 'data-size': size }),
  contract('CardHeader', 'header', 'card-header', userClass),
  contract('CardTitle', 'title', 'card-title', userClass),
  contract('CardDescription', 'description', 'card-description', userClass),
  contract('CardAction', 'action', 'card-action', userClass),
  contract('CardContent', 'content', 'card-content', userClass),
  contract('CardFooter', 'footer', 'card-footer', userClass),
];

describe('Card rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'card', axes, imports, template, parts }));
  });

  it('catches a broken size binding: a Card that does not write `size` to data-size', async ({ task }) => {
    const Broken = forkPart(Card, withHost('[attr.data-size]', undefined));
    const result = await checkVariants({
      component: 'card',
      axes,
      imports: swap(imports, Card, Broken),
      template,
      parts,
    });
    catches(task, result, /Card \[size=sm, .*data-size is null, expected "sm"/);
  });

  it('catches a broken class binding: a CardFooter that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(CardFooter, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'card',
      axes,
      imports: swap(imports, CardFooter, Broken),
      template,
      parts,
    });
    catches(task, result, /CardFooter .*lacks the class border-t/);
  });
});
