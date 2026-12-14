// K3 for field. Property: for every combination of orientation, invalid, disabled, legend variant,
// separator content and user class, each part renders with its data-slot, the state attributes that
// match the inputs, its classes with the user class on top, and the control keeps the label as its
// name. Harm when it breaks: a field that lays out as another orientation, an error that stays
// hidden or a control that does not say it is invalid, and a control with no name.
import {
  Field as FieldPrimitive,
  FieldLabel as FieldLabelPrimitive,
} from '@ui-sdk/angular/field';
import { Input } from '@/components/ui/input/input';
import { override } from '@/lib/utils';
import { attrs, forkPart, swap, withHost, withTemplate, withoutHostDirective, withoutInput } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
  fieldVariants,
  type FieldVariants,
} from './field';

type Orientation = NonNullable<FieldVariants['orientation']>;
const flag = (on: boolean | undefined) => (on ? '' : null);

// ---- Field, with its label, control, description and error -------------------------------

const fieldImports = [Field, FieldDescription, FieldError, FieldGroup, FieldLabel, Input];
// `allOf` stops compiling when fieldVariants gains or loses an orientation.
const fieldAxes = {
  orientation: [undefined, ...allOf<Orientation>()(['vertical', 'horizontal', 'responsive'])],
  invalid: [undefined, true],
  disabled: [false, true],
  userClass: [undefined, 'gap-6'],
} as const;
type FieldInputs = Combination<typeof fieldAxes>;

const fieldTemplate = ({ orientation, invalid, disabled, userClass }: FieldInputs) => `
  <div t0FieldGroup ${attrs({ class: userClass })}>
    <div t0Field ${attrs({ orientation, invalid, disabled, class: userClass })}>
      <label t0FieldLabel ${attrs({ class: userClass })}>Email</label>
      <input t0Input />
      <p t0FieldDescription ${attrs({ class: userClass })}>We send receipts here.</p>
      <p t0FieldError ${attrs({ class: userClass })}>Enter an email.</p>
    </div>
  </div>`;

const fieldParts = ({ orientation = 'vertical', invalid, disabled, userClass }: FieldInputs): PartContract[] => {
  const state = { 'data-invalid': flag(invalid), 'data-disabled': flag(disabled) };
  const user = userClass ? [userClass] : [];
  const shown = invalid && !disabled;
  return [
    {
      part: 'FieldGroup',
      selector: '[data-slot="field-group"]',
      slot: 'field-group',
      classes: ['group/field-group', '@container/field-group', 'flex', 'w-full', 'flex-col', userClass ?? 'gap-5'],
      absent: userClass ? ['gap-5'] : [],
    },
    {
      part: 'Field',
      selector: '[data-slot="field"]',
      slot: 'field',
      attributes: { 'data-orientation': orientation, ...state },
      classes: override(fieldVariants({ orientation }), userClass).split(' '),
      absent: userClass ? ['gap-2'] : [],
    },
    {
      part: 'FieldLabel',
      selector: 'label[data-slot="field-label"]',
      slot: 'field-label',
      attributes: state,
      // shadcn's FieldLabel passes `leading-snug` to its Label, which takes Label's `leading-none` out.
      classes: ['group/field-label', 'peer/field-label', 'flex', 'w-fit', 'text-sm', 'leading-snug', 'font-medium', userClass ?? 'gap-2'],
      absent: userClass ? ['gap-2', 'leading-none'] : ['leading-none'],
    },
    {
      part: 'Input',
      selector: '[data-slot="field"] input',
      role: 'textbox',
      name: 'Email',
      attributes: { 'aria-invalid': invalid ? 'true' : null, disabled: flag(disabled) },
    },
    {
      part: 'FieldDescription',
      selector: '[data-slot="field-description"]',
      slot: 'field-description',
      attributes: state,
      classes: ['text-start', 'text-sm', 'leading-normal', 'font-normal', 'text-muted-foreground', 'last:mt-0', 'nth-last-2:-mt-1', ...user],
    },
    {
      part: 'FieldError',
      selector: '[data-slot="field-error"]',
      slot: 'field-error',
      // ui-sdk shows the error only while the field is invalid and not disabled, and marks it only
      // while it shows.
      // An error that shows at the first render does not enter. A hidden one will.
      attributes: { 'data-invalid': flag(shown), 'data-disabled': null, hidden: shown ? null : '', 'data-enter': shown ? null : '' },
      classes: ['text-sm', 'font-normal', 'text-destructive', 'data-enter:motion-enter', 'motion-fade', 'motion-slide-from-top', ...user],
    },
  ];
};

