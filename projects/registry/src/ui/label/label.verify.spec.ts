// K3 for label. Property: for every way a Label meets its control (named by `for`, wrapped around
// it, or pointed at a control a native label cannot reach) and with or without a user class, the
// Label renders data-slot="label", its classes with the user class on top, and the control takes
// the label's text as its accessible name.
// Harm when it breaks: a control assistive tech and agents cannot find by its visible label, or a
// label that draws unstyled.
import { Label as LabelPrimitive } from '@ui-sdk/angular/label';
import { Radio, RadioGroup } from '@ui-sdk/angular/radio';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { override } from '@/lib/utils';
import { attrs, forkPart, swap, withHost, withoutHostDirective } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import { Label } from './label';

// `debug` is left out: it only logs state changes to the console and changes nothing in the page.
const axes = {
  control: ['for-checkbox', 'wrapped-checkbox', 'for-radiogroup'],
  userClass: [undefined, 'gap-4 text-lg'],
} as const;
type Inputs = Combination<typeof axes>;

// Written out, not read from the part, so a class dropped from the part fails the rule.
const CLASSES =
  'flex items-center gap-2 text-sm leading-none font-medium select-none group-data-disabled/field:pointer-events-none group-data-disabled/field:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50';

const template = ({ control, userClass }: Inputs) => {
  const label = (rest: string, inside = '') => `<label t0Label ${rest} ${attrs({ class: userClass })}>${inside}Shipping</label>`;
  if (control === 'for-checkbox') return `<button t0Checkbox id="target"></button>${label('for="target"')}`;
  if (control === 'wrapped-checkbox') return label('', '<button t0Checkbox id="target"></button> ');
  // A native label names only labelable elements. A radio group is not one, so this row needs ui-sdk.
  return `${label('for="target"')}<div uiRadioGroup id="target"><button uiRadio value="fast">Fast</button></div>`;
};

const parts = ({ control, userClass }: Inputs): PartContract[] => [
  {
    part: 'Label',
    selector: 'label',
    slot: 'label',
    attributes: { for: control === 'wrapped-checkbox' ? null : 'target' },
    classes: override(CLASSES, userClass).split(' '),
    absent: userClass ? ['gap-2', 'text-sm'] : [],
  },
  {
    part: 'the labelled control',
    selector: '#target',
    role: control === 'for-radiogroup' ? 'radiogroup' : 'checkbox',
    name: 'Shipping',
  },
];

const imports = [Label, Checkbox, RadioGroup, Radio];

describe('Label rules', () => {
  it('K3: holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'label', axes, imports, template, parts }));
  });

  it('catches a broken class binding: a Label that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(Label, withHost('[class]', undefined));
    const result = await checkVariants({ component: 'label', axes, imports: swap(imports, Label, Broken), template, parts });
    catches(task, result, /Label \[control=for-checkbox, .*lacks the class font-medium/);
  });

  it('catches a broken composition: a Label that does not host the ui-sdk Label', async ({ task }) => {
    const Broken = forkPart(Label, withoutHostDirective(LabelPrimitive));
    const result = await checkVariants({ component: 'label', axes, imports: swap(imports, Label, Broken), template, parts });
    catches(task, result, /the labelled control \[control=for-radiogroup, /);
  });
});
