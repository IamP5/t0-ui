// K3 for item. Property: for every combination of variant, size, media variant, separator inputs
// and a user class, each part renders with its data-slot, the attributes the parts inside are
// styled from, its role or none, the classes of that combination, and the user class on top.
// Harm when it breaks: a muted item that draws no surface, an image the row's size no longer
// scales, a linked item an agent cannot press, or a separator a screen reader hears the wrong way.
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Separator as SeparatorPrimitive, type SeparatorOrientation } from '@ui-sdk/angular/separator';
import { attrs, forkPart, swap, withHost, withoutHostDirective, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemLink,
  ItemMedia,
  ItemSeparator,
  ItemTitle,
  type ItemMediaVariant,
  type ItemSize,
  type ItemVariant,
} from './item';

const tokens = (classes: string) => classes.split(' ').filter(Boolean);

// The classes of shadcn's item.tsx with the .cn-item* rules of style-nova.css written inline, and
// the differences item.meta.json records.
const ITEM_BASE =
  'group/item flex w-full flex-wrap items-center rounded-lg border text-sm transition-colors duration-motion-effects ease-motion-effects outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [a]:transition-colors [a]:hover:bg-muted';
const VARIANT: Record<ItemVariant, { has: string; lacks: string }> = {
  default: { has: 'border-transparent', lacks: 'border-border bg-muted/50' },
  outline: { has: 'border-border', lacks: 'border-transparent bg-muted/50' },
  muted: { has: 'border-transparent bg-muted/50', lacks: 'border-border' },
};
const SIZE: Record<ItemSize, { has: string; lacks: string }> = {
  default: { has: 'gap-2.5 px-3 py-2.5', lacks: 'gap-2 px-2.5 py-2' },
  sm: { has: 'gap-2.5 px-3 py-2.5', lacks: 'gap-2 px-2.5 py-2' },
  xs: {
    has: 'gap-2 px-2.5 py-2 in-data-[slot=dropdown-menu-content]:p-0 in-data-[slot=menu-content]:p-0',
    lacks: 'gap-2.5 px-3 py-2.5',
  },
};

// `allOf` stops compiling when itemVariants gains or loses a value, so the product stays full.
const itemAxes = {
  host: ['row', 'link'],
  variant: [undefined, ...allOf<ItemVariant>()(['default', 'outline', 'muted'])],
  size: [undefined, ...allOf<ItemSize>()(['default', 'sm', 'xs'])],
  userClass: [undefined, 'gap-9 rounded-none'],
} as const;
type ItemInputs = Combination<typeof itemAxes>;

const itemTemplate = ({ host, variant, size, userClass }: ItemInputs) => {
  const inputs = attrs({ variant, size, class: userClass });
  return host === 'link'
    ? `<a t0ItemLink href="/profile" ${inputs}>Profile</a>`
    : `<div t0Item ${inputs}>Profile</div>`;
};

const itemParts = ({ host, variant = 'default', size = 'default', userClass }: ItemInputs): PartContract[] => {
  const replaced = userClass ? ['gap-2.5', 'gap-2', 'rounded-lg'] : [];
  const classes = [...tokens(ITEM_BASE), ...tokens(VARIANT[variant].has), ...tokens(SIZE[size].has)];
  const contract = {
    attributes: { 'data-variant': variant, 'data-size': size },
    classes: [...classes.filter((token) => !replaced.includes(token)), ...tokens(userClass ?? '')],
    absent: [...tokens(VARIANT[variant].lacks), ...tokens(SIZE[size].lacks), ...replaced].filter(
      (token) => !tokens(userClass ?? '').includes(token),
    ),
  };
  return host === 'link'
    ? [
        {
          part: 'ItemLink',
          // ui-sdk's Button sets the slot, and its value wins over one written on the part.
          selector: 'a[t0ItemLink]',
          role: 'link',
          name: 'Profile',
          slot: 'button',
          ...contract,
          attributes: { ...contract.attributes, href: '/profile', 'aria-disabled': null },
        },
      ]
    : [
        {
          part: 'Item',
          selector: '[t0Item]',
          slot: 'item',
          ...contract,
          attributes: { ...contract.attributes, role: null },
        },
      ];
};

const checkItem = (imports: readonly unknown[]) =>
  checkVariants({ component: 'item', axes: itemAxes, imports, template: itemTemplate, parts: itemParts });

const MEDIA_BASE =
  'flex shrink-0 items-center justify-center gap-2 group-has-data-[slot=item-description]/item:translate-y-0.5 group-has-data-[slot=item-description]/item:self-start [&_svg]:pointer-events-none';