// ---- FieldSet and FieldLegend -------------------------------------------------------------

const setImports = [Field, FieldLabel, FieldLegend, FieldSet, Input];
const setAxes = {
  variant: [undefined, 'legend', 'label'],
  disabled: [false, true],
  userClass: [undefined, 'mb-4'],
} as const;
type SetInputs = Combination<typeof setAxes>;

const setTemplate = ({ variant, disabled, userClass }: SetInputs) => `
  <fieldset t0FieldSet ${attrs({ disabled, class: userClass })}>
    <legend t0FieldLegend ${attrs({ variant, class: userClass })}>Address</legend>
    <div t0Field><label t0FieldLabel>Street</label><input t0Input /></div>
  </fieldset>`;

const setParts = ({ variant = 'legend', disabled, userClass }: SetInputs): PartContract[] => [
  {
    part: 'FieldSet',
    selector: '[data-slot="field-set"]',
    role: 'group',
    name: 'Address',
    slot: 'field-set',
    attributes: { 'data-disabled': flag(disabled), disabled: flag(disabled) },
    classes: ['flex', 'flex-col', 'gap-4', ...(userClass ? [userClass] : [])],
  },
  {
    part: 'FieldLegend',
    selector: '[data-slot="field-legend"]',
    slot: 'field-legend',
    attributes: { 'data-variant': variant, 'data-disabled': flag(disabled) },
    classes: ['font-medium', 'data-[variant=label]:text-sm', 'data-[variant=legend]:text-base', userClass ?? 'mb-1.5'],
    absent: userClass ? ['mb-1.5'] : [],
  },
  {
    part: 'Input',
    selector: '[data-slot="field"] input',
    role: 'textbox',
    name: 'Street',
    // The native fieldset disables the control, so the control itself carries only the mark.
    attributes: { 'data-disabled': flag(disabled) },
  },
];

// ---- FieldContent, FieldTitle and FieldSeparator: plain markup ----------------------------

const plainImports = [Field, FieldContent, FieldDescription, FieldSeparator, FieldTitle];
const plainAxes = {
  content: [false, true],
  userClass: [undefined, 'gap-4'],
} as const;
type PlainInputs = Combination<typeof plainAxes>;

const plainTemplate = ({ content, userClass }: PlainInputs) => `
  <div t0Field orientation="horizontal">
    <div t0FieldContent ${attrs({ class: userClass })}>
      <div t0FieldTitle ${attrs({ class: userClass })}>Kubernetes</div>
      <p t0FieldDescription>Run GPU workloads on a cluster.</p>
    </div>
  </div>
  <div t0FieldSeparator ${attrs({ class: userClass })}>${content ? 'Or continue with' : ''}</div>`;

const plainParts = ({ content, userClass }: PlainInputs): PartContract[] => [
  {
    part: 'FieldContent',
    selector: '[data-slot="field-content"]',
    slot: 'field-content',
    classes: ['group/field-content', 'flex', 'flex-1', 'flex-col', 'leading-snug', userClass ?? 'gap-0.5'],
    absent: userClass ? ['gap-0.5'] : [],
  },
  {
    part: 'FieldTitle',
    selector: 'div[data-slot="field-label"]',
    slot: 'field-label',
    // shadcn's built FieldTitle has no leading class: `text-sm` takes the rule's `leading-snug` out.
    classes: ['flex', 'w-fit', 'items-center', 'text-sm', 'font-medium', userClass ?? 'gap-2'],
    absent: userClass ? ['gap-2', 'leading-snug'] : ['leading-snug'],
  },
  {
    part: 'FieldSeparator',
    selector: '[data-slot="field-separator"]',
    slot: 'field-separator',
    attributes: { 'data-content': String(content) },
    classes: ['relative', '-my-2', 'h-5', 'text-sm', ...(userClass ? [userClass] : [])],
  },
  {
    part: 'FieldSeparator line',
    selector: '[data-slot="field-separator"] > [data-slot="separator"]',
    role: 'separator',
    classes: ['absolute', 'inset-0', 'top-1/2', 'bg-border'],
  },
  {
    part: 'FieldSeparator content',
    selector: '[data-slot="field-separator"] > [data-slot="field-separator-content"]',
    slot: 'field-separator-content',
    attributes: { hidden: content ? null : '' },
    classes: ['relative', 'mx-auto', 'block', 'w-fit', 'bg-background', 'px-2', 'text-muted-foreground'],
  },
];

