// K3 for action-swap.
//
// Property: for every combination of value, `stable` and user class on the swap, and of a user class
// on an item, the swap renders with its data-slot, the value it was given and its classes, the item
// of that value is the only one without `inert` and `aria-hidden`, and a value no item has leaves
// both hidden. The element that fades the items takes the width of the item on show, or of the
// widest one when the swap is stable.
// Harm when it breaks: a screen reader that reads "Save Saving Saved" as the name of one button, a
// hidden "Delete" that still takes focus, or a button that jumps in width.
//
// K4 does not apply: the swap takes no key and no press. action-swap.spec.ts covers where focus goes
// when the item that holds it goes out, and verification/motion/action-swap.test.ts the motion.
import { override } from '@/lib/utils';
import { attrs, forkPart, withHost, withTemplate } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { ActionSwap, ActionSwapItem } from './action-swap';

const axes = {
  value: ['idle', 'saved', 'unknown'],
  stable: [false, true],
  userClass: [undefined, 'justify-items-start'],
  itemClass: [undefined, 'gap-3'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ value, stable, userClass, itemClass }: Inputs) => `
  <span t0ActionSwap ${attrs({ value, stable, class: userClass })}>
    <span t0ActionSwapItem ${attrs({ value: 'idle', class: itemClass })}>Save</span>
    <span t0ActionSwapItem ${attrs({ value: 'saved', class: itemClass })}>Saved</span>
  </span>`;

const parts = ({ value, stable, userClass, itemClass }: Inputs): PartContract[] => [
  {
    part: 'ActionSwap',
    selector: '[t0ActionSwap]',
    slot: 'action-swap',
    attributes: { 'data-value': value },
    classes: override('inline-grid items-center justify-items-center gap-1.5 group-data-variant/button:gap-[inherit]', userClass).split(' '),
    absent: userClass ? ['justify-items-center'] : [],
  },
  {
    part: 'ActionSwap',
    selector: '[t0ActionSwap] > .motion-morph',
    classes:
      'grid w-fit max-w-full grid-cols-1 items-center gap-[inherit] overflow-x-clip [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)] [clip-path:inset(-4px_0)] [justify-items:inherit]'.split(' '),
  },
  {
    part: 'ActionSwap',
    selector: '[t0ActionSwap] > .motion-morph > .motion-swap',
    classes: ['relative', 'gap-[inherit]', '[justify-items:inherit]', ...(stable ? ['max-w-full'] : ['w-max', '[&>[inert]]:absolute', '[&>[inert]]:w-max'])],
    absent: stable ? ['w-max', '[&>[inert]]:absolute', '[&>[inert]]:w-max'] : ['max-w-full'],
  },
  ...['idle', 'saved'].map((own): PartContract => ({
    part: 'ActionSwapItem',
    // A direct child, because motion-swap fades its children and nothing deeper.
    selector: `.motion-swap > [t0ActionSwapItem][data-value="${own}"]`,
    slot: 'action-swap-item',
    attributes: { inert: own === value ? null : '', 'aria-hidden': own === value ? null : 'true' },
    classes: override('inline-flex items-center gap-[inherit]', itemClass).split(' '),
    absent: itemClass ? ['gap-[inherit]'] : [],
  })),
];
const imports = [ActionSwap, ActionSwapItem];
const check = (list: readonly unknown[]) => checkVariants({ component: 'action-swap', axes, imports: list, template, parts });

describe('ActionSwap rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check(imports));
  });

  it('catches a broken item: one that is not inert while another is on show', async ({ task }) => {
    const Broken = forkPart(ActionSwapItem, withHost('[attr.inert]', undefined));
    catches(task, await check([ActionSwap, Broken]), /ActionSwapItem \[value=idle, .*inert is null, expected ""/);
  });

  it('catches a broken item: one a screen reader still reads while another is on show', async ({ task }) => {
    const Broken = forkPart(ActionSwapItem, withHost('[attr.aria-hidden]', undefined));
    catches(task, await check([ActionSwap, Broken]), /ActionSwapItem \[value=idle, .*aria-hidden is null, expected "true"/);
  });

  it('catches a broken swap: one whose space between icon and text is not that of the button', async ({ task }) => {
    const Broken = forkPart(ActionSwap, withTemplate((template) => template.replace('gap-[inherit]', '')));
    catches(task, await check([Broken, ActionSwapItem]), /ActionSwap \[.*gap-\[inherit\]/);
  });

  it('catches a broken swap: one whose items are not inside the element that fades them', async ({ task }) => {
    const Broken = forkPart(ActionSwap, withTemplate(() => '<span [class]="stackClasses()"></span><ng-content />'));
    catches(task, await check([Broken, ActionSwapItem]), /ActionSwapItem \[value=idle, .*0 elements match \.motion-swap/);
  });
});
