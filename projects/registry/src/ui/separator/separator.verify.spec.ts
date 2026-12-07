// K3 for separator. Property: for every combination of orientation, decorative, host element and
// user class, the Separator has data-slot="separator", a data-orientation that matches the input,
// the separator role with aria-orientation, or role="none" without it when decorative, the line
// classes, and the user class on top.
// Harm when it breaks: a vertical line that draws as a full-width bar, a decorative line a screen
// reader still announces, or a line that draws nothing.
import { Separator as SeparatorPrimitive, type SeparatorOrientation } from '@ui-sdk/angular/separator';
import { attrs, forkPart, withHost, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Separator } from './separator';

// `allOf` stops compiling when ui-sdk gains or loses an orientation, so the product stays full.
const axes = {
  orientation: [undefined, ...allOf<SeparatorOrientation>()(['horizontal', 'vertical'])],
  decorative: [undefined, false, true],
  element: ['div', 'hr'],
  userClass: [undefined, 'bg-primary'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ orientation, decorative, element, userClass }: Inputs) => {
  const inputs = attrs({ orientation, decorative, class: userClass });
  return element === 'hr' ? `<hr t0Separator ${inputs} />` : `<div t0Separator ${inputs}></div>`;
};

const parts = ({ orientation = 'horizontal', decorative, userClass }: Inputs): PartContract[] => [
  {
    part: 'Separator',
    selector: '[data-slot="separator"]',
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
      userClass ?? 'bg-border',
      'data-[orientation=horizontal]:h-px',
      'data-[orientation=horizontal]:w-full',
      'data-[orientation=vertical]:w-px',
      'data-[orientation=vertical]:self-stretch',
    ],
    absent: userClass ? ['bg-border'] : [],
  },
];

const check = (imports: readonly unknown[]) => checkVariants({ component: 'separator', axes, imports, template, parts });

describe('Separator rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await check([Separator]));
  });

  it('catches a broken orientation input: a Separator that does not forward `orientation` to the ui-sdk Separator', async ({ task }) => {
    const Broken = forkPart(Separator, withoutInput(SeparatorPrimitive, 'orientation'));
    catches(task, await check([Broken]), /\[orientation=vertical, .*data-orientation is "horizontal", expected "vertical"/);
  });

  it('catches a broken decorative input: a Separator that does not forward `decorative` to the ui-sdk Separator', async ({ task }) => {
    const Broken = forkPart(Separator, withoutInput(SeparatorPrimitive, 'decorative'));
    catches(task, await check([Broken]), /decorative=true, .*role is "separator", expected "none"/);
  });

  it('catches a broken class binding: a Separator that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Separator, withHost('[class]', undefined));
    catches(task, await check([Broken]), /lacks the class bg-border/);
  });
});
