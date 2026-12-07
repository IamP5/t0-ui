// K3 for button. Property: for every combination of variant, size, disabled, host element and user
// class, the Button renders with its role, its name, data-slot="button", a data-variant and
// data-size that match the inputs, the classes of that variant and size, and the user class on top.
// Harm when it breaks: a variant that silently draws as another, or a control assistive tech and
// agents cannot name or tell disabled.
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { override } from '@/lib/utils';
import { attrs, forkPart, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Button, ButtonStyle, buttonVariants, type ButtonSize, type ButtonVariant } from './button';

// `allOf` stops compiling when buttonVariants gains or loses a value, so the product stays full.
const axes = {
  variant: [undefined, ...allOf<ButtonVariant>()(['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'])],
  size: [undefined, ...allOf<ButtonSize>()(['default', 'xs', 'sm', 'lg', 'icon', 'icon-xs', 'icon-sm', 'icon-lg'])],
  disabled: [false, true],
  element: ['button', 'a'],
  userClass: [undefined, 'px-9'],
} as const;
type Inputs = Combination<typeof axes>;

const template = ({ variant, size, disabled, element, userClass }: Inputs) => {
  const href = element === 'a' ? 'href="/docs"' : '';
  return `<${element} t0Button ${href} ${attrs({ variant, size, disabled, class: userClass })}>Save</${element}>`;
};

const parts = ({ variant = 'default', size = 'default', disabled, element, userClass }: Inputs): PartContract[] => [
  {
    part: 'Button',
    selector: '[data-slot="button"]',
    role: element === 'a' ? 'link' : 'button',
    name: 'Save',
    slot: 'button',
    attributes: {
      'data-variant': variant,
      'data-size': size,
      'data-disabled': disabled ? '' : null,
      // A native button is disabled natively. A link has no such state, so it says so in ARIA.
      disabled: disabled && element === 'button' ? '' : null,
      'aria-disabled': disabled && element === 'a' ? 'true' : null,
      type: element === 'button' ? 'button' : null,
    },
    classes: override(buttonVariants({ variant, size }), userClass).split(' '),
    absent: userClass ? ['px-2', 'px-2.5'] : [],
  },
];

describe('Button rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'button', axes, imports: [Button], template, parts }));
  });

  it('catches a broken variant input: a Button that does not forward `variant` to ButtonStyle', async ({ task }) => {
    const Broken = forkPart(Button, withoutInput(ButtonStyle, 'variant'));
    const result = await checkVariants({ component: 'button', axes, imports: [Broken], template, parts });
    catches(task, result, /\[variant=outline, .*data-variant is "default", expected "outline"/);
  });

  it('catches a broken disabled input: a Button that does not forward `disabled` to the ui-sdk Button', async ({ task }) => {
    const Broken = forkPart(Button, withoutInput(ButtonPrimitive, 'disabled'));
    const result = await checkVariants({ component: 'button', axes, imports: [Broken], template, parts });
    catches(task, result, /disabled=true, .*data-disabled is null, expected ""/);
  });
});