const MEDIA: Record<ItemMediaVariant, { has: string; lacks: string }> = {
  default: { has: 'bg-transparent', lacks: "size-10 [&_svg:not([class*='size-'])]:size-4" },
  icon: { has: "[&_svg:not([class*='size-'])]:size-4", lacks: 'bg-transparent size-10' },
  image: {
    has: 'size-10 overflow-hidden rounded-sm group-data-[size=sm]/item:size-8 group-data-[size=xs]/item:size-6 [&_img]:size-full [&_img]:object-cover',
    lacks: "bg-transparent [&_svg:not([class*='size-'])]:size-4",
  },
};

const PLAIN = {
  ItemGroup: {
    slot: 'item-group',
    classes: 'group/item-group flex w-full flex-col gap-4 has-data-[size=sm]:gap-2.5 has-data-[size=xs]:gap-2',
    replaced: ['gap-4', 'has-data-[size=sm]:gap-2.5', 'has-data-[size=xs]:gap-2'],
  },
  ItemContent: {
    slot: 'item-content',
    classes: 'flex flex-1 flex-col gap-1 group-data-[size=xs]/item:gap-0 [&+[data-slot=item-content]]:flex-none',
    replaced: ['gap-1', 'group-data-[size=xs]/item:gap-0'],
  },
  ItemTitle: {
    slot: 'item-title',
    classes: 'line-clamp-1 flex w-fit items-center gap-2 text-sm leading-snug font-medium underline-offset-4',
    // The line height stays, as it does on shadcn's site, where `leading-snug` is in a lower layer than `text-lg`.
    replaced: ['gap-2', 'text-sm'],
  },
  ItemDescription: {
    slot: 'item-description',
    classes:
      'line-clamp-2 text-start text-sm leading-normal font-normal text-muted-foreground group-data-[size=xs]/item:text-xs [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-foreground',
    replaced: ['text-sm', 'group-data-[size=xs]/item:text-xs'],
  },
  ItemActions: { slot: 'item-actions', classes: 'flex items-center gap-2', replaced: ['gap-2'] },
  ItemHeader: {
    slot: 'item-header',
    classes: 'flex basis-full items-center justify-between gap-2',
    replaced: ['gap-2'],
  },
  ItemFooter: {
    slot: 'item-footer',
    classes: 'flex basis-full items-center justify-between gap-2',
    replaced: ['gap-2'],
  },
} as const;
type Plain = keyof typeof PLAIN;

// The user class goes on every part at once: each part merges it on its own, so crossing the
// parts with each other would render nothing new.
const insideAxes = {
  media: [undefined, ...allOf<ItemMediaVariant>()(['default', 'icon', 'image'])],
  userClass: [undefined, 'gap-9 text-lg'],
} as const;
type InsideInputs = Combination<typeof insideAxes>;

const insideTemplate = ({ media, userClass }: InsideInputs) => {
  const user = attrs({ class: userClass });
  return `
    <div t0ItemGroup ${user}>
      <div t0Item>
        <div t0ItemHeader ${user}>Header</div>
        <div t0ItemMedia ${attrs({ variant: media })} ${user}></div>
        <div t0ItemContent ${user}>
          <div t0ItemTitle ${user}>Basic Item</div>
          <p t0ItemDescription ${user}>A simple item with title and description.</p>
        </div>
        <div t0ItemActions ${user}>Actions</div>
        <div t0ItemFooter ${user}>Footer</div>
      </div>
    </div>`;
};

const plain = (part: Plain, userClass: InsideInputs['userClass']): PartContract => {
  const { slot, classes, replaced } = PLAIN[part];
  return {
    part,
    selector: `[t0${part}]`,
    slot,
    // shadcn's item.tsx writes `role="list"` on the group and no role on any other part.
    ...(part === 'ItemGroup' ? { role: 'list' } : {}),
    attributes: { role: part === 'ItemGroup' ? 'list' : null },
    classes: userClass
      ? [...tokens(classes).filter((token) => !(replaced as readonly string[]).includes(token)), ...tokens(userClass)]
      : tokens(classes),
    absent: userClass ? replaced : [],
  };
};

const insideParts = ({ media = 'default', userClass }: InsideInputs): PartContract[] => [
  ...(Object.keys(PLAIN) as Plain[]).map((part) => plain(part, userClass)),
  {
    part: 'ItemMedia',
    selector: '[t0ItemMedia]',
    slot: 'item-media',
    attributes: { 'data-variant': media, role: null },
    classes: [
      ...tokens(MEDIA_BASE).filter((token) => !(userClass && token === 'gap-2')),
      ...tokens(MEDIA[media].has),
      ...tokens(userClass ?? ''),
    ],
    absent: [...tokens(MEDIA[media].lacks), ...(userClass ? ['gap-2'] : [])],
  },
];

