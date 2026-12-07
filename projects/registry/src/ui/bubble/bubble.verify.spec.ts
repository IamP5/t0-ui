// K3 for bubble. Property: for every combination of variant, align and user class, the Bubble
// carries a data-variant and a data-align that match its inputs and the `group/bubble` name, the
// content carries the classes that read them, and every part has its data-slot. For every
// combination of side, align and user class, BubbleReactions carries a data-side and a data-align
// that match its inputs and the classes of that corner.
// Harm when it breaks: a variant that draws as the default one or with no surface at all, since
// the content takes its colors from the Bubble's data-variant, a bubble of the other speaker on
// the wrong side, or reactions pinned to the wrong corner.
import { attrs, forkPart, swap, withHost } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Bubble,
  BubbleContent,
  BubbleGroup,
  BubbleReactions,
  type BubbleAlign,
  type BubbleReactionsSide,
  type BubbleVariant,
} from './bubble';

const imports = [BubbleGroup, Bubble, BubbleContent, BubbleReactions];

// `allOf` stops compiling when a union gains or loses a value, so each product stays full.
const ALIGN = [undefined, ...allOf<BubbleAlign>()(['start', 'end'])] as const;

const axes = {
  variant: [
    undefined,
    ...allOf<BubbleVariant>()(['default', 'secondary', 'muted', 'tinted', 'outline', 'ghost', 'destructive']),
  ],
  align: ALIGN,
  userClass: [undefined, 'max-w-full gap-9 px-9'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ variant, align, userClass }: Inputs) => {
  const user = attrs({ class: userClass });
  return `
    <div t0BubbleGroup ${user}>
      <div t0Bubble ${attrs({ variant, align })} ${user}>
        <div t0BubbleContent ${user}>Hello</div>
      </div>
    </div>`;
};

// What draws each variant on the content. The record stops compiling when a variant has no row.
const SURFACE: Record<BubbleVariant, readonly string[]> = {
  default: ['group-data-[variant=default]/bubble:bg-primary', 'group-data-[variant=default]/bubble:text-primary-foreground'],
  secondary: ['group-data-[variant=secondary]/bubble:bg-secondary', 'group-data-[variant=secondary]/bubble:text-secondary-foreground'],
  muted: ['group-data-[variant=muted]/bubble:bg-muted'],
  tinted: [
    'group-data-[variant=tinted]/bubble:bg-[color-mix(in_oklab,var(--primary)_12%,var(--background))]',
    'dark:group-data-[variant=tinted]/bubble:bg-[color-mix(in_oklab,var(--primary)_25%,var(--background))]',
    'group-data-[variant=tinted]/bubble:text-foreground',
  ],
  outline: ['group-data-[variant=outline]/bubble:bg-background', 'group-data-[variant=outline]/bubble:border-border'],
  ghost: [
    'group-data-[variant=ghost]/bubble:rounded-none',
    'group-data-[variant=ghost]/bubble:bg-transparent',
    'group-data-[variant=ghost]/bubble:p-0',
  ],
  destructive: [
    'group-data-[variant=destructive]/bubble:bg-destructive/10',
    'dark:group-data-[variant=destructive]/bubble:bg-destructive/20',
    'group-data-[variant=destructive]/bubble:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
  ],
};

const parts = ({ variant = 'default', align = 'start', userClass }: Inputs): PartContract[] => [
  {
    part: 'BubbleGroup',
    selector: '[t0BubbleGroup]',
    slot: 'bubble-group',
    classes: ['flex', 'min-w-0', 'flex-col', userClass ? 'gap-9' : 'gap-2'],
    absent: userClass ? ['gap-2'] : [],
  },
  {
    part: 'Bubble',
    selector: '[t0Bubble]',
    slot: 'bubble',
    attributes: { 'data-variant': variant, 'data-align': align },
    classes: [
      'group/bubble',
      'relative',
      'flex',
      'w-fit',
      'min-w-0',
      'flex-col',
      'data-[align=end]:self-end',
      'group-data-[align=end]/message:self-end',
      'data-[variant=ghost]:max-w-full',
      ...(userClass ? ['max-w-full', 'gap-9'] : ['max-w-[80%]', 'gap-1']),
    ],
    absent: userClass ? ['max-w-[80%]', 'gap-1'] : [],
  },
  {
    part: 'BubbleContent',
    selector: '[t0BubbleContent]',
    slot: 'bubble-content',
    classes: [
      'w-fit',
      'max-w-full',
      'min-w-0',
      'overflow-hidden',
      'rounded-xl',
      'border',
      'border-transparent',
      'py-2',
      'text-sm',
      'leading-relaxed',
      'wrap-break-word',
      'group-data-[align=end]/bubble:self-end',
      userClass ? 'px-9' : 'px-3',
      ...SURFACE[variant],
    ],
    absent: userClass ? ['px-3'] : [],
  },
];

