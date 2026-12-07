// K3 for empty. Property: for every combination of the media variant and a user class, each of the
// six parts renders with its data-slot and the classes of shadcn's style-nova rules, the media
// carries a data-variant that matches the input, and a user class wins over the class it replaces.
// Harm when it breaks: an icon tile that draws with no surface, a media a style hook cannot find by
// `data-variant`, or a part an app cannot lay out again, such as a row of actions.
import { attrs, forkPart, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  type EmptyMediaVariant,
} from './empty';

const imports = [Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent];

// `allOf` stops compiling when emptyMediaVariants gains or loses a value, so the product stays
// full. The user class goes on every part at once: each part merges it on its own, so crossing
// the parts with each other would render nothing new.
const axes = {
  variant: [undefined, ...allOf<EmptyMediaVariant>()(['default', 'icon'])],
  userClass: [undefined, 'gap-9 max-w-md mb-4 bg-card text-lg tracking-wide'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ variant, userClass }: Inputs) => {
  const user = attrs({ class: userClass });
  return `
    <div t0Empty ${user}>
      <div t0EmptyHeader ${user}>
        <div t0EmptyMedia ${attrs({ variant })} ${user}></div>
        <div t0EmptyTitle ${user}>No projects yet</div>
        <div t0EmptyDescription ${user}>Create your first project.</div>
      </div>
      <div t0EmptyContent ${user}>Actions</div>
    </div>`;
};

// The classes of shadcn's empty.tsx with the .cn-empty* rules of style-nova.css written inline,
// and the two differences empty.meta.json records on the description.
const BASE = {
  empty:
    'flex w-full min-w-0 flex-1 flex-col items-center justify-center gap-4 rounded-xl border-dashed p-6 text-center text-balance',
  header: 'flex max-w-sm flex-col items-center gap-2',
  media: 'mb-2 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0',
  title: 'font-heading text-sm font-medium tracking-tight',
  description:
    'text-sm leading-relaxed text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-foreground',
  content: 'flex w-full max-w-sm min-w-0 flex-col items-center gap-2.5 text-sm text-balance',
} as const;
type Key = keyof typeof BASE;

const MEDIA: Record<EmptyMediaVariant, { has: string; lacks: string[] }> = {
  default: { has: 'bg-transparent', lacks: ['bg-muted', 'size-8', 'text-foreground'] },
  icon: {
    has: "size-8 rounded-lg bg-muted text-foreground [&_svg:not([class*='size-'])]:size-4",
    lacks: ['bg-transparent'],
  },
};

// What the user class of the axis replaces on each part, and so what must be gone.
const REPLACED: Record<Key, readonly string[]> = {
  empty: ['gap-4'],
  header: ['max-w-sm', 'gap-2'],
  media: ['mb-2', 'bg-transparent', 'bg-muted'],
  title: ['text-sm', 'tracking-tight'],
  // A font size sets its own line height, so tailwind-merge drops an earlier `leading-*` with it.
  description: ['text-sm', 'leading-relaxed'],
  content: ['max-w-sm', 'gap-2.5', 'text-sm'],
};

const contract = (
  part: string,
  key: Key,
  slot: string,
  userClass: Inputs['userClass'],
  extra: { has: string; lacks: string[] } = { has: '', lacks: [] },
  attributes?: PartContract['attributes'],
): PartContract => {
  const base = [...BASE[key].split(' '), ...extra.has.split(' ').filter(Boolean)];
  return {
    part,
    selector: `[t0${part}]`,
    slot,
    attributes,
    classes: userClass
      ? [...base.filter((token) => !REPLACED[key].includes(token)), ...userClass.split(' ')]
      : base,
    absent: [...extra.lacks, ...(userClass ? REPLACED[key] : [])],
  };
};

const parts = ({ variant = 'default', userClass }: Inputs): PartContract[] => [
  contract('Empty', 'empty', 'empty', userClass),
  contract('EmptyHeader', 'header', 'empty-header', userClass),
  // shadcn names the slot `empty-icon`, not `empty-media`.
  contract('EmptyMedia', 'media', 'empty-icon', userClass, MEDIA[variant], { 'data-variant': variant }),
  contract('EmptyTitle', 'title', 'empty-title', userClass),
  contract('EmptyDescription', 'description', 'empty-description', userClass),
  contract('EmptyContent', 'content', 'empty-content', userClass),
];

describe('Empty rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'empty', axes, imports, template, parts }));
  });

  it('catches a broken variant binding: an EmptyMedia that does not write `variant` to data-variant', async ({ task }) => {
    const Broken = forkPart(EmptyMedia, withHost('[attr.data-variant]', undefined));
    const result = await checkVariants({
      component: 'empty',
      axes,
      imports: swap(imports, EmptyMedia, Broken),
      template,
      parts,
    });
    catches(task, result, /EmptyMedia \[variant=icon, .*data-variant is null, expected "icon"/);
  });

  it('catches a broken class binding: an EmptyMedia that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(EmptyMedia, withHost('[class]', undefined));
    const result = await checkVariants({
      component: 'empty',
      axes,
      imports: swap(imports, EmptyMedia, Broken),
      template,
      parts,
    });
    catches(task, result, /EmptyMedia \[variant=icon, .*lacks the class bg-muted/);
  });

  it('catches a broken slot: an EmptyDescription that loses its data-slot', async ({ task }) => {
    const Broken = forkPart(EmptyDescription, withHost('data-slot', undefined));
    const result = await checkVariants({
      component: 'empty',
      axes,
      imports: swap(imports, EmptyDescription, Broken),
      template,
      parts,
    });
    catches(task, result, /EmptyDescription \[.*data-slot is null, expected "empty-description"/);
  });
});