describe('Field rules', () => {
  it('K3: a field and its parts hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'field', axes: fieldAxes, imports: fieldImports, template: fieldTemplate, parts: fieldParts }));
  });

  it('K3: a field set and its legend hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'field', axes: setAxes, imports: setImports, template: setTemplate, parts: setParts }));
  });

  it('K3: the plain parts hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants({ component: 'field', axes: plainAxes, imports: plainImports, template: plainTemplate, parts: plainParts }));
  });

  it('catches a broken invalid input: a Field that does not forward `invalid` to the ui-sdk Field', async ({ task }) => {
    const Broken = forkPart(Field, withoutInput(FieldPrimitive, 'invalid'));
    const result = await checkVariants({ component: 'field', axes: fieldAxes, imports: swap(fieldImports, Field, Broken), template: fieldTemplate, parts: fieldParts });
    catches(task, result, /Field \[.*invalid=true, .*data-invalid is null, expected ""/);
  });

  it('catches a broken orientation: a Field that does not write `data-orientation`', async ({ task }) => {
    const Broken = forkPart(Field, withHost('[attr.data-orientation]', undefined));
    const result = await checkVariants({ component: 'field', axes: fieldAxes, imports: swap(fieldImports, Field, Broken), template: fieldTemplate, parts: fieldParts });
    catches(task, result, /orientation=horizontal, .*data-orientation is null, expected "horizontal"/);
  });

  it('catches a broken entrance: a FieldError that does not write `data-enter`', async ({ task }) => {
    const Broken = forkPart(FieldError, withHost('[attr.data-enter]', undefined));
    const result = await checkVariants({ component: 'field', axes: fieldAxes, imports: swap(fieldImports, FieldError, Broken), template: fieldTemplate, parts: fieldParts });
    catches(task, result, /FieldError \[.*data-enter is null, expected ""/);
  });

  it('catches a broken label: a FieldLabel that does not compose the ui-sdk FieldLabel', async ({ task }) => {
    const Broken = forkPart(FieldLabel, withoutHostDirective(FieldLabelPrimitive));
    const result = await checkVariants({ component: 'field', axes: fieldAxes, imports: swap(fieldImports, FieldLabel, Broken), template: fieldTemplate, parts: fieldParts });
    catches(task, result, /Input \[.*its accessible name is not Email/);
  });

  it('catches a broken legend variant: a FieldLegend that does not write `data-variant`', async ({ task }) => {
    const Broken = forkPart(FieldLegend, withHost('[attr.data-variant]', undefined));
    const result = await checkVariants({ component: 'field', axes: setAxes, imports: swap(setImports, FieldLegend, Broken), template: setTemplate, parts: setParts });
    catches(task, result, /variant=label, .*data-variant is null, expected "label"/);
  });

  it('catches a broken separator: a FieldSeparator that always shows its content patch', async ({ task }) => {
    const Broken = forkPart(FieldSeparator, withTemplate((template) => template.replace('[hidden]="!content()"', '')));
    const result = await checkVariants({ component: 'field', axes: plainAxes, imports: swap(plainImports, FieldSeparator, Broken), template: plainTemplate, parts: plainParts });
    catches(task, result, /FieldSeparator content \[content=false, .*hidden is null, expected ""/);
  });
});