const reactionAxes = {
  side: [undefined, ...allOf<BubbleReactionsSide>()(['top', 'bottom'])],
  align: ALIGN,
  userClass: [undefined, 'gap-9 px-9'],
} as const;
type ReactionInputs = Combination<typeof reactionAxes>;

const reactionTemplate = ({ side, align, userClass }: ReactionInputs) => `
  <div t0Bubble>
    <div t0BubbleContent>Hello</div>
    <div t0BubbleReactions role="img" aria-label="Reaction: thumbs up" ${attrs({ side, align, class: userClass })}>+1</div>
  </div>`;

const reactionParts = ({ side = 'bottom', align = 'end', userClass }: ReactionInputs): PartContract[] => [
  {
    part: 'BubbleReactions',
    selector: '[t0BubbleReactions]',
    role: 'img',
    name: 'Reaction: thumbs up',
    slot: 'bubble-reactions',
    attributes: { 'data-side': side, 'data-align': align },
    classes: [
      'absolute',
      'z-10',
      'flex',
      'w-fit',
      'shrink-0',
      'items-center',
      'justify-center',
      'rounded-full',
      'bg-muted',
      'py-0.5',
      'text-sm',
      'ring-3',
      'ring-card',
      'has-[button]:p-0',
      ...(side === 'top' ? ['top-0', '-translate-y-3/4'] : ['bottom-0', 'translate-y-3/4']),
      align === 'start' ? 'left-3' : 'right-3',
      ...(userClass ? ['gap-9', 'px-9'] : ['gap-1', 'px-1.5']),
    ],
    absent: [
      ...(side === 'top' ? ['bottom-0', 'translate-y-3/4'] : ['top-0', '-translate-y-3/4']),
      align === 'start' ? 'right-3' : 'left-3',
      ...(userClass ? ['gap-1', 'px-1.5'] : []),
    ],
  },
];

const bubbleCheck = (list: readonly unknown[]) =>
  checkVariants({ component: 'bubble', axes, imports: list, template, parts });
const reactionCheck = (list: readonly unknown[]) =>
  checkVariants({ component: 'bubble', axes: reactionAxes, imports: list, template: reactionTemplate, parts: reactionParts });

describe('Bubble rules', () => {
  it('K3: holds its contract for every combination of variant, align and user class', async ({ task }) => {
    holds(task, await bubbleCheck(imports));
  });

  it('K3: holds the contract of its reactions for every combination of side, align and user class', async ({ task }) => {
    holds(task, await reactionCheck(imports));
  });

  it('catches a broken variant hook: a Bubble that does not write `data-variant`', async ({ task }) => {
    const Broken = forkPart(Bubble, withHost('[attr.data-variant]', undefined));
    catches(task, await bubbleCheck(swap(imports, Bubble, Broken)), /variant=outline, .*data-variant is null, expected "outline"/);
  });

  it('catches a broken side: a Bubble that does not write `data-align`', async ({ task }) => {
    const Broken = forkPart(Bubble, withHost('[attr.data-align]', undefined));
    catches(task, await bubbleCheck(swap(imports, Bubble, Broken)), /align=end, .*data-align is null, expected "end"/);
  });

  it('catches a broken class binding: a BubbleContent that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(BubbleContent, withHost('[class]', undefined));
    catches(
      task,
      await bubbleCheck(swap(imports, BubbleContent, Broken)),
      /BubbleContent \[variant=muted, .*lacks the class group-data-\[variant=muted\]\/bubble:bg-muted/,
    );
  });

  it('catches a broken corner: a BubbleReactions that does not write `data-side`', async ({ task }) => {
    const Broken = forkPart(BubbleReactions, withHost('[attr.data-side]', undefined));
    catches(task, await reactionCheck(swap(imports, BubbleReactions, Broken)), /side=top, .*data-side is null, expected "top"/);
  });
});
