// K3 for kbd. Property: for every combination of `pressed`, user class and of a key alone or in a
// group, a Kbd and a KbdGroup render as `kbd` elements with their data-slot and their classes, a
// user class wins over the class it replaces, and only a pressed key has `data-pressed`.
// Harm when it breaks: a key that draws as plain text, a key that never shows as held down, a key the tooltip's own selector
// (`**:data-[slot=kbd]`) no longer finds, or a user class that cannot restyle a part.
import { override } from '@/lib/utils';
import { attrs, forkPart, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Kbd, KbdGroup } from './kbd';

const imports = [Kbd, KbdGroup];

// Neither part has a variant or a size, so the finite inputs are `pressed`, the user class of each
// part and whether the key sits in a group.
const axes = {
  pressed: [undefined, false, true],
  grouped: [false, true],
  keyClass: [undefined, 'h-6 bg-primary px-2 text-primary-foreground'],
  groupClass: [undefined, 'gap-2'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ pressed, grouped, keyClass, groupClass }: Inputs) => {
  const key = `<kbd t0Kbd ${attrs({ pressed, class: keyClass })}>K</kbd>`;
  return grouped
    ? `<kbd t0KbdGroup ${attrs({ class: groupClass })}>${key}<span>+</span>${key}</kbd>`
    : key;
};

// The classes of shadcn's kbd.tsx with the .cn-kbd and .cn-kbd-group rules of style-nova.css
// written inline.
const KEY =
  "pointer-events-none inline-flex h-5 w-fit min-w-5 items-center justify-center gap-1 rounded-sm bg-muted px-1 font-sans text-xs font-medium text-muted-foreground select-none in-data-[slot=tooltip-content]:bg-background/20 in-data-[slot=tooltip-content]:text-background dark:in-data-[slot=tooltip-content]:bg-background/10 [&_svg:not([class*='size-'])]:size-3 motion-morph [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)] data-pressed:translate-y-[calc(1px*var(--motion-movement))] data-pressed:inset-ring";
const GROUP = 'inline-flex items-center gap-1';

const parts = ({ pressed, grouped, keyClass, groupClass }: Inputs): PartContract[] => [
  {
    part: 'Kbd',
    selector: 'kbd[data-slot="kbd"]',
    slot: 'kbd',
    count: grouped ? 2 : 1,
    attributes: { 'data-pressed': pressed ? '' : null },
    classes: override(KEY, keyClass).split(' '),
    absent: keyClass ? ['h-5', 'bg-muted', 'px-1', 'text-muted-foreground'] : [],
  },
  ...(grouped
    ? [
        {
          part: 'KbdGroup',
          selector: 'kbd[data-slot="kbd-group"]',
          slot: 'kbd-group',
          classes: override(GROUP, groupClass).split(' '),
          absent: groupClass ? ['gap-1'] : [],
        },
      ]
    : []),
];

describe('Kbd rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'kbd', axes, imports, template, parts }));
  });

  it('catches a broken class binding: a Kbd that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Kbd, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'kbd',
      axes,
      imports: swap(imports, Kbd, Broken),
      template,
      parts,
    });
    catches(task, result, /Kbd .*lacks the class bg-muted/);
  });

  it('catches a broken pressed input: a Kbd that does not write `data-pressed`', async ({ task }) => {
    const Broken = forkPart(Kbd, withHost('[attr.data-pressed]', undefined));
    const result = await checkVariants({ component: 'kbd', axes, imports: swap(imports, Kbd, Broken), template, parts });
    catches(task, result, /Kbd \[pressed=true, .*data-pressed is null, expected ""/);
  });

  it('catches a broken class binding: a KbdGroup that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(KbdGroup, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'kbd',
      axes,
      imports: swap(imports, KbdGroup, Broken),
      template,
      parts,
    });
    catches(task, result, /KbdGroup .*lacks the class inline-flex/);
  });
});