const insideImports = [
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemGroup,
  ItemHeader,
  ItemMedia,
  ItemTitle,
];

const checkInside = (imports: readonly unknown[]) =>
  checkVariants({ component: 'item', axes: insideAxes, imports, template: insideTemplate, parts: insideParts });

const separatorAxes = {
  orientation: [undefined, ...allOf<SeparatorOrientation>()(['horizontal', 'vertical'])],
  decorative: [undefined, false, true],
  userClass: [undefined, 'my-4 bg-primary'],
} as const;
type SeparatorInputs = Combination<typeof separatorAxes>;

const separatorTemplate = ({ orientation, decorative, userClass }: SeparatorInputs) =>
  `<div t0ItemSeparator ${attrs({ orientation, decorative, class: userClass })}></div>`;

const separatorParts = ({ orientation = 'horizontal', decorative, userClass }: SeparatorInputs): PartContract[] => [
  {
    part: 'ItemSeparator',
    // ui-sdk's Separator sets the slot, where shadcn writes `item-separator`.
    selector: '[t0ItemSeparator]',
    role: decorative ? 'none' : 'separator',
    slot: 'separator',
    attributes: {
      role: decorative ? 'none' : 'separator',
      'data-orientation': orientation,
      'aria-orientation': decorative ? null : orientation,
      tabindex: null,
    },
    classes: [
      'shrink-0',
      'data-[orientation=horizontal]:h-px',
      'data-[orientation=horizontal]:w-full',
      'data-[orientation=vertical]:w-px',
      'data-[orientation=vertical]:self-stretch',
      ...(userClass ? tokens(userClass) : ['my-2', 'bg-border']),
    ],
    absent: userClass ? ['my-2', 'bg-border'] : [],
  },
];

const checkSeparator = (imports: readonly unknown[]) =>
  checkVariants({
    component: 'item',
    axes: separatorAxes,
    imports,
    template: separatorTemplate,
    parts: separatorParts,
  });

describe('Item rules', () => {
  it('K3: the item and the linked item hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkItem([Item, ItemLink]));
  });

  it('K3: the parts inside an item hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkInside(insideImports));
  });

  it('K3: the separator holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkSeparator([ItemSeparator]));
  });

  it('catches a broken size attribute: an Item that does not write `size` to data-size', async ({ task }) => {
    const Broken = forkPart(Item, withHost('[attr.data-size]', undefined));
    catches(task, await checkItem([Broken, ItemLink]), /Item \[host=row, .*size=xs, .*data-size is null, expected "xs"/);
  });

  it('catches a broken class binding: an Item that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Item, withHost('[class]', undefined));
    catches(task, await checkItem([Broken, ItemLink]), /Item \[host=row, variant=muted, .*lacks the class bg-muted\/50/);
  });

  it('catches a broken link: an ItemLink that does not compose the ui-sdk Button', async ({ task }) => {
    const Broken = forkPart(ItemLink, withoutHostDirective(ButtonPrimitive));
    catches(task, await checkItem([Item, Broken]), /ItemLink \[host=link, .*data-slot is null, expected "button"/);
  });

  it('catches a broken role: an ItemGroup that a screen reader does not announce as a list', async ({ task }) => {
    const Broken = forkPart(ItemGroup, withHost('role', undefined));
    catches(task, await checkInside(swap(insideImports, ItemGroup, Broken)), /ItemGroup \[.*does not have the role list/);
  });

  it('catches a broken variant binding: an ItemMedia that does not write `variant` to data-variant', async ({ task }) => {
    const Broken = forkPart(ItemMedia, withHost('[attr.data-variant]', undefined));
    catches(
      task,
      await checkInside(swap(insideImports, ItemMedia, Broken)),
      /ItemMedia \[media=image, .*data-variant is null, expected "image"/,
    );
  });

  it('catches a broken slot: an ItemDescription the media can no longer find', async ({ task }) => {
    const Broken = forkPart(ItemDescription, withHost('data-slot', undefined));
    catches(
      task,
      await checkInside(swap(insideImports, ItemDescription, Broken)),
      /ItemDescription \[.*data-slot is null, expected "item-description"/,
    );
  });

  it('catches a broken orientation input: an ItemSeparator that does not forward `orientation` to the ui-sdk Separator', async ({ task }) => {
    const Broken = forkPart(ItemSeparator, withoutInput(SeparatorPrimitive, 'orientation'));
    catches(
      task,
      await checkSeparator([Broken]),
      /\[orientation=vertical, .*data-orientation is "horizontal", expected "vertical"/,
    );
  });
});
